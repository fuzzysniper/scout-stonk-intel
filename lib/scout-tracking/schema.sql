-- UNAPPLIED. Isolated private ledger; no access to scout_live, legacy mint or journal schemas.
-- Run only as an approved migration login with CREATEROLE and database CREATE, never an app login.
BEGIN;
SET LOCAL createrole_self_grant = 'set';
CREATE ROLE scout_tracking_owner NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE scout_tracking_ingest NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE scout_tracking_worker NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE scout_tracking_reader NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE scout_tracking_stopper NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
DO $install$ BEGIN
 EXECUTE format('GRANT CREATE ON DATABASE %I TO scout_tracking_owner',current_database());
END $install$;
CREATE SCHEMA scout_tracking AUTHORIZATION scout_tracking_owner;
SET LOCAL ROLE scout_tracking_owner;
ALTER DEFAULT PRIVILEGES IN SCHEMA scout_tracking REVOKE ALL ON TABLES FROM PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA scout_tracking REVOKE ALL ON FUNCTIONS FROM PUBLIC;
CREATE TABLE scout_tracking.control(id boolean PRIMARY KEY DEFAULT true CHECK(id),enabled boolean NOT NULL DEFAULT false,
 source_enabled boolean NOT NULL DEFAULT false,source_expires timestamptz,stopped boolean NOT NULL DEFAULT false,
 fence bigint NOT NULL DEFAULT 0,credits bigint NOT NULL DEFAULT 0,daily_limit integer NOT NULL DEFAULT 120 CHECK(daily_limit BETWEEN 1 AND 120),
 last_clock timestamptz,last_tick timestamptz,last_source timestamptz,backoff_until timestamptz);
INSERT INTO scout_tracking.control(id) VALUES(true);
CREATE TABLE scout_tracking.days(day date PRIMARY KEY,credits integer NOT NULL CHECK(credits BETWEEN 0 AND 120));
CREATE TABLE scout_tracking.identities(owner text,mint_tag text,first_id uuid UNIQUE NOT NULL,PRIMARY KEY(owner,mint_tag));
CREATE TABLE scout_tracking.checks(id uuid PRIMARY KEY,owner text NOT NULL CHECK(owner~'^[a-f0-9]{64}$'),request_id uuid NOT NULL,
 mint_tag text NOT NULL CHECK(mint_tag~'^[a-f0-9]{64}$'),accepted_at timestamptz NOT NULL DEFAULT clock_timestamp(),primary_sample boolean NOT NULL,
 UNIQUE(owner,request_id));
CREATE TABLE scout_tracking.payloads(check_id uuid REFERENCES scout_tracking.checks(id),kind text,at timestamptz NOT NULL DEFAULT clock_timestamp(),sealed text NOT NULL CHECK(length(sealed) BETWEEN 38 AND 65000),PRIMARY KEY(check_id,kind));
CREATE TABLE scout_tracking.jobs(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,check_id uuid REFERENCES scout_tracking.checks(id),kind text NOT NULL,
 due timestamptz NOT NULL,deadline timestamptz NOT NULL,state text NOT NULL DEFAULT 'pending' CHECK(state IN('pending','leased','done','failed','missing','uncertain')),
 attempt uuid,fence bigint,issued integer NOT NULL DEFAULT 0 CHECK(issued BETWEEN 0 AND 3),lease_until timestamptz,reason text,UNIQUE(check_id,kind));
CREATE TABLE scout_tracking.events(seq bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,at timestamptz NOT NULL DEFAULT clock_timestamp(),kind text NOT NULL);
CREATE TABLE scout_tracking.tombstones(check_id uuid PRIMARY KEY REFERENCES scout_tracking.checks(id),purged_at timestamptz NOT NULL DEFAULT clock_timestamp());
CREATE FUNCTION scout_tracking.immutable() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
BEGIN RAISE EXCEPTION 'tracking_immutable'; END
$fn$;
CREATE FUNCTION scout_tracking.monotonic() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
BEGIN
 IF TG_OP='DELETE' OR NEW.stopped<OLD.stopped OR NEW.credits<OLD.credits OR NEW.fence<OLD.fence THEN RAISE EXCEPTION 'tracking_monotonic';END IF;
 RETURN NEW;
END
$fn$;
CREATE TRIGGER control_monotonic BEFORE UPDATE OR DELETE ON scout_tracking.control FOR EACH ROW EXECUTE FUNCTION scout_tracking.monotonic();
CREATE TRIGGER checks_immutable BEFORE UPDATE OR DELETE ON scout_tracking.checks FOR EACH ROW EXECUTE FUNCTION scout_tracking.immutable();
CREATE TRIGGER identities_immutable BEFORE UPDATE OR DELETE ON scout_tracking.identities FOR EACH ROW EXECUTE FUNCTION scout_tracking.immutable();
CREATE TRIGGER events_immutable BEFORE UPDATE OR DELETE ON scout_tracking.events FOR EACH ROW EXECUTE FUNCTION scout_tracking.immutable();
CREATE TRIGGER tombstones_immutable BEFORE UPDATE OR DELETE ON scout_tracking.tombstones FOR EACH ROW EXECUTE FUNCTION scout_tracking.immutable();
CREATE TRIGGER payloads_no_update BEFORE UPDATE ON scout_tracking.payloads FOR EACH ROW EXECUTE FUNCTION scout_tracking.immutable();

CREATE FUNCTION scout_tracking.step(op text,x jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE c scout_tracking.control%ROWTYPE; r scout_tracking.checks%ROWTYPE; j scout_tracking.jobs%ROWTYPE;
 t timestamptz; own text; k text; cost integer; d date; is_first boolean; result jsonb;
BEGIN
 IF NOT ((op='enqueue' AND pg_has_role(session_user,'scout_tracking_ingest','MEMBER')) OR
 (op IN('claim','ticket','decision','finish','fail','purge') AND pg_has_role(session_user,'scout_tracking_worker','MEMBER')) OR
 (op IN('view','health') AND pg_has_role(session_user,'scout_tracking_reader','MEMBER')) OR
 (op='stop' AND pg_has_role(session_user,'scout_tracking_stopper','MEMBER'))) THEN RAISE EXCEPTION 'tracking_role';END IF;
 SELECT * INTO STRICT c FROM scout_tracking.control WHERE id FOR UPDATE;
 t:=clock_timestamp();
 IF op IS NULL OR jsonb_typeof(x) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'tracking_input';END IF;
 IF c.last_clock>t THEN UPDATE scout_tracking.control SET stopped=true WHERE id;INSERT INTO scout_tracking.events(kind) VALUES('clock_rollback');RETURN jsonb_build_object('status','stopped');END IF;
 UPDATE scout_tracking.control SET last_clock=t WHERE id;
 IF op='stop' THEN UPDATE scout_tracking.control SET stopped=true WHERE id;INSERT INTO scout_tracking.events(kind) VALUES('stop');RETURN jsonb_build_object('status','stopped');END IF;
 IF op IN('view','health') THEN
  own:=x->>'owner';IF own IS NULL OR own!~'^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'tracking_owner';END IF;
  IF op='health' THEN RETURN jsonb_build_object('status',CASE WHEN c.stopped THEN 'stopped' WHEN NOT c.enabled OR NOT c.source_enabled OR c.source_expires IS NULL OR c.source_expires<=t THEN 'inactive' WHEN c.backoff_until>t OR coalesce((SELECT credits FROM scout_tracking.days WHERE day=(t AT TIME ZONE 'UTC')::date),0)>=c.daily_limit THEN 'blocked' WHEN c.last_tick IS NULL THEN 'awaiting-first-run' WHEN c.last_tick<t-interval '2 minutes' THEN 'delayed' ELSE 'healthy' END,
    'at',t,'lastTick',c.last_tick,'lastSource',c.last_source,'credits',c.credits,'dailyLimit',c.daily_limit,'reservedToday',coalesce((SELECT credits FROM scout_tracking.days WHERE day=(t AT TIME ZONE 'UTC')::date),0),'backoffUntil',c.backoff_until,
    'nextDue',(SELECT min(q.due) FROM scout_tracking.jobs q JOIN scout_tracking.checks a ON a.id=q.check_id WHERE a.owner=own AND q.state='pending'),
    'missing',(SELECT count(*) FROM scout_tracking.jobs q JOIN scout_tracking.checks a ON a.id=q.check_id WHERE a.owner=own AND q.state IN('missing','failed')),
    'uncertain',(SELECT count(*) FROM scout_tracking.jobs q JOIN scout_tracking.checks a ON a.id=q.check_id WHERE a.owner=own AND q.state='uncertain'));END IF;
  SELECT coalesce(jsonb_agg(v ORDER BY v->>'accepted_at'),'[]'::jsonb) INTO result FROM (
   SELECT to_jsonb(a)||jsonb_build_object('purged',EXISTS(SELECT 1 FROM scout_tracking.tombstones z WHERE z.check_id=a.id),
    'payloads',(SELECT coalesce(jsonb_agg(to_jsonb(p)),'[]') FROM scout_tracking.payloads p WHERE p.check_id=a.id),
    'jobs',(SELECT coalesce(jsonb_agg(to_jsonb(q) ORDER BY q.due),'[]') FROM scout_tracking.jobs q WHERE q.check_id=a.id)) v
   FROM scout_tracking.checks a WHERE a.owner=own ORDER BY a.accepted_at DESC,a.id DESC LIMIT 500) rows;
  RETURN jsonb_build_object('status','available','at',t,'rows',result,'total',(SELECT count(*) FROM scout_tracking.checks WHERE owner=own));
 END IF;
 IF op='purge' THEN
  INSERT INTO scout_tracking.tombstones(check_id) SELECT id FROM scout_tracking.checks WHERE accepted_at<t-interval '7 days' ON CONFLICT DO NOTHING;
  DELETE FROM scout_tracking.payloads WHERE check_id IN(SELECT check_id FROM scout_tracking.tombstones);
  RETURN jsonb_build_object('status','purged');
 END IF;
 IF NOT c.enabled THEN RETURN jsonb_build_object('status','inactive');END IF;
 IF op='enqueue' THEN
  own:=x->>'owner';IF own IS NULL OR own!~'^[a-f0-9]{64}$' OR x->>'mintTag' IS NULL OR x->>'mintTag'!~'^[a-f0-9]{64}$' OR x->>'sealed' IS NULL OR length(x->>'sealed') NOT BETWEEN 38 AND 65000 THEN RAISE EXCEPTION 'tracking_input';END IF;
  SELECT * INTO r FROM scout_tracking.checks WHERE owner=own AND request_id=(x->>'requestId')::uuid;
  IF FOUND THEN IF r.mint_tag<>x->>'mintTag' THEN RETURN jsonb_build_object('status','conflict');END IF;RETURN jsonb_build_object('status','accepted','id',r.id,'at',r.accepted_at,'primary',r.primary_sample,'duplicate',true,'background',CASE WHEN (SELECT state FROM scout_tracking.jobs WHERE check_id=r.id AND kind='decision') IN('failed','missing','uncertain') THEN 'blocked' ELSE 'queued' END);END IF;
  IF (SELECT count(*) FROM scout_tracking.checks WHERE owner=own AND accepted_at>t-interval '1 day')>=100 OR (SELECT count(*) FROM scout_tracking.checks)>=5000 THEN RETURN jsonb_build_object('status','capacity');END IF;
  is_first:=NOT EXISTS(SELECT 1 FROM scout_tracking.identities WHERE owner=own AND mint_tag=x->>'mintTag');
  INSERT INTO scout_tracking.checks VALUES((x->>'id')::uuid,own,(x->>'requestId')::uuid,x->>'mintTag',t,is_first) RETURNING * INTO r;
  IF is_first THEN INSERT INTO scout_tracking.identities VALUES(own,x->>'mintTag',r.id);END IF;
  INSERT INTO scout_tracking.payloads(check_id,kind,sealed) VALUES(r.id,'input',x->>'sealed');
  INSERT INTO scout_tracking.jobs(check_id,kind,due,deadline,state,reason) VALUES(r.id,'decision',t,t+interval '2 minutes',CASE WHEN c.stopped THEN 'failed' ELSE 'pending' END,CASE WHEN c.stopped THEN 'stopped' ELSE NULL END);
  INSERT INTO scout_tracking.events(kind) VALUES('accepted');
  RETURN jsonb_build_object('status','accepted','id',r.id,'at',t,'primary',is_first,'duplicate',false,'background',CASE WHEN c.stopped THEN 'blocked' ELSE 'queued' END);
 END IF;
 IF c.stopped THEN RETURN jsonb_build_object('status','stopped');END IF;
 IF op='claim' THEN
  IF x->>'attempt' IS NULL THEN RAISE EXCEPTION 'tracking_attempt';END IF;
  UPDATE scout_tracking.jobs SET state='missing',reason='window_elapsed' WHERE state='pending' AND deadline<t;
  IF EXISTS(SELECT 1 FROM scout_tracking.jobs WHERE state='leased' AND lease_until<=t) THEN
   UPDATE scout_tracking.jobs SET state='uncertain',reason='lost_acknowledgement' WHERE state='leased' AND lease_until<=t;
   UPDATE scout_tracking.control SET stopped=true WHERE id;INSERT INTO scout_tracking.events(kind) VALUES('uncertain_stop');RETURN jsonb_build_object('status','stopped');END IF;
  IF NOT c.source_enabled OR c.source_expires IS NULL OR c.source_expires<=t THEN RETURN jsonb_build_object('status','inactive');END IF;
  IF c.backoff_until>t THEN RETURN jsonb_build_object('status','rate_limited');END IF;
  IF EXISTS(SELECT 1 FROM scout_tracking.jobs WHERE state='leased') THEN RETURN jsonb_build_object('status','busy');END IF;
  IF EXISTS(SELECT 1 FROM scout_tracking.events WHERE kind='claim' AND at>t-interval '2 seconds') THEN RETURN jsonb_build_object('status','rate_limited');END IF;
  SELECT * INTO j FROM scout_tracking.jobs WHERE state='pending' AND due<=t AND deadline>=t ORDER BY CASE WHEN kind='baseline' THEN 0 WHEN kind='decision' THEN 2 ELSE 1 END,due,id LIMIT 1 FOR UPDATE;
  UPDATE scout_tracking.control SET last_tick=t WHERE id;
  IF NOT FOUND OR j.id IS NULL THEN RETURN jsonb_build_object('status','idle');END IF;
  cost:=CASE WHEN j.kind='decision' THEN 3 ELSE 1 END;d:=(t AT TIME ZONE 'UTC')::date;
  INSERT INTO scout_tracking.days VALUES(d,0) ON CONFLICT DO NOTHING;
  IF (SELECT credits FROM scout_tracking.days WHERE day=d)+cost>c.daily_limit THEN RETURN jsonb_build_object('status','budget');END IF;
  UPDATE scout_tracking.days SET credits=credits+cost WHERE day=d;
  UPDATE scout_tracking.control SET credits=credits+cost,fence=fence+1 WHERE id RETURNING * INTO c;
  UPDATE scout_tracking.jobs SET state='leased',attempt=(x->>'attempt')::uuid,fence=c.fence,lease_until=least(t+interval '40 seconds',deadline,c.source_expires) WHERE id=j.id RETURNING * INTO j;
  SELECT * INTO r FROM scout_tracking.checks WHERE id=j.check_id;
  INSERT INTO scout_tracking.events(kind) VALUES('claim');
  RETURN jsonb_build_object('status','claimed','job',to_jsonb(j),'owner',r.owner,'check',to_jsonb(r),'cost',cost,'at',t,
    'payloads',(SELECT coalesce(jsonb_agg(to_jsonb(p)),'[]') FROM scout_tracking.payloads p WHERE p.check_id=r.id));
 END IF;
 SELECT * INTO j FROM scout_tracking.jobs WHERE id=(x->>'job')::bigint FOR UPDATE;
 IF NOT FOUND OR j.state<>'leased' OR j.attempt IS DISTINCT FROM (x->>'attempt')::uuid OR j.fence IS DISTINCT FROM (x->>'fence')::bigint OR j.lease_until<=t THEN RETURN jsonb_build_object('status','fenced');END IF;
 IF op='ticket' THEN
  IF NOT c.source_enabled OR c.source_expires IS NULL OR c.source_expires<=t OR j.lease_until<=t+interval '9 seconds' OR j.issued>=(CASE WHEN j.kind='decision' THEN 3 ELSE 1 END) THEN RETURN jsonb_build_object('status','fenced');END IF;
  UPDATE scout_tracking.jobs SET issued=issued+1 WHERE id=j.id;
  RETURN jsonb_build_object('status','ticket','expires',j.lease_until);END IF;
 IF op='fail' THEN
  UPDATE scout_tracking.jobs SET state='failed',reason=CASE WHEN x->>'reason'='rate_limited' THEN 'rate_limited' ELSE 'source_unavailable' END WHERE id=j.id;
  IF x->>'reason'='rate_limited' THEN UPDATE scout_tracking.control SET backoff_until=t+greatest(60,least(86400,coalesce((x->>'retryAfterSeconds')::integer,60)))*interval '1 second' WHERE id;END IF;
  INSERT INTO scout_tracking.events(kind) VALUES('source_failure');RETURN jsonb_build_object('status','failed');END IF;
 IF op NOT IN('decision','finish') OR (op='decision')<>(j.kind='decision') OR x->>'sealed' IS NULL OR length(x->>'sealed') NOT BETWEEN 38 AND 65000 THEN RAISE EXCEPTION 'tracking_finish';END IF;
 INSERT INTO scout_tracking.payloads(check_id,kind,sealed) VALUES(j.check_id,j.kind,x->>'sealed');
 UPDATE scout_tracking.jobs SET state='done' WHERE id=j.id;
 UPDATE scout_tracking.control SET last_tick=t,last_source=CASE WHEN (x->>'observed')::boolean IS TRUE THEN t ELSE last_source END WHERE id;
 IF op='decision' THEN
  INSERT INTO scout_tracking.jobs(check_id,kind,due,deadline) VALUES(j.check_id,'baseline',t,t+interval '30 seconds');
  FOR k IN SELECT unnest(ARRAY['1m','5m','15m','1h','6h','24h']) LOOP
   INSERT INTO scout_tracking.jobs(check_id,kind,due,deadline) VALUES(j.check_id,k,t+(CASE k WHEN '1m' THEN 60 WHEN '5m' THEN 300 WHEN '15m' THEN 900 WHEN '1h' THEN 3600 WHEN '6h' THEN 21600 ELSE 86400 END)*interval '1 second',t+(CASE k WHEN '1m' THEN 120 WHEN '5m' THEN 360 WHEN '15m' THEN 960 WHEN '1h' THEN 3660 WHEN '6h' THEN 21660 ELSE 86460 END)*interval '1 second');
  END LOOP;
 END IF;
 RETURN jsonb_build_object('status','committed','at',t);
END
$fn$;
REVOKE ALL ON ALL TABLES IN SCHEMA scout_tracking FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA scout_tracking FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA scout_tracking FROM PUBLIC;
GRANT USAGE ON SCHEMA scout_tracking TO scout_tracking_ingest,scout_tracking_worker,scout_tracking_reader,scout_tracking_stopper;
GRANT EXECUTE ON FUNCTION scout_tracking.step(text,jsonb) TO scout_tracking_ingest,scout_tracking_worker,scout_tracking_reader,scout_tracking_stopper;
RESET ROLE;
DO $install$ BEGIN
 EXECUTE format('REVOKE CREATE ON DATABASE %I FROM scout_tracking_owner',current_database());
END $install$;
COMMIT;

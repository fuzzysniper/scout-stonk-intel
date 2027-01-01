-- UNAPPLIED GENESIS/1. Isolated schema/NOLOGIN roles. No changes to any existing schema.
-- Install only in an independently approved DB with reviewed durability and key custody.
BEGIN;
SET LOCAL createrole_self_grant='set';
CREATE ROLE scout_genesis_owner NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE scout_genesis_ingest NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE scout_genesis_worker NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE scout_genesis_reader NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE scout_genesis_stopper NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
DO $install$ BEGIN EXECUTE format('GRANT CREATE ON DATABASE %I TO scout_genesis_owner',current_database());END $install$;
CREATE SCHEMA scout_genesis AUTHORIZATION scout_genesis_owner;
SET LOCAL ROLE scout_genesis_owner;
ALTER DEFAULT PRIVILEGES IN SCHEMA scout_genesis REVOKE ALL ON TABLES FROM PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA scout_genesis REVOKE ALL ON FUNCTIONS FROM PUBLIC;
CREATE TABLE scout_genesis.control(id boolean PRIMARY KEY DEFAULT true CHECK(id),enabled boolean NOT NULL DEFAULT false,
 source_enabled boolean NOT NULL DEFAULT false,source_expires timestamptz,stopped boolean NOT NULL DEFAULT false,
 fence bigint NOT NULL DEFAULT 0,credits bigint NOT NULL DEFAULT 0 CHECK(credits BETWEEN 0 AND 80000),
 daily_limit integer NOT NULL DEFAULT 16000 CHECK(daily_limit BETWEEN 1 AND 16000),
 last_clock timestamptz,last_tick timestamptz,last_source timestamptz,last_ticket timestamptz,backoff_until timestamptz);
INSERT INTO scout_genesis.control(id) VALUES(true);
CREATE TABLE scout_genesis.days(day date PRIMARY KEY,credits integer NOT NULL CHECK(credits BETWEEN 0 AND 16000));
CREATE TABLE scout_genesis.identities(owner text,mint_tag text,first_id uuid UNIQUE NOT NULL,PRIMARY KEY(owner,mint_tag));
CREATE TABLE scout_genesis.checks(id uuid PRIMARY KEY,owner text NOT NULL CHECK(owner~'^[a-f0-9]{64}$'),request_id uuid NOT NULL,
 mint_tag text NOT NULL CHECK(mint_tag~'^[a-f0-9]{64}$'),accepted_at timestamptz NOT NULL,primary_sample boolean NOT NULL,UNIQUE(owner,request_id));
CREATE TABLE scout_genesis.payloads(check_id uuid REFERENCES scout_genesis.checks(id),kind text,at timestamptz NOT NULL DEFAULT clock_timestamp(),sealed text NOT NULL CHECK(length(sealed) BETWEEN 38 AND 65000),PRIMARY KEY(check_id,kind));
CREATE TABLE scout_genesis.episodes(check_id uuid REFERENCES scout_genesis.checks(id),episode integer CHECK(episode IN(0,1)),at timestamptz NOT NULL,baseline_kind text NOT NULL,PRIMARY KEY(check_id,episode));
CREATE TABLE scout_genesis.jobs(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,check_id uuid REFERENCES scout_genesis.checks(id),kind text NOT NULL,
 due timestamptz NOT NULL,deadline timestamptz NOT NULL,state text NOT NULL DEFAULT 'pending' CHECK(state IN('pending','leased','done','failed','missing','uncertain')),
 attempt uuid,fence bigint,issued integer NOT NULL DEFAULT 0 CHECK(issued BETWEEN 0 AND 8),lease_until timestamptz,reason text,UNIQUE(check_id,kind));
CREATE TABLE scout_genesis.events(seq bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,at timestamptz NOT NULL DEFAULT clock_timestamp(),kind text NOT NULL);
CREATE TABLE scout_genesis.tombstones(check_id uuid PRIMARY KEY REFERENCES scout_genesis.checks(id),purged_at timestamptz NOT NULL DEFAULT clock_timestamp());
CREATE FUNCTION scout_genesis.immutable() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
BEGIN RAISE EXCEPTION 'genesis_immutable';END
$fn$;
CREATE FUNCTION scout_genesis.monotonic() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
BEGIN
 IF TG_OP='DELETE' OR NEW.stopped<OLD.stopped OR NEW.credits<OLD.credits OR NEW.fence<OLD.fence THEN RAISE EXCEPTION 'genesis_monotonic';END IF;RETURN NEW;
END
$fn$;
CREATE TRIGGER control_monotonic BEFORE UPDATE OR DELETE ON scout_genesis.control FOR EACH ROW EXECUTE FUNCTION scout_genesis.monotonic();
CREATE TRIGGER checks_immutable BEFORE UPDATE OR DELETE ON scout_genesis.checks FOR EACH ROW EXECUTE FUNCTION scout_genesis.immutable();
CREATE TRIGGER identities_immutable BEFORE UPDATE OR DELETE ON scout_genesis.identities FOR EACH ROW EXECUTE FUNCTION scout_genesis.immutable();
CREATE TRIGGER episodes_immutable BEFORE UPDATE OR DELETE ON scout_genesis.episodes FOR EACH ROW EXECUTE FUNCTION scout_genesis.immutable();
CREATE TRIGGER events_immutable BEFORE UPDATE OR DELETE ON scout_genesis.events FOR EACH ROW EXECUTE FUNCTION scout_genesis.immutable();
CREATE TRIGGER tombstones_immutable BEFORE UPDATE OR DELETE ON scout_genesis.tombstones FOR EACH ROW EXECUTE FUNCTION scout_genesis.immutable();
CREATE TRIGGER payloads_no_update BEFORE UPDATE ON scout_genesis.payloads FOR EACH ROW EXECUTE FUNCTION scout_genesis.immutable();
CREATE FUNCTION scout_genesis.schedule(cid uuid,ep integer,t timestamptz) RETURNS void LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
DECLARE k text;seconds integer;grace integer;
BEGIN
 FOR k,seconds,grace IN SELECT * FROM (VALUES('15s',15,5),('30s',30,5),('60s',60,10),('3m',180,15),('5m',300,15),('15m',900,30),('1h',3600,60),('6h',21600,60),('24h',86400,60)) v LOOP
  INSERT INTO scout_genesis.jobs(check_id,kind,due,deadline) VALUES(cid,'e'||ep||'/'||k,t+seconds*interval '1 second',t+(seconds+grace)*interval '1 second');
 END LOOP;
END
$fn$;
CREATE FUNCTION scout_genesis.step(op text,x jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE c scout_genesis.control%ROWTYPE;r scout_genesis.checks%ROWTYPE;j scout_genesis.jobs%ROWTYPE;
 t timestamptz;own text;d date;is_first boolean;result jsonb;captured timestamptz;
BEGIN
 IF NOT ((op='enqueue' AND pg_has_role(session_user,'scout_genesis_ingest','MEMBER')) OR
 (op IN('claim','ticket','finish','fail','purge','notify','hold') AND pg_has_role(session_user,'scout_genesis_worker','MEMBER')) OR
 (op IN('view','index','health') AND pg_has_role(session_user,'scout_genesis_reader','MEMBER')) OR
 (op='stop' AND pg_has_role(session_user,'scout_genesis_stopper','MEMBER'))) THEN RAISE EXCEPTION 'genesis_role';END IF;
 SELECT * INTO STRICT c FROM scout_genesis.control WHERE id FOR UPDATE;t:=clock_timestamp();
 IF jsonb_typeof(x) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'genesis_input';END IF;
 IF c.last_clock>t THEN UPDATE scout_genesis.control SET stopped=true WHERE id;INSERT INTO scout_genesis.events(kind) VALUES('clock_rollback');RETURN jsonb_build_object('status','stopped');END IF;
 UPDATE scout_genesis.control SET last_clock=t WHERE id;
 IF op IN('stop','hold') THEN UPDATE scout_genesis.control SET stopped=true WHERE id;INSERT INTO scout_genesis.events(kind) VALUES('stop');RETURN jsonb_build_object('status','stopped');END IF;
 IF op IN('view','index','health') THEN
  own:=x->>'owner';IF own IS NULL OR own!~'^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'genesis_owner';END IF;
  IF op='health' THEN RETURN jsonb_build_object('status',CASE WHEN c.stopped THEN 'stopped' WHEN NOT c.enabled OR NOT c.source_enabled OR c.source_expires IS NULL OR c.source_expires<=t THEN 'inactive' WHEN c.backoff_until>t OR c.credits>=80000 OR coalesce((SELECT credits FROM scout_genesis.days WHERE day=(t AT TIME ZONE 'UTC')::date),0)>=c.daily_limit THEN 'blocked' WHEN c.last_tick IS NULL OR c.last_tick<t-interval '10 seconds' THEN 'delayed' ELSE 'healthy' END,
   'at',t,'lastTick',c.last_tick,'lastSource',c.last_source,'reservedCalls',c.credits,'dailyLimit',c.daily_limit,'reservedToday',coalesce((SELECT credits FROM scout_genesis.days WHERE day=(t AT TIME ZONE 'UTC')::date),0),'backoffUntil',c.backoff_until,
   'nextDue',(SELECT min(q.due) FROM scout_genesis.jobs q JOIN scout_genesis.checks a ON a.id=q.check_id WHERE a.owner=own AND q.state='pending'),
   'overdue',(SELECT count(*) FROM scout_genesis.jobs q JOIN scout_genesis.checks a ON a.id=q.check_id WHERE a.owner=own AND q.state='pending' AND q.deadline<t),
   'missing',(SELECT count(*) FROM scout_genesis.jobs q JOIN scout_genesis.checks a ON a.id=q.check_id WHERE a.owner=own AND q.state IN('missing','failed')),
   'uncertain',(SELECT count(*) FROM scout_genesis.jobs q JOIN scout_genesis.checks a ON a.id=q.check_id WHERE a.owner=own AND q.state='uncertain'));END IF;
  IF op='index' THEN
   SELECT coalesce(jsonb_agg(v ORDER BY v->>'accepted_at'),'[]'::jsonb) INTO result FROM (
    SELECT to_jsonb(a)||jsonb_build_object('purged',EXISTS(SELECT 1 FROM scout_genesis.tombstones z WHERE z.check_id=a.id),
     'sealed',(SELECT p.sealed FROM scout_genesis.payloads p WHERE p.check_id=a.id AND p.kind='input'),
     'states',(SELECT coalesce(jsonb_object_agg(s.state,s.n),'{}') FROM (SELECT q.state,count(*) n FROM scout_genesis.jobs q WHERE q.check_id=a.id GROUP BY q.state) s)) v
    FROM scout_genesis.checks a WHERE a.owner=own ORDER BY a.accepted_at DESC,a.id DESC LIMIT 500) rows;
   RETURN jsonb_build_object('status','available','at',t,'rows',result,'total',(SELECT count(*) FROM scout_genesis.checks WHERE owner=own));
  END IF;
  SELECT coalesce(jsonb_agg(v ORDER BY v->>'accepted_at'),'[]'::jsonb) INTO result FROM (
   SELECT to_jsonb(a)||jsonb_build_object('purged',EXISTS(SELECT 1 FROM scout_genesis.tombstones z WHERE z.check_id=a.id),
   'payloads',(SELECT coalesce(jsonb_agg(to_jsonb(p)),'[]') FROM scout_genesis.payloads p WHERE p.check_id=a.id),
   'episodes',(SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.episode),'[]') FROM scout_genesis.episodes e WHERE e.check_id=a.id),
   'jobs',(SELECT coalesce(jsonb_agg(to_jsonb(q) ORDER BY q.due),'[]') FROM scout_genesis.jobs q WHERE q.check_id=a.id)) v
   FROM scout_genesis.checks a WHERE a.owner=own AND (x->>'id' IS NULL OR a.id=(x->>'id')::uuid) ORDER BY a.accepted_at DESC,a.id DESC LIMIT CASE WHEN x->>'limited'='true' THEN 10 ELSE 500 END) rows;
  RETURN jsonb_build_object('status','available','at',t,'rows',result,'total',(SELECT count(*) FROM scout_genesis.checks WHERE owner=own));
 END IF;
 IF op='purge' THEN
  INSERT INTO scout_genesis.tombstones(check_id) SELECT id FROM scout_genesis.checks WHERE accepted_at<t-interval '7 days' ON CONFLICT DO NOTHING;
  DELETE FROM scout_genesis.payloads WHERE check_id IN(SELECT check_id FROM scout_genesis.tombstones);RETURN jsonb_build_object('status','purged');
 END IF;
 IF NOT c.enabled THEN RETURN jsonb_build_object('status','inactive');END IF;
 IF op='enqueue' THEN
  own:=x->>'owner';IF own IS NULL OR own!~'^[a-f0-9]{64}$' OR x->>'mintTag' IS NULL OR x->>'mintTag'!~'^[a-f0-9]{64}$' OR x->>'sealed' IS NULL OR length(x->>'sealed') NOT BETWEEN 38 AND 65000 THEN RAISE EXCEPTION 'genesis_input';END IF;
  SELECT * INTO r FROM scout_genesis.checks WHERE owner=own AND request_id=(x->>'requestId')::uuid;
  IF FOUND THEN IF r.mint_tag<>x->>'mintTag' THEN RETURN jsonb_build_object('status','conflict');END IF;RETURN jsonb_build_object('status','accepted','id',r.id,'at',r.accepted_at,'primary',r.primary_sample,'duplicate',true);END IF;
  IF (SELECT count(*) FROM scout_genesis.checks WHERE owner=own AND accepted_at>t-interval '1 day')>=100 OR (SELECT count(*) FROM scout_genesis.checks)>=10000 THEN RETURN jsonb_build_object('status','capacity');END IF;
  is_first:=NOT EXISTS(SELECT 1 FROM scout_genesis.identities WHERE owner=own AND mint_tag=x->>'mintTag');
  INSERT INTO scout_genesis.checks VALUES((x->>'id')::uuid,own,(x->>'requestId')::uuid,x->>'mintTag',t,is_first) RETURNING * INTO r;
  IF is_first THEN INSERT INTO scout_genesis.identities VALUES(own,x->>'mintTag',r.id);END IF;
  INSERT INTO scout_genesis.payloads(check_id,kind,sealed) VALUES(r.id,'input',x->>'sealed');
  INSERT INTO scout_genesis.episodes VALUES(r.id,0,t,'e0/initial');
  INSERT INTO scout_genesis.jobs(check_id,kind,due,deadline) VALUES(r.id,'e0/initial',t+interval '5 seconds',t+interval '10 seconds');
  PERFORM scout_genesis.schedule(r.id,0,t);
  IF c.stopped THEN UPDATE scout_genesis.jobs SET state='failed',reason='stopped' WHERE check_id=r.id;END IF;
  INSERT INTO scout_genesis.events(kind) VALUES('accepted');RETURN jsonb_build_object('status','accepted','id',r.id,'at',t,'primary',is_first,'duplicate',false);
 END IF;
 IF c.stopped THEN RETURN jsonb_build_object('status','stopped');END IF;
 IF op='notify' THEN
  SELECT * INTO r FROM scout_genesis.checks WHERE id=(x->>'id')::uuid;
  IF NOT FOUND OR r.accepted_at<t-interval '24 hours' OR EXISTS(SELECT 1 FROM scout_genesis.episodes WHERE check_id=r.id AND episode=1) THEN RETURN jsonb_build_object('status','ignored');END IF;
  INSERT INTO scout_genesis.jobs(check_id,kind,due,deadline) VALUES(r.id,'e0/event',t,t+interval '10 seconds') ON CONFLICT DO NOTHING;
  RETURN jsonb_build_object('status','queued');
 END IF;
 IF op='claim' THEN
  IF x->>'attempt' IS NULL THEN RAISE EXCEPTION 'genesis_attempt';END IF;
  UPDATE scout_genesis.jobs SET state='missing',reason='window_elapsed' WHERE state='pending' AND deadline<t;
  IF EXISTS(SELECT 1 FROM scout_genesis.jobs WHERE state='leased' AND lease_until<=t) THEN
   UPDATE scout_genesis.jobs SET state='uncertain',reason='lost_acknowledgement' WHERE state='leased' AND lease_until<=t;
   UPDATE scout_genesis.control SET stopped=true WHERE id;INSERT INTO scout_genesis.events(kind) VALUES('uncertain_stop');RETURN jsonb_build_object('status','stopped');END IF;
  UPDATE scout_genesis.control SET last_tick=t WHERE id;
  IF NOT c.source_enabled OR c.source_expires IS NULL OR c.source_expires<=t THEN RETURN jsonb_build_object('status','inactive');END IF;
  IF c.backoff_until>t THEN RETURN jsonb_build_object('status','rate_limited');END IF;
  IF (SELECT count(*) FROM scout_genesis.jobs WHERE state='leased')>=4 THEN RETURN jsonb_build_object('status','busy');END IF;
  SELECT * INTO j FROM scout_genesis.jobs q WHERE q.state='pending' AND q.due<=t AND q.deadline>=t+interval '1 second' AND NOT EXISTS(SELECT 1 FROM scout_genesis.jobs a WHERE a.check_id=q.check_id AND a.state='leased') ORDER BY deadline,id LIMIT 1 FOR UPDATE;
  IF j.id IS NULL THEN RETURN jsonb_build_object('status','idle');END IF;
  d:=(t AT TIME ZONE 'UTC')::date;INSERT INTO scout_genesis.days VALUES(d,0) ON CONFLICT DO NOTHING;
  IF (SELECT credits FROM scout_genesis.days WHERE day=d)+8>c.daily_limit OR c.credits+8>80000 THEN RETURN jsonb_build_object('status','budget');END IF;
  UPDATE scout_genesis.days SET credits=credits+8 WHERE day=d;UPDATE scout_genesis.control SET credits=credits+8,fence=fence+1 WHERE id RETURNING * INTO c;
  UPDATE scout_genesis.jobs SET state='leased',attempt=(x->>'attempt')::uuid,fence=c.fence,lease_until=least(t+interval '8 seconds',deadline,c.source_expires) WHERE id=j.id RETURNING * INTO j;
  SELECT * INTO r FROM scout_genesis.checks WHERE id=j.check_id;INSERT INTO scout_genesis.events(kind) VALUES('claim');
  RETURN jsonb_build_object('status','claimed','job',to_jsonb(j),'owner',r.owner,'check',to_jsonb(r),'at',t,'payloads',(SELECT coalesce(jsonb_agg(to_jsonb(p)),'[]') FROM scout_genesis.payloads p WHERE p.check_id=r.id));
 END IF;
 SELECT * INTO j FROM scout_genesis.jobs WHERE id=(x->>'job')::bigint FOR UPDATE;
 IF NOT FOUND OR j.state<>'leased' OR j.attempt IS DISTINCT FROM (x->>'attempt')::uuid OR j.fence IS DISTINCT FROM (x->>'fence')::bigint OR j.lease_until<=t THEN RETURN jsonb_build_object('status','fenced');END IF;
 IF op='ticket' THEN
  IF NOT c.source_enabled OR c.source_expires IS NULL OR c.source_expires<=t OR j.lease_until<=t+interval '800 milliseconds' OR j.issued>=8 THEN RETURN jsonb_build_object('status','fenced');END IF;
  IF c.last_ticket>t-interval '250 milliseconds' THEN RETURN jsonb_build_object('status','rate_limited');END IF;
  UPDATE scout_genesis.jobs SET issued=issued+1 WHERE id=j.id;UPDATE scout_genesis.control SET last_ticket=t WHERE id;
  RETURN jsonb_build_object('status','ticket','expires',j.lease_until);
 END IF;
 IF op='fail' THEN
  UPDATE scout_genesis.jobs SET state='failed',reason=CASE WHEN x->>'reason' IN('invalid_evidence','rate_limited','timeout','unavailable') THEN x->>'reason' ELSE 'unavailable' END WHERE id=j.id;
  IF x->>'reason'='rate_limited' THEN UPDATE scout_genesis.control SET backoff_until=t+greatest(60,least(86400,coalesce((x->>'retryAfterSeconds')::integer,60)))*interval '1 second' WHERE id;END IF;
  INSERT INTO scout_genesis.events(kind) VALUES('source_failure');RETURN jsonb_build_object('status','failed');
 END IF;
 IF op<>'finish' OR x->>'sealed' IS NULL OR length(x->>'sealed') NOT BETWEEN 38 AND 65000 THEN RAISE EXCEPTION 'genesis_finish';END IF;
 captured:=to_timestamp((x->>'receivedAt')::double precision/1000);
 IF captured IS NULL OR captured<j.due OR captured>j.deadline OR captured>t OR captured<t-interval '3 seconds' THEN RAISE EXCEPTION 'genesis_clock';END IF;
 INSERT INTO scout_genesis.payloads(check_id,kind,sealed) VALUES(j.check_id,j.kind,x->>'sealed');
 UPDATE scout_genesis.jobs SET state='done' WHERE id=j.id;UPDATE scout_genesis.control SET last_tick=t,last_source=captured WHERE id;
 IF (x->>'graduation')::boolean IS TRUE AND NOT EXISTS(SELECT 1 FROM scout_genesis.episodes WHERE check_id=j.check_id AND episode=1) THEN
  INSERT INTO scout_genesis.episodes VALUES(j.check_id,1,captured,j.kind);PERFORM scout_genesis.schedule(j.check_id,1,captured);
 END IF;
 RETURN jsonb_build_object('status','committed','at',t);
END
$fn$;
REVOKE ALL ON ALL TABLES IN SCHEMA scout_genesis FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA scout_genesis FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA scout_genesis FROM PUBLIC;
GRANT USAGE ON SCHEMA scout_genesis TO scout_genesis_ingest,scout_genesis_worker,scout_genesis_reader,scout_genesis_stopper;
GRANT EXECUTE ON FUNCTION scout_genesis.step(text,jsonb) TO scout_genesis_ingest,scout_genesis_worker,scout_genesis_reader,scout_genesis_stopper;
RESET ROLE;
DO $install$ BEGIN EXECUTE format('REVOKE CREATE ON DATABASE %I FROM scout_genesis_owner',current_database());END $install$;
COMMIT;

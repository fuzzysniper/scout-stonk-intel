-- UNAPPLIED. PostgreSQL18; separate database scout_radar ONLY. No existing schemas touched.
-- Installer requires CREATEROLE and ownership/CREATE on THIS database, not superuser.
BEGIN;
DO $guard$ BEGIN
 IF current_database()<>'scout_radar' OR current_setting('server_version_num')::int/10000<>18 THEN RAISE EXCEPTION 'wrong isolated database/version'; END IF;
 IF EXISTS(SELECT 1 FROM pg_namespace WHERE nspname='scout_radar_v2') THEN RAISE EXCEPTION 'already installed: no reinstall/reset'; END IF;
END $guard$;
CREATE ROLE scout_radar_owner NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE scout_radar_writer NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE scout_radar_reader NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE scout_radar_stopper NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
GRANT scout_radar_owner TO CURRENT_USER WITH SET TRUE, INHERIT FALSE;
GRANT CREATE ON DATABASE scout_radar TO scout_radar_owner;
REVOKE ALL ON DATABASE scout_radar FROM PUBLIC;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT CONNECT ON DATABASE scout_radar TO scout_radar_writer,scout_radar_reader,scout_radar_stopper;
SET LOCAL ROLE scout_radar_owner;
CREATE SCHEMA scout_radar_v2 AUTHORIZATION scout_radar_owner;
REVOKE ALL ON SCHEMA scout_radar_v2 FROM PUBLIC;
CREATE TABLE scout_radar_v2.control(id boolean PRIMARY KEY DEFAULT true CHECK(id),enabled boolean NOT NULL DEFAULT false,stopped boolean NOT NULL DEFAULT false,
 binding text,policy jsonb,approved_deployment text,approved_origin text,last_clock bigint NOT NULL DEFAULT 0,fence bigint NOT NULL DEFAULT 0,lease_until bigint NOT NULL DEFAULT 0,worker text,
 spent bigint NOT NULL DEFAULT 0,enrolled bigint NOT NULL DEFAULT 0,last_tick bigint,last_success bigint,missed_runs bigint NOT NULL DEFAULT 0,purged bigint NOT NULL DEFAULT 0);
INSERT INTO scout_radar_v2.control(id) VALUES(true);
CREATE TABLE scout_radar_v2.runs(slot bigint PRIMARY KEY,fence bigint NOT NULL,started bigint NOT NULL,finished bigint,status text NOT NULL,scan_ok boolean NOT NULL DEFAULT false,summary jsonb NOT NULL DEFAULT '{}');
CREATE TABLE scout_radar_v2.requests(id text PRIMARY KEY,slot bigint REFERENCES scout_radar_v2.runs(slot),provider text NOT NULL,at bigint NOT NULL,receipt jsonb);
CREATE INDEX request_day ON scout_radar_v2.requests(at,provider);
CREATE TABLE scout_radar_v2.provider_state(provider text PRIMARY KEY,until_at bigint NOT NULL DEFAULT 0,failures int NOT NULL DEFAULT 0);
INSERT INTO scout_radar_v2.provider_state(provider) VALUES('jupiter'),('dexscreener'),('gecko');
CREATE TABLE scout_radar_v2.scans(id text PRIMARY KEY,slot bigint NOT NULL,version text NOT NULL,at bigint NOT NULL,payload jsonb NOT NULL,sha text NOT NULL,UNIQUE(slot,version));
CREATE TABLE scout_radar_v2.entries(id text PRIMARY KEY,scan text REFERENCES scout_radar_v2.scans(id),version text NOT NULL,role text NOT NULL CHECK(role IN ('signal','control','near','eligible')),
 mint text NOT NULL,pair text NOT NULL,at bigint NOT NULL,parent text REFERENCES scout_radar_v2.entries(id),payload jsonb NOT NULL);
CREATE INDEX entries_recent ON scout_radar_v2.entries(version,role,mint,at);
CREATE TABLE scout_radar_v2.tasks(entry text REFERENCES scout_radar_v2.entries(id),h text NOT NULL,due bigint NOT NULL,PRIMARY KEY(entry,h));
CREATE INDEX tasks_due ON scout_radar_v2.tasks(due);
CREATE TABLE scout_radar_v2.outcomes(entry text,h text,seen bigint,state text NOT NULL CHECK(state IN('observed','missing')),reason text,payload jsonb,
 PRIMARY KEY(entry,h),FOREIGN KEY(entry,h) REFERENCES scout_radar_v2.tasks(entry,h));
CREATE TABLE scout_radar_v2.gaps(at bigint NOT NULL,kind text NOT NULL,payload jsonb NOT NULL);
-- Event rows cannot be replaced, even by an UPDATE in a definer operation.
CREATE FUNCTION scout_radar_v2.immutable() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
BEGIN RAISE EXCEPTION 'immutable observation'; END $fn$;
CREATE TRIGGER no_scan_update BEFORE UPDATE ON scout_radar_v2.scans FOR EACH ROW EXECUTE FUNCTION scout_radar_v2.immutable();
CREATE TRIGGER no_entry_update BEFORE UPDATE ON scout_radar_v2.entries FOR EACH ROW EXECUTE FUNCTION scout_radar_v2.immutable();
CREATE TRIGGER no_outcome_update BEFORE UPDATE ON scout_radar_v2.outcomes FOR EACH ROW EXECUTE FUNCTION scout_radar_v2.immutable();
CREATE FUNCTION scout_radar_v2.stop() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 PERFORM set_config('synchronous_commit','on',true);
 UPDATE scout_radar_v2.control SET stopped=true,enabled=false;
 INSERT INTO scout_radar_v2.gaps VALUES((extract(epoch FROM clock_timestamp())*1000)::bigint,'stop','{}');
 RETURN jsonb_build_object('status','stopped','activate',false);
END $fn$;
CREATE FUNCTION scout_radar_v2.step(op text,binding_arg text,p jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE c scout_radar_v2.control; n bigint; s bigint; d bigint; k text; v jsonb; e jsonb; q jsonb; task_row record; found_q jsonb; attempt_count int; prior record; enrolled_count int:=0; suppressed int:=0;
BEGIN
 PERFORM set_config('synchronous_commit','on',true);
 SELECT * INTO c FROM scout_radar_v2.control WHERE id FOR UPDATE;
 n:=(extract(epoch FROM clock_timestamp())*1000)::bigint;
 IF n<c.last_clock THEN UPDATE scout_radar_v2.control SET stopped=true,enabled=false;RETURN jsonb_build_object('status','stopped','activate',false); END IF;
 UPDATE scout_radar_v2.control SET last_clock=n;
 IF c.stopped OR NOT c.enabled OR c.binding IS DISTINCT FROM binding_arg OR c.policy IS NULL OR n<(c.policy->>'startsAt')::bigint OR n>=(c.policy->>'endsAt')::bigint THEN RETURN jsonb_build_object('status','inactive','activate',false); END IF;
 IF c.approved_deployment IS DISTINCT FROM p->>'deployment' OR c.approved_origin IS DISTINCT FROM p->>'origin' THEN RETURN jsonb_build_object('status','identity_denied'); END IF;
 IF octet_length(p::text)>1048576 THEN RAISE EXCEPTION 'payload bound'; END IF;
 s:=(p->>'slot')::bigint;
 IF op='claim' THEN
  IF s IS NULL OR s<>n/60000*60000 OR coalesce(length(p->>'worker'),0)<>36 THEN RAISE EXCEPTION 'invalid slot'; END IF;
  IF EXISTS(SELECT 1 FROM scout_radar_v2.runs WHERE slot=s) THEN RETURN jsonb_build_object('status','duplicate'); END IF;
  IF c.lease_until>n THEN RETURN jsonb_build_object('status','busy'); END IF;
  UPDATE scout_radar_v2.runs SET status='uncertain',finished=n WHERE status='running';
  UPDATE scout_radar_v2.control SET fence=fence+1,lease_until=n+55000,worker=p->>'worker',last_tick=s,
   missed_runs=missed_runs+CASE WHEN last_tick IS NULL THEN 0 ELSE greatest(0,(s-last_tick)/60000-1) END;
  INSERT INTO scout_radar_v2.runs VALUES(s,c.fence+1,n,NULL,'running',false,'{}');
  -- Expiration is permanent. No favorable historical replacement after an outage.
  INSERT INTO scout_radar_v2.outcomes SELECT t.entry,t.h,NULL,'missing','window_missed',NULL FROM scout_radar_v2.tasks t
   LEFT JOIN scout_radar_v2.outcomes o USING(entry,h) WHERE o.entry IS NULL AND t.due+180000<n ON CONFLICT DO NOTHING;
  RETURN jsonb_build_object('status','claimed','fence',c.fence+1,'slot',s,'now',n,'leaseUntil',n+55000,'policy',c.policy);
 END IF;
 IF s IS NULL OR p->>'fence' IS NULL OR c.worker IS DISTINCT FROM p->>'worker' OR c.fence<>(p->>'fence')::bigint OR c.lease_until<=n OR NOT EXISTS(SELECT 1 FROM scout_radar_v2.runs WHERE slot=s AND status='running' AND fence=c.fence) THEN RETURN jsonb_build_object('status','fenced'); END IF;
 IF op='reserve' THEN
  k:=p->>'id';
  IF k IS NULL OR k !~ '^[a-f0-9]{64}$' OR p->>'provider' IS NULL OR p->>'provider' NOT IN ('jupiter','dexscreener','gecko') THEN RAISE EXCEPTION 'invalid request'; END IF;
  IF EXISTS(SELECT 1 FROM scout_radar_v2.requests WHERE id=k) THEN RETURN jsonb_build_object('status','uncertain_duplicate'); END IF;
  IF (SELECT until_at>n FROM scout_radar_v2.provider_state WHERE provider=p->>'provider') THEN RETURN jsonb_build_object('status','backoff'); END IF;
  d:=n/86400000*86400000;
  IF c.spent>=(c.policy->>'totalRequests')::bigint OR (SELECT count(*) FROM scout_radar_v2.requests WHERE at>=d)>=(c.policy->>'dailyRequests')::bigint OR (SELECT count(*) FROM scout_radar_v2.requests WHERE slot=s)>=60 THEN RETURN jsonb_build_object('status','budget'); END IF;
  -- Static per-provider rolling-minute ceilings, independent of number of instances.
  IF (SELECT count(*) FROM scout_radar_v2.requests WHERE provider=p->>'provider' AND at>n-60000)>=(CASE WHEN p->>'provider'='gecko' THEN 5 WHEN p->>'provider'='jupiter' THEN 20 ELSE 60 END) THEN RETURN jsonb_build_object('status','rate'); END IF;
  INSERT INTO scout_radar_v2.requests VALUES(k,s,p->>'provider',n,NULL);
  UPDATE scout_radar_v2.control SET spent=spent+1;
  RETURN jsonb_build_object('status','reserved','id',k,'now',n);
 ELSIF op='receipt' THEN
  IF NOT EXISTS(SELECT 1 FROM scout_radar_v2.requests WHERE id=p->>'id' AND slot=s AND receipt IS NULL) THEN RETURN jsonb_build_object('status','receipt_conflict'); END IF;
  v:=p->'receipt';
  IF v IS NULL OR v->>'state' IS NULL OR v->>'state' NOT IN ('received','failed') OR octet_length(v::text)>2048 THEN RAISE EXCEPTION 'invalid receipt'; END IF;
  UPDATE scout_radar_v2.requests SET receipt=v WHERE id=p->>'id';
  SELECT * INTO prior FROM scout_radar_v2.requests WHERE id=p->>'id';
  IF v->>'state'='failed' THEN
   UPDATE scout_radar_v2.provider_state SET failures=least(failures+1,10),until_at=greatest(until_at,n+CASE
    WHEN v->>'reason'='denied' THEN 604800000 WHEN v->>'reason'='rate_limited' THEN greatest(60000,least(604800000,coalesce((v->>'retryAfterMs')::bigint,900000)))
    ELSE least(900000,15000*(2^least(failures,6))::bigint) END) WHERE provider=prior.provider;
  ELSE UPDATE scout_radar_v2.provider_state SET failures=0 WHERE provider=prior.provider; END IF;
  RETURN jsonb_build_object('status','recorded');
 ELSIF op='scan' THEN
  v:=p->'scan';k:=v->>'id';
  IF v IS NULL OR k IS NULL OR k !~ '^[a-f0-9]{64}$' OR v->>'version' IS NULL OR v->>'at' IS NULL OR jsonb_typeof(v->'entries') IS DISTINCT FROM 'array' OR jsonb_typeof(v->'rows') IS DISTINCT FROM 'array' OR v->>'version' NOT IN ('radar-pilot-1','radar-discovery-2') OR (v->>'at')::bigint>n OR (v->>'at')::bigint<s OR jsonb_array_length(v->'entries')>560 OR jsonb_array_length(v->'rows')>280 THEN RAISE EXCEPTION 'invalid scan'; END IF;
  IF EXISTS(SELECT 1 FROM scout_radar_v2.scans WHERE id=k) THEN
   IF NOT EXISTS(SELECT 1 FROM scout_radar_v2.scans WHERE id=k AND sha=p->>'sha') THEN RAISE EXCEPTION 'conflicting scan'; END IF;
   RETURN jsonb_build_object('status','duplicate');
  END IF;
  INSERT INTO scout_radar_v2.scans VALUES(k,s,v->>'version',(v->>'at')::bigint,v,p->>'sha');
  FOR e IN SELECT value FROM jsonb_array_elements(v->'entries') LOOP
   IF e->>'id' IS NULL OR e->>'id' !~ '^[a-f0-9]{64}$' OR e->>'role' IS NULL OR e->>'mint' IS NULL OR e->>'pair' IS NULL OR e->>'at' IS NULL OR e->>'role' NOT IN ('signal','control','near','eligible') OR e->>'mint' !~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$' OR e->>'pair' !~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$' OR (e->>'at')::bigint>n OR (e->>'at')::bigint<s OR (e->>'role'='control') IS DISTINCT FROM (e->>'parent' IS NOT NULL) OR e->'row'->>'mint' IS DISTINCT FROM e->>'mint' OR e->'row'->>'pair' IS DISTINCT FROM e->>'pair' OR e->'row'->>'version' IS DISTINCT FROM v->>'version' OR e->'row'->>'observedAt' IS DISTINCT FROM e->>'at' OR jsonb_typeof(e->'row'->'priceUsd') IS DISTINCT FROM 'number' OR (e->'row'->>'priceUsd')::numeric<=0 THEN RAISE EXCEPTION 'invalid entry'; END IF;
   IF c.enrolled+enrolled_count>=5000 OR (SELECT count(*) FROM scout_radar_v2.entries WHERE at>=n/86400000*86400000)>=300 OR EXISTS(SELECT 1 FROM scout_radar_v2.entries WHERE version=v->>'version' AND role=e->>'role' AND mint=e->>'mint' AND at>(e->>'at')::bigint-86400000) OR e->>'parent' IS NOT NULL AND NOT EXISTS(SELECT 1 FROM scout_radar_v2.entries WHERE id=e->>'parent' AND scan=k AND version=v->>'version' AND role='signal') THEN suppressed:=suppressed+1;CONTINUE; END IF;
   INSERT INTO scout_radar_v2.entries VALUES(e->>'id',k,v->>'version',e->>'role',e->>'mint',e->>'pair',(e->>'at')::bigint,e->>'parent',e->'row');
   INSERT INTO scout_radar_v2.tasks SELECT e->>'id',h,nm*60000+(e->>'at')::bigint FROM (VALUES('5m',5),('15m',15),('30m',30),('1h',60),('3h',180),('6h',360),('12h',720),('24h',1440),('48h',2880)) AS horizons(h,nm);
   enrolled_count:=enrolled_count+1;
  END LOOP;
  UPDATE scout_radar_v2.control SET enrolled=enrolled+enrolled_count;
  INSERT INTO scout_radar_v2.gaps VALUES(n,'enrollment',jsonb_build_object('scan',k,'enrolled',enrolled_count,'suppressedOrBudget',suppressed));
  RETURN jsonb_build_object('status','recorded','enrolled',enrolled_count,'suppressed',suppressed);
 ELSIF op='observe' THEN
  IF jsonb_typeof(p->'quotes') IS DISTINCT FROM 'array' OR jsonb_array_length(p->'quotes')>200 THEN RAISE EXCEPTION 'quote bound'; END IF;
  FOR task_row IN SELECT pending.*,enr.mint,enr.pair FROM scout_radar_v2.tasks pending JOIN scout_radar_v2.entries enr ON enr.id=pending.entry LEFT JOIN scout_radar_v2.outcomes scored USING(entry,h) WHERE scored.entry IS NULL AND pending.due<=n ORDER BY pending.due,pending.entry LIMIT 45000 LOOP
   SELECT value INTO found_q FROM jsonb_array_elements(p->'quotes') WHERE value->>'mint'=task_row.mint AND value->>'pair'=task_row.pair AND (value->>'observedAt')::bigint>=task_row.due AND (value->>'observedAt')::bigint<=least(n,task_row.due+180000) AND (value->>'priceUsd')::numeric>0 ORDER BY (value->>'observedAt')::bigint LIMIT 1;
   IF found_q IS NOT NULL THEN INSERT INTO scout_radar_v2.outcomes VALUES(task_row.entry,task_row.h,(found_q->>'observedAt')::bigint,'observed',NULL,found_q);
   ELSIF n>task_row.due+180000 THEN INSERT INTO scout_radar_v2.outcomes VALUES(task_row.entry,task_row.h,NULL,'missing','window_missed',NULL); END IF;
  END LOOP;
  INSERT INTO scout_radar_v2.gaps VALUES(n,'follow',p->'coverage');
  RETURN jsonb_build_object('status','recorded');
 ELSIF op='finish' THEN
  UPDATE scout_radar_v2.runs SET status='finished',finished=n,scan_ok=coalesce((p->>'scanOk')::boolean,false),summary=p->'summary' WHERE slot=s;
  UPDATE scout_radar_v2.control SET lease_until=0,last_success=CASE WHEN (p->>'scanOk')::boolean THEN n ELSE last_success END;
  RETURN jsonb_build_object('status','finished');
 ELSE RAISE EXCEPTION 'operation denied'; END IF;
END $fn$;
CREATE FUNCTION scout_radar_v2.read_view() RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT jsonb_build_object('control',to_jsonb(c)-'worker'-'policy'-'approved_origin'-'approved_deployment','policy',CASE WHEN c.policy IS NULL THEN NULL ELSE jsonb_build_object('scanSeconds',c.policy->'scanSeconds','startsAt',c.policy->'startsAt','endsAt',c.policy->'endsAt') END,
 'runs',coalesce((SELECT jsonb_agg(x) FROM (SELECT * FROM scout_radar_v2.runs ORDER BY slot DESC LIMIT 180) x),'[]'),
 'entries',coalesce((SELECT jsonb_agg(x) FROM scout_radar_v2.entries x),'[]'),'outcomes',coalesce((SELECT jsonb_agg(x) FROM scout_radar_v2.outcomes x),'[]'),
 'requests',jsonb_build_object('uncertain',(SELECT count(*) FROM scout_radar_v2.requests WHERE receipt IS NULL),'failed',(SELECT count(*) FROM scout_radar_v2.requests WHERE receipt->>'state'='failed')),
 'coverage',coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'version',version,'at',at,'coverage',payload->'coverage')) FROM scout_radar_v2.scans),'[]'),
 'gaps',coalesce((SELECT jsonb_agg(x) FROM (SELECT * FROM scout_radar_v2.gaps ORDER BY at DESC LIMIT 1000) x),'[]')) FROM scout_radar_v2.control c
$fn$;
-- Bounded maintenance is deliberately owner-only, never the reader/worker. Purge only after 90 days;
-- retain control, spent/enrolled counters, STOP, all uncertain requests and latest fence forever.
CREATE FUNCTION scout_radar_v2.purge() RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE n bigint:=(extract(epoch FROM clock_timestamp())*1000)::bigint; k bigint;
BEGIN
 DELETE FROM scout_radar_v2.outcomes WHERE entry IN(SELECT id FROM scout_radar_v2.entries WHERE at<n-90*86400000::bigint);
 DELETE FROM scout_radar_v2.tasks WHERE entry IN(SELECT id FROM scout_radar_v2.entries WHERE at<n-90*86400000::bigint);
 -- All old same-scan parents/controls deleted together; no cross-scan parent links.
 DELETE FROM scout_radar_v2.entries WHERE at<n-90*86400000::bigint;GET DIAGNOSTICS k=ROW_COUNT;
 DELETE FROM scout_radar_v2.scans WHERE at<n-90*86400000::bigint AND id NOT IN(SELECT scan FROM scout_radar_v2.entries);
 DELETE FROM scout_radar_v2.requests WHERE at<n-90*86400000::bigint AND receipt IS NOT NULL;
 DELETE FROM scout_radar_v2.runs WHERE started<n-90*86400000::bigint AND status<>'uncertain' AND slot NOT IN(SELECT slot FROM scout_radar_v2.requests);
 DELETE FROM scout_radar_v2.gaps WHERE at<n-90*86400000::bigint AND kind<>'stop';
 UPDATE scout_radar_v2.control SET purged=purged+k;RETURN k;
END $fn$;
REVOKE ALL ON ALL TABLES IN SCHEMA scout_radar_v2 FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA scout_radar_v2 FROM PUBLIC;
GRANT USAGE ON SCHEMA scout_radar_v2 TO scout_radar_writer,scout_radar_reader,scout_radar_stopper;
GRANT EXECUTE ON FUNCTION scout_radar_v2.step(text,text,jsonb),scout_radar_v2.read_view() TO scout_radar_writer;
GRANT EXECUTE ON FUNCTION scout_radar_v2.read_view() TO scout_radar_reader;
GRANT EXECUTE ON FUNCTION scout_radar_v2.stop() TO scout_radar_stopper;
RESET ROLE;
REVOKE CREATE ON DATABASE scout_radar FROM scout_radar_owner;
COMMIT;

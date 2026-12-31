-- UNAPPLIED public-only projection cache. Never grant these roles to private check processes.
BEGIN;
SET LOCAL createrole_self_grant = 'set';
CREATE ROLE scout_discovery_owner NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE scout_discovery_writer NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE scout_discovery_reader NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
DO $install$ BEGIN
 EXECUTE format('GRANT CREATE ON DATABASE %I TO scout_discovery_owner',current_database());
END $install$;
CREATE SCHEMA scout_discovery AUTHORIZATION scout_discovery_owner;
SET LOCAL ROLE scout_discovery_owner;
ALTER DEFAULT PRIVILEGES IN SCHEMA scout_discovery REVOKE ALL ON FUNCTIONS FROM PUBLIC;
CREATE TABLE scout_discovery.snapshots(at bigint PRIMARY KEY,body text NOT NULL);
CREATE FUNCTION scout_discovery.publish(document text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE x jsonb; t bigint:=(extract(epoch FROM clock_timestamp())*1000)::bigint; v jsonb;
BEGIN
 IF document IS NULL OR octet_length(document)>2000000 THEN RAISE EXCEPTION 'public_report_invalid';END IF;
 x:=document::jsonb;
 IF x->>'version' IS DISTINCT FROM 'new-pairs/1' OR x->>'mode' IS DISTINCT FROM 'public-research' OR x->>'asOf' IS NULL OR (x->>'asOf')::bigint>t OR (x->>'asOf')::bigint<t-60000 OR octet_length(x::text)>2000000 OR jsonb_typeof(x->'rows') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'public_report_invalid';END IF;
 IF jsonb_array_length(x->'rows')>2500 THEN RAISE EXCEPTION 'public_report_bound';END IF;
 FOR v IN SELECT value FROM jsonb_array_elements(x->'rows') LOOP
  IF v->'row'->>'origin' IS DISTINCT FROM 'public-research' OR v->>'ruleVersion' IS DISTINCT FROM 'new-pairs/1' OR v ? 'owner' OR v ? 'ownerSubject' OR v ? 'requestId' OR v ? 'observationId' OR v->'row'->'source'->>'provider'='synthetic' THEN RAISE EXCEPTION 'private_or_synthetic_report';END IF;
 END LOOP;
 IF EXISTS(SELECT 1 FROM scout_discovery.snapshots WHERE at=(x->>'asOf')::bigint AND body<>document) THEN RAISE EXCEPTION 'public_report_conflict';END IF;
 INSERT INTO scout_discovery.snapshots VALUES((x->>'asOf')::bigint,document) ON CONFLICT DO NOTHING;
 IF (SELECT body FROM scout_discovery.snapshots WHERE at=(x->>'asOf')::bigint) IS DISTINCT FROM document THEN RAISE EXCEPTION 'public_report_conflict';END IF;
 DELETE FROM scout_discovery.snapshots WHERE at<t-604800000;
 RETURN true;
END
$fn$;
CREATE FUNCTION scout_discovery.latest() RETURNS json LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
SELECT body::json FROM scout_discovery.snapshots ORDER BY at DESC LIMIT 1
$fn$;
REVOKE ALL ON ALL TABLES IN SCHEMA scout_discovery FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA scout_discovery FROM PUBLIC;
GRANT USAGE ON SCHEMA scout_discovery TO scout_discovery_writer,scout_discovery_reader;
GRANT EXECUTE ON FUNCTION scout_discovery.publish(text) TO scout_discovery_writer;
GRANT EXECUTE ON FUNCTION scout_discovery.latest() TO scout_discovery_reader;
RESET ROLE;
DO $install$ BEGIN
 EXECUTE format('REVOKE CREATE ON DATABASE %I FROM scout_discovery_owner',current_database());
END $install$;
COMMIT;

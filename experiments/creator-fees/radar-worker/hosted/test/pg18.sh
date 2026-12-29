#!/usr/bin/env bash
set -euo pipefail
radar_root=$(pwd)
radar_node=$(dirname "$(command -v node)")
# No inherited secrets/proxies, no external routes; refuse an unisolated substitute.
exec sudo -n unshare --net bash -c 'set -e; ip link set lo up; uid=$1; gid=$2; shift 2; exec setpriv --reuid="$uid" --regid="$gid" --clear-groups "$@"' radar "$(id -u)" "$(id -g)" env -i PATH="$radar_node:/usr/bin:/bin" NODE_ENV=test SCOUT_TEST_PG_BIN="${SCOUT_TEST_PG_BIN:?}" SCOUT_TEST_PG_SHARE="${SCOUT_TEST_PG_SHARE:?}" NODE_OPTIONS="--import=$radar_root/tests/security114/local-only.mjs --import=$radar_root/tests/native-postgres/namespace-only.mjs" node --test experiments/creator-fees/radar-worker/hosted/test/postgres.test.mjs

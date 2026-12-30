#!/usr/bin/env bash
set -eu
umask 077
end=$(date -u -d "$1" +%s)
stop=$(date -u -d 2026-12-30T12:45:00Z +%s)
start=$(date -u -d 2026-12-30T04:10:00Z +%s)
(( end <= stop && $(date +%s) >= start )) || exit 1
mkdir -p observations
cli=experiments/creator-fees/radar-worker/cli.mjs
db=observations/radar.sqlite
trap 'exit 130' TERM INT
for ((i=0;i<275;i++)); do
  t=$(date +%s)
  (( t < end )) || break
  mode=follow
  if (( i % 5 == 0 )); then mode=once; fi
  date -u
  timeout 52s node "$cli" "$mode" --db "$db" --live || echo "Pass failed; see incomplete coverage"
  left=$((end-$(date +%s)))
  delay=$((t+60-$(date +%s)))
  if (( delay > left )); then delay=$left; fi
  if (( delay > 0 )); then sleep "$delay"; fi
done
node "$cli" report --db "$db" > observations/report.json

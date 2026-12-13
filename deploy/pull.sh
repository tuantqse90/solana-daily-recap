#!/usr/bin/env bash
# Brings the server's days and rendered media back to this machine. The server runs the nightly job, so it holds
# the newest days: pull before working on a day locally, so a later deploy never mixes two snapshots of one day.
#   deploy/pull.sh            # from edu-server
#   RECAP_HOST=other deploy/pull.sh
set -euo pipefail
host="${RECAP_HOST:-edu-server}"
dir=/opt/solana-daily-recap
cd "$(dirname "$0")/.."
mkdir -p data out
rsync -az -e 'ssh -o BatchMode=yes -o ConnectTimeout=15' "$host:$dir/data/" data/
rsync -az -e 'ssh -o BatchMode=yes -o ConnectTimeout=15' "$host:$dir/out/" out/
echo "pulled: $(ls data/days | wc -l | tr -d ' ') days, latest $(ls data/days | tail -1)"

#!/bin/sh
# Runs inside the container. /app/data and /app/out are the server's own folders, /site is what Caddy serves.
#   run       take today's snapshot, render its clips, publish     (the nightly timer)
#   site      rebuild the pages from what is already there, publish
#   <other>   any recap command, e.g. "video --all", then publish
set -e
cd /app
node bin/recap.mjs "$@"
# dist/ holds every day, so the copy can also clear what is gone
rsync -a --delete dist/ /site/
chmod -R a+rX /site
echo "published $(date -u +%FT%TZ)"

#!/usr/bin/env bash
# Puts the whole product on a VPS that already runs Docker and a shared Caddy. Run from the repo root:
#   deploy/deploy.sh                                        # edu-server, https://recap.nerfdev.com
#   RECAP_HOST=other RECAP_DOMAIN=x.example.com deploy/deploy.sh
# 1. rsyncs the code to /opt/solana-daily-recap/app, and this machine's days and rendered media next to it
#    (a file that is newer on the server stays: the server's own nightly runs win).
# 2. First time only: writes the server's .env (the CoinGecko key from the local .env, SITE_URL=https://<domain>), mode 600.
# 3. Builds the image and rebuilds the site inside it, into /opt/solana-daily-recap/site.
# 4. Installs the nightly timer (23:30 UTC): snapshot, render, publish.
# 5. First time only: adds the site to the shared Caddyfile (backup, validate, restart; a failed validation changes nothing).
# 6. Checks the site and that the timer is armed.
# The domain needs an A record to the box before Caddy can get a certificate.
set -euo pipefail
host="${RECAP_HOST:-edu-server}"
domain="${RECAP_DOMAIN:-recap.nerfdev.com}"
dir=/opt/solana-daily-recap
cd "$(dirname "$0")/.."
ssh_() { ssh -o BatchMode=yes -o ConnectTimeout=15 "$host" "$@"; }

echo "== code, days and media to $host:$dir"
ssh_ "mkdir -p $dir/app $dir/data $dir/out $dir/site"
rsync -az --delete --exclude .git --exclude node_modules --exclude /dist --exclude /out --exclude /data --exclude /design --exclude .cache \
  --exclude .env --exclude '.env.*' --include .env.example --exclude .DS_Store ./ "$host:$dir/app/"
rsync -az --update --exclude .DS_Store data/ "$host:$dir/data/"
rsync -az --update --exclude .DS_Store --exclude '/*.mp4' out/ "$host:$dir/out/"

if ! ssh_ "test -f $dir/.env"; then
  echo "== first deploy: server .env"
  grep -qE '^COINGECKO_API_KEY=.+' .env || { echo "local .env has no COINGECKO_API_KEY" >&2; exit 1; }
  { grep -E '^COINGECKO_API_KEY=' .env; echo "SITE_URL=https://$domain"; echo "X264_PRESET=faster"; } | ssh_ "umask 077; cat > $dir/.env"
fi

echo "== image (the first build pulls about 2 GB)"
ssh_ "cd $dir/app && docker build -q -f deploy/Dockerfile -t solana-daily-recap:latest . >/dev/null && docker image prune -f --filter label=app=solana-daily-recap >/dev/null"
echo "== site"
ssh_ "docker run --rm --env-file $dir/.env -v $dir/data:/app/data -v $dir/out:/app/out -v $dir/site:/site solana-daily-recap:latest site"

echo "== nightly timer"
ssh_ "cp $dir/app/deploy/recap.service /etc/systemd/system/solana-daily-recap.service && cp $dir/app/deploy/recap.timer /etc/systemd/system/solana-daily-recap.timer && systemctl daemon-reload && systemctl enable --now solana-daily-recap.timer >/dev/null 2>&1 && systemctl list-timers solana-daily-recap.timer --no-pager | sed -n 2p"

echo "== caddy"
block=$(grep -v '^#' deploy/recap.caddy | sed "s/recap.example.com/$domain/")
ssh_ bash -s <<EOS
set -euo pipefail
f=/etc/caddy/Caddyfile
if grep -q '^$domain ' \$f; then echo 'site already in the Caddyfile'; exit 0; fi
cp \$f \$f.bak-recap-\$(date +%Y%m%d%H%M%S)
cp \$f /tmp/Caddyfile.recap
cat >> /tmp/Caddyfile.recap <<'BLOCK'

# Solana Daily Recap: static files in $dir/site
$block
BLOCK
caddy validate --config /tmp/Caddyfile.recap --adapter caddyfile >/dev/null 2>&1
cp /tmp/Caddyfile.recap \$f
systemctl restart caddy
echo 'site added, caddy restarted'
EOS

echo "== check"
code=000
for i in 1 2 3 4 5 6; do
  code=$(curl -s -o /dev/null -m 15 -w '%{http_code}' "https://$domain/" || true)
  [ "$code" = 200 ] && break
  sleep 5
done
echo "$domain $code"
[ "$code" = 200 ]

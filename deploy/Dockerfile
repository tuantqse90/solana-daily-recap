# The daily job in one image: Node, the Chromium that matches playwright-core, and ffmpeg.
# Built on the server by deploy/deploy.sh; the tag must match the playwright-core version in package-lock.json.
FROM mcr.microsoft.com/playwright:v1.66.0-noble
LABEL app=solana-daily-recap
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg rsync && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
ENV CI=1 NODE_ENV=production
ENTRYPOINT ["/app/deploy/job.sh"]
CMD ["run"]

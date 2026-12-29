FROM node:24.24.0-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f

LABEL org.opencontainers.image.title="Open Mermaid aggregate telemetry collector" \
      org.opencontainers.image.description="Optional privacy-minimized first-party template usage collector"

ENV NODE_ENV=production \
    OPEN_MERMAID_TELEMETRY_PORT=8091 \
    OPEN_MERMAID_TELEMETRY_DATABASE_PATH=/data/telemetry.sqlite

WORKDIR /app

# This service uses only built-in Node modules. No package manager is required.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack /opt/yarn-v1.22.22 && \
    rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg && \
    install -d -o root -g root -m 0555 /app/src && \
    install -d -o node -g node -m 0700 /data

COPY --chown=0:0 --chmod=0444 package.json catalog.json ./
COPY --chown=0:0 --chmod=0444 src/server.ts ./src/

USER node
EXPOSE 8091
VOLUME ["/data"]

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:8091/healthz').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"]

ENTRYPOINT []
CMD ["node", "src/server.ts"]

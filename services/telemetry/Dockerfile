# syntax=docker/dockerfile:1.7.0@sha256:dbbd5e059e8a07ff7ea6233b213b36aa516b4c53c645f1817a4dd18b83cbea56

# Remove when the pinned Node base ships the Alpine 3.25 BusyBox fixes.
# Only fetch signed packages for the selected upstream architecture.
FROM scratch AS fixes-amd64
ADD --checksum=sha256:c052b732278c0ddae64ae49c1e1c0c0243a2657402a3dbd2028d6e75f24b1c8b https://dl-cdn.alpinelinux.org/alpine/v3.25/main/x86_64/busybox-1.38.0-r13.apk /busybox-1.38.0-r13.apk
ADD --checksum=sha256:dff14c9e59422138bc9317b8a6eedaf23aae8ed05b82b02a7d3a1dbf12cad7a4 https://dl-cdn.alpinelinux.org/alpine/v3.25/main/x86_64/busybox-binsh-1.38.0-r13.apk /busybox-binsh-1.38.0-r13.apk
ADD --checksum=sha256:5933ae84f4ad0d1e60752ff39a8016e4a649f0e6817f3cb712f82234a7e97b0f https://dl-cdn.alpinelinux.org/alpine/v3.25/main/x86_64/ssl_client-1.38.0-r13.apk /ssl_client-1.38.0-r13.apk

FROM scratch AS fixes-arm64
ADD --checksum=sha256:ddae26ba793cbfcea0a9617e116537aa0d79c297b87cf3a9bdf4c56a89e2ff8e https://dl-cdn.alpinelinux.org/alpine/v3.25/main/aarch64/busybox-1.38.0-r13.apk /busybox-1.38.0-r13.apk
ADD --checksum=sha256:834184c1dce3e3d47b2b3e3ef7fd81159be0da50f5c97ce4e0991bfe000d4e3a https://dl-cdn.alpinelinux.org/alpine/v3.25/main/aarch64/busybox-binsh-1.38.0-r13.apk /busybox-binsh-1.38.0-r13.apk
ADD --checksum=sha256:aa4b0ca60a286aec057f73f7a3d3078bb352ef3892d64c9e7f7236fccd6e7de7 https://dl-cdn.alpinelinux.org/alpine/v3.25/main/aarch64/ssl_client-1.38.0-r13.apk /ssl_client-1.38.0-r13.apk

FROM scratch AS fixes-s390x
ADD --checksum=sha256:0e64469697f17eb308d5f61933d17a46fdf9b8ce42d9c1340ac95b4d51686b7b https://dl-cdn.alpinelinux.org/alpine/v3.25/main/s390x/busybox-1.38.0-r13.apk /busybox-1.38.0-r13.apk
ADD --checksum=sha256:527165d1f29ecc9b3ef3411cd4410bb408cbbd920a2fce41fea98d87d7814182 https://dl-cdn.alpinelinux.org/alpine/v3.25/main/s390x/busybox-binsh-1.38.0-r13.apk /busybox-binsh-1.38.0-r13.apk
ADD --checksum=sha256:6cc753b489e489d158ee5b3d5e2ab6af7e25c7d5b2642b1fa0adb8dac9d71478 https://dl-cdn.alpinelinux.org/alpine/v3.25/main/s390x/ssl_client-1.38.0-r13.apk /ssl_client-1.38.0-r13.apk

FROM fixes-${TARGETARCH} AS fixes

FROM node:26.15.1-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33

LABEL org.opencontainers.image.title="Open Mermaid aggregate telemetry collector" \
      org.opencontainers.image.description="Optional privacy-minimized first-party template usage collector"

ENV NODE_ENV=production \
    OPEN_MERMAID_TELEMETRY_PORT=8091 \
    OPEN_MERMAID_TELEMETRY_DATABASE_PATH=/data/telemetry.sqlite

WORKDIR /app

RUN --mount=type=bind,from=fixes,target=/fixes \
    apk add --no-network --no-cache /fixes/*.apk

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

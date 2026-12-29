# syntax=docker/dockerfile:1.7.0@sha256:dbbd5e059e8a07ff7ea6233b213b36aa516b4c53c645f1817a4dd18b83cbea56

# The stable upstream image still carries older BusyBox and zlib packages.
# BuildKit only fetches the target platform's checksummed Alpine 3.24 fixes.
# Remove these stages when the pinned upstream image contains the fixes.
FROM scratch AS fixes-386
ADD --checksum=sha256:a96a61e2bb395ffdaeda59d2d550e3e5b1b8b33521b4d9bb673b614d9a60e7bc https://dl-cdn.alpinelinux.org/alpine/v3.24/main/x86/busybox-1.37.0-r35.apk /busybox-1.37.0-r35.apk
ADD --checksum=sha256:4eb8909f5c69da8e412052d6f5cc410317d0937df05c531e7767bd5d3cacc2bb https://dl-cdn.alpinelinux.org/alpine/v3.24/main/x86/busybox-binsh-1.37.0-r35.apk /busybox-binsh-1.37.0-r35.apk
ADD --checksum=sha256:1fe119a3993f0a395f267165e40cfd5304a2c1e1d1b9fc0e442a3b2910f0bdf8 https://dl-cdn.alpinelinux.org/alpine/v3.24/main/x86/ssl_client-1.37.0-r35.apk /ssl_client-1.37.0-r35.apk
ADD --checksum=sha256:909b895b67a2de227c694764f697a8679570a603560100d050c3193154150396 https://dl-cdn.alpinelinux.org/alpine/v3.24/main/x86/zlib-1.4-r0.apk /zlib-1.4-r0.apk

FROM scratch AS fixes-amd64
ADD --checksum=sha256:a3b1ce37f7196f6996a01815b530cbabbef2240880d453302b5a6e5bc9f24dc2 https://dl-cdn.alpinelinux.org/alpine/v3.24/main/x86_64/busybox-1.37.0-r35.apk /busybox-1.37.0-r35.apk
ADD --checksum=sha256:be137b9cc3e728ce2535d1f32eaeb7700865e7595562c61a2962913e21bf7b6e https://dl-cdn.alpinelinux.org/alpine/v3.24/main/x86_64/busybox-binsh-1.37.0-r35.apk /busybox-binsh-1.37.0-r35.apk
ADD --checksum=sha256:80d68aab6e9dbab419e3c0b1db4ad09ba3bd383fcb70661508fc2f1a2625bbcf https://dl-cdn.alpinelinux.org/alpine/v3.24/main/x86_64/ssl_client-1.37.0-r35.apk /ssl_client-1.37.0-r35.apk
ADD --checksum=sha256:7b05bc778b8b25cd880835b40114182bd4d1581717504d0129c810c0a14291cb https://dl-cdn.alpinelinux.org/alpine/v3.24/main/x86_64/zlib-1.4-r0.apk /zlib-1.4-r0.apk

FROM scratch AS fixes-armv6
ADD --checksum=sha256:a6f78c8096bc6262227b60a720dadf1d382e16e7bed6f7443bf77e9d8213874b https://dl-cdn.alpinelinux.org/alpine/v3.24/main/armhf/busybox-1.37.0-r35.apk /busybox-1.37.0-r35.apk
ADD --checksum=sha256:ba166008b68f65327dbc73fba8efae2011463349eee33288cdb808385533ab57 https://dl-cdn.alpinelinux.org/alpine/v3.24/main/armhf/busybox-binsh-1.37.0-r35.apk /busybox-binsh-1.37.0-r35.apk
ADD --checksum=sha256:6c4c3a0fa23d6944bc75ee7b0bf8ab2d410504e9de5ddfb826cddee5aadc5915 https://dl-cdn.alpinelinux.org/alpine/v3.24/main/armhf/ssl_client-1.37.0-r35.apk /ssl_client-1.37.0-r35.apk
ADD --checksum=sha256:baaa6958647fb0e67844020cbfc3643efa4550d542313a394c680dde904317a5 https://dl-cdn.alpinelinux.org/alpine/v3.24/main/armhf/zlib-1.4-r0.apk /zlib-1.4-r0.apk

FROM scratch AS fixes-armv7
ADD --checksum=sha256:aec017c3be5989027b8bb9db18f16f55dbdaa0d9cffd87833ff31c9ba28aebe3 https://dl-cdn.alpinelinux.org/alpine/v3.24/main/armv7/busybox-1.37.0-r35.apk /busybox-1.37.0-r35.apk
ADD --checksum=sha256:97d23b9d2a13c215164fdff95616dd630122cc621acd928f1a9761c170cd9cd1 https://dl-cdn.alpinelinux.org/alpine/v3.24/main/armv7/busybox-binsh-1.37.0-r35.apk /busybox-binsh-1.37.0-r35.apk
ADD --checksum=sha256:7d3358a4881d94fb7b587776e864b9516f1dc99f50e4d8e28f3fb2c0c75baa1d https://dl-cdn.alpinelinux.org/alpine/v3.24/main/armv7/ssl_client-1.37.0-r35.apk /ssl_client-1.37.0-r35.apk
ADD --checksum=sha256:7ff3adec6ee811a8e7ac2c37e3119fa0923d087590ff52507362bbaa67b12b81 https://dl-cdn.alpinelinux.org/alpine/v3.24/main/armv7/zlib-1.4-r0.apk /zlib-1.4-r0.apk

FROM scratch AS fixes-arm64
ADD --checksum=sha256:98d432c13f7dfcfa0e8d2c5d7e10a4f7a8d82149fb29cf22ca717b94fd96c6c9 https://dl-cdn.alpinelinux.org/alpine/v3.24/main/aarch64/busybox-1.37.0-r35.apk /busybox-1.37.0-r35.apk
ADD --checksum=sha256:85d13cc9ae34f3d91be5faa35887691a8297cc88df1c0cafde5a9ee10850b238 https://dl-cdn.alpinelinux.org/alpine/v3.24/main/aarch64/busybox-binsh-1.37.0-r35.apk /busybox-binsh-1.37.0-r35.apk
ADD --checksum=sha256:f4b4e14d4497ae214c77ecd3b2a0715819f00dcd4034d6a41cc7a0273a3c7349 https://dl-cdn.alpinelinux.org/alpine/v3.24/main/aarch64/ssl_client-1.37.0-r35.apk /ssl_client-1.37.0-r35.apk
ADD --checksum=sha256:d3e30d012a3445222b0b4a28f1d4d97ce67387f8b48561921111696da174f0de https://dl-cdn.alpinelinux.org/alpine/v3.24/main/aarch64/zlib-1.4-r0.apk /zlib-1.4-r0.apk

FROM scratch AS fixes-ppc64le
ADD --checksum=sha256:6e2e0f19c8c1bb12f6a5ed992838084bd1b9084b211e5037d61031104ff18a61 https://dl-cdn.alpinelinux.org/alpine/v3.24/main/ppc64le/busybox-1.37.0-r35.apk /busybox-1.37.0-r35.apk
ADD --checksum=sha256:ce8ee0dc881d2c92435112f96e589117a19f71c5ff3914d0677adf8187dbc38e https://dl-cdn.alpinelinux.org/alpine/v3.24/main/ppc64le/busybox-binsh-1.37.0-r35.apk /busybox-binsh-1.37.0-r35.apk
ADD --checksum=sha256:32cbe7b9f3e2b6926bae1f58c3d3179486c08ac6b9ca57235c6f992dfc9ac73c https://dl-cdn.alpinelinux.org/alpine/v3.24/main/ppc64le/ssl_client-1.37.0-r35.apk /ssl_client-1.37.0-r35.apk
ADD --checksum=sha256:15a223df846eb4b5bcf0a19b1f8ba25a9fe11b4fb06ef932345e3ce72879dcd3 https://dl-cdn.alpinelinux.org/alpine/v3.24/main/ppc64le/zlib-1.4-r0.apk /zlib-1.4-r0.apk

FROM scratch AS fixes-riscv64
ADD --checksum=sha256:59c0b2f71c46e17a47c02888d6ca7f7df286ff0328928374e80057467b37ece1 https://dl-cdn.alpinelinux.org/alpine/v3.24/main/riscv64/busybox-1.37.0-r35.apk /busybox-1.37.0-r35.apk
ADD --checksum=sha256:53f29aa63ad1aa6cb0c1a4cd042f14e8e7c08572eb7bf9748675c48ac15f8b24 https://dl-cdn.alpinelinux.org/alpine/v3.24/main/riscv64/busybox-binsh-1.37.0-r35.apk /busybox-binsh-1.37.0-r35.apk
ADD --checksum=sha256:83c814c7ec9828ee5a6d1175c40163e0486bf9f06a1b372cab948ba63ab19278 https://dl-cdn.alpinelinux.org/alpine/v3.24/main/riscv64/ssl_client-1.37.0-r35.apk /ssl_client-1.37.0-r35.apk
ADD --checksum=sha256:066be0a62cb512c3bebbe87165d93e909e1237efb7ceb4424ac30e28b032a6dc https://dl-cdn.alpinelinux.org/alpine/v3.24/main/riscv64/zlib-1.4-r0.apk /zlib-1.4-r0.apk

FROM scratch AS fixes-s390x
ADD --checksum=sha256:44461967a8b650c017bf712a9d6da7539364d34224cd729bd20a790c881bcc16 https://dl-cdn.alpinelinux.org/alpine/v3.24/main/s390x/busybox-1.37.0-r35.apk /busybox-1.37.0-r35.apk
ADD --checksum=sha256:433018658b8926f0fde8f1e2406e1d1eab90ac7df4b5a241c14ff446ba52ddcd https://dl-cdn.alpinelinux.org/alpine/v3.24/main/s390x/busybox-binsh-1.37.0-r35.apk /busybox-binsh-1.37.0-r35.apk
ADD --checksum=sha256:82899123f25492c47126493f5d7686ff7e1592c354a99a15541048f578e3eee7 https://dl-cdn.alpinelinux.org/alpine/v3.24/main/s390x/ssl_client-1.37.0-r35.apk /ssl_client-1.37.0-r35.apk
ADD --checksum=sha256:c99978dc41dd514d42fd4f46f948099073db8bc9b9148e306267c87e6b184882 https://dl-cdn.alpinelinux.org/alpine/v3.24/main/s390x/zlib-1.4-r0.apk /zlib-1.4-r0.apk

FROM fixes-${TARGETARCH}${TARGETVARIANT} AS fixes

# The release pipeline builds and tests dist/ before this artifact-only image is
# assembled. Keep both the version and multi-platform image index immutable.
FROM nginx/nginx-unprivileged:1.31.10-alpine-slim@sha256:9e566993fed30927f10e31dfceb22912b5390f1d8b475f7a804ae38d9fdeb69c

LABEL org.opencontainers.image.title="Open Mermaid" \
      org.opencontainers.image.description="Standalone browser-based Mermaid editor" \
      org.opencontainers.image.licenses="MIT"

# The upstream image contains default index and error pages. Empty its complete
# document root so the runtime can contain only the verified dist/ artifact.
USER 0
RUN --mount=type=bind,from=fixes,target=/fixes \
    apk add --no-network --no-cache /fixes/*.apk
RUN find /usr/share/nginx/html -mindepth 1 -delete

COPY --chown=0:0 --chmod=0444 ops/docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --chown=0:0 --chmod=0444 ops/docker/main-security-headers.conf /etc/nginx/main-security-headers.conf
COPY --chown=0:0 --chmod=0444 ops/docker/renderer-security-headers.conf /etc/nginx/renderer-security-headers.conf
COPY --chown=0:0 --chmod=0555 ops/docker/healthcheck.sh /usr/local/bin/openmermaid-healthcheck
COPY --chown=0:0 dist/ /usr/share/nginx/html/

# Only the checked agency artifact has explicit detail-route overrides. Never
# interpret raw header text as configuration; accept literal safe paths only.
RUN awk '/^\// {route=$1} /Referrer-Policy: strict-origin-when-cross-origin/ {if(route !~ /^\/(guides|templates)\/[a-z0-9-]+\/(index\.html)?$/) exit 1; print route " strict-origin-when-cross-origin;"}' \
      /usr/share/nginx/html/_headers > /etc/nginx/approved-referrers.conf

USER 101:101
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD ["/usr/local/bin/openmermaid-healthcheck"]

STOPSIGNAL SIGQUIT
ENTRYPOINT []
CMD ["nginx", "-g", "daemon off;"]

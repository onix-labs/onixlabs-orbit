# The end-to-end suite's machine: Linux with a virtual display, as the CI job would run it, so a
# local run opens no window on the developer's screen. `scripts/e2e-docker.mjs` builds and runs it;
# the repository is mounted, not copied, so the image holds only what the suite needs installed.
# Adapted from ONIXLabs Studio's e2e/docker/Dockerfile.

ARG NODE_VERSION
FROM node:${NODE_VERSION}-bookworm

# - xvfb and xauth: the virtual display Electron draws to (`xvfb-run`).
# - The libraries Electron's Chromium loads: GTK, NSS, sound, the GPU buffer manager and the X
#   extensions it asks for; libsecret for safeStorage.
# - dovecot-imapd: a real mail server for the IMAP journeys (e2e/mail-test-server.ts).
# - dbus: the desktop’s media controls (MPRIS), which a keyboard’s media keys go through.
# - procps: `ps`, used when the suite checks processes; fonts so pages and screenshots have text.
RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    xvfb xauth \
    libgtk-3-0 libnss3 libasound2 libgbm1 libxss1 libxtst6 libxshmfence1 libxkbcommon0 \
    libatk-bridge2.0-0 libdrm2 libcups2 libxcomposite1 libxdamage1 libxrandr2 libpango-1.0-0 \
    libsecret-1-0 \
    dovecot-imapd dbus \
    procps fonts-dejavu-core fonts-noto-color-emoji \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /work

FROM node:24-bookworm-slim AS local
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates git \
    libasound2 \
    libatk-bridge2.0-0 \
    libatk1.0-0 \
    libatspi2.0-0 \
    libdbus-1-3 \
    libgbm1 \
    libglib2.0-0 \
    libnspr4 \
    libnss3 \
    libx11-6 \
    libxcb1 \
    libxcomposite1 \
    libxdamage1 \
    libxext6 \
    libxfixes3 \
    libxkbcommon0 \
    libxrandr2 \
    fonts-liberation \
  && rm -rf /var/lib/apt/lists/*
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable \
  && mkdir -p /app/node_modules /app/.antelope \
  && chown -R node:node /app /home/node
USER node
RUN corepack prepare pnpm@10.34.9 --activate
USER root
ENV HOME=/home/node
WORKDIR /app
COPY docker/ /opt/dms/
RUN git config --system credential.https://github.com.helper '!node /opt/dms/git-credential.mjs'
ENTRYPOINT ["sh", "/opt/dms/entrypoint.sh"]
CMD ["sh", "/opt/dms/start.sh"]

FROM postgres:18-bookworm AS seed
COPY --from=local /usr/local/ /usr/local/
COPY --from=local /opt/ /opt/
COPY --from=local --chown=1000:1000 /home/node/.cache/node/ /workspace/home/.cache/node/
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN useradd --uid 1000 --user-group --no-create-home --home-dir /workspace/home node \
  && mkdir /seed \
  && chown 1000:1000 /seed /workspace /workspace/home /workspace/home/.cache
USER 1000:1000
COPY --chown=1000:1000 . /workspace/app
RUN sh /opt/dms/seed.sh

FROM local AS cloud
COPY --from=seed /seed/ /opt/dms/seed/
USER node

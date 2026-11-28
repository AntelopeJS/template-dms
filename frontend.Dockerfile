FROM node:24-slim
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
WORKDIR /app
RUN chown node:node /app
USER node
COPY --chown=node:node . .
RUN pnpm install --frozen-lockfile \
  && pnpm run build \
  && ./node_modules/.bin/ajs project build -e production \
  && ./node_modules/.bin/ajs-dms build \
  && rm -rf /home/node/.cache /home/node/.npm /home/node/.local/share/pnpm
ENV NODE_ENV=production
EXPOSE 3001
CMD ["/app/node_modules/.bin/ajs-dms", "start"]

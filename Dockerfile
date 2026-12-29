# Everything, including what the tests need.
FROM node:26-alpine AS source
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

FROM source AS build
RUN npm run build

# The app itself. It has to be the last stage, because that's the one hosts run.
FROM node:26-alpine AS app
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=build --chown=node /app/.next ./.next
COPY db ./db
COPY scripts ./scripts
COPY src/lib ./src/lib
USER node
EXPOSE 3000
HEALTHCHECK --interval=5s --start-period=60s \
  CMD wget -qO /dev/null http://127.0.0.1:${PORT:-3000}/api/health || exit 1
CMD ["npm", "start"]

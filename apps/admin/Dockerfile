FROM node:24-bookworm-slim AS dependencies
WORKDIR /app/apps/admin
COPY apps/admin/package.json apps/admin/package-lock.json ./
RUN npm ci

FROM dependencies AS build
ARG NEXT_PUBLIC_API_BASE_URL
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL
COPY apps/admin/ ./
COPY packages/design-tokens/package.json packages/design-tokens/tokens.json packages/design-tokens/build-tokens.js /app/packages/design-tokens/
RUN node ../../packages/design-tokens/build-tokens.js --target admin && npm run build

FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=build --chown=node:node /app/apps/admin/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/admin/.next/static ./.next/static
USER node
EXPOSE 3000
CMD ["node", "server.js"]

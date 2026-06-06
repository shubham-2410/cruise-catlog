FROM node:24-alpine AS builder

WORKDIR /app

RUN npm install -g pnpm

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json tsconfig.json ./
COPY lib/ ./lib/
COPY artifacts/api-server/ ./artifacts/api-server/

RUN pnpm install --frozen-lockfile --ignore-scripts

WORKDIR /app/artifacts/api-server
RUN node ./build.mjs

FROM node:24-alpine

WORKDIR /app

COPY --from=builder /app/artifacts/api-server/dist ./dist

EXPOSE 3000

CMD ["node", "--enable-source-maps", "./dist/index.mjs"]
FROM node:24-alpine AS builder

WORKDIR /app

RUN npm install -g pnpm

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json tsconfig.json ./
COPY lib/ ./lib/
COPY artifacts/gyw-catalogue/ ./artifacts/gyw-catalogue/

RUN pnpm install --frozen-lockfile --ignore-scripts

WORKDIR /app/artifacts/gyw-catalogue

ENV PORT=5173
ENV BASE_PATH=/
ENV NODE_ENV=production

RUN pnpm exec vite build --config vite.config.ts

FROM nginx:alpine

COPY --from=builder /app/artifacts/gyw-catalogue/dist/public /usr/share/nginx/html
COPY artifacts/gyw-catalogue/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
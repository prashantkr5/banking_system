FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json tsconfig.base.json ./
COPY backend/shared/package.json ./backend/shared/
COPY backend/shared/tsconfig.json ./backend/shared/
COPY backend/services/reconciliation-service/package.json ./backend/services/reconciliation-service/
COPY backend/services/reconciliation-service/tsconfig.json ./backend/services/reconciliation-service/

RUN npm install

COPY backend/shared/src ./backend/shared/src
RUN npm run build --workspace=backend/shared

COPY backend/services/reconciliation-service/src ./backend/services/reconciliation-service/src
RUN npm run build --workspace=backend/services/reconciliation-service

FROM node:20-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production

RUN addgroup -S appgroup && adduser -S appuser -G appgroup

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/backend/shared/dist ./backend/shared/dist
COPY --from=builder /app/backend/shared/package.json ./backend/shared/package.json
COPY --from=builder /app/backend/services/reconciliation-service/dist ./backend/services/reconciliation-service/dist
COPY --from=builder /app/backend/services/reconciliation-service/package.json ./backend/services/reconciliation-service/package.json

USER appuser
WORKDIR /app/backend/services/reconciliation-service

EXPOSE 3008
CMD ["node", "dist/server.js"]

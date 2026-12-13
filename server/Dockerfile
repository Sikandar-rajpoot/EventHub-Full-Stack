FROM node:22-bookworm-slim
WORKDIR /app
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev
COPY --chown=node:node server/index.js server/database-config.js server/models.js server/reservations.js server/validation.js server/realtime.js server/media.js ./
COPY --chown=node:node server/seed ./seed
ENV NODE_ENV=production
USER node
EXPOSE 5000
CMD ["node", "index.js"]

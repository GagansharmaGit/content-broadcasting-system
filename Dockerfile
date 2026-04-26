FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY dist/ ./dist/
COPY uploads/ ./uploads/ 2>/dev/null || true

EXPOSE 3000

CMD ["node", "dist/main.js"]

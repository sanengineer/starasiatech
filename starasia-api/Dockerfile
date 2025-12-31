FROM node:20-alpine

WORKDIR /app

# Install OS deps needed for health/wait and optional native builds
RUN apk add --no-cache postgresql-client

# Install workspace deps
COPY package*.json ./
COPY starasia-api/package*.json ./starasia-api/
COPY starasia-web/package*.json ./starasia-web/
RUN npm ci

# Copy API source and build
COPY starasia-api ./starasia-api
WORKDIR /app/starasia-api
RUN chmod +x ./docker-entrypoint.sh && npm run build

EXPOSE 3000

CMD ["sh", "./docker-entrypoint.sh"]

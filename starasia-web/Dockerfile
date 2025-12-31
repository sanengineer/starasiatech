FROM node:20-alpine

WORKDIR /app

# Install workspace deps
COPY package*.json ./
COPY starasia-api/package*.json ./starasia-api/
COPY starasia-web/package*.json ./starasia-web/
RUN npm ci

# Copy Web source and build
COPY starasia-web ./starasia-web
WORKDIR /app/starasia-web

# `NEXT_PUBLIC_*` is inlined at build time by Next.js.
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

RUN npm run build

ENV PORT=3001
EXPOSE 3001

CMD ["npm", "run", "start"]

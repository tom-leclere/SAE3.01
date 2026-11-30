FROM docker.io/library/node:22-bookworm-slim

ENV NODE_ENV=production \
    PORT=3000

WORKDIR /app

COPY serveur/package.json serveur/package-lock.json ./serveur/
RUN cd serveur && npm ci --include=dev && npm cache clean --force

COPY serveur/tsconfig.json ./serveur/
COPY serveur/tailwind.css ./serveur/
COPY serveur/src ./serveur/src
COPY client/tsconfig.json ./client/
COPY client/src ./client/src
COPY client/public ./client/public

RUN cd serveur && npm run build && npm prune --omit=dev

WORKDIR /app/serveur

USER node

EXPOSE 3000

CMD ["node", "dist/serveur.js"]

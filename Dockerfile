FROM node:24-bookworm-slim
WORKDIR /srv/mart
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY categories.json catalog.json schema.sql *.mjs ./
COPY public/ public/
RUN mkdir -p /var/data && chown node:node /var/data
USER node
ENV PORT=3000 DB_PATH=/var/data/mart.sqlite
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/healthz').then(r=>process.exit(r.ok?0:1))"
CMD ["node","server.mjs"]

FROM node:24-slim
WORKDIR /app
RUN npm install --omit=dev --ignore-scripts google-auth-library@10
COPY --chown=node:node server.mjs model.mjs index.html ./
USER node
CMD ["node","server.mjs"]

# Giai đoạn 1: build. Cần đủ thư viện, kể cả TypeScript
FROM node:24-slim AS build
WORKDIR /app
# Chép package.json trước: code đổi mà thư viện không đổi thì Docker dùng lại lớp cũ, build nhanh hơn
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

# Giai đoạn 2: bản để chạy, chỉ lấy những gì cần nên nhẹ và ít lỗ hổng hơn
FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/scripts ./scripts
COPY package.json ./
# Chạy bằng user thường, không dùng root: app bị chiếm thì kẻ xấu cũng bị giới hạn quyền
RUN mkdir -p uploads && chown node:node uploads
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]

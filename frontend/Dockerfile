# Giai đoạn 1: đóng gói React thành file tĩnh
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Vite ghi địa chỉ backend thẳng vào file JS lúc build, nên phải có ngay ở bước này
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
ARG VITE_GOOGLE_CLIENT_ID
ENV VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID
RUN npm run build

# Giai đoạn 2: Caddy phát file tĩnh, tự xin HTTPS và chuyển /v1/api cho backend
FROM caddy:2
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv

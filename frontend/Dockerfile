# =======================================================
# Stage 1: Build React Assets with Vite
# =======================================================
FROM node:22-alpine AS builder

WORKDIR /app

# Copy dependency manifests and build configuration
COPY package.json package-lock.json tsconfig*.json vite.config.ts ./

# Install dependencies reproducibly
RUN npm ci

# Copy source and static files
COPY index.html ./
COPY public/ ./public/
COPY src/ ./src/

# Configure API base URL for production build
ARG VITE_API_URL=/api/v1
ENV VITE_API_URL=${VITE_API_URL}

# Build production bundle to dist/
RUN npm run build

# =======================================================
# Stage 2: Production Nginx Static Server & Reverse Proxy
# =======================================================
FROM nginx:1.27-alpine

# Copy custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy compiled SPA bundle from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:80/ || exit 1

CMD ["nginx", "-g", "daemon off;"]

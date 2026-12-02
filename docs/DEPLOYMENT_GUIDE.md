# Deployment Guide

## 1. Prerequisites
- Docker Desktop (running) with Docker Compose v2
- Git
- `kubectl` (for Kubernetes manifest deployment)

## 2. Local Docker Compose Deployment
1. **Prepare environment variables:**
   ```bash
   cp .env.example .env
   ```
   Ensure `MYSQL_PASSWORD`, `DB_PASSWORD` (matching `MYSQL_PASSWORD`), `MYSQL_ROOT_PASSWORD`, and `JWT_SECRET` are set in `.env`.
2. **Build and start the stack:**
   ```bash
   docker compose up -d --build
   ```
3. **Verify container health:**
   ```bash
   docker compose ps
   ```
   All three containers (`sms-mysql`, `sms-backend`, `sms-frontend`) should report `healthy`.
4. **Access the application:**
   - Frontend: `http://localhost:8080`
   - Backend Health (via Nginx proxy): `http://localhost:8080/api/v1/health`
5. **Stop without deleting database data:**
   ```bash
   docker compose down
   ```
   *(Never use `docker compose down -v` unless you intentionally want to wipe `mysql_data`.)*

## 3. Local Kubernetes Deployment (`k8s/`)
1. Ensure a local cluster (`kind` or `minikube`) is running and local images are loaded.
2. Create namespace and secrets:
   ```bash
   kubectl apply -f k8s/namespace.yaml
   kubectl -n sms-app create secret generic sms-secrets \
     --from-literal=MYSQL_USER=sms_user \
     --from-literal=MYSQL_PASSWORD=YOUR_PASSWORD \
     --from-literal=MYSQL_ROOT_PASSWORD=YOUR_ROOT_PASSWORD \
     --from-literal=DB_USER=sms_user \
     --from-literal=DB_PASSWORD=YOUR_PASSWORD \
     --from-literal=JWT_SECRET=YOUR_JWT_SECRET
   ```
3. Apply all manifests:
   ```bash
   kubectl apply -f k8s/
   ```
4. Access via port-forward (`kubectl -n sms-app port-forward svc/frontend 8181:80` -> `http://localhost:8181`) or NodePort `30080`.

# Troubleshooting Guide

## 1. Docker Compose Fails with Missing `.env` Variables
- **Symptom:** `required variable DB_PASSWORD is missing a value`
- **Fix:** Copy `.env.example` to `.env` and set `MYSQL_PASSWORD`, `DB_PASSWORD`, `MYSQL_ROOT_PASSWORD`, and `JWT_SECRET`.

## 2. Backend Cannot Connect to MySQL
- **Symptom:** `/api/v1/health` reports `database.connected: false`.
- **Check:** Verify `DB_HOST=mysql`, `DB_PASSWORD` matches `MYSQL_PASSWORD`, and `sms-mysql` is `healthy` (`docker compose logs mysql`).

## 3. MySQL Init Scripts Did Not Run
- **Cause:** `/docker-entrypoint-initdb.d/` scripts only execute when `mysql_data` is initially empty.
- **Check:** Inspect `docker compose logs mysql` for initialization output.

## 4. Kubernetes `ImagePullBackOff` on Local Cluster
- **Cause:** Local images (`sms-backend:latest`, `sms-frontend:latest`) were not loaded into `kind` / `minikube`.
- **Fix:** Run `kind load docker-image ... --name sms-cluster` or `minikube image load ...` and ensure `imagePullPolicy: IfNotPresent`.

## 5. Backend Warning: `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR`
- **Symptom:** `express-rate-limit` logs `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR` when requests pass through Nginx (`X-Forwarded-For` header) without `trust proxy` configured.
- **Note:** This warning has been observed in logs and is tracked for review; do not assume it is the confirmed cause of unrelated authentication failures.

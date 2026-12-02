# Kubernetes Testing Guide

## 1. Pre-Flight Checks
- Verify cluster connectivity: `kubectl cluster-info`
- Verify namespace and pods: `kubectl -n sms-app get pods,svc,pvc`

## 2. Health & Connectivity Tests
- **Pod Readiness:** Confirm `mysql-0`, `backend-*`, and `frontend-*` show `READY 1/1` and `Running`.
- **Service Discovery:**
  ```bash
  kubectl -n sms-app exec deploy/frontend -- wget -qO- http://backend:3000/api/v1/health
  ```
- **API & Database:** Verify `{ "status": "ok", "database": { "connected": true } }`.

## 3. Self-Healing & Persistence Tests
- **Frontend Self-Healing (Verified):** Deleted frontend pod was automatically recreated by the Deployment and reached `Ready 1/1`.
- **Backend Self-Healing (Pending):** Delete a backend pod (`kubectl -n sms-app delete pod -l app=sms-backend`) and verify the Deployment recreates it automatically.
- **MySQL Persistence (Pending):** Delete `mysql-0` (`kubectl -n sms-app delete pod mysql-0`) and verify data persists via `mysql-pvc`.
- **HPA / Ingress:** Not yet verified in the local `kind` cluster.

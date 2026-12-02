# Phase 11 — Advanced Kubernetes Features

**Project:** Containerized Application Deployment and Orchestration Using Docker and Google Kubernetes Engine (GKE)
**Environment:** Local `kind` cluster (`sms-cluster`), namespace `sms-app`
**Cloud Expenditure:** ₹0 (no GKE or paid cloud resources provisioned)

---

## 1. Metrics Server Installation
- Installed the official Kubernetes Metrics Server release manifest in `kube-system`.
- Added `--kubelet-insecure-tls` for local `kind` kubelet compatibility.
- **Note:** `--kubelet-insecure-tls` is a local development workaround and is **not** recommended for production clusters.
- Verified `metrics-server` Deployment is `1/1 Ready` in `kube-system`, and `kubectl top nodes` and `kubectl top pods -n sms-app` returned live CPU and memory metrics.

---

## 2. Horizontal Pod Autoscaler (HPA)
| Setting | Value |
| :--- | :--- |
| Target | `Deployment/backend` (`sms-app`) |
| CPU Utilization Target | `70%` |
| Minimum Replicas | `1` |
| Maximum Replicas | `3` |
| Observed Utilization | `~1%` |
| Desired / Current Replicas | `1` / `1` |
| Condition | `ScalingActive=True` |

> **Important Limitation:** HPA configuration and metric collection were verified, but **actual automatic scale-out under load was not demonstrated**.

---

## 3. Rolling Update
- Triggered a controlled rollout by adding a temporary environment variable to the `backend` Deployment pod template (no application feature or production release was deployed).
- The rollout completed successfully, and `kubectl rollout history deployment/backend -n sms-app` recorded revisions `1` and `2`.

---

## 4. Rollback
- Executed rollback to revision `1`:
  ```powershell
  kubectl rollout undo deployment/backend --to-revision=1 -n sms-app
  ```
- Rollback completed successfully, removing the temporary environment variable.
- The `backend` pod returned to `Running` and `Ready 1/1` state.

---

## 5. Post-Rollback Health Verification
Verified `GET /api/v1/health` on the rolled-back backend:
- `status`: `ok`
- `message`: `Student Management API is running`
- `version`: `1.0.0`
- `database.connected`: `true`
- `database.host`: `mysql`
- `database.name`: `student_management`

---

## 6. Verification Commands (PowerShell)
```powershell
kubectl get deployment -n kube-system metrics-server
kubectl top nodes
kubectl top pods -n sms-app
kubectl get hpa -n sms-app
kubectl describe hpa backend -n sms-app
kubectl rollout history deployment/backend -n sms-app
kubectl rollout status deployment/backend -n sms-app
kubectl get pods -n sms-app
kubectl rollout undo deployment/backend --to-revision=1 -n sms-app
kubectl port-forward -n sms-app svc/backend 3001:3000
Invoke-RestMethod http://localhost:3001/api/v1/health
```

---

## 7. Final Status
- **Completed & Verified:** Metrics Server (`1/1 Ready`, `kubectl top`), HPA metric collection (`ScalingActive=True`), `backend` rolling update (revisions `1` -> `2`), rollback to revision `1`, and post-rollback `/api/v1/health` (`database.connected: true`).
- **Configured but Not Load-Tested:** Automatic HPA scale-out under synthetic CPU load.
- **Optional Future Improvements:** Load-test HPA scaling, configure `NetworkPolicy` isolation, harden `frontend` to non-root, and use immutable versioned image tags.

All work was performed locally using `kind` and Docker with **₹0** cloud expenditure.

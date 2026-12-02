# Phase 7 — Zero-Cost Cloud Architecture, Kubernetes Manifests & Local Preparation Report

**Date:** 2026-12-02
**Project:** Containerized Student Management System Using Docker and Kubernetes
**Cloud Spending Budget:** **₹0** (Zero paid cloud resources provisioned)

---

## 1. Phase 7.0 — Conceptual GCP Architecture (No Cloud Provisioning)
In a future paid GCP deployment, the three-tier architecture maps to managed Google Cloud services:

```mermaid
flowchart LR
    User["Browser / Client"] -->|"HTTPS"| LB["Cloud Load Balancer / GKE Ingress"]
    LB -->|"HTTP :80"| FE["GKE Autopilot: Frontend (Nginx + React)"]
    FE -->|"/api/ -> backend:3000"| BE["GKE Autopilot: Backend (Node.js + Express)"]
    BE -->|"Cloud SQL Auth Proxy / Private IP :3306"| DB["Cloud SQL for MySQL 8.0"]
    AR["Artifact Registry"] -.->|"Pull Images"| FE
    AR -.->|"Pull Images"| BE
    IAM["IAM Workload Identity"] -.->|"ksa -> gsa"| BE
```

- **GKE Autopilot:** Managed Kubernetes control plane and auto-provisioned nodes.
- **Cloud SQL for MySQL 8.0:** Managed relational database with automated backups and private IP.
- **Artifact Registry:** Private container registry (`REGION-docker.pkg.dev/PROJECT_ID/sms-repo/...`).
- **IAM & Workload Identity:** Maps Kubernetes `ServiceAccount` (`sms-backend-sa`) to a GCP Service Account (`roles/cloudsql.client`).
- **Distinction:** All GCP services above are **conceptual only**; **0 cloud resources** were created or billed.

---

## 2. Phase 7.1 — Free Environment Preparation
- **Installed Tools:**
  - `kubectl`: `v1.36.1` (Kustomize `v5.8.1`)
  - `docker`: `29.9.3` (Docker Desktop running)
  - `minikube`: Not installed
  - `kind`: Not installed
- **System Resource Check:**
  - `C:` drive free space: **`0.51 GB`**
  - **Blocker:** `0.51 GB` free disk space on `C:` is insufficient to install Minikube/kind or pull Kubernetes node images (~1.5–3 GB). No OS modifications or forced installations were performed.

---

## 3. Phase 7.2 — Local Container Image Verification
Existing Docker images built from `backend/Dockerfile` and `frontend/Dockerfile` are present locally:
- `containerizedapplicationdeploymentandorchestrationusingdockerandgooglekubernetesenginegke-frontend:latest` (`74.2MB`)
- `containerizedapplicationdeploymentandorchestrationusingdockerandgooglekubernetesenginegke-backend:latest` (`302MB`)
- `mysql:8.0` (`1.1GB`)

No images were pushed to any paid registry.

---

## 4. Phase 7.3 — Kubernetes Manifests (`k8s/`)
Created 14 production-style manifests under `k8s/`:
- `namespace.yaml` (`sms-app`)
- `configmap.yaml` (`sms-config`: `NODE_ENV`, `PORT=3000`, `API_VERSION=v1`, `DB_HOST=mysql`, `DB_PORT=3306`, `DB_NAME=student_management`)
- `secrets.example.yaml` (template only — **no real secrets committed**)
- `service-account.yaml` (`sms-backend-sa` with Workload Identity annotation placeholder)
- `persistent-volume.yaml` (`mysql-pv`, `5Gi`, `Retain`)
- `persistent-volume-claim.yaml` (`mysql-pvc`, `5Gi`)
- `mysql-statefulset.yaml` (`mysql:8.0`, `mysqladmin ping` readiness/liveness probes, resource requests/limits, PVC mount)
- `mysql-service.yaml` (headless `ClusterIP: None`, internal-only)
- `backend-deployment.yaml` (`sms-backend:latest`, `/api/v1/health` readiness/liveness probes, resource requests/limits, `Secret` + `ConfigMap` env)
- `backend-service.yaml` (`ClusterIP` on port `3000`)
- `frontend-deployment.yaml` (`sms-frontend:latest`, `/` readiness/liveness probes, resource requests/limits)
- `frontend-service.yaml` (`NodePort` `30080` -> `80`)
- `ingress.yaml` (`sms.local` -> `frontend:80`)
- `hpa.yaml` (`backend-hpa`, 1–5 replicas at 75% CPU)

---

## 5. Phase 7.4 — Local Kubernetes Deployment Status
- **Status:** **BLOCKED** — `minikube` and `kind` are not installed, and `C:` has only `0.51 GB` free disk space.
- **Local Deployment Commands (once disk space is freed and `kind` or `minikube` is installed):**
  ```bash
  # 1. Start local cluster (e.g. kind or minikube)
  minikube start --driver=docker
  # 2. Apply manifests
  kubectl apply -f k8s/namespace.yaml
  kubectl -n sms-app create secret generic sms-secrets \
    --from-literal=MYSQL_USER=sms_user --from-literal=MYSQL_PASSWORD=... \
    --from-literal=MYSQL_ROOT_PASSWORD=... --from-literal=DB_USER=sms_user \
    --from-literal=DB_PASSWORD=... --from-literal=JWT_SECRET=...
  kubectl apply -f k8s/
  ```

---

## 6. Phase 7.5 & 7.7 — Cloud SQL & GKE Migration Mapping
| Local Kubernetes | GKE Autopilot Target | Required Change |
| :--- | :--- | :--- |
| `mysql-statefulset.yaml` + `mysql-pv` | Cloud SQL for MySQL 8.0 | Replace StatefulSet with Cloud SQL instance + Auth Proxy sidecar or Private IP |
| `sms-backend:latest` / `sms-frontend:latest` | Artifact Registry | Tag & push to `REGION-docker.pkg.dev/PROJECT_ID/sms-repo/...` |
| `secrets.example.yaml` (`Secret`) | Secret Manager / K8s Secret | Inject via Secret Manager CSI or `kubectl create secret` |
| `service-account.yaml` | Workload Identity | Uncomment `iam.gke.io/gcp-service-account` annotation |
| `frontend-service.yaml` (`NodePort`) | GKE `Ingress` / `LoadBalancer` | Configure managed TLS certificate & Cloud DNS |

---

## 7. Phase 7.6 — Security & Zero-Cost Verification
- **Secrets Hygiene:** Only `k8s/secrets.example.yaml` with placeholder values was created; no real secrets committed.
- **MySQL Exposure:** `mysql-service.yaml` is headless `ClusterIP: None` (internal-only).
- **Docker Compose:** Preserved intact and untouched.
- **Cloud Spending:** **₹0**.

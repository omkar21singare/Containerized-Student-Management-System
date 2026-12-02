# Kubernetes Architecture

> **Note:** GKE Autopilot is the conceptual cloud target architecture. Local Kubernetes manifests are prepared under `k8s/` for zero-cost local clusters (`kind` / `minikube`).

## 1. Cluster Workload & Service Topology
```mermaid
flowchart TB
    ING["Ingress (sms.local) / NodePort :30080"] --> FESVC["Service: frontend (NodePort 80)"]
    FESVC --> FE["Deployment: frontend (Nginx + React)"]
    FE -->|"/api/ -> backend:3000"| BESVC["Service: backend (ClusterIP :3000)"]
    BESVC --> BE["Deployment: backend (Node.js + Express)"]
    HPA["HPA: backend-hpa (1-5 replicas @ 75% CPU)"] -.-> BE
    BE -->|"mysql:3306"| DBSVC["Service: mysql (Headless ClusterIP: None)"]
    DBSVC --> DB["StatefulSet: mysql-0 (MySQL 8.0)"]
    DB --- PVC["PVC: mysql-pvc (5Gi) -> PV: mysql-pv"]
```

## 2. Configuration & Security
- **Namespace:** `sms-app` isolates all SMS workloads.
- **ConfigMap & Secret:** `sms-config` stores non-sensitive config; `sms-secrets` stores DB credentials and `JWT_SECRET`.
- **ServiceAccount:** `sms-backend-sa` includes a commented Workload Identity annotation for future GKE + Cloud SQL integration.
- **Probes:** Readiness and liveness probes configured on MySQL (`mysqladmin ping`), Backend (`/api/v1/health`), and Frontend (`/`).

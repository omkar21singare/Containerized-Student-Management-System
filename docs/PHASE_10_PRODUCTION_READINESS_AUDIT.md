# Phase 10 — Kubernetes Production Readiness Audit Report

**Project:** Containerized Application Deployment and Orchestration Using Docker and Google Kubernetes Engine (GKE)
**Date:** 2026-12-02
**Status:** Audit Complete (Remediation Pending)

---

## 1. Objective
Evaluate the production readiness, container security, image management, network isolation, observability, ingress, rolling update behavior, and rollback history of the Student Management System deployed in the local Kubernetes (`kind`) cluster.

---

## 2. Audit Environment
- **Kubernetes Distribution:** `kind` (local deployment only)
- **Namespace:** `sms-app`
- **Cloud Expenditure:** ₹0 (no Google Cloud resources provisioned)

---

## 3. Verified Results
- Backend and frontend Deployments are healthy (`Ready 1/1`).
- MySQL StatefulSet (`mysql-0`) is healthy (`Ready 1/1`).
- Backend and frontend use multi-stage Docker builds.
- Backend uses production-only dependencies (`npm ci --omit=dev`) in its runtime stage.
- MySQL `PersistentVolume` (`mysql-pv`) and `PersistentVolumeClaim` (`mysql-pvc`) are `Bound`.
- MySQL data survived a controlled pod restart.
- Backend self-healing verified.
- Frontend self-healing verified.
- Backend `/api/v1/health` endpoint confirms database connectivity.
- Frontend Nginx proxy successfully reaches the backend.
- Kubernetes Services and EndpointSlices verified.
- Backend and frontend Deployments use `RollingUpdate`.

---

## 4. Container Security Findings
- **Backend:** Executes as non-root `UID 1000` (`USER node`).
- **MySQL:** Server process executes as non-root `UID 999`.
- **Frontend:** Currently executes as `root` (Nginx master process binds port `80`).
- **Finding:** Frontend Kubernetes `securityContext` is not explicitly configured.

---

## 5. Docker Image Management
- **Finding:** Both `backend` and `frontend` Deployments use mutable `:latest` image tags (`sms-backend:latest`, `sms-frontend:latest`), which reduces deployment reproducibility and complicates deterministic rollbacks.

---

## 6. Kubernetes Network Security
- **Finding:** No `NetworkPolicy` resources exist in namespace `sms-app`, meaning pod-to-pod traffic within the namespace is unrestricted by default.

---

## 7. Monitoring and Metrics Server
- **Finding:** Metrics Server is not installed, the `metrics.k8s.io` API is not registered, and `kubectl top nodes` / `kubectl top pods` are unavailable.

---

## 8. Ingress Configuration
- **Finding:** No `Ingress` resource is currently deployed in `sms-app`; external local access relies on `port-forward` (`localhost:8181`) or `NodePort` (`30080`).

---

## 9. Rolling Update Strategy
Both `backend` and `frontend` Deployments use:
- **Strategy:** `RollingUpdate`
- **Max Surge:** `25%`
- **Max Unavailable:** `25%`
- **Desired Replicas:** `1`
- **Ready Replicas:** `1`

With a single replica (`replicas: 1`), `25%` rounds down to `0` additional surge pods and `0` unavailable pods under Kubernetes' default integer rounding rules, meaning zero-downtime rolling updates require increasing `replicas` (or adjusting `maxSurge` to `1`).

---

## 10. Deployment Rollback History
- **Finding:** Each Deployment currently has only `1` recorded rollout revision, and change causes (`kubernetes.io/change-cause`) are not recorded in rollout history.

---

## 11. Identified Improvement Opportunities
1. Frontend Kubernetes `securityContext` is not explicitly configured and container runs as `root`.
2. Backend and frontend use mutable `latest` image tags.
3. No `NetworkPolicy` resources exist in `sms-app`.
4. Metrics Server is not installed (`kubectl top` unavailable).
5. No `Ingress` resource is deployed.
6. Single replica (`1`) per Deployment limits high availability and rolling update surge.
7. Rollout history has only one revision and no recorded change causes.

---

## 12. Audit Conclusion
The local `kind` deployment is functionally healthy, persistent, and self-healing, with non-root execution verified for Backend (`UID 1000`) and MySQL (`UID 999`). However, production-readiness gaps remain around frontend non-root hardening, immutable image tagging, `NetworkPolicy` isolation, Metrics Server observability, Ingress routing, replica count, and rollout history tracking.

---

## 13. Remediation Plan (Recommendations Only — Not Completed)
1. **Frontend non-root container hardening:** Configure non-root Nginx (e.g., port `8080` / `nginxinc/nginx-unprivileged` or explicit `securityContext`).
2. **Versioned Docker image tags:** Replace `:latest` with immutable semantic or Git-SHA tags.
3. **Kubernetes NetworkPolicies:** Restrict `mysql` ingress to `backend` only and `backend` ingress to `frontend` only.
4. **Metrics Server installation:** Install Metrics Server in `kube-system` to enable `kubectl top` and HPA metrics.
5. **Ingress evaluation:** Deploy an Ingress controller and apply `k8s/ingress.yaml` if HTTP host routing is required.
6. **Deployment revision and rollback improvements:** Record `kubernetes.io/change-cause` annotations on rollouts.
7. **Replica and availability improvements:** Increase `replicas` (e.g., `>= 2` for `backend` and `frontend`) to support zero-downtime `RollingUpdate` and high availability.

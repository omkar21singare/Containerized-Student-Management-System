# Viva Preparation — Key Questions & Answers

1. **Why use multi-stage Docker builds?**
   To separate build-time tools (`typescript`, `vite`, `devDependencies`) from the runtime image, reducing image size (Frontend: `74.2MB`, Backend: `302MB`) and attack surface.
2. **How does the Frontend communicate with the Backend without CORS issues?**
   `frontend/nginx.conf` proxies `/api/` to `http://backend:3000`, and the React app is built with `VITE_API_URL=/api/v1` (same-origin).
3. **Why is MySQL on a separate `backend_network` in Docker Compose?**
   So the `frontend` container has no direct network route to MySQL; only `backend` can reach `mysql:3306`.
4. **How is database data persisted?**
   Via named Docker volume `mysql_data` in Compose and `PersistentVolumeClaim` (`mysql-pvc`) in Kubernetes.
5. **What is the difference between local Kubernetes and GKE Autopilot here?**
   `k8s/` targets local Kubernetes (`StatefulSet` + `hostPath` PV) at ₹0 cost; GKE Autopilot is the conceptual cloud target where `mysql` would migrate to Cloud SQL and images to Artifact Registry.

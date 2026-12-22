# 🧠 NeuroFlow

[![NeuroFlow CI](https://github.com/levan-labs/neuroflow/actions/workflows/ci.yml/badge.svg)](https://github.com/levan-labs/neuroflow/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> **Stop overthinking. Start doing.**
> A distraction-free focus and task-breakdown app, built end-to-end as a hands-on **DevSecOps** project: containers, Kubernetes hardening, IaC, security scanning in CI, and monitoring.

![NeuroFlow step map](docs/screenshots/step-map.png)

**The idea in one picture:** a big, unclear task becomes a small map. At a glance you see what is done, what is happening now, and what comes next.

```
   ✓ Done          →        📍 Now          →       ○ Next
   what you         the only thing          what comes
   finished         you look at            after that
```

See [docs/how-it-works.md](docs/how-it-works.md) for the full picture: request flow, container layers, security layers, and the honest trade-offs.

---

## 📌 Project Overview

**NeuroFlow** breaks overwhelming tasks into small, physical micro-steps (via Google Gemini) and provides ambient focus tools. The application itself is intentionally small; the focus of this repository is the **engineering around it**: how it is built, secured, scanned, deployed and observed.

### 🌟 Product Features
- **🗺️ Step Map:** three fixed blocks — ✓ Done → 📍 Now → ○ Next. Only one step is highlighted at a time.
- **📚 Learning Mode:** pick a topic (Docker), set an aim and a daily pace, then work through 24 curated quests with XP and levels.
- **🪄 AI Task Breakdown:** decomposes a task into 4 concrete micro-steps, with a local heuristic fallback when the API is unavailable.
- **✂️ "Too hard, split it":** replaces the current step with 4 smaller ones, so a stuck step never blocks the whole task.
- **⏱️ Focus Timer:** 5 / 15 / 25 minute presets with keyboard control (`Space`), a floating timer window, and the current step shown on the timer.
- **💭 Quick Capture:** thought-parking drawer (hotkey `B`).
- **🎯 Micro-Missions & Daily Progress:** checklist with audio feedback, focused minutes and streak tracking (stored in `localStorage`).
- **🌐 Bilingual UI:** Georgian (KA) first, English (EN) supported.

> **Credit where it is due:** the task-breakdown idea is inspired by [Goblin.tools](https://goblin.tools) Magic ToDo. NeuroFlow differs in what happens *after* the list is made: one highlighted step, a timer bound to that step, and a visual map that never moves. Learning mode goes further: the same engine carries you through a topic over weeks, with XP.

---

## 📖 Project Background

This is a learning and portfolio project, not a startup. The goal was to build one small application and then do the engineering around it properly: containerize it as non-root, harden the Kubernetes manifests, scan IaC and images in CI, and observe it with Prometheus and Grafana.

The application was deliberately kept small so the engineering around it could be the focus. Every security claim in this README was verified against a running container or cluster, and the limits are listed openly in [Known Limitations](#️-known-limitations--roadmap).

---

## 🏛️ System Architecture

```mermaid
flowchart LR
    browser[Browser] --> ingress["Ingress / Traefik (k3d :8081)"]
    browser --> nginx["Frontend: nginx-unprivileged :8080 (Compose)"]
    ingress -->|"/"| nginx
    ingress -->|"/api"| api["Backend: FastAPI :8000"]
    nginx -->|"/api proxy"| api
    api -->|HTTPS| gemini[Google Gemini API]
    prometheus[Prometheus] -->|"scrape /metrics"| api
    grafana[Grafana] --> prometheus
```

The frontend always calls the API on the **same origin** (`/api/...`): nginx proxies it in Docker Compose, the Ingress routes it in Kubernetes, and Vite proxies it in local development.

---

## 🛠️ Technology Stack

| Layer | Tools |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite |
| **Backend** | Python 3.12, FastAPI, Pydantic, Uvicorn |
| **Containers** | Docker multi-stage builds, non-root users, Docker Compose |
| **Orchestration** | Kubernetes (k3d): Deployments, Services, Ingress, NetworkPolicies, Secrets |
| **IaC** | Terraform (local provider, lockfile committed) |
| **CI** | GitHub Actions |
| **Security** | pytest, ESLint, Checkov, gitleaks, Trivy |
| **Observability** | Prometheus (`prometheus-fastapi-instrumentator`), Grafana (provisioned datasource) |

---

## 🚀 Quickstart (Docker Compose)

Prerequisites: Docker with Compose, a Google Gemini API key.

```bash
git clone https://github.com/levan-labs/neuroflow.git
cd neuroflow

cp backend/.env.example backend/.env   # set GEMINI_API_KEY
cp .env.example .env                   # set GRAFANA_ADMIN_PASSWORD

docker compose up -d --build
```

| Service | URL |
| :--- | :--- |
| App | http://localhost:8080 |
| API docs (Swagger) | http://localhost:8000/docs |
| Prometheus | http://localhost:9090 |
| Grafana | http://localhost:3000 |

### Local development

```bash
cd backend && python3 -m venv venv && ./venv/bin/pip install -r requirements-dev.txt
./venv/bin/uvicorn main:app --reload        # API on :8000
./venv/bin/pytest                           # run tests

cd ../frontend && npm ci && npm run dev     # UI on :5173, /api proxied to :8000
```

---

## ☸️ Kubernetes Deployment (k3d)

```bash
# 1. Cluster with the ingress port mapped to localhost:8081
k3d cluster create neuroflow-cluster -p "8081:80@loadbalancer"

# 2. Build and import images
docker build -t neuroflow-backend:v2 ./backend
docker build -t neuroflow-frontend:v2 ./frontend
k3d image import neuroflow-backend:v2 neuroflow-frontend:v2 -c neuroflow-cluster

# 3. Namespace, secret, workloads and network policies
kubectl create namespace neuroflow
kubectl -n neuroflow create secret generic neuroflow-secrets --from-env-file=./backend/.env
kubectl apply -f k8s/neuroflow.yaml
kubectl apply -f k8s/network-policy.yaml

# 4. Verify
kubectl -n neuroflow get pods
kubectl -n neuroflow rollout status deploy/neuroflow-backend

# 5. Prove the hardening and the network policy
kubectl -n neuroflow exec deploy/neuroflow-backend -- id          # uid=10001(appuser)
kubectl -n neuroflow exec deploy/neuroflow-backend -- touch /app/x # Read-only file system
```

App: http://localhost:8081

Verified on k3d v1.35.5: both pods `1/1 Running`, `/api/health` and a real AI breakdown work through the Ingress, and a pod without the right label is refused by the NetworkPolicy.

---

## 🔄 CI Pipeline

Every push and pull request to `main` runs [`.github/workflows/ci.yml`](.github/workflows/ci.yml):

| Job | What it enforces |
| :--- | :--- |
| `backend-test` | pytest suite (validation, error handling, mocked Gemini, metrics) |
| `frontend-check` | ESLint + production build |
| `iac-scan` | Checkov on `k8s/` and `terraform/` must report 0 failed checks |
| `secret-scan` | gitleaks over the **full git history** |
| `image-scan` | Builds both images; Trivy fails the build on any **fixable** HIGH/CRITICAL CVE |

---

## 🛡️ Security Decisions

| Decision | Why |
| :--- | :--- |
| **Actions pinned to commit SHAs, the Trivy image pinned to a digest, gitleaks verified by SHA-256** | Tags are mutable. A hijacked tag can ship malicious code into CI. The Trivy image is the one that runs inside the pipeline with access to the Docker socket, so it is pinned by tag **and** digest. Base images use tags only — see [Known Limitations](#️-known-limitations--roadmap). |
| **`permissions: contents: read` in CI** | Least privilege for the workflow token. |
| **Non-root containers** | Backend runs as UID 10001; frontend uses `nginx-unprivileged` on port 8080. A container escape starts without root. |
| **Pod hardening** | `runAsNonRoot`, `readOnlyRootFilesystem` (writable `/tmp` via `emptyDir` only), `drop: [ALL]` capabilities, `allowPrivilegeEscalation: false`, `seccompProfile: RuntimeDefault`, no service-account token, CPU/memory limits. |
| **Default-deny style NetworkPolicies** | Backend accepts traffic only from frontend pods and the Traefik ingress controller; frontend only from Traefik. |
| **Dedicated `neuroflow` namespace** | Isolation from workloads in `default`. |
| **Restricted CORS** | Origins come from `ALLOWED_ORIGINS` (default `http://localhost:5173`) instead of `*`; the production path is same-origin. |
| **Input validation** | `task` limited to 500 characters, `language` limited to `ka`/`en`: limits prompt-injection surface and API cost. |
| **No internal error leakage** | AI failures return a generic `502`; details go to server logs only. |
| **No secrets in images or git** | `.dockerignore` excludes `.env` and `venv`; secrets come from git-ignored `.env` files or Kubernetes Secrets; gitleaks guards history. |
| **Security headers** | nginx sends `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and hides its version. |

### Checkov results

`checkov -d k8s -d terraform` (v3.2.100): **177 passed, 0 failed, 5 skipped**. Every skip is documented inline as a `checkov.io/skip` annotation:

| Check | Reason |
| :--- | :--- |
| `CKV_K8S_15` (pull policy `Always`) | Images are imported locally into k3d; `Always` would break local deploys. |
| `CKV_K8S_43` (image digest) | Local images have no registry digest. |
| `CKV_K8S_35` (secrets as files) | The API key is read from an env var; file-mounted secrets are on the roadmap. |

### Why Kubernetes?

This app does not need Kubernetes to run. Docker Compose does that fine, including restarts. Kubernetes is here for the parts Compose cannot give:

| Need | Compose | Kubernetes |
| :--- | :--- | :--- |
| Run two containers | ✓ | ✓ |
| Restart on crash | ✓ `restart: unless-stopped` | ✓ |
| Zero-trust network rules between workloads | ✗ | ✓ NetworkPolicy |
| Read-only root filesystem per workload | partial | ✓ `securityContext` |
| Declarative manifests reviewable in a PR | ✗ | ✓ YAML in git |

That is a legitimate reason for a portfolio project as long as it is said plainly. For a real deployment of an app this size, Compose on one host would be simpler and cheaper.

### Trivy risk acceptance

Trivy flagged 6 HIGH/CRITICAL CVEs in nginx 1.30.6 (fixed in 1.30.7, but no `nginx-unprivileged` 1.30.7 image exists yet). All affect features that are **not enabled** here: mail proxy, HTTP/2, HTTP/3, TLS in nginx, and the `resolver` directive. They are listed in [`.trivyignore`](.trivyignore) with a per-CVE justification and an **expiry date**, so CI fails again automatically if the base image is not upgraded in time.

---

## ⚠️ Known Limitations & Roadmap

- **Local only:** runs on Docker Compose and k3d; there is no cloud deployment yet. Terraform uses the `local` provider and describes, rather than provisions, infrastructure.
- **No container registry yet:** images are built locally, so digest pinning and `imagePullPolicy: Always` are not applied to app images.
- **Base images use tags, not digests:** `python:3.12-slim`, `node:20-alpine` and `nginxinc/nginx-unprivileged:1.30.6-alpine` are tag-pinned only. Only the Trivy scanner image is digest-pinned.
- **Secrets:** Kubernetes Secrets are base64-encoded, not encrypted at rest; External Secrets or Sealed Secrets are planned.
- **Gemini SDK:** `google-generativeai` is deprecated; migration to `google-genai` is planned.
- **No TLS** on the local Ingress.
- **Monitoring:** Grafana has a provisioned Prometheus datasource; dashboards and alert rules are still to be added.
- **Overlap with Goblin.tools:** the breakdown feature is not unique. See the note under Product Features for what NeuroFlow does differently.

Next steps: AWS/Azure deployment with Terraform, a container registry with image signing, HTTPS, and Grafana alerting.

---

## 📄 License

[MIT](LICENSE)

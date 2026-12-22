# How NeuroFlow Works

This document explains the project with pictures. Every claim here can be checked against the code or a command.

---

## 1. The idea in one picture

A big, unclear task becomes a small map. At a glance you see what is done, what is happening now, and what comes next.

```
   ✓ Done          →        📍 Now          →       ○ Next
   what you         the only thing          what comes
   finished         you look at            after that
```

The same principle shapes the whole project: the app, the containers, and this documentation.

---

## 2. The screen

![NeuroFlow step map](screenshots/step-map.png)

| Block | What it shows | Why it never moves |
| :--- | :--- | :--- |
| ✓ Done | How many steps are finished, and the last one | Fixed position, so progress is always in the same place |
| 📍 Now | Exactly one step | Fixed position, marked `aria-current="step"` |
| ○ Next | The step after this one | Fixed position, so you can see what is coming |

Three buttons sit under the map:

```
[ ✓ Done ]   mark the current step finished; Next slides into Now
[ 🪄 Too hard, split it ]   replace the current step with 4 smaller ones
[ ▶ Start ]   run the timer for the current step
```

---

## 2b. Two modes, one engine

The same three blocks drive two different jobs. Only the content changes.

```
                        🎯 Focus                        📚 Learn
What "Now" holds        one micro-step of a task         one quest of a topic
Where steps come from   AI breakdown, then the user      a curated list in data/
Time scale              one session                      weeks
Reward                  a checked box                    XP, then a level
What is stored          neuroflow_missions               neuroflow_learning
```

```
                        ┌─────────────┐
   task / quest list ──>│  StepMap    │──> ✓ Done → 📍 Now → ○ Next
                        └─────────────┘
                               │
                        ┌─────────────┐
                        │  Timer      │  Focus: separate card, any task
                        └─────────────┘  Learn: Start button on the Now quest
```

The learning track is data, not code:

```ts
// frontend/src/data/dockerQuests.ts
export const dockerTrack: LearningTrack = {
  id: 'docker',
  name: 'Docker',
  aim: { ka: '...', en: '...' },
  quests: [{ id: 'docker-01', title: { ka: '...', en: '...' }, minutes: 5, xp: 10 }, ...],
}
```

The engine never learns what Docker is. A second topic (Kubernetes, Python, anything) is only a new object in that array.

### The learning loop

```
[▶ Start 5 min] → timer runs for THIS quest → 00:00 → "Done?" → ✓ → +10 XP → next quest becomes Now
                                                              ↓
                                                        ✗ → stay on the same quest
```

Three rules that keep it honest:

| Rule | Why |
| :--- | :--- |
| Level is derived (`floor(xp / 100) + 1`), never stored | XP and level can never disagree |
| Completing the same quest twice adds no XP | Guards against double clicks and reloads |
| A split sub-step is ticked individually | Splitting a quest must not skip the work |

### Where the content comes from

Every quest is written by hand and checked against the Docker documentation. Nothing is generated at runtime, because a learning tool that teaches a wrong command loses trust faster than it gains users. AI is used only for "Too hard, split it", where the user already sees the result and can judge it.

---

```
Browser                nginx (frontend)        FastAPI (backend)        Google Gemini
   |                        |                       |                       |
   |  POST /api/breakdown   |                       |                       |
   |----------------------->|                       |                       |
   |                        |  proxy to :8000       |                       |
   |                        |---------------------->|                       |
   |                        |                       |  prompt + JSON mode   |
   |                        |                       |---------------------->|
   |                        |                       |   4 micro-steps       |
   |                        |                       |<----------------------|
   |                        |  { task, category,    |                       |
   |                        |    steps[] }          |                       |
   |                        |<----------------------|                       |
   |   JSON response        |                       |                       |
   |<-----------------------|                       |                       |
```

The frontend always calls `/api/...` on the **same origin**. Three things make that work:

| Where | What routes the request |
| :--- | :--- |
| Docker Compose | nginx `proxy_pass http://neuroflow-backend:8000` |
| Kubernetes | Ingress path `/api` → Service `neuroflow-backend:8000` |
| Local dev | Vite dev-server proxy to `localhost:8000` |

Because of this, the browser never needs CORS in production, and no API URL is hardcoded in the frontend.

### When the AI is not available

The app does not break. `breakdownTask` in `frontend/src/utils/breakdown.ts` falls back to a local template:

```
try    → POST /api/breakdown
         ├─ ok, steps found      → use the AI steps
         └─ error / empty answer → catch
catch  → detectIntent(task)      → 'code' | 'study' | 'clean' | ...
       → generateMicroSteps(...)  → 4 template steps, no network
```

So the app works with no API key, offline, or when Gemini is down. The steps are less specific, but the flow still works.

---

## 4. Two containers, both unprivileged

```
┌──────────────────────────────┐        ┌──────────────────────────────┐
│ Frontend                     │        │ Backend                      │
│ nginx-unprivileged:1.30.6    │        │ python:3.12-slim             │
│ runs as UID 101              │        │ runs as UID 10001 (appuser)  │
│ listens on 8080              │───────>│ listens on 8000              │
│ serves static files          │  /api  │ talks to Gemini              │
└──────────────────────────────┘        └──────────────────────────────┘
```

Why non-root matters: if someone finds a bug that lets them run code inside the container, they land as an ordinary user, not as root.

```
Without non-root                     With non-root
root inside container                uid=10001 inside container
   ↓                                    ↓
container escape = root on host      container escape = an ordinary user
```

### Verified, not assumed

```bash
$ docker run --rm neuroflow-backend:v2 id
uid=10001(appuser) gid=10001(appuser) groups=10001(appuser)

$ kubectl exec -n neuroflow deploy/neuroflow-backend -- id
uid=10001(appuser) gid=10001(appuser) groups=10001(appuser)

$ kubectl exec -n neuroflow deploy/neuroflow-frontend -- id
uid=10001 gid=10001 groups=10001
```

---

## 5. The same app, four security layers

Each layer catches something the previous one does not.

```
   1. CI scans        →  a bad image or manifest never reaches a cluster
         ↓
   2. Container       →  if code runs, it runs as a normal user
         ↓
   3. Pod security    →  even inside the pod, the filesystem is read-only
         ↓
   4. Network policy  →  even if the pod is compromised, it cannot reach other pods
```

| Layer | Setting | What it stops |
| :--- | :--- | :--- |
| CI | Trivy fails on fixable HIGH/CRITICAL | Shipping a known-vulnerable base image |
| CI | Checkov must report 0 failed checks | A manifest with missing security context |
| CI | gitleaks over full history | A leaked API key in a commit |
| Container | `USER 10001` / `USER 101` | Root inside the container |
| Pod | `readOnlyRootFilesystem: true` | Writing a backdoor into the app directory |
| Pod | `drop: [ALL]` capabilities | Raw sockets, changing file ownership, mounting |
| Pod | `automountServiceAccountToken: false` | Talking to the Kubernetes API |
| Pod | `seccompProfile: RuntimeDefault` | Unusual syscalls |
| Network | Ingress-only NetworkPolicies | A compromised pod reaching other services |

### Verified in the running cluster

```bash
$ kubectl exec -n neuroflow deploy/neuroflow-backend -- touch /app/x
touch: cannot touch '/app/x': Read-only file system

$ kubectl exec -n neuroflow deploy/neuroflow-backend -- ls /var/run/secrets/kubernetes.io/serviceaccount
ls: cannot access '...': No such file or directory

$ kubectl exec -n neuroflow deploy/neuroflow-backend -- grep Seccomp /proc/self/status
Seccomp: 2          # 2 = filtered, RuntimeDefault is active
```

### The network policy, tested from both sides

```
frontend pod  ──/api──>  backend pod        ✓ allowed  (label app=neuroflow-frontend)
Traefik       ──/api──>  backend pod        ✓ allowed  (kube-system + traefik labels)
random pod    ────────>  backend pod        ✗ refused  (no matching label)
```

```bash
# Allowed path
$ kubectl exec -n neuroflow deploy/neuroflow-frontend -- \
    wget -q -O- http://neuroflow-backend:8000/api/health
{"status":"healthy","service":"neuroflow-backend"}

# Blocked path: a pod with an unrelated label
$ kubectl run nettest --image=busybox:1.36 -n neuroflow --labels=app=net-test ...
$ kubectl logs nettest -n neuroflow
wget: can't connect to remote host (10.43.121.147): Connection refused
```

The refusal is the proof. Without the policy, that pod would have reached the backend.

---

## 6. Why Kubernetes?

Honest answer: **this app does not need Kubernetes.**

| What the app needs | Does Compose do it? | Does Kubernetes add it? |
| :--- | :--- | :--- |
| Run two containers | Yes | Yes |
| Restart on crash | Yes (`restart: unless-stopped`) | Yes |
| Serve on a port | Yes | Yes |
| Zero-trust network rules | No | **Yes (NetworkPolicy)** |
| Read-only root filesystem per workload | Partly | **Yes (securityContext)** |
| Declarative, reviewable manifests | No | **Yes (YAML in git)** |

Kubernetes is here for the last three rows, and because learning it is a goal of this project. That is a legitimate reason for a portfolio project, as long as it is stated plainly. For a real production deployment of an app this size, Docker Compose on a single host would be the simpler and cheaper choice.

---

## 7. What CI checks, and why in this order

```
push / pull request
        │
        ├── backend-test    pytest: validation, error paths, mocked Gemini, metrics
        ├── frontend-check  ESLint + production build
        ├── iac-scan        Checkov on k8s/ and terraform/
        ├── secret-scan     gitleaks over the full git history
        └── image-scan      build both images, then Trivy HIGH/CRITICAL
                            (runs only after tests and build pass)
```

Cheap and fast checks run first. The image build and scan run last, because they are the slowest and they depend on the code compiling.

### Pinning: what is pinned, and what is not

| Thing | Pinned? | How |
| :--- | :--- | :--- |
| GitHub Actions | Yes | Full commit SHA, with the version in a comment |
| Trivy image | Yes | Tag **and** digest (`aquasec/trivy:0.60.0@sha256:...`) |
| gitleaks binary | Yes | Version plus SHA-256 checksum check before use |
| Python and Node base images | Partly | Major/minor tag (`python:3.12-slim`), no digest |
| App images | No | Built locally; no registry, so no digest to pin |

Tags can be moved; digests cannot. The Trivy image is pinned by digest because a compromised tag there would run inside CI with access to the Docker socket. The app images are not pinned because they never leave the local machine — that is listed as a known limitation, not hidden.

---

## 8. Known trade-offs

| Trade-off | Reason | What would fix it |
| :--- | :--- | :--- |
| No TLS on the local Ingress | Local only, no domain | cert-manager with a real domain |
| Secrets are base64, not encrypted | Kubernetes Secrets are not encrypted at rest by default | Sealed Secrets or External Secrets |
| No container registry | Keeps the project free and local | GHCR with digest pinning and signing |
| 6 nginx CVEs accepted until 2027-01-18 | No `nginx-unprivileged` 1.30.7 image exists yet; all 6 affect features this app does not enable | Upgrade the base image when it is published |
| No Grafana dashboards yet | The datasource is provisioned; dashboards are a next step | Add one dashboard JSON and one alert rule |

---

## 9. Reading the repo

```
backend/          FastAPI app, Dockerfile, tests
frontend/         React app, Dockerfile, nginx.conf
k8s/              Deployments, Services, Ingress, NetworkPolicies
terraform/        Local provider: describes the target infrastructure
monitoring/       Prometheus scrape config, Grafana datasource
.github/          CI pipeline
docs/             This document
```

The order above is also the order to read it in: start at `backend/main.py`, then `frontend/src/App.tsx`, then `k8s/neuroflow.yaml`, then `.github/workflows/ci.yml`.

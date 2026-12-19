# APIWatch

A Dockerised API Monitoring and Observability Platform built with the MERN stack.

---

## 1. Project Title & Description

**APIWatch** is a full-stack API monitoring and observability platform designed to help developers register HTTP endpoints, run automated and manual active health checks with SSRF protection, and analyze real-time traffic and latency telemetry through a unified dark-themed dashboard.

---

## 2. Problem Statement & Project Objectives

Modern backend services rely on multiple internal and external HTTP APIs. Without centralized visibility, teams struggle to detect degraded endpoints (`SLOW`), outages (`DOWN`), and traffic error spikes before users are impacted.

**Objectives:**
- Provide a clean endpoint registry for registering and managing monitored HTTP APIs.
- Automate periodic active health probing (`UP` / `SLOW` / `DOWN`) without blocking the Express event loop.
- Protect the server from Server-Side Request Forgery (SSRF) when monitoring user-supplied URLs.
- Capture real incoming application traffic separately from synthetic health probes and visualize it with MongoDB aggregations and Recharts.

---

## 3. Features

- **Endpoint Registry (Phase 1):** Register, search, filter, list, and delete monitored HTTP endpoints (`GET`, `POST`, `PUT`, `DELETE`) with configurable `slowThresholdMs` and `isActive` flags.
- **Active Health Monitoring (Phase 2):**
  - 60-second background scheduler checking active endpoints concurrently.
  - Manual **Check Now** triggers with in-flight overlap protection (`409 Conflict` for concurrent checks on the same endpoint).
  - `UP` / `SLOW` / `DOWN` classification and expandable per-endpoint check history.
  - SSRF protection validating URLs, IP ranges, and DNS resolutions.
- **Traffic Telemetry & Analytics (Phase 3):**
  - Non-blocking `trafficTracker` middleware in `demo-api` using `process.hrtime.bigint()`.
  - Probe exclusion via `x-apiwatch-probe: true` header so active health checks never pollute traffic metrics.
  - MongoDB aggregation APIs with `1h`, `24h`, and `7d` time-range filtering.
  - Standalone traffic generator script supporting controlled concurrency (`50` / `100`+ requests).
  - Interactive Recharts visualizations with 15-second automatic background polling.

---

## 4. Technology Stack

- **Frontend:** React 18, Vite 6, Tailwind CSS 4, Axios, React Router DOM 7, Lucide React, Recharts
- **Backend:** Node.js 20, Express.js 4, Mongoose 8, Helmet, CORS, Morgan, dotenv
- **Demo Target API:** Node.js 20, Express.js 4
- **Database:** MongoDB 7 (persisted via Docker named volume)
- **Infrastructure:** Docker & Docker Compose

---

## 5. System Architecture

```text
+-------------------+         HTTP / REST          +----------------------+
|   React Client    | <--------------------------> |   APIWatch Server    |
|  (Vite :5173)     |                              |   (Express :5000)    |
+-------------------+                              +----------------------+
                                                      |        ^       |
                                  Active Probes       |        |       | MongoDB
                             (x-apiwatch-probe: true) |        |       | Mongoose
                                                      v        |       v
+-------------------+         HTTP Traffic         +----------------------+    +------------+
| Traffic Generator | -------------------------->  |      Demo API        |    |  MongoDB   |
| (CLI / Host)      |                              |   (Express :5001)    |    |  (:27017)  |
+-------------------+                              +----------------------+    +------------+
                                                     Async POST /api/telemetry/ingest
```

---

## 6. Architecture & Data-Flow Explanation

1. **Endpoint Registration:** Users submit an API target via the React modal (`POST /api/endpoints`). `validateEndpoint` checks required fields and runs `validateSafeUrl` before persisting to `MonitoredEndpoint`.
2. **Active Probing:** Every 60 seconds (and on manual `Check Now`), `monitoringService` re-validates the URL via DNS/SSRF checks, sends an HTTP request with `x-apiwatch-probe: true` and a 10-second `AbortController` timeout, records an immutable `HealthCheck` document, and updates the latest status fields on `MonitoredEndpoint`.
3. **Traffic Telemetry:** Incoming requests to `demo-api` are timed in `trafficTracker`. Requests with `x-apiwatch-probe: true` are ignored. On `res.on('finish')`, `demo-api` fires an asynchronous `POST /api/telemetry/ingest` request (with a `2000ms` timeout and `16kb` payload limit) to store a `TrafficEvent`.
4. **Analytics Aggregation:** `analyticsController` queries `TrafficEvent` using MongoDB `$match`, `$group`, and `$dateTrunc` pipelines across `1h`, `24h`, and `7d` windows.

---

## 7. Project Folder Structure

```text
apiwatch/
├── client/
│   ├── Dockerfile
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── components/       # AddApiModal, AppShell, EndpointList, OverviewStats, Sidebar, StatusBadge
│       ├── pages/            # DashboardPage, AnalyticsPage
│       └── services/         # api.js, endpointService.js, analyticsService.js
├── server/
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       ├── config/           # db.js
│       ├── controllers/      # endpointController.js, monitoringController.js, telemetryController.js, analyticsController.js
│       ├── middleware/       # errorHandler.js, validateEndpoint.js, validateTelemetry.js
│       ├── models/           # MonitoredEndpoint.js, HealthCheck.js, TrafficEvent.js
│       ├── routes/           # healthRoutes.js, endpointRoutes.js, monitoringRoutes.js, telemetryRoutes.js, analyticsRoutes.js
│       ├── services/         # monitoringService.js
│       ├── utils/            # ssrfGuard.js
│       ├── app.js
│       └── server.js
├── demo-api/
│   ├── Dockerfile
│   ├── package.json
│   ├── scripts/              # generateTraffic.js
│   └── src/
│       ├── middleware/       # errorHandler.js, trafficTracker.js
│       ├── routes/           # healthRoutes.js, demoRoutes.js
│       ├── app.js
│       └── server.js
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

---

## 8. Docker Setup & Installation Instructions

1. **Clone the repository and create `.env`:**
   ```bash
   cp .env.example .env
   ```
2. **Build and start all four services:**
   ```bash
   docker compose up --build -d
   ```
3. **Verify running containers:**
   ```bash
   docker compose ps
   ```
4. **Access the application:**
   - Endpoint Monitoring Dashboard: `http://localhost:5173`
   - Traffic Analytics Dashboard: `http://localhost:5173/analytics`
   - Backend Health Check: `http://localhost:5000/health`
   - Demo API Health Check: `http://localhost:5001/health`
5. **Generate sample traffic (optional):**
   ```bash
   docker compose exec demo-api node scripts/generateTraffic.js --count=60 --concurrency=5
   ```
6. **Stop the application:**
   ```bash
   docker compose down
   ```

---

## 9. Environment Variable Configuration

| Variable | Default | Description |
|---|---|---|
| `NODE_ENV` | `development` | Node.js runtime environment |
| `CLIENT_PORT` | `5173` | Host port for Vite frontend |
| `VITE_API_BASE_URL` | `http://localhost:5000` | Backend base URL used by browser Axios requests |
| `SERVER_PORT` | `5000` | Host port for main Express backend |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin for backend |
| `MONGO_URI` | `mongodb://mongo:27017/apiwatch` | MongoDB connection string |
| `MONITOR_INTERVAL_MS` | `60000` | Active monitoring scheduler interval (ms) |
| `MONITOR_TIMEOUT_MS` | `10000` | HTTP timeout for active health probes (ms) |
| `SSRF_ALLOWLIST_HOSTS` | `demo-api` | Comma-separated hostnames allowlisted for local Docker testing (leave empty in production) |
| `DEMO_API_PORT` | `5001` | Host port for `demo-api` |

---

## 10. API Endpoint Documentation

### System Health
- `GET /health` — Returns backend status and MongoDB connection state.

### Endpoint Registry
- `POST /api/endpoints` — Register a new endpoint (`201`).
- `GET /api/endpoints` — Retrieve all registered endpoints with latest health state (`200`).
- `GET /api/endpoints/:id` — Retrieve a single endpoint by ID (`200`, `400`, `404`).
- `DELETE /api/endpoints/:id` — Delete an endpoint and its associated `HealthCheck` records (`200`, `400`, `404`).

### Active Monitoring
- `POST /api/endpoints/:id/check` — Trigger a manual health check (`200`, `409` if check already in progress).
- `GET /api/endpoints/:id/health` — Retrieve latest health status, latency, HTTP code, error, and timestamp.
- `GET /api/endpoints/:id/history?limit=20` — Retrieve recent `HealthCheck` history records (`1–100`).
- `GET /api/monitoring/summary` — Retrieve real counts of `UP`, `SLOW`, `DOWN`, `unchecked`, and `latestCheckAt`.

### Telemetry & Analytics
- `POST /api/telemetry/ingest` — Validate and ingest a `TrafficEvent` (`201`, `400`, `413`).
- `GET /api/analytics/overview?range=1h|24h|7d` — Total, successful, failed requests, avg latency, success/failure rates.
- `GET /api/analytics/status-distribution?range=1h|24h|7d` — HTTP status code distribution.
- `GET /api/analytics/endpoint-performance?range=1h|24h|7d` — Per-path request counts, avg/max latency.
- `GET /api/analytics/volume?range=1h|24h|7d` — Time-bucketed request and error counts.
- `GET /api/analytics/recent-traffic?range=1h|24h|7d&limit=25` — Recent `TrafficEvent` logs.

---

## 11. Database Models & Data Storage

1. **`MonitoredEndpoint` (`monitoredendpoints`):** Stores endpoint configuration (`name`, `url`, `method`, `slowThresholdMs`, `isActive`) and denormalized latest monitoring state (`latestStatus`, `latestResponseTime`, `latestHttpStatusCode`, `latestErrorMessage`, `lastCheckedAt`) for fast dashboard reads.
2. **`HealthCheck` (`healthchecks`):** Immutable append-only log of every active probe (`endpointId`, `status`, `responseTime`, `httpStatusCode`, `errorMessage`, `checkedAt`). Indexed on `{ endpointId: 1, checkedAt: -1 }` and `{ checkedAt: -1 }`.
3. **`TrafficEvent` (`trafficevents`):** Separate collection storing normal application traffic (`serviceName`, `method`, `path`, `statusCode`, `responseTime`, `requestId`, `timestamp`). Indexed on `{ timestamp: -1 }`, `{ serviceName: 1, timestamp: -1 }`, and `{ path: 1, timestamp: -1 }`.

---

## 12. Active Monitoring Explanation

- The scheduler starts in [server.js](file:///c:/Users/suraj%20doifode/Desktop/apiwatch/server/src/server.js) only after MongoDB connects and Express begins listening.
- Every 60 seconds, `runScheduledChecks()` queries `MonitoredEndpoint.find({ isActive: true })` and runs checks via `Promise.allSettled`.
- Status classification:
  - `UP`: `2xx` status and `responseTime <= slowThresholdMs`
  - `SLOW`: `2xx` status and `responseTime > slowThresholdMs`
  - `DOWN`: non-`2xx` status, network/DNS error, SSRF block, or `AbortController` timeout (`10000ms`).
- An in-memory `inFlightChecks` `Set` prevents overlapping checks on the same endpoint.

---

## 13. Traffic Telemetry & Analytics Explanation

- `demo-api` attaches `trafficTracker` middleware globally, measuring request duration with `process.hrtime.bigint()`.
- Monitoring probes carrying `x-apiwatch-probe: true` are bypassed immediately so synthetic checks never appear in traffic analytics.
- On `res.on('finish')`, `demo-api` captures `req.originalUrl.split('?')[0]`, `res.statusCode`, and `responseTime`, and posts the event asynchronously to `POST /api/telemetry/ingest`.
- `getRequestVolume` buckets traffic via MongoDB `$dateTrunc` into **5-minute** (`1h`), **1-hour** (`24h`), and **1-day** (`7d`) intervals.

---

## 14. Screenshots

> *Place captured UI screenshots from `http://localhost:5173` and `http://localhost:5173/analytics` under `docs/screenshots/`:*
> - `docs/screenshots/endpoint-monitoring.png` — Endpoint Monitoring dashboard
> - `docs/screenshots/endpoint-history.png` — Expanded health-check history
> - `docs/screenshots/traffic-analytics.png` — Traffic Analytics charts & recent traffic log

---

## 15. Testing Methodology & Actual Test Results

All backend, Docker, and build tests were executed directly against the running Docker Compose stack:

- **Docker & Persistence:** All 4 containers (`apiwatch-mongo` healthy, `apiwatch-server`, `apiwatch-demo-api`, `apiwatch-client`) started cleanly; data persisted across `docker compose restart server` (`6` endpoints and `157` -> `217` -> `237` traffic events retained).
- **Phase 1 (CRUD & Validation):** Verified `POST`, `GET`, `GET /:id`, `DELETE` against MongoDB; invalid URLs, missing fields, and invalid ObjectIds returned `400`.
- **Phase 2 (Monitoring & SSRF):**
  - Verified `UP` (`99ms`, `200`), `SLOW` (`1509ms` > `500ms`, `200`), and `DOWN` (`500`, `ENOTFOUND`, `10011ms` timeout).
  - Concurrent `POST /check` returned `409 Conflict` for overlapping checks.
  - 60s scheduler checked all 5 active endpoints and skipped the inactive endpoint (`historyCount=0`).
  - SSRF guard rejected `localhost`, `127.0.0.1`, `169.254.169.254`, `192.168.1.1`, `10.0.0.1`, and `ftp://` with `400`.
- **Phase 3 (Traffic & Analytics):**
  - Verified empty overview (`0`s), malformed telemetry rejections (`400`), and Phase 2 probe exclusion (`totalRequests` unchanged).
  - Executed traffic generator runs (`50`, `100`, and `60` requests at concurrency `5`); MongoDB `trafficevents.countDocuments()` and `/api/analytics/overview` reconciled 100% (`157` + `60` = `217`, `successful: 126 + 48 = 174`, `failed: 31 + 12 = 43`).
- **Frontend Production Build (`npm run build`):** Passed in `4.81s` (`2075` modules, code-split `index` `285.45 kB` and `AnalyticsPage` `422.30 kB`).
- **Browser Automation:** Not executed in this session because Chrome remote debugging (`DevToolsActivePort`) was not active.

---

## 16. Security Measures & Known Limitations

**Security Measures:**
- SSRF guard blocking private/loopback/link-local/CGNAT/metadata IPv4 & IPv6 addresses, validating DNS records, and disabling HTTP redirects (`redirect: 'manual'`).
- Strict input validation on endpoint registration and telemetry ingestion, with a `16kb` JSON body limit on `/api/telemetry`.
- `helmet()` security headers, `CLIENT_URL` CORS restriction, `.env` excluded via `.gitignore`, and masked `5xx` error messages.

**Known Limitations:**
- No user authentication or RBAC (by project scope).
- Narrow DNS TOCTOU window in `validateSafeUrl` without socket-level IP pinning.
- `SSRF_ALLOWLIST_HOSTS=demo-api` is enabled in `docker-compose.yml` for local Docker testing and must be unset in production.
- In-memory `inFlightChecks` lock assumes a single `server` instance.

---

## 17. AI-Assisted Development Experience

APIWatch was developed iteratively across four structured phases using AI-assisted engineering for scaffolding, backend/frontend integration, SSRF validation design, MongoDB aggregation pipelines, and UI/UX refinement—with each phase verified against live Docker containers and MongoDB queries.

---

## 18. Code0 Development Activities

> *Template — populate only with genuinely completed and independently verified Code0 activities.*

1. **Activity 1:** *[Pending — describe verified Code0 task, prompt/action, and outcome]*
2. **Activity 2:** *[Pending — describe verified Code0 task, prompt/action, and outcome]*
3. **Activity 3:** *[Pending — describe verified Code0 task, prompt/action, and outcome]*

---

## 19. Future Improvements

- JWT/OAuth authentication and multi-user workspaces.
- Webhook/Slack/email alerting on `DOWN` or `SLOW` state transitions.
- Socket-level IP pinning in `undici` dispatcher for zero-TOCTOU SSRF protection.
- Automated Vitest + Supertest CI pipeline.

---

## 20. Author Information

- **Author:** Suraj Doifode
- **Email:** suraj.22310257@viit.ac.in
- **GitHub:** [Suraj-Doifode](https://github.com/Suraj-Doifode)

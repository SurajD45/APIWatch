# APIWatch

![Node.js](https://img.shields.io/badge/Node.js-20-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![MongoDB](https://img.shields.io/badge/MongoDB-7-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Docker Compose](https://img.shields.io/badge/Docker%20Compose-4%20Services-2496ED?style=flat-square&logo=docker&logoColor=white)

A Dockerised API Monitoring and Observability Platform built with the MERN stack.

---

## Table of Contents

1. [Project Title & Introduction](#1-project-title--introduction)
2. [Project Overview](#2-project-overview)
3. [Problem Statement](#3-problem-statement)
4. [Project Objectives](#4-project-objectives)
5. [Key Features](#5-key-features)
6. [Technology Stack](#6-technology-stack)
7. [System Architecture](#7-system-architecture)
8. [Architecture Diagrams](#8-architecture-diagrams)
9. [Application Screenshots](#9-application-screenshots)
10. [How APIWatch Works](#10-how-apiwatch-works)
11. [Active Monitoring](#11-active-monitoring)
12. [Passive Traffic Tracking](#12-passive-traffic-tracking)
13. [Analytics and Metrics](#13-analytics-and-metrics)
14. [Project Structure](#14-project-structure)
15. [Database Design & MongoDB Models](#15-database-design--mongodb-models)
16. [API Documentation](#16-api-documentation)
17. [Local Setup](#17-local-setup)
18. [Docker Setup](#18-docker-setup)
19. [Environment Variables](#19-environment-variables)
20. [Testing and Verification](#20-testing-and-verification)
21. [Security Considerations](#21-security-considerations)
22. [Known Limitations](#22-known-limitations)
23. [AI-Assisted Development Experience](#23-ai-assisted-development-experience)
24. [Code0 Development Activities](#24-code0-development-activities)
25. [Future Improvements](#25-future-improvements)
26. [Author Information](#26-author-information)

---

## 1. Project Title & Introduction

**APIWatch** is a self-hostable, Dockerised API monitoring and observability platform built with MongoDB, Express.js, React, and Node.js. It combines **synthetic active health probing** with **non-blocking passive traffic telemetry** so developers can track endpoint uptime, latency thresholds, HTTP error distributions, and live traffic volume from a single dashboard.

---

## 2. Project Overview

APIWatch is structured as a four-service monorepo orchestrated with Docker Compose:
- **`client` (`:5173`)**: React + Vite + Tailwind CSS observability UI with two main views (`Endpoint Monitoring` and `Traffic Analytics`).
- **`server` (`:5000`)**: Express + Mongoose backend managing endpoint registration, the 60-second active monitoring scheduler, SSRF validation, telemetry ingestion, and MongoDB analytics aggregations.
- **`demo-api` (`:5001`)**: Standalone Express target service instrumented with passive request-tracking middleware and test routes (`/demo/ok`, `/demo/slow`, `/demo/error`, `/demo/timeout`, `/demo/echo`).
- **`mongo` (`:27017` internal)**: MongoDB 7 instance storing `MonitoredEndpoint`, `HealthCheck`, and `TrafficEvent` collections on a persistent named volume.

---

## 3. Problem Statement

When operating distributed HTTP APIs, developers need visibility into two distinct questions:
1. **Availability & Latency (Synthetic):** Are registered endpoints reachable right now, and are they responding within acceptable latency thresholds?
2. **Real Traffic Behavior (Passive):** How much real traffic is hitting each route, what HTTP status codes are being returned, and which endpoints are experiencing high latency or errors?

Combining synthetic probes and real traffic into a single unseparated counter corrupts traffic analytics. APIWatch solves this by isolating active health checks (`HealthCheck`) from passive application telemetry (`TrafficEvent`).

---

## 4. Project Objectives

- Build a clean CRUD registry for HTTP endpoints with input and SSRF validation.
- Implement a non-blocking, overlap-safe active monitoring engine with `UP`, `SLOW`, and `DOWN` classification and persistent check history.
- Instrument an Express service (`demo-api`) with high-resolution passive traffic telemetry that adds negligible latency and excludes active monitoring probes.
- Aggregate real traffic metrics in MongoDB across `1h`, `24h`, and `7d` time windows and visualize them with Recharts.
- Package the entire stack reproducibly with Docker Compose.

---

## 5. Key Features

- **Endpoint Registry:** Register, search, filter by health status (`ALL`, `UP`, `SLOW`, `DOWN`, `Unchecked`), and delete endpoints.
- **Automated & Manual Health Checks:** 60-second background scheduler for active endpoints plus on-demand `Check Now` triggers with in-flight overlap prevention (`409 Conflict`).
- **Health-Check History:** Immutable per-endpoint check logs expandable directly inside the Endpoint Monitoring table.
- **SSRF Protection:** Protocol restriction (`http`/`https`), private/loopback/metadata IPv4 & IPv6 blocking, DNS resolution validation, and disabled redirects (`redirect: 'manual'`).
- **Passive Traffic Telemetry:** `process.hrtime.bigint()` timing and async fire-and-forget ingestion (`POST /api/telemetry/ingest` with `16kb` payload cap).
- **Probe Exclusion:** Monitoring probes send `x-apiwatch-probe: true`, which `trafficTracker` skips so probes never inflate traffic counts.
- **Analytics Dashboard:** Overview KPIs, 4 Recharts visualizations, Recent Traffic Log, `1h`/`24h`/`7d` filters, and 15-second automatic polling.
- **Traffic Generator:** Standalone CLI script (`demo-api/scripts/generateTraffic.js`) supporting configurable request counts (`50`, `100`, etc.) and controlled concurrency.

---

## 6. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite 6, Tailwind CSS 4, Axios, React Router DOM 7, Lucide React, Recharts 2 |
| **Backend** | Node.js 20, Express.js 4, Mongoose 8, Helmet, CORS, Morgan, dotenv |
| **Demo API** | Node.js 20, Express.js 4 |
| **Database** | MongoDB 7 |
| **Infrastructure** | Docker, Docker Compose |

---

## 7. System Architecture

APIWatch separates control-plane operations (endpoint management and scheduled probing) from data-plane telemetry (passive request tracking):
- The **React Client** runs in the user's browser and communicates with the **APIWatch Server** over `http://localhost:5000`.
- Inside the Docker network (`apiwatch-network`), the **APIWatch Server** probes **Demo API** using its Docker service name (`http://demo-api:5001/...`) and connects to **MongoDB** via `mongodb://mongo:27017/apiwatch`.
- **Demo API** forwards passive traffic events asynchronously to **APIWatch Server** at `http://server:5000/api/telemetry/ingest`.

---

## 8. Architecture Diagrams

Detailed diagram sources are stored in [`docs/diagrams/`](docs/diagrams/).

### 8.1 High-Level System Architecture ([source](docs/diagrams/01-system-architecture.md))

```mermaid
flowchart LR
  User["Developer Browser"] -->|"HTTP :5173"| Client["React + Vite Client"]
  Client -->|"Axios REST :5000"| Server["APIWatch Express Server"]
  TrafficGen["Traffic Generator Script"] -->|"HTTP :5001"| DemoAPI["Demo API (Express)"]
  User -->|"HTTP :5001"| DemoAPI

  subgraph DockerNet["Docker Compose Network (apiwatch-network)"]
    Client
    Server
    DemoAPI
    Mongo[("MongoDB 7 (:27017)")]

    Server -->|"Active Probes (x-apiwatch-probe: true)"| DemoAPI
    DemoAPI -->|"Async POST /api/telemetry/ingest"| Server
    Server -->|"Mongoose Read/Write"| Mongo
  end
```

### 8.2 Active Monitoring Workflow ([source](docs/diagrams/02-active-monitoring-workflow.md))

```mermaid
flowchart TD
  A["1. Register Endpoint (POST /api/endpoints)"] --> B["2. Trigger: 60s Scheduler or Manual Check Now"]
  B --> C{"Already in-flight?"}
  C -- "Yes" --> D["Skip (Scheduled) / 409 Conflict (Manual)"]
  C -- "No" --> E["3. SSRF Validation (Protocol, IP Range, DNS Lookup)"]
  E -- "Blocked / Invalid" --> F["Status = DOWN + Error Message"]
  E -- "Safe" --> G["4. HTTP Request (x-apiwatch-probe: true, 10s Timeout)"]
  G --> H["5. Measure Response Time (performance.now)"]
  H --> I{"6. Classify Status"}
  I -- "2xx and time <= slowThresholdMs" --> J["UP"]
  I -- "2xx and time > slowThresholdMs" --> K["SLOW"]
  I -- "Non-2xx / Network Error / Timeout" --> F
  J --> L["7. Save Immutable HealthCheck Record in MongoDB"]
  K --> L
  F --> L
  L --> M["8. Update Latest Status Fields on MonitoredEndpoint"]
  M --> N["9. React Dashboard Displays Results (60s Poll / Check Now)"]
```

### 8.3 Passive Traffic Tracking Workflow ([source](docs/diagrams/03-passive-traffic-workflow.md))

```mermaid
flowchart TD
  A["1. Client or Traffic Generator Sends Request to Demo API"] --> B{"Has x-apiwatch-probe: true?"}
  B -- "Yes (Phase 2 Health Probe)" --> C["Bypass Telemetry (Excluded from Traffic Analytics)"]
  B -- "No (Normal / Generated Traffic)" --> D["2. trafficTracker Starts High-Res Timer (hrtime.bigint)"]
  D --> E["3. Demo API Route Processes Request"]
  E --> F["4. res.on('finish') Captures Status Code and Latency"]
  F --> G["5. Async Fire-and-Forget POST /api/telemetry/ingest (2s Timeout)"]
  G --> H["6. Server Enforces 16kb Limit & Validates Payload"]
  H -- "Valid" --> I["7. Save TrafficEvent Document in MongoDB"]
  H -- "Invalid" --> J["Return 400 / 413 (Demo API Unaffected)"]
  I --> K["8. Analytics APIs Aggregate TrafficEvent (1h / 24h / 7d)"]
  K --> L["9. Traffic Analytics Page Renders Charts (15s Poll)"]
```

### 8.4 Docker Deployment Architecture ([source](docs/diagrams/05-docker-deployment.md))

```mermaid
flowchart TB
  Host["Host Machine (Browser / CLI)"]

  subgraph Compose["Docker Compose (apiwatch-network bridge)"]
    Client["apiwatch-client\nPort 5173:5173\nVite React Dev Server"]
    Server["apiwatch-server\nPort 5000:5000\nExpress + Scheduler"]
    DemoAPI["apiwatch-demo-api\nPort 5001:5001\nExpress + trafficTracker"]
    Mongo[("apiwatch-mongo\nInternal Port 27017\nMongoDB 7")]
    Vol[("Named Volume\nmongo_data:/data/db")]

    Server -->|"mongodb://mongo:27017/apiwatch"| Mongo
    Mongo --- Vol
    Server -->|"http://demo-api:5001/..."| DemoAPI
    DemoAPI -->|"http://server:5000/api/telemetry/ingest"| Server
  end

  Host -->|"http://localhost:5173"| Client
  Host -->|"http://localhost:5000 (API / Browser)"| Server
  Host -->|"http://localhost:5001 (Demo Traffic)"| DemoAPI
```

---

## 9. Application Screenshots

### Endpoint Monitoring Dashboard
![Endpoint Monitoring Dashboard](docs/screenshots/endpoint-monitoring.png)
*Main Endpoint Monitoring dashboard showing 6 registered APIs, Fleet Health Distribution bar, `UP` / `SLOW` / `DOWN` status counts, manual `Check Now` feedback banner, and status filter controls.*

### Endpoint Health-Check History
![Endpoint Health-Check History](docs/screenshots/health-history.png)
*Expanded `Unreachable` endpoint row displaying the latest 10 `HealthCheck` records, response times, DNS error messages, and timestamps.*

### Traffic Analytics Dashboard (Overview, Volume & Status Distribution)
![Traffic Analytics Dashboard](docs/screenshots/traffic-analytics.png)
*Traffic Analytics overview cards (`237` total requests, `80.17%` success rate, `62 ms` average latency), Request Volume Over Time area chart, and HTTP Status Code Distribution (`200`, `201`, `500`).*

### Endpoint Performance & Recent Traffic Log
![Endpoint Performance and Recent Traffic Log](docs/screenshots/endpoint-performance-and-logs.png)
*Per-endpoint request volume with hover tooltip, average vs. maximum latency comparison (`ms`), and the Recent Traffic Log table.*

### Traffic Generator Execution
> *Pending: A terminal screenshot of `docker compose exec demo-api node scripts/generateTraffic.js` has not been added yet.*

---

## 10. How APIWatch Works

### Active vs. Passive Monitoring
- **Active Monitoring (Synthetic):** APIWatch proactively sends HTTP requests to registered URLs every 60 seconds (or when `Check Now` is clicked). It answers: *"Is the endpoint reachable and fast right now?"*
- **Passive Monitoring (Telemetry):** Middleware inside `demo-api` observes real incoming requests as they complete. It answers: *"How much traffic is arriving, and how is the service performing for actual callers?"*

### Why Health-Check Probes Are Excluded from Traffic Analytics
Phase 2 active probes include the header `x-apiwatch-probe: true`. In `demo-api/src/middleware/trafficTracker.js`, any request with this header returns immediately before attaching a `finish` listener. This guarantees that synthetic health checks never inflate `Total Requests` or skew `Average Response Time` in `TrafficEvent`.

### Why Docker Service Names Are Used Internally
Inside Docker Compose, containers communicate over the `apiwatch-network` bridge using service DNS names (`mongo`, `server`, `demo-api`) because `localhost` inside a container refers to that container itself. Conversely, the React app runs in the host's browser, so `VITE_API_BASE_URL` uses `http://localhost:5000` to reach the mapped host port.

---

## 11. Active Monitoring

- **Status Classification (`server/src/services/monitoringService.js`):**
  - `UP`: HTTP status `200–299` AND `responseTime <= slowThresholdMs`
  - `SLOW`: HTTP status `200–299` AND `responseTime > slowThresholdMs`
  - `DOWN`: Non-`2xx` HTTP status, network/DNS error, SSRF rejection, or request timeout (`MONITOR_TIMEOUT_MS`, default `10000ms`).
- **Response Time Measurement:** Measured in milliseconds using `Math.round(performance.now() - startTime)` around the `fetch()` call.
- **Concurrency & Scheduling:**
  - `startScheduler()` runs in `server.js` only after MongoDB connects and Express binds to port `5000`.
  - Queries `MonitoredEndpoint.find({ isActive: true })` every `MONITOR_INTERVAL_MS` (`60000ms`), skipping inactive endpoints.
  - Uses an in-memory `inFlightChecks` `Set` to prevent overlapping checks on the same endpoint (returning `409 Conflict` for overlapping manual triggers).

---

## 12. Passive Traffic Tracking

- **Middleware (`demo-api/src/middleware/trafficTracker.js`):**
  - Records start time with `process.hrtime.bigint()`.
  - On `res.on('finish')`, computes elapsed milliseconds, extracts the full route path via `req.originalUrl.split('?')[0]`, captures `res.statusCode`, and generates/propagates `x-request-id`.
  - Sends JSON telemetry asynchronously via `fetch()` with a `2000ms` `AbortController` timeout and `.catch(() => {})`, ensuring telemetry failures never block or crash `demo-api`.
- **Ingestion (`server/src/controllers/telemetryController.js`):**
  - Enforces a `16kb` request body limit in `server/src/app.js` and validates `serviceName`, `method`, `path`, `statusCode`, `responseTime`, `requestId`, and `timestamp` in `validateTelemetry.js`.

---

## 13. Analytics and Metrics

All analytics are computed via MongoDB aggregation pipelines in `server/src/controllers/analyticsController.js` over `1h`, `24h`, or `7d` windows:
- **Overview (`GET /api/analytics/overview`):** `$group` calculates `totalRequests`, `successfulRequests` (`statusCode < 400`), `failedRequests` (`statusCode >= 400`), `averageResponseTime`, `successRate`, and `failureRate`.
- **Request Volume (`GET /api/analytics/volume`):** `$dateTrunc` groups events into **5-minute** (`1h`), **1-hour** (`24h`), and **1-day** (`7d`) buckets.
- **Status Distribution (`GET /api/analytics/status-distribution`):** Groups and sorts counts by `statusCode`.
- **Endpoint Performance (`GET /api/analytics/endpoint-performance`):** Groups by `path` to compute `totalRequests`, `successfulRequests`, `failedRequests`, `averageResponseTime`, and `maximumResponseTime`.
- **Frontend Polling:** `AnalyticsPage.jsx` automatically polls all 5 endpoints every 15 seconds with an `isFetchingRef` overlap guard and `Last updated` timestamp.

---

## 14. Project Structure

See [`docs/diagrams/04-project-structure.md`](docs/diagrams/04-project-structure.md) for the diagram view.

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
│       ├── controllers/      # endpointController, monitoringController, telemetryController, analyticsController
│       ├── middleware/       # errorHandler, validateEndpoint, validateTelemetry
│       ├── models/           # MonitoredEndpoint, HealthCheck, TrafficEvent
│       ├── routes/           # healthRoutes, endpointRoutes, monitoringRoutes, telemetryRoutes, analyticsRoutes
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
├── docs/
│   ├── diagrams/             # Mermaid architecture diagrams (01–05)
│   └── screenshots/          # Application screenshots (placeholders)
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

---

## 15. Database Design & MongoDB Models

1. **`MonitoredEndpoint` (`server/src/models/MonitoredEndpoint.js`):**
   - Configuration: `name`, `url`, `method` (`GET`/`POST`/`PUT`/`DELETE`), `slowThresholdMs` (default `2000`), `isActive` (default `true`), `timestamps`.
   - Denormalized latest state: `latestStatus` (`UP`/`SLOW`/`DOWN`/`null`), `latestResponseTime`, `latestHttpStatusCode`, `latestErrorMessage`, `lastCheckedAt`. Storing latest state directly on `MonitoredEndpoint` enables fast O(1) reads on the main dashboard without `$lookup` joins.
2. **`HealthCheck` (`server/src/models/HealthCheck.js`):**
   - Append-only probe history: `endpointId` (ObjectId ref), `status`, `responseTime`, `httpStatusCode`, `errorMessage`, `checkedAt`.
   - Indexes: `{ endpointId: 1, checkedAt: -1 }`, `{ checkedAt: -1 }`.
3. **`TrafficEvent` (`server/src/models/TrafficEvent.js`):**
   - Separate collection for passive traffic: `serviceName`, `method`, `path`, `statusCode`, `responseTime`, `requestId`, `timestamp`.
   - Indexes: `{ timestamp: -1 }`, `{ serviceName: 1, timestamp: -1 }`, `{ path: 1, timestamp: -1 }`.

### MongoDB Persistence
Docker Compose mounts the named volume `mongo_data:/data/db` onto `apiwatch-mongo`. Restarting or recreating `server`, `client`, or `demo-api` preserves all registered endpoints, health-check history, and traffic events.

---

## 16. API Documentation

### System Health
| Method | Path | Purpose |
|---|---|---|
| `GET` | `/health` | Backend and MongoDB connection status (`server` on `:5000` and `demo-api` on `:5001`). |

### Endpoint Registry & Active Monitoring
| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/endpoints` | Register a monitored endpoint (`201` on create, `400` on validation/SSRF failure). |
| `GET` | `/api/endpoints` | List all registered endpoints with latest monitoring fields (`200`). |
| `GET` | `/api/endpoints/:id` | Retrieve a single endpoint by ID (`200`, `400`, `404`). |
| `DELETE` | `/api/endpoints/:id` | Delete an endpoint and its `HealthCheck` records (`200`, `400`, `404`). |
| `POST` | `/api/endpoints/:id/check` | Trigger an immediate manual health check (`200`, `409` if in progress). |
| `GET` | `/api/endpoints/:id/health` | Retrieve latest health state for an endpoint (`200`). |
| `GET` | `/api/endpoints/:id/history?limit=20` | Retrieve recent `HealthCheck` records (`1–100`). |
| `GET` | `/api/monitoring/summary` | Retrieve real `UP`, `SLOW`, `DOWN`, `unchecked`, and `latestCheckAt` counts. |

**Example `POST /api/endpoints` Request:**
```json
{
  "name": "Demo Health Check",
  "url": "http://demo-api:5001/demo/ok",
  "method": "GET",
  "slowThresholdMs": 2000
}
```

**Example `POST /api/endpoints/:id/check` Response (`200`):**
```json
{
  "status": "success",
  "data": {
    "endpointId": "6b266ea68509645ab83ab71b",
    "status": "UP",
    "responseTime": 99,
    "httpStatusCode": 200,
    "errorMessage": null,
    "checkedAt": "2026-12-19T11:46:40.123Z"
  }
}
```

### Telemetry Ingestion & Traffic Analytics
| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/telemetry/ingest` | Validate (`16kb` max) and store a `TrafficEvent` (`201`, `400`, `413`). |
| `GET` | `/api/analytics/overview?range=1h\|24h\|7d` | Total, successful, failed requests, avg latency, success/failure rates. |
| `GET` | `/api/analytics/status-distribution?range=1h\|24h\|7d` | Counts grouped by HTTP status code. |
| `GET` | `/api/analytics/endpoint-performance?range=1h\|24h\|7d` | Per-path totals, avg latency, and max latency. |
| `GET` | `/api/analytics/volume?range=1h\|24h\|7d` | Time-bucketed request and error counts. |
| `GET` | `/api/analytics/recent-traffic?range=1h\|24h\|7d&limit=25` | Recent `TrafficEvent` documents. |

**Example `GET /api/analytics/overview?range=24h` Response:**
```json
{
  "status": "success",
  "range": "24h",
  "data": {
    "totalRequests": 217,
    "successfulRequests": 174,
    "failedRequests": 43,
    "averageResponseTime": 62,
    "successRate": 80.18,
    "failureRate": 19.82
  }
}
```

### Demo API Test Routes (`:5001`)
- `GET /demo/ok` — Returns `200 OK`
- `POST /demo/echo` — Returns `201 Created` with received body keys
- `GET /demo/slow?delay=2500` — Delays response (`1–30000ms`), returns `200 OK`
- `GET /demo/error` — Returns `500 Internal Server Error`
- `GET /demo/timeout?delay=15000` — Delays past default 10s monitor timeout

---

## 17. Local Setup

For running services individually without Docker (requires local MongoDB running on `localhost:27017`):

```bash
# 1. Server
cd server
npm install
npm run dev

# 2. Demo API
cd demo-api
npm install
npm run dev

# 3. Client
cd client
npm install
npm run dev
```

*(Ensure `server/.env` or root `.env` sets `MONGO_URI=mongodb://localhost:27017/apiwatch` when running outside Docker.)*

---

## 18. Docker Setup

1. **Create `.env` from `.env.example`:**
   ```bash
   cp .env.example .env
   ```
2. **Build and start all four services:**
   ```bash
   docker compose up --build -d
   ```
3. **Verify container health:**
   ```bash
   docker compose ps
   ```
4. **Generate sample traffic inside `demo-api`:**
   ```bash
   docker compose exec demo-api node scripts/generateTraffic.js --count=60 --concurrency=5
   ```
5. **Stop services (preserving MongoDB volume):**
   ```bash
   docker compose down
   ```

---

## 19. Environment Variables

| Variable | Default (`.env.example`) | Purpose |
|---|---|---|
| `NODE_ENV` | `development` | Node runtime mode |
| `CLIENT_PORT` | `5173` | Host port for Vite frontend |
| `VITE_API_BASE_URL` | `http://localhost:5000` | Backend API base URL for browser Axios calls |
| `SERVER_PORT` | `5000` | Host port for Express backend |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin |
| `MONGO_URI` | `mongodb://mongo:27017/apiwatch` | MongoDB connection URI |
| `MONITOR_INTERVAL_MS` | `60000` | Scheduler polling interval (ms) |
| `MONITOR_TIMEOUT_MS` | `10000` | Probe timeout (ms) |
| `SSRF_ALLOWLIST_HOSTS` | `demo-api` | Comma-separated hostnames allowlisted for Docker testing (leave empty in production) |
| `DEMO_API_PORT` | `5001` | Host port for `demo-api` |

---

## 20. Testing and Verification

| Feature | Test Scenario | Expected Result | Actual Result |
|---|---|---|---|
| **Docker Compose** | `docker compose up --build -d` | All 4 containers start; `mongo` healthy | **Passed** (`mongo` healthy, `server`/`demo-api`/`client` Up) |
| **DB Persistence** | `docker compose restart server` | Registered endpoints & traffic events persist | **Passed** (`6` endpoints & `157` events retained) |
| **Endpoint CRUD** | `POST`, `GET`, `GET /:id`, `DELETE` `/api/endpoints` | Valid operations persist; invalid IDs/fields return `400`/`404` | **Passed** (`201`, `200`, `400`, `404` verified) |
| **Active Health Rules** | Probe `/demo/ok`, `/demo/slow`, `/demo/error`, `nonexistent.invalid`, `/demo/timeout` | Classified as `UP`, `SLOW`, `DOWN` respectively | **Passed** (`UP` 99ms, `SLOW` 1509ms, `DOWN` 500 / `ENOTFOUND` / 10011ms timeout) |
| **Overlap Guard** | Two simultaneous `POST /api/endpoints/:id/check` calls | Second concurrent request rejected | **Passed** (`200` first, `409 Conflict` second) |
| **60s Scheduler** | Wait 60s with 5 active + 1 inactive endpoint | Active endpoints checked; inactive skipped | **Passed** (5 active histories incremented; inactive stayed `0`) |
| **SSRF Protection** | Register `localhost`, `127.0.0.1`, `169.254.169.254`, `192.168.1.1`, `10.0.0.1`, `ftp://` | Rejected with `400` | **Passed** (all 6 returned HTTP `400`) |
| **Probe Exclusion** | Trigger `POST /check` and check `TrafficEvent` count | `TrafficEvent` count unchanged | **Passed** (`4 -> 4`) |
| **Traffic Generator** | Run `--count=50`, `--count=100`, `--count=60` (`concurrency=5`) | MongoDB `trafficevents` & `/analytics/overview` reconcile | **Passed** (`157 + 60 = 217`, `174` success, `43` failed) |
| **Frontend Build** | `cd client; npm run build` | Production bundle builds without errors | **Passed** (`4.81s`, code-split `index` + `AnalyticsPage`) |
| **Browser UI & Screenshots** | Desktop inspection of `/` and `/analytics` | All layouts, charts, tooltips, and history tables render cleanly | **Passed** (4 UI screenshots captured and verified in `docs/screenshots/`; traffic-generator terminal screenshot pending) |

---

## 21. Security Considerations

- **SSRF Protection (`server/src/utils/ssrfGuard.js`):**
  - Allows only `http:` and `https:`.
  - Blocks `localhost`, `.local`, `.internal`, `.localhost`, `.arpa`, and cloud metadata hostnames (`169.254.169.254`, `metadata.google.internal`).
  - Blocks loopback, RFC1918 private, link-local, CGNAT, multicast, and reserved IPv4/IPv6 ranges (including IPv4-mapped IPv6).
  - Resolves and validates all DNS A/AAAA records at both registration and check time, and disables redirects (`redirect: 'manual'`).
- **Telemetry Hardening:** `/api/telemetry/ingest` enforces a `16kb` JSON payload limit, validates strict regex/enum/range rules, and never logs request bodies or authorization headers.
- **HTTP Hardening:** `helmet()` enabled; CORS restricted to `CLIENT_URL`; `5xx` responses masked as `'Internal Server Error'`; `.env` excluded via `.gitignore`.

---

## 22. Known Limitations

- **No Authentication:** Intentional per assignment scope; endpoints and ingestion routes are unauthenticated.
- **SSRF DNS TOCTOU:** `validateSafeUrl` resolves DNS before `fetch()`, leaving a narrow theoretical TOCTOU window without socket-level IP pinning in an `undici` dispatcher.
- **SSRF Allowlist:** `SSRF_ALLOWLIST_HOSTS=demo-api` is enabled in `docker-compose.yml` for local Docker testing and must be unset in production.
- **Single-Instance Lock:** `inFlightChecks` is an in-memory `Set`, assuming a single `server` replica.
- **Traffic Generator Terminal Screenshot:** UI screenshots are included in `docs/screenshots/`, while the terminal screenshot of the traffic generator execution is still pending.

---

## 23. AI-Assisted Development Experience

APIWatch was built across four structured engineering phases (Foundation & CRUD, Active Monitoring & SSRF, Traffic Telemetry & Analytics, and Final Integration & Documentation) using two complementary AI workflows:

- **Antigravity (Implementation & Integration):** Assisted with monorepo scaffolding, Docker Compose orchestration, Express/Mongoose backend implementation, SSRF guard design, MongoDB aggregation pipelines, React + Tailwind CSS + Recharts frontend development, and live container/API verification.
- **Frigga Code0 (Independent Code Review):** Connected to the `SurajD45/APIWatch` GitHub repository to perform independent code-review activities across API validation, active monitoring, SSRF protection, passive telemetry, and overall code quality.

---

## 24. Code0 Development Activities

The following five Code0 review activities were conducted against the `SurajD45/APIWatch` repository, paired with independent verification against the running Docker Compose stack:

### Activity 1: API Registration, Mongoose Schema, and Input Validation Review
- **Objective:** Review endpoint registration rules, Mongoose schema constraints, and request validation error handling.
- **Examined:** `server/src/models/MonitoredEndpoint.js`, `server/src/controllers/endpointController.js`, `server/src/middleware/validateEndpoint.js`, `server/src/routes/endpointRoutes.js`.
- **Code0 Findings / Output:** Reviewed schema fields (`name`, `url`, `method`, `slowThresholdMs`, `isActive`), ObjectId validation, and `400`/`404` error responses *(full Code0 chat transcript is stored outside the repository)*.
- **Changes Accepted:** None — existing validation and controller behavior were retained as implemented.
- **Independent Verification:** Verified `POST`, `GET`, `GET /:id`, and `DELETE /api/endpoints` against MongoDB; confirmed `400` responses for missing fields, invalid URLs, unsupported methods, negative thresholds, and invalid ObjectIds, plus `404` for missing IDs.
- **Final Outcome:** Completed and verified.

### Activity 2: Active Monitoring Workflow, Status Classification, and SSRF Security Review
- **Objective:** Review the 60-second scheduler, `UP`/`SLOW`/`DOWN` classification logic, in-flight overlap prevention, and SSRF protections.
- **Examined:** `server/src/services/monitoringService.js`, `server/src/utils/ssrfGuard.js`, `server/src/controllers/monitoringController.js`, `server/src/models/HealthCheck.js`.
- **Code0 Findings / Output:** Reviewed `AbortController` timeout handling, `inFlightChecks` locking, `x-apiwatch-probe` header tagging, and IPv4/IPv6 + DNS SSRF checks *(full Code0 chat transcript is stored outside the repository)*.
- **Changes Accepted:** None — existing monitoring and SSRF logic were retained.
- **Independent Verification:** Verified `UP` (`99ms`, `200`), `SLOW` (`1509ms` > `500ms`), and `DOWN` (`500`, `ENOTFOUND`, `10011ms` timeout); confirmed `409 Conflict` on concurrent manual checks, inactive endpoint exclusion during the 60s cycle, and `400` SSRF rejections for `localhost`, `127.0.0.1`, `169.254.169.254`, `192.168.1.1`, `10.0.0.1`, and `ftp://`.
- **Final Outcome:** Completed and verified.

### Activity 3: Passive Traffic-Tracking Middleware and Telemetry Ingestion Review
- **Objective:** Review non-blocking request timing, probe exclusion, payload size limits, and telemetry validation.
- **Examined:** `demo-api/src/middleware/trafficTracker.js`, `server/src/middleware/validateTelemetry.js`, `server/src/controllers/telemetryController.js`, `server/src/app.js`.
- **Code0 Findings / Output:** Reviewed `process.hrtime.bigint()` timing, `x-apiwatch-probe: true` bypass, async fire-and-forget `fetch` with `2000ms` timeout, and `16kb` JSON payload limit *(full Code0 chat transcript is stored outside the repository)*.
- **Changes Accepted:** Full-path capture (`req.originalUrl.split('?')[0]`) and redundant index cleanup were already applied during Phase 4 hardening prior to finalization.
- **Independent Verification:** Confirmed `400` rejections for malformed telemetry payloads, verified Phase 2 health probes did not increment `TrafficEvent` counts (`4 -> 4`), and ran `50`, `100`, and `60` request traffic-generator batches with `100%` MongoDB reconciliation.
- **Final Outcome:** Completed and verified.

### Activity 4: MongoDB Analytics Aggregation and Query-Performance Review
- **Objective:** Review MongoDB aggregation pipelines, time-bucket granularity, empty-dataset handling, and collection indexes.
- **Examined:** `server/src/controllers/analyticsController.js`, `server/src/models/TrafficEvent.js`, `server/src/models/HealthCheck.js`.
- **Code0 Findings / Output:** Reviewed `$match`, `$group`, and `$dateTrunc` pipelines (`1h` 5-minute, `24h` 1-hour, `7d` 1-day buckets) and compound indexes *(full Code0 chat transcript is stored outside the repository)*.
- **Changes Accepted:** None — Phase 4 bucket granularity and index refinements were already in place.
- **Independent Verification:** Verified `GET /api/analytics/overview`, `status-distribution`, `endpoint-performance`, `volume`, and `recent-traffic` across `1h`, `24h`, and `7d` windows, plus empty-dataset (`0`s) responses.
- **Final Outcome:** Completed and verified.

### Activity 5: Overall Application Code Quality, Security, and Maintainability Review
- **Objective:** Review overall architecture, frontend polling/cleanup, error masking, CORS/Helmet configuration, and documentation completeness.
- **Examined:** `server/src/app.js`, `server/src/middleware/errorHandler.js`, `client/src/pages/DashboardPage.jsx`, `client/src/pages/AnalyticsPage.jsx`, `docker-compose.yml`.
- **Code0 Findings / Output:** Reviewed `helmet()`, `CLIENT_URL` CORS configuration, `5xx` error masking, `useEffect` interval cleanup (`60s` and `15s`), and `React.lazy` code splitting *(full Code0 chat transcript is stored outside the repository)*.
- **Changes Accepted:** None — existing security headers, polling guards, and code splitting were retained.
- **Independent Verification:** Confirmed `cd client; npm run build` succeeded in `4.81s` (`index` `285.45 kB`, `AnalyticsPage` `422.30 kB`), verified all 4 Docker containers running, and confirmed data persistence across `docker compose restart server`.
- **Final Outcome:** Completed and verified.

---

## 25. Future Improvements

- Add JWT/OAuth authentication and multi-user workspaces.
- Add alerting integrations (Slack, email, webhooks) on `DOWN` or `SLOW` transitions.
- Pin validated IPs at the HTTP socket layer (`undici` dispatcher) to eliminate DNS TOCTOU.
- Add automated Vitest and Supertest suites in GitHub Actions CI.

---

## 26. Author Information

- **Author:** Suraj Doifode
- **Email:** suraj.22310257@viit.ac.in
- **GitHub:** [SurajD45](https://github.com/SurajD45) / [Suraj-Doifode](https://github.com/Suraj-Doifode)

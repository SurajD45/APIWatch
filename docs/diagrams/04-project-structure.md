# Project Folder Structure

```mermaid
flowchart LR
  Root["apiwatch/"] --> Client["client/ (React + Vite)"]
  Root --> Server["server/ (Express + Mongoose)"]
  Root --> Demo["demo-api/ (Express Target API)"]
  Root --> Docs["docs/ (diagrams & screenshots)"]
  Root --> Compose["docker-compose.yml & .env.example"]

  Client --> CComp["src/components/ (AppShell, Sidebar, OverviewStats, EndpointList, AddApiModal, StatusBadge)"]
  Client --> CPage["src/pages/ (DashboardPage, AnalyticsPage)"]
  Client --> CSvc["src/services/ (api, endpointService, analyticsService)"]

  Server --> SModel["src/models/ (MonitoredEndpoint, HealthCheck, TrafficEvent)"]
  Server --> SCtrl["src/controllers/ (endpoint, monitoring, telemetry, analytics)"]
  Server --> SMid["src/middleware/ (validateEndpoint, validateTelemetry, errorHandler)"]
  Server --> SSvc["src/services/monitoringService.js & utils/ssrfGuard.js"]

  Demo --> DMid["src/middleware/trafficTracker.js"]
  Demo --> DRoute["src/routes/ (healthRoutes, demoRoutes)"]
  Demo --> DScript["scripts/generateTraffic.js"]
```

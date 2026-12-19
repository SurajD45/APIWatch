# Active Monitoring Workflow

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

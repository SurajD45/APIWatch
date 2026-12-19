# Passive Traffic Tracking Workflow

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

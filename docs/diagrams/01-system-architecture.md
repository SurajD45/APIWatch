# High-Level System Architecture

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

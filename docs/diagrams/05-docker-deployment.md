# Docker Deployment Architecture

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

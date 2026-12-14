# SenseCloud S01: Tomato Greenhouse

- **Name:** Shafi Abdur Raj
- **Student ID:** 2026512885
- **Scenario:** S01, farm co-op in Gimhae (tomato greenhouse, VPD monitoring)
- **Device:** `s01-2026512885`, every 30 s

## 1. Architecture
TODO: insert diagram (draw.io/Mermaid) with every resource and the data flow.

```mermaid
flowchart LR
  W[Wokwi ESP32-S3 + DHT22] -- MQTT --> H[IoT Hub F1]
  H -- route to-blob --> B[(Blob Storage)]
  H -- route to-events --> E[built-in events endpoint]
  E --> P[processTelemetry]
  P --> C[(Cosmos DB)]
  P --> S[Azure SignalR]
  S --> D[Dashboard]
  D -- HTTP --> G[getReadings / getSummary]
  G --> C
  H -- Event Grid, temp outside 15-32 --> L[Logic App] --> M[Email]
  H -- Azure Monitor, silent 10 min --> A[Action group email]
  T[hourlySummary timer] --> C
```

## 2. Resource inventory
| Name | Type | Tier/plan | Region | Tags |
|---|---|---|---|---|
| TODO | IoT Hub | F1 | | course=cloud-final, scenario=S01 |
| TODO | Storage account | | | same |
| TODO | Cosmos DB | Free tier | | same |
| TODO | Function App | Consumption | | same |
| TODO | SignalR Service | Free | | same |
| TODO | Logic App | Consumption | | same |
| TODO | Action group / alert rule | | | same |

## 3. Derived metric and status
`svp = 0.6108 * exp(17.27 * T / (T + 237.3))`, `vpd = round(svp * (1 - RH/100), 2)`; status from the rounded vpd:
below 0.4 TOO HUMID, 0.4 to <1.2 OPTIMAL, 1.2 to <1.6 DRY, 1.6+ STRESS. Code: `functions/lib/vpd.js`.

| T | RH | vpd | status |
|---|---|---|---|
| 24 | 75 | 0.75 | OPTIMAL |
| 30 | 45 | 2.33 | STRESS |

(`npm test` in `functions/` checks both.)

## 4. Extension: C4 hourly summary
TODO: why you chose it (reuses Cosmos and Functions, no new services or cost) and how it works (timer `0 0 * * * *`, query past hour, avg/min/max of temperature, humidity, vpd, upsert `type: "summary"` doc with deterministic id, `getSummary` API, dashboard panel).

## 5. Problems and solutions
TODO: at least three real problems you hit (for example missing events route, CORS, content type for the Event Grid filter) and how you fixed each.

## 6. Demo video
TODO: unlisted YouTube/Drive link (max 5 min: Wokwi, dashboard, alert email).

## Evidence
See `docs/evidence/`. Setup steps: `docs/SETUP.md`.

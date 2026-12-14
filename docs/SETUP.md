# SETUP: build S01 in Azure, step by step

Replace `<hub>`, `<rg>`, `<app>` etc. with your lab resource names. Never paste real keys into any file in this repo.

## 1. Tools
Node.js 18+, Azure Functions Core Tools v4, Azure CLI, then `az extension add --name azure-iot`.

## 2. Tag everything (course = cloud-final, scenario = S01)
Portal: each resource > Tags. Or CLI:
```bash
for id in $(az resource list -g <rg> --query "[].id" -o tsv); do
  az tag update --resource-id $id --operation Merge --tags course=cloud-final scenario=S01
done
az tag update --resource-id $(az group show -n <rg> --query id -o tsv) --operation Merge --tags course=cloud-final scenario=S01
```
Also tag the action group and Logic App. Then create a budget: Cost Management > Budgets > Add.

## 3. Register the device
IoT Hub > Devices > Add device: `s01-2026512885`, symmetric key. Make a token (valid 14 days) and paste it ONLY into Wokwi:
```bash
az iot hub generate-sas-token --hub-name <hub> --device-id s01-2026512885 --duration 1209600
```

## 4. Wokwi
New ESP32-S3 project. Copy `firmware/sketch.ino` and `firmware/diagram.json`. Add libraries from `firmware/libraries.txt`. Set `HUB` and `SAS`. Run: the serial monitor shows `SENT {...}`. Save the project link into `firmware/WOKWI_LINK.md` (with the placeholder token, not the real one).

## 5. IoT Hub message routing
- Endpoint: Storage container `raw-telemetry`, encoding JSON.
- Route 1 `to-blob`: source Device Telemetry Messages, query `true`, endpoint = storage.
- Route 2 `to-events`: same source, query `true`, endpoint = **events** (built-in). Without it Event Grid and processTelemetry get nothing.
- Built-in endpoints > copy "Event Hub-compatible name" and "Event Hub-compatible endpoint".

## 6. Function App settings (Configuration > Application settings)
`IOTHUB_EVENTHUB_CONNECTION`, `IOTHUB_EVENTHUB_NAME`, `COSMOS_CONNECTION`, `COSMOS_DB`, `COSMOS_CONTAINER`, `AzureSignalRConnectionString` (see `functions/local.settings.sample.json`). Runtime Node 18 or 20.
Cosmos container partition key should be `/deviceId` (reuse your lab container; if it uses another key, make summary docs include that field).

## 7. SignalR and CORS
- SignalR Service: Settings > Service mode = **Serverless**; CORS: allow your dashboard origin.
- Function App > API > CORS: add `http://localhost:3000` (and any hosted dashboard origin). Do not use `file://`.

## 8. Deploy and test
```bash
cd functions && npm install && npm test        # both test vectors must PASS
func azure functionapp publish <app>
```
Check: Function App > processTelemetry > Log stream; Cosmos Data Explorer shows docs with `vpd` and `status`; `https://<app>.azurewebsites.net/api/getReadings` returns JSON.

## 9. Email alert (Event Grid > Logic App)
Option A (portal): Logic App (Consumption) > trigger "When a resource event occurs" > resource type IoT Hub, event `Microsoft.Devices.DeviceTelemetry`. Add Outlook/Office 365 "Send an email (V2)". Subject:
`[S01] Greenhouse ALERT: @{triggerBody()?['data']?['body']?['temperature']} C, @{triggerBody()?['data']?['body']?['humidity']} %`
Then IoT Hub > Events > edit/create the subscription > Filters > Advanced: key `data.body.temperature`, operator **Number is not in range**, 15 to 32.
Option B: Request trigger (see `logicapp/workflow.json`; use `triggerBody()?[0]`) and an Event Grid subscription pointing at its URL.
Test: set 33 C (or 10 C) in Wokwi. Test vectors 24/75 and 30/45 must NOT send mail. When it works, copy Logic App > Code view into `logicapp/workflow.json`.

## 10. Silent-device alert
IoT Hub > Alerts > Create: signal "Telemetry messages sent", aggregation Total, operator Less than, threshold 1, check every 5 min with lookback 10 min (or 2 violations of 2 periods), action group = email you. Pause Wokwi ~12 min to capture the email.

## 11. Extension C4 (already in code)
`hourlySummary` (timer, hourly) writes `type: "summary"` docs; `getSummary` returns them; the dashboard shows them. To see one sooner for the screenshot, temporarily change the schedule to `0 */5 * * * *`, then set it back.

## 12. Dashboard
Edit `dashboard/config.js` with your API URL, then:
```bash
npx serve dashboard      # open http://localhost:3000
```

## 13. Before you submit
```bash
./scripts/scan-secrets.sh      # must say clean for tree and history
git add . && git commit -m "final" && git push
```
Open the demo video link in a private window. Submit the repo URL on the LMS.

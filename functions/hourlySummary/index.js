// C4: every hour, avg/min/max of temperature, humidity and vpd for the past hour.
// Stored in the SAME container with type = "summary" (no new container -> no extra RU/s).
const { CosmosClient } = require("@azure/cosmos");

const stats = (arr) => {
  const r2 = x => Math.round(x * 100) / 100;
  return { avg: r2(arr.reduce((a, b) => a + b, 0) / arr.length), min: r2(Math.min(...arr)), max: r2(Math.max(...arr)) };
};

module.exports = async function (context, timer) {
  const container = new CosmosClient(process.env.COSMOS_CONNECTION)
    .database(process.env.COSMOS_DB).container(process.env.COSMOS_CONTAINER);

  const to = new Date();
  const from = new Date(to.getTime() - 3600 * 1000);
  const { resources } = await container.items.query({
    query: "SELECT c.deviceId, c.temperature, c.humidity, c.vpd FROM c WHERE c.type = 'reading' AND c.timestamp >= @from AND c.timestamp < @to",
    parameters: [{ name: "@from", value: from.toISOString() }, { name: "@to", value: to.toISOString() }]
  }).fetchAll();

  if (!resources.length) { context.log("No readings in the past hour; no summary written."); return; }

  const deviceId = resources[0].deviceId;           // keeps the partition key (/deviceId)
  const doc = {
    id: `summary-${deviceId}-${from.toISOString()}`, // deterministic id -> upsert is idempotent
    type: "summary",
    deviceId,
    scenario: "S01",
    from: from.toISOString(),
    to: to.toISOString(),
    count: resources.length,
    temperature: stats(resources.map(r => r.temperature)),
    humidity: stats(resources.map(r => r.humidity)),
    vpd: stats(resources.map(r => r.vpd)),
    timestamp: to.toISOString()
  };
  await container.items.upsert(doc);
  context.log(`Summary stored: ${doc.count} readings, vpd avg ${doc.vpd.avg}`);
};

const crypto = require("crypto");
const { calcVpd, statusOf } = require("../lib/vpd");

module.exports = async function (context, messages) {
  const docs = [];
  for (const m of [].concat(messages)) {
    const msg = typeof m === "string" ? JSON.parse(m) : m;
    if (typeof msg.temperature !== "number" || typeof msg.humidity !== "number") {
      context.log.warn("Skipping malformed message", msg);
      continue;
    }
    const vpd = calcVpd(msg.temperature, msg.humidity);   // field name from card: vpd
    docs.push({
      id: crypto.randomUUID(),
      type: "reading",
      deviceId: msg.deviceId,
      scenario: msg.scenario,
      temperature: msg.temperature,
      humidity: msg.humidity,
      vpd,
      status: statusOf(vpd),
      timestamp: new Date().toISOString()
    });
  }
  if (!docs.length) return;
  context.log(`processTelemetry wrote ${docs.length} reading(s); last vpd=${docs[docs.length - 1].vpd} ${docs[docs.length - 1].status}`);
  context.bindings.outputDoc = docs;
  context.bindings.signalRMessages = docs.map(d => ({ target: "newReading", arguments: [d] }));
};

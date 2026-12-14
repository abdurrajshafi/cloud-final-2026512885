// Scenario S01: vapour pressure deficit (kPa).
// svp = 0.6108 * exp(17.27*T / (T + 237.3));  vpd = svp * (1 - RH/100), rounded to 2 dp.
function svp(t) { return 0.6108 * Math.exp((17.27 * t) / (t + 237.3)); }
function calcVpd(t, rh) {
  const raw = svp(t) * (1 - rh / 100);
  return Math.round((raw + Number.EPSILON) * 100) / 100;
}
// Status uses the ROUNDED vpd.
function statusOf(v) {
  if (v < 0.4) return "TOO HUMID";
  if (v < 1.2) return "OPTIMAL";
  if (v < 1.6) return "DRY";
  return "STRESS";
}
module.exports = { svp, calcVpd, statusOf };

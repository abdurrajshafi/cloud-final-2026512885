const { calcVpd, statusOf } = require("../functions/lib/vpd");
const cases = [[24, 75, 0.75, "OPTIMAL"], [30, 45, 2.33, "STRESS"]];
let ok = true;
for (const [t, h, ev, es] of cases) {
  const v = calcVpd(t, h), s = statusOf(v), pass = v === ev && s === es;
  ok = ok && pass;
  console.log(`${pass ? "PASS" : "FAIL"}  T=${t} RH=${h} -> vpd=${v} ${s} (expected ${ev} ${es})`);
}
process.exit(ok ? 0 : 1);

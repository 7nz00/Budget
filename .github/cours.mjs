// Écrit { maj, cours: { CODE: { px, cur, eur, d, n, h } }, erreurs } (h : clôtures en euros sur un mois) à partir des cours publics de Yahoo Finance.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

// Liste volontairement large : elle ne dit pas ce que l'utilisateur détient. À garder identique à CATALOG dans cours.js.
const LIST = {
  ESE: "ESE.PA", PSP5: "PSP5.PA", SPEA: "SPEA.PA", PE500: "PE500.PA",
  ETZ: "ETZ.PA",
  DCAM: "DCAM.PA", WPEA: "WPEA.PA", CW8: "CW8.PA", EWLD: "EWLD.PA",
  PUST: "PUST.PA", PAEEM: "PAEEM.PA", MPEA: "MPEA.PA",
  NVDA: "NVDA", AAPL: "AAPL", MSFT: "MSFT", GOOGL: "GOOGL", AMZN: "AMZN", TSLA: "TSLA", META: "META",
};
const HOST = process.env.COURS_HOST || "https://query1.finance.yahoo.com";
const PREV = process.env.COURS_PREV ?? `https://raw.githubusercontent.com/${process.env.GITHUB_REPOSITORY}/cours/cours.json`;
const UA = "Mozilla/5.0 (compatible; budget-cours; +https://github.com/7nz00/Budget)";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const dayOf = (t) => new Date(t * 1000).toISOString().slice(0, 10);
const series = (r) => { // [["2026-12-30", 35.1], ...]
  const c = r.indicators?.quote?.[0]?.close || [];
  return (r.timestamp || []).map((t, i) => [dayOf(t), c[i]]).filter((x) => Number.isFinite(x[1]) && x[1] > 0);
};
// Taux du jour demandé, sinon le dernier connu avant lui
const rateAt = (days, d, now) => { let v = 0; for (const [k, x] of days) if (k <= d) v = x; return v || days[0]?.[1] || now; };

async function quote(symbol) {
  const res = await fetch(`${HOST}/v8/finance/chart/${encodeURIComponent(symbol)}?range=1mo&interval=1d`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const r = (await res.json())?.chart?.result?.[0], m = r?.meta;
  if (!(m?.regularMarketPrice > 0) || !(m.regularMarketTime > 0) || !m.currency) throw new Error("réponse sans cours");
  return { px: m.regularMarketPrice, cur: String(m.currency), t: m.regularMarketTime, n: String(m.longName || m.shortName || "").slice(0, 80), days: series(r) };
}

let prev = {};
if (PREV) try { const r = await fetch(PREV, { signal: AbortSignal.timeout(10000) }); if (r.ok) prev = (await r.json()).cours || {}; } catch {}

const cours = {}, erreurs = {};
let usd = 0, usdDays = [];
try { const q = await quote("EURUSD=X"); usd = q.px; usdDays = q.days; } catch (e) { erreurs.EURUSD = e.message; }
for (const [code, symbol] of Object.entries(LIST)) {
  try {
    const q = await quote(symbol);
    const eur = q.cur === "EUR" ? q.px : q.cur === "USD" && usd > 0 ? q.px / usd : 0;
    if (!eur) throw new Error("devise " + q.cur + " non convertie");
    const d = dayOf(q.t);
    const h = q.days.filter((x) => x[0] < d).map((x) => (q.cur === "EUR" ? x[1] : x[1] / rateAt(usdDays, x[0], usd))).concat(eur).slice(-23).map((v) => Math.round(v * 1000) / 1000);
    cours[code] = { px: q.px, cur: q.cur, eur: Math.round(eur * 10000) / 10000, d, n: q.n, h };
  } catch (e) {
    erreurs[code] = e.message;
    if (prev[code]) cours[code] = prev[code]; // on garde l'ancien cours, avec sa date
  }
  await wait(400);
}
const out = process.argv[2] || "cours.json";
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ maj: new Date().toISOString(), cours, erreurs }));
console.log(Object.keys(cours).length + " cours, " + Object.keys(erreurs).length + " erreurs", erreurs);

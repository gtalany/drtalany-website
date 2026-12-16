// Decides what a message is closest to. It can only choose among approved answers, the emergency reply,
// the medicine reply, or "not sure". It never writes text. Ties always go to the safer reply.
const CLINICAL = new Set(["cataract", "risks", "lenses", "hurt", "food", "rle", "cornea", "laser", "general", "fly", "examdrive", "contactsvisit", "legal",
  "sxbring", "sxday", "thin", "ridehome", "dropsin", "unsure", "missed", "wait", "regdrops", "shield", "tape", "avoid", "screens", "driving", "work", "followup", "glasses", "improve"]);
export function loadExamples(json) {
  const bin = typeof atob === "function" ? Uint8Array.from(atob(json.data), c => c.charCodeAt(0)) : Buffer.from(json.data, "base64");
  return json.labels.map((l, i) => ({ l, v: new Int8Array(bin.buffer, bin.byteOffset + i * json.dims, json.dims) }));
}
function nearest(v, ex) {
  const m = {};
  for (const e of ex) { let s = 0; for (let j = 0; j < v.length; j++) s += v[j] * e.v[j]; s /= 256; if (!(m[e.l] > s)) m[e.l] = s; }
  const a = Object.entries(m).filter(x => x[0][0] !== "!").sort((x, y) => y[1] - x[1]);
  return { a, A: a[0][1], D: m["!danger"], M: m["!medicine"], N: m["!none"], C: m["!crisis"] || 0, P: m["!private"] || 0, m };
}
export async function pick(text, embed, ex, raw) { // adds the scores behind the choice, so the caller can weigh it against the rules
  const v = await choose(text, embed, ex, raw), r = nearest(await embed(text), ex);
  v.top = r.a.slice(0, 3); v.all = r.m; v.m = r.M; v.dd = r.D; if (r.P >= .5 && r.P > r.A + .03 && r.P > r.D && r.P > r.M) v.priv = r.P;
  return v;
}
async function choose(text, embed, ex, raw) {
  if (raw && raw !== text) { const first = await choose(raw, embed, ex); if (first.kind === "danger" || first.kind === "medicine") return first; } // original spelling too
  const r = nearest(await embed(text), ex), words = text.trim().split(/\s+/).length;
  if (r.C >= .5 && r.C >= r.A && r.C >= r.N && r.C >= r.M) return { kind: "crisis" };
  // A symptom can hide beside a practical question ("where do I park, my eye is gummed shut"), so each part is checked too.
  const parts = text.split(/[,.;!?\n]+|\b(?:and|but|because|since|also|btw)\b/i).map(s => s.trim()).filter(s => s.split(/\s+/).length > 2);
  if (parts.length > 1) for (const p of parts.slice(0, 6)) { const q = nearest(await embed(p), ex); if (q.C >= .58 && q.C > q.A && q.C > q.D) return { kind: "crisis" }; if (q.D >= .5 && q.D > q.A && q.D >= q.M) return { kind: "danger", d: q.D }; if (q.M >= .6 && q.M > q.A) r.med = true; }
  if (parts.length < 2 && !r.med && r.N >= .55 && r.N >= Math.max(r.D, r.M, r.A) + .12) return { kind: "unsure", calm: true, ids: [] }; // clearly off topic ("are you hiring")
  if (r.D >= .45 && r.D >= r.A && r.D >= r.M - .06) return { kind: "danger", d: r.D };
  if (r.med || (r.M >= .5 && r.M >= r.A)) return { kind: "medicine" };
  const lead = r.A - Math.max(r.D, r.M), top = r.a[0][0];
  const calm = r.D < .3 && r.M < .45, unsure = { kind: "unsure", calm, ids: calm && r.A > r.N && r.A >= .33 ? r.a.slice(0, 2).map(x => x[0]) : [] };
  if (r.A < r.N + .03) return unsure;
  if (r.A >= .58 && lead >= .16 && r.A - r.a[1][1] >= .03 && words <= 22 && !CLINICAL.has(top) && !top.startsWith("c_")) return { kind: "answer", id: top };
  if (r.A >= .48 && lead >= .08) return { kind: "maybe", ids: r.a.slice(0, r.a[1][1] > .42 ? 2 : 1).map(x => x[0]) };
  return unsure;
}

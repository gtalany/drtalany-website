// Background helper for the clinic assistant. Starts only after a visitor opens the chat. All files come from this site; messages never leave the device.
import * as ort from "./ort.wasm.min.mjs";
const ver = self.location.search; // small files follow the site version; the two large ones change only with a new model
const here = new URL("./", import.meta.url).href;
const get = async f => { const r = await fetch(here + f); if (!r.ok) throw new Error(f); return r; };
const unzip = async f => new Uint8Array(await new Response((await get(f)).body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
const ready = (async () => {
  const [{ makeEmbedder }, { loadExamples, pick }] = await Promise.all([import("./embed.mjs" + ver), import("./pick.mjs" + ver)]);
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = here;
  const [wasm, model, vocab, ex] = await Promise.all([unzip("engine.bin"), unzip("model.bin"), get("vocab.txt").then(r => r.text()), get("examples.json" + ver).then(r => r.json())]);
  ort.env.wasm.wasmBinary = wasm;
  const embed = await makeEmbedder(ort, model, vocab);
  await embed("hello");
  postMessage({ ready: true });
  return { embed, pick, ex: loadExamples(ex) };
})();
ready.catch(() => postMessage({ failed: true }));
onmessage = async e => {
  try { const m = await ready; postMessage({ n: e.data.n, r: await m.pick(e.data.text, m.embed, m.ex, e.data.raw) }); }
  catch (_) { postMessage({ n: e.data.n, r: null }); }
};

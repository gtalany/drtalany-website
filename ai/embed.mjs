// Turns a short message into numbers that capture its meaning. Runs entirely on the visitor's device.
// Model: all-MiniLM-L6-v2 (Apache-2.0). Engine: ONNX Runtime Web (MIT). Both are served from this site; nothing is sent anywhere.
export function tokenizer(vocabText) {
  const V = new Map(vocabText.split("\n").map((w, i) => [w, i]));
  const UNK = V.get("[UNK]"), CLS = V.get("[CLS]"), SEP = V.get("[SEP]");
  return function (text) {
    const s = text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[\u0000-\u001f\u007f]/g, " ");
    const out = [CLS];
    for (const w of s.match(/[\p{L}\p{N}]+|[^\s\p{L}\p{N}]/gu) || []) {
      let i = 0; const parts = [];
      while (i < w.length) {
        let j = w.length, id;
        for (; j > i; j--) { id = V.get((i ? "##" : "") + w.slice(i, j)); if (id !== undefined) break; }
        if (j === i) { parts.length = 0; parts.push(UNK); break; }
        parts.push(id); i = j;
      }
      out.push(...parts);
      if (out.length > 62) break;
    }
    return out.slice(0, 63).concat(SEP);
  };
}
export async function makeEmbedder(ort, modelBytes, vocabText) {
  const tok = tokenizer(vocabText);
  const sess = await ort.InferenceSession.create(modelBytes, { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
  return async function (text) {
    const ids = tok(text), n = ids.length, big = a => new ort.Tensor("int64", BigInt64Array.from(a, BigInt), [1, n]);
    const r = await sess.run({ input_ids: big(ids), attention_mask: big(ids.map(() => 1)), token_type_ids: big(ids.map(() => 0)) });
    const t = r.last_hidden_state || r[sess.outputNames[0]], d = t.dims[2], v = new Float32Array(d);
    for (let i = 0; i < n; i++) for (let k = 0; k < d; k++) v[k] += t.data[i * d + k];
    let m = 0; for (const x of v) m += x * x; m = Math.sqrt(m);
    return v.map(x => x / m);
  };
}

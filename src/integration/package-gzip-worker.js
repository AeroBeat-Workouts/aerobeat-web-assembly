// @ts-check
// Built into the main script by package-gzip.js.
self.onmessage = async ({ data: { id, input } }) => {
  try { self.postMessage({ id, result: await new Response(input.stream().pipeThrough(new CompressionStream("gzip"))).blob() }); } catch { self.postMessage({ id }); }
};

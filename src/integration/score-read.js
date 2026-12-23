// Preview GETs only. Never replay a workout write or a permission denial.
export async function readScore(send, current) {
  const attempt = async () => {
    try { return await send(); }
    catch (error) { return { status: error?.status ?? 0, retryAfterMs: error?.retryAfterMs }; }
  };
  const result = await attempt();
  const status = result?.status;
  if (!(status === 0 || status === 408 || status === 429 || status >= 500) || !current()) return result;
  const delay = Math.max(1000 + Math.random() * 1000, result.retryAfterMs ?? 0);
  if (delay > 60000) return result;
  await new Promise(resolve => setTimeout(resolve, delay));
  return current() ? attempt() : result;
}

// @ts-check
// A list the player is waiting for must end: with rows, or with "No Internet Connection" and Retry.

/** Just over the shared read queue's 15 s stall, so a Retry never joins the call that hung. */
export const REQUEST_LIMIT_MS = 16000;

/** @template T @param {T | Promise<T>} work @param {number} [ms] @returns {Promise<T>} */
export function answerWithin(work, ms = REQUEST_LIMIT_MS) {
  /** @type {ReturnType<typeof setTimeout>} */ let timer;
  const late = new Promise((_, reject) => { timer = setTimeout(() => reject(Object.assign(new Error('No answer from the server'), { retryable: false })), ms); });
  return /** @type {Promise<T>} */ (Promise.race([work, late])).finally(() => clearTimeout(timer));
}

/** No connection, no answer, or a busy or broken server. Any other status is a real answer. @param {any} error */
export const unreachable = error => !error?.status || error.status === 429 || error.status >= 500;

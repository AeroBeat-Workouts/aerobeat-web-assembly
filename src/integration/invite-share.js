// Account "Invite friends" (bfbg.32): phones open the share sheet; desktop and VR copy the link,
// and when copying is not allowed (an immersive headset has no focused document) the link is shown.
/** Until invite links are live (app.js INVITE_LINKS_LIVE), Invite friends shares the friend code. @param {string | null | undefined} code */
export function inviteCodeMessage(code) {
  return code ? `Invite links are coming soon — share your friend code ${code}` : "Invite links are coming soon. Set your birthday and turn on Friends to get your friend code.";
}
export const INVITE_SHARE_TEXT = "Join me on AeroBeat — your first month of Pro is free.";

/**
 * @param {{url: string, isPhone: boolean, say: (text: string, ms?: number) => void,
 *   nav?: {share?: (data: {title: string, text: string, url: string}) => Promise<void>,
 *     clipboard?: {writeText?: (text: string) => Promise<void>}}}} o
 * @returns {Promise<"shared" | "copied" | "shown" | "cancelled">}
 */
export async function shareInvite({ url, isPhone, nav = globalThis.navigator, say }) {
  if (isPhone && typeof nav?.share === "function") {
    try { await nav.share({ title: "AeroBeat", text: INVITE_SHARE_TEXT, url }); return "shared"; }
    catch (error) {
      // Closing the share sheet is the athlete's choice, not an error.
      if (/** @type {any} */ (error)?.name === "AbortError") return "cancelled";
    }
  }
  try {
    if (typeof nav?.clipboard?.writeText === "function") {
      await nav.clipboard.writeText(url);
      say("Invite link copied");
      return "copied";
    }
  } catch { /* NotAllowedError in VR or an unfocused page: show the link instead. */ }
  say(`Invite link: ${url}`, 20000);
  return "shown";
}

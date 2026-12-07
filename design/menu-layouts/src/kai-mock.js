// Mock k-ID Kai responses (Derrick Dec 6 17:01). Review-local only: no Kai call is made.
// In the product the digital-consent age comes from Kai for the athlete's country (and region);
// the client never hard-codes it. This table only stands in for that response so the review can
// show who needs a parent. Anyone under their region's consent age, teens included, uses the
// parent-consent flow. France's separate child agreement is deliberately not modelled (Derrick 17:01):
// France follows the same parent flow at its mock consent age.
import { state } from './data.js';
const KAI_CONSENT_AGES = Object.freeze({
  'CA-QC': 14,
  AT: 14, BG: 14, CY: 14, ES: 14, IT: 14, LT: 14,
  CZ: 15, FR: 15, GR: 15, SI: 15,
  DE: 16, HR: 16, HU: 16, IE: 16, LU: 16, NL: 16, PL: 16, RO: 16, SK: 16,
});
/** Mock Kai lookup: the digital-consent age for a country (optionally 'CA' + region 'QC'). Default 13. */
export function kaiConsentAge(country, region = null) {
  if (!country) return 13;
  return KAI_CONSENT_AGES[`${country}-${region}`] ?? KAI_CONSENT_AGES[country] ?? 13;
}
/** Whole years from a { y, m, d } birthday (m is 0-based), or null when unknown. */
export function ageYears(b, today = new Date()) {
  if (!b || !Number.isInteger(b.y)) return null;
  const before = b.m > today.getMonth() || (b.m === today.getMonth() && b.d > today.getDate());
  return today.getFullYear() - b.y - (before ? 1 : 0);
}
/** This athlete is under their region's consent age (mock Kai) and so needs a parent's consent. */
export function needsParentConsent() {
  const years = ageYears(state.birthday);
  return years !== null && years < kaiConsentAge(state.country?.code, state.country?.region);
}

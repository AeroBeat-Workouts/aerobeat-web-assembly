// Signup: "Where do you live?" between Birthday and Multiplayer Options.
// Review-local only: the choice is kept in page state; no location or account service is called.
// The default comes from the device locale (Intl), never from a location permission.
import { T, glyph, rr, wrapLines, scrollFadeMask, palette, buildOnboarding, onboardingPanel, homeV2Chevron, disableTarget as setDisabled,
  FONT, strokeWidth } from '@aerobeat/web-ui/menu-kit';
import { state } from './data.js';
import { buildOnboardingNav } from './onboarding-nav.js';
import { kaiConsentAge, needsParentConsent } from './kai-mock.js';
import { restrictMultiplayer } from './screens-multiplayer.js';
import { listArrows, ARROW_ROW } from './screens-search-v2.js';

// ISO 3166-1 alpha-2 codes with common English short names, sorted alphabetically.
export const COUNTRIES = [
  ['AF', 'Afghanistan'], ['AX', 'Åland Islands'], ['AL', 'Albania'], ['DZ', 'Algeria'], ['AS', 'American Samoa'],
  ['AD', 'Andorra'], ['AO', 'Angola'], ['AI', 'Anguilla'], ['AQ', 'Antarctica'], ['AG', 'Antigua and Barbuda'],
  ['AR', 'Argentina'], ['AM', 'Armenia'], ['AW', 'Aruba'], ['AU', 'Australia'], ['AT', 'Austria'],
  ['AZ', 'Azerbaijan'], ['BS', 'Bahamas'], ['BH', 'Bahrain'], ['BD', 'Bangladesh'], ['BB', 'Barbados'],
  ['BY', 'Belarus'], ['BE', 'Belgium'], ['BZ', 'Belize'], ['BJ', 'Benin'], ['BM', 'Bermuda'],
  ['BT', 'Bhutan'], ['BO', 'Bolivia'], ['BQ', 'Caribbean Netherlands'], ['BA', 'Bosnia and Herzegovina'], ['BW', 'Botswana'],
  ['BV', 'Bouvet Island'], ['BR', 'Brazil'], ['IO', 'British Indian Ocean Territory'], ['BN', 'Brunei'], ['BG', 'Bulgaria'],
  ['BF', 'Burkina Faso'], ['BI', 'Burundi'], ['CV', 'Cabo Verde'], ['KH', 'Cambodia'], ['CM', 'Cameroon'],
  ['CA', 'Canada'], ['KY', 'Cayman Islands'], ['CF', 'Central African Republic'], ['TD', 'Chad'], ['CL', 'Chile'],
  ['CN', 'China'], ['CX', 'Christmas Island'], ['CC', 'Cocos (Keeling) Islands'], ['CO', 'Colombia'], ['KM', 'Comoros'],
  ['CG', 'Congo'], ['CD', 'Congo (DRC)'], ['CK', 'Cook Islands'], ['CR', 'Costa Rica'], ['CI', 'Côte d’Ivoire'],
  ['HR', 'Croatia'], ['CU', 'Cuba'], ['CW', 'Curaçao'], ['CY', 'Cyprus'], ['CZ', 'Czechia'],
  ['DK', 'Denmark'], ['DJ', 'Djibouti'], ['DM', 'Dominica'], ['DO', 'Dominican Republic'], ['EC', 'Ecuador'],
  ['EG', 'Egypt'], ['SV', 'El Salvador'], ['GQ', 'Equatorial Guinea'], ['ER', 'Eritrea'], ['EE', 'Estonia'],
  ['SZ', 'Eswatini'], ['ET', 'Ethiopia'], ['FK', 'Falkland Islands'], ['FO', 'Faroe Islands'], ['FJ', 'Fiji'],
  ['FI', 'Finland'], ['FR', 'France'], ['GF', 'French Guiana'], ['PF', 'French Polynesia'], ['TF', 'French Southern Territories'],
  ['GA', 'Gabon'], ['GM', 'Gambia'], ['GE', 'Georgia'], ['DE', 'Germany'], ['GH', 'Ghana'],
  ['GI', 'Gibraltar'], ['GR', 'Greece'], ['GL', 'Greenland'], ['GD', 'Grenada'], ['GP', 'Guadeloupe'],
  ['GU', 'Guam'], ['GT', 'Guatemala'], ['GG', 'Guernsey'], ['GN', 'Guinea'], ['GW', 'Guinea-Bissau'],
  ['GY', 'Guyana'], ['HT', 'Haiti'], ['HM', 'Heard Island and McDonald Islands'], ['VA', 'Vatican City'], ['HN', 'Honduras'],
  ['HK', 'Hong Kong'], ['HU', 'Hungary'], ['IS', 'Iceland'], ['IN', 'India'], ['ID', 'Indonesia'],
  ['IR', 'Iran'], ['IQ', 'Iraq'], ['IE', 'Ireland'], ['IM', 'Isle of Man'], ['IL', 'Israel'],
  ['IT', 'Italy'], ['JM', 'Jamaica'], ['JP', 'Japan'], ['JE', 'Jersey'], ['JO', 'Jordan'],
  ['KZ', 'Kazakhstan'], ['KE', 'Kenya'], ['KI', 'Kiribati'], ['KP', 'North Korea'], ['KR', 'South Korea'],
  ['KW', 'Kuwait'], ['KG', 'Kyrgyzstan'], ['LA', 'Laos'], ['LV', 'Latvia'], ['LB', 'Lebanon'],
  ['LS', 'Lesotho'], ['LR', 'Liberia'], ['LY', 'Libya'], ['LI', 'Liechtenstein'], ['LT', 'Lithuania'],
  ['LU', 'Luxembourg'], ['MO', 'Macao'], ['MG', 'Madagascar'], ['MW', 'Malawi'], ['MY', 'Malaysia'],
  ['MV', 'Maldives'], ['ML', 'Mali'], ['MT', 'Malta'], ['MH', 'Marshall Islands'], ['MQ', 'Martinique'],
  ['MR', 'Mauritania'], ['MU', 'Mauritius'], ['YT', 'Mayotte'], ['MX', 'Mexico'], ['FM', 'Micronesia'],
  ['MD', 'Moldova'], ['MC', 'Monaco'], ['MN', 'Mongolia'], ['ME', 'Montenegro'], ['MS', 'Montserrat'],
  ['MA', 'Morocco'], ['MZ', 'Mozambique'], ['MM', 'Myanmar'], ['NA', 'Namibia'], ['NR', 'Nauru'],
  ['NP', 'Nepal'], ['NL', 'Netherlands'], ['NC', 'New Caledonia'], ['NZ', 'New Zealand'], ['NI', 'Nicaragua'],
  ['NE', 'Niger'], ['NG', 'Nigeria'], ['NU', 'Niue'], ['NF', 'Norfolk Island'], ['MK', 'North Macedonia'],
  ['MP', 'Northern Mariana Islands'], ['NO', 'Norway'], ['OM', 'Oman'], ['PK', 'Pakistan'], ['PW', 'Palau'],
  ['PS', 'Palestine'], ['PA', 'Panama'], ['PG', 'Papua New Guinea'], ['PY', 'Paraguay'], ['PE', 'Peru'],
  ['PH', 'Philippines'], ['PN', 'Pitcairn Islands'], ['PL', 'Poland'], ['PT', 'Portugal'], ['PR', 'Puerto Rico'],
  ['QA', 'Qatar'], ['RE', 'Réunion'], ['RO', 'Romania'], ['RU', 'Russia'], ['RW', 'Rwanda'],
  ['BL', 'Saint Barthélemy'], ['SH', 'Saint Helena'], ['KN', 'Saint Kitts and Nevis'], ['LC', 'Saint Lucia'], ['MF', 'Saint Martin'],
  ['PM', 'Saint Pierre and Miquelon'], ['VC', 'Saint Vincent and the Grenadines'], ['WS', 'Samoa'], ['SM', 'San Marino'], ['ST', 'São Tomé and Príncipe'],
  ['SA', 'Saudi Arabia'], ['SN', 'Senegal'], ['RS', 'Serbia'], ['SC', 'Seychelles'], ['SL', 'Sierra Leone'],
  ['SG', 'Singapore'], ['SX', 'Sint Maarten'], ['SK', 'Slovakia'], ['SI', 'Slovenia'], ['SB', 'Solomon Islands'],
  ['SO', 'Somalia'], ['ZA', 'South Africa'], ['GS', 'South Georgia and the South Sandwich Islands'], ['SS', 'South Sudan'], ['ES', 'Spain'],
  ['LK', 'Sri Lanka'], ['SD', 'Sudan'], ['SR', 'Suriname'], ['SJ', 'Svalbard and Jan Mayen'], ['SE', 'Sweden'],
  ['CH', 'Switzerland'], ['SY', 'Syria'], ['TW', 'Taiwan'], ['TJ', 'Tajikistan'], ['TZ', 'Tanzania'],
  ['TH', 'Thailand'], ['TL', 'Timor-Leste'], ['TG', 'Togo'], ['TK', 'Tokelau'], ['TO', 'Tonga'],
  ['TT', 'Trinidad and Tobago'], ['TN', 'Tunisia'], ['TR', 'Türkiye'], ['TM', 'Turkmenistan'], ['TC', 'Turks and Caicos Islands'],
  ['TV', 'Tuvalu'], ['UG', 'Uganda'], ['UA', 'Ukraine'], ['AE', 'United Arab Emirates'], ['GB', 'United Kingdom'],
  ['US', 'United States'], ['UM', 'U.S. Outlying Islands'], ['UY', 'Uruguay'], ['UZ', 'Uzbekistan'], ['VU', 'Vanuatu'],
  ['VE', 'Venezuela'], ['VN', 'Vietnam'], ['VG', 'British Virgin Islands'], ['VI', 'U.S. Virgin Islands'], ['WF', 'Wallis and Futuna'],
  ['EH', 'Western Sahara'], ['YE', 'Yemen'], ['ZM', 'Zambia'], ['ZW', 'Zimbabwe'],
].map(([code, name]) => ({ code, name })).sort((a, b) => a.name.localeCompare(b.name, 'en'));

/** Acronyms, former names and everyday names people type (Derrick Quest 3 review Dec 7 12:22). Each
 * country's ISO code also matches exactly (e.g. "de", "jp"), so it is not repeated here. */
export const ALIASES = {
  US: ['usa', 'america', 'united states of america', 'the states'],
  GB: ['uk', 'britain', 'great britain', 'england', 'scotland', 'wales', 'northern ireland'],
  AE: ['uae', 'emirates'],
  NZ: ['aotearoa'],
  CD: ['drc', 'dr congo', 'democratic republic of the congo', 'congo kinshasa'],
  CG: ['republic of the congo', 'congo brazzaville'],
  KR: ['korea', 'rok', 'republic of korea'],
  KP: ['dprk'],
  SA: ['ksa'],
  NL: ['holland'],
  CZ: ['czech republic'],
  CI: ['ivory coast'],
  TR: ['turkey'],
  MM: ['burma'],
  SZ: ['swaziland'],
  MK: ['macedonia'],
  CV: ['cape verde'],
  TL: ['east timor'],
  VA: ['holy see', 'vatican'],
  BA: ['bih'],
  PG: ['png'],
  RU: ['russian federation'],
  CN: ['prc'],
  DO: ['dominican rep'],
};
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Alias form: also drops dots and hyphens and squeezes spaces ("U.S.A." → "usa", "Congo-Kinshasa"). */
const foldAlias = s => fold(s).replace(/\./g, '').replace(/[-\s]+/g, ' ').trim();
const ALIAS_INDEX = COUNTRIES.map(c => ({ c, aliases: [c.code.toLowerCase(), ...(ALIASES[c.code] ?? []).map(foldAlias)] }));
/** An exact acronym/alias/ISO code first ("usa", "uk", "uae", "korea"), then names starting with the
 * query, then aliases starting with it (3+ letters, e.g. "brit"), then names containing it. */
export function countryMatches(query = '') {
  const q = fold(query.trim()), qa = foldAlias(query);
  if (!q) return COUNTRIES;
  const seen = new Set(), out = [];
  const take = c => { if (!seen.has(c.code)) { seen.add(c.code); out.push(c); } };
  for (const { c, aliases } of ALIAS_INDEX) if (aliases.includes(qa)) take(c);
  for (const c of COUNTRIES) if (fold(c.name).startsWith(q)) take(c);
  if (qa.length >= 3) for (const { c, aliases } of ALIAS_INDEX) if (aliases.some(a => a.startsWith(qa))) take(c);
  for (const c of COUNTRIES) if (fold(c.name).includes(q)) take(c);
  return out;
}
/** Device-locale region (e.g. en-US → US); United States when unknown. */
export function localeCountry() {
  for (const tag of [navigator.language, ...(navigator.languages ?? [])]) {
    try {
      const region = new Intl.Locale(tag).maximize().region;
      const hit = COUNTRIES.find(c => c.code === region);
      if (hit) return hit;
    } catch { /* unknown tag: try the next one */ }
  }
  return COUNTRIES.find(c => c.code === 'US');
}

/** The saved signup choice, else the device-locale default. */
export const initialCountryCode = () => state.country?.code ?? localeCountry().code;
/** Saves the chosen country on state.country ({ code, name }); returns it, or null if unknown. */
export function saveCountry(code) {
  const c = COUNTRIES.find(x => x.code === code);
  if (c) state.country = { code: c.code, name: c.name };
  return c ? state.country : null;
}
/** Where child (parent-consent) accounts are supported (Derrick Dec 5 16:46): US, Canada, UK and the 27 EU
 * Member States. This table only answers "is a child account supported here"; WHO needs a parent comes from
 * the region's consent age (mock Kai, kai-mock.js; Derrick Dec 6 17:01). Elsewhere a minor stays a guest. */
export const CHILD_MARKETS = new Set(['US', 'CA', 'GB', 'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT',
  'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE']);
/** Child signup tracker: the parent step replaces Multiplayer (shown only once the child reaches it,
 * so Birthday and Country look the same for every age). */
export const CHILD_STEPS = Object.freeze([
  { id: 'camera', label: 'Camera' }, { id: 'calibrate', label: 'Calibrate' }, { id: 'birthday', label: 'Birthday' },
  { id: 'country', label: 'Country' }, { id: 'parent', label: 'Parent' },
]);
/** Next from Country. Anyone under their region's consent age (mock Kai; teens included, e.g. 14 in Germany)
 * needs a parent: a child-account market asks for one; any other country keeps them a guest. Everyone else
 * continues to Multiplayer Options (unchanged params, incl. firstRun). A minor here is never signed in. */
export function countryNext(params) {
  if (needsParentConsent()) {
    restrictMultiplayer(); if (state.account !== 'guest') { state.account = 'guest'; state.chrome?.rebuild(); }
    return CHILD_MARKETS.has(state.country?.code) ? ['u13-parent', { countryParams: params }]
      : ['age', { result: 'under13', country: state.country?.name, consentAge: kaiConsentAge(state.country?.code), countryParams: params }];
  }
  return ['multiplayer-options', { ageParams: params.ageParams || {}, next: params.next, nextParams: params.nextParams, firstRun: params.firstRun }];
}

// ---- Layout: onboarding shell (step 'country'), everything inside the one centre panel ----
// The kit's live centre panel (kit.layout.centre; VR is larger) holds the title, the search field and
// up to four TARGET_MIN rows with the up/down chevrons in a column to their right, at the profile's tokens
// (kit.metrics). Every control keeps 24px from the coloured fill and TARGET_GAP from its neighbours;
// Back/Next live in the shell bar. VR typing: the kit keyboard replaces the rows; requestQuery's default
// bounds are the common centre panel, so it never leaves it.
let measureG = null;
/** Row label: one line at BODY/30 when it fits, else up to two TEXT_MIN lines. */
function rowLines(name, room, { BODY, TEXT_MIN }) {
  const g = (measureG ??= document.createElement('canvas').getContext('2d'));
  for (const size of [BODY, Math.max(TEXT_MIN, Math.round(BODY * 0.8))]) { g.font = `700 ${size}px ${FONT}`; if (g.measureText(name).width <= room) return { size, lines: [name] }; }
  return { size: TEXT_MIN, lines: wrapLines(g, name, room, { size: TEXT_MIN, weight: 700 }).slice(0, 2) };
}
/** Centre-panel geometry for the Country step (design px), from the kit's live centre and tokens. */
export function countryLayout(kit) {
  const c = kit.layout.centre, m = kit.metrics;
  const rowH = m.TARGET_MIN, fieldY = c.top + 90 + rowH / 2, rowTop = fieldY + rowH / 2 + m.TARGET_GAP;
  return { m, top: c.top, bottom: c.bottom, inner: c.w - 48, rowH, pitch: rowH + m.TARGET_GAP, fieldY, rowTop };
}

const plate = (kit, name, x, y, w, h, draw, onSelect, extra = {}) =>
  kit.add({ kind: 'plate', noMat: true, name, x, y, w, h, depth: 1.7, draw, onSelect, ...extra });

// Text entry: the kit's shared query entry (ctx.textEntry). Flat: hidden DOM input focused by
// tapping the drawn field. XR: its world keyboard replaces the list until Done.
let cancel = null, typingField = null;
function stopTyping() { cancel?.(); cancel = null; typingField = null; }

export function country(ctx) {
  const { kit, nav, menu, params, textEntry } = ctx;
  const vr = Boolean(menu.xr.active), keys = vr && params.typing;
  const L = countryLayout(kit), { m, inner: INNER, rowH: ROW_H, pitch: PITCH, fieldY: FIELD_Y, rowTop: ROW_TOP } = L;
  // Derrick Dec 8 10:53: full-width rows; when the matches overflow, the list leaves ARROW_ROW and the Up/Down pair
  // sits centred beneath it (no side column).
  const rowsIn = room => Math.max(1, Math.min(4, Math.floor((room + m.TARGET_GAP) / PITCH)));
  const ALL_ROOM = L.bottom - 24 - ROW_TOP, FIT_ALL = rowsIn(ALL_ROOM), FIT_ARROWS = rowsIn(ALL_ROOM - ARROW_ROW());
  const ROW_W = INNER, ROW_X = 800;
  stopTyping();
  params.query ??= '';
  params.code ??= initialCountryCode();
  let matches = countryMatches(params.query), shown = [];
  // Rows shown: every match when they all fit; else the count that fits above the arrow row (re-evaluated per query).
  const visibleFor = n => n <= FIT_ALL ? FIT_ALL : FIT_ARROWS;
  let VISIBLE = visibleFor(matches.length);
  if (params.offset == null) {
    // Scroll the pre-selected country into view, a couple of rows from the top.
    const at = matches.findIndex(c => c.code === params.code);
    params.offset = Math.max(0, at - 2);
  }
  const limit = () => Math.max(0, matches.length - VISIBLE);
  const parts = [onboardingPanel(kit, 'ob-panel', null, { title: 'Where do you live?' })];

  const field = plate(kit, 'country-field', 800, FIELD_Y, INNER, ROW_H, (g, W, H, it) => {
    const focused = keys || (Boolean(cancel) && typingField === it);
    rr(g, 1, 1, W - 2, H - 2, 16); g.fillStyle = palette.rowFill; g.fill();
    g.strokeStyle = focused ? palette.highlight : palette.mutedText; g.lineWidth = strokeWidth(2); g.stroke();
    glyph(g, 'search', 34, H / 2, 11, palette.mutedText);
    const q = params.query, size = q ? m.BODY : Math.max(m.TEXT_MIN, Math.round(m.BODY * 0.8));
    const w = T(g, q || 'Search countries', 62, H / 2 + size * 0.36, { size, weight: q ? 700 : 400, color: q ? palette.text : palette.mutedText, max: W - 86 });
    if (focused) { g.fillStyle = palette.highlight; g.fillRect(62 + (q ? w : 0) + 3, H / 2 - 16, 3, 32); }
  }, () => {
    if (vr) { if (!params.typing) { params.typing = true; nav.refresh(); } return; }
    stopTyping();
    typingField = field;
    const end = () => { cancel = null; typingField = null; if (field.alive && !field.removing) field.redraw(); };
    cancel = textEntry.requestQuery({ value: params.query, label: 'Search countries', maxLength: 40,
      onChange: value => { if (field.alive && !field.removing) setQuery(value); }, onSubmit: end, onCancel: end });
    field.redraw();
  }, { depth: 1.69 });
  parts.push(field);

  function setQuery(value) {
    params.query = value.slice(0, 40); params.offset = 0;
    field.redraw(); update();
  }

  const rows = [], arrows = [];
  let empty = null;
  if (keys) {
    // VR: the kit's world keyboard (and its Done) replaces the list until Done or cancel.
    const end = () => { cancel = null; if (nav.current === 'country' && nav.params === params) { params.typing = false; nav.refresh(); } };
    cancel = textEntry.requestQuery({ value: params.query, label: 'Search countries', maxLength: 40,
      onChange: value => setQuery(value), onSubmit: end, onCancel: end });
  } else {
    for (let i = 0; i < FIT_ALL; i++) {
      const row = plate(kit, `country-row-${i}`, ROW_X, ROW_TOP + ROW_H / 2 + i * PITCH, ROW_W, ROW_H, (g, W, H) => {
        const c = shown[i]; if (!c) return;
        const on = c.code === params.code;
        if (on) { rr(g, 1, 1, W - 2, H - 2, 16); g.fillStyle = palette.selectedFill; g.fill(); }
        rr(g, 1, 1, W - 2, H - 2, 16); g.strokeStyle = on ? palette.highlight : palette.disabled; g.lineWidth = strokeWidth(2); g.stroke();
        g.beginPath(); g.arc(36, H / 2, 12, 0, Math.PI * 2); g.strokeStyle = on ? palette.highlight : palette.text; g.stroke();
        if (on) { g.beginPath(); g.arc(36, H / 2, 6, 0, Math.PI * 2); g.fillStyle = palette.highlight; g.fill(); }
        const { size, lines } = rowLines(c.name, W - 66 - 20, m);
        const y0 = H / 2 + size * 0.36 - (lines.length - 1) * (size + 3) / 2;
        lines.forEach((line, k) => T(g, line, 66, y0 + k * (size + 3), { size, color: palette.text, max: W - 66 - 16 }));
        // Edge fades say the list continues beyond the visible rows.
        const above = i === 0 && params.offset > 0, below = i === VISIBLE - 1 && params.offset < limit();
        if (above || below) scrollFadeMask(g, W, H, { x: 0, y: 0, w: W, h: H }, { axis: 'y', start: above, end: below, edge: 18 });
      }, () => {
        const c = shown[i]; if (!c) return;
        params.code = c.code;
        rows.forEach(r => { if (!r.hidden) r.redraw(); });
      });
      rows.push(row);
    }
    empty = plate(kit, 'country-empty', ROW_X, ROW_TOP + 60, ROW_W, 60, (g, W) =>
      T(g, 'No countries found', W / 2, 40, { size: Math.max(m.TEXT_MIN, Math.round(m.BODY * 0.8)), color: palette.mutedText, align: 'center', max: W }));
    arrows.push(...listArrows({ kit, menu }, 'country', 800, ROW_TOP + FIT_ARROWS * PITCH - m.TARGET_GAP, scroll, { step: Math.max(1, FIT_ARROWS - 1) }));
    parts.push(...rows, empty, ...arrows);
  }
  function scroll(delta) {
    const next = Math.max(0, Math.min(limit(), params.offset + delta));
    if (next !== params.offset) { params.offset = next; update(); }
  }
  function update() {
    matches = countryMatches(params.query);
    VISIBLE = visibleFor(matches.length);
    params.offset = Math.max(0, Math.min(limit(), params.offset));
    shown = matches.slice(params.offset, params.offset + VISIBLE);
    rows.forEach((r, i) => { const absent = !shown[i]; r.hidden = absent; setDisabled(menu, r, absent); if (!absent) r.redraw(); });
    if (empty) empty.hidden = matches.length > 0;
    // Rule 5 (as Search fitArrows): no chevrons at all when every match fits (critic r1 251).
    const fits = limit() <= 0;
    arrows.forEach((a, i) => { const was = a.hidden; a.hidden = fits; if (setDisabled(menu, a, fits || (i === 0 ? params.offset <= 0 : params.offset >= limit())) || (was && !fits)) a.redraw(); });
  }
  update();

  // Next (ob-next) replaces Continue: enabled while a known country is selected.
  const ob = buildOnboardingNav(ctx, { step: 'country', canNext: Boolean(COUNTRIES.find(c => c.code === params.code)),
    onBack: () => { stopTyping(); nav.back(); },
    onNext: () => {
      if (!saveCountry(params.code)) return;
      stopTyping();
      nav.go(...countryNext(params));
    } });
  parts.push(...ob.parts);
  return parts;
}

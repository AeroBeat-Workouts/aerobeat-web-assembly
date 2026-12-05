// Signup: "Where do you live?" between Birthday and Multiplayer Options.
// Review-local only: the choice is kept in page state; no location or account service is called.
// The default comes from the device locale (Intl), never from a location permission.
import { T, glyph, rr } from './kit.js';
import { state } from './data.js';
import { keyboard } from './screens-account.js';
import { homeV2Chevron } from './screens-home-v2.js';
import { scrollFadeMask } from './v2-common.js';
import { palette } from './palette.js';
import { buildOnboarding, onboardingPanel, onboardingGeometry } from './onboarding-shell.js';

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

const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Names starting with the query first, then names containing it; both stay alphabetical. */
export function countryMatches(query = '') {
  const q = fold(query.trim());
  if (!q) return COUNTRIES;
  const starts = [], contains = [];
  for (const c of COUNTRIES) { const n = fold(c.name); if (n.startsWith(q)) starts.push(c); else if (n.includes(q)) contains.push(c); }
  return [...starts, ...contains];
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
/** The params Next passes on to Multiplayer Options (unchanged from the Birthday step, incl. firstRun). */
export const countryNext = params => ['multiplayer-options', { ageParams: params.ageParams || {}, next: params.next, nextParams: params.nextParams, firstRun: params.firstRun }];

// ---- Layout: onboarding shell (step 'country'), everything inside the one centre panel ----
// Centre panel 760x650 (600 narrow) at y523: title, then field, five rows and the chevrons.
// Every control keeps at least 24px from the coloured fill; Back/Next live in the shell bar.
const PANEL_Y = 523, PANEL_H = 650, TOP = PANEL_Y - PANEL_H / 2;
const FIELD_Y = TOP + 96 + 28, ROW_TOP = FIELD_Y + 28 + 20, ROW_H = 58, PITCH = 66, VISIBLE = 5;
const ACTION_Y = ROW_TOP + (VISIBLE - 1) * PITCH + ROW_H + 18 + 22; // chevrons under the list

const plate = (kit, name, x, y, w, h, draw, onSelect, extra = {}) =>
  kit.add({ kind: 'plate', noMat: true, name, x, y, w, h, depth: 1.7, draw, onSelect, ...extra });
function setDisabled(menu, it, disabled) {
  const changed = it.disabled !== disabled;
  it.disabled = disabled;
  const target = menu.hands.targets.find(t => t.name === it.id);
  if (target) target.disabled = disabled;
  if (disabled && it.target) { it.target.hover = false; it.target.arm = 0; }
  return changed;
}

// Flat text entry: one hidden DOM input, focused by tapping the drawn field.
let input = null, typing = null;
function domInput() {
  if (input) return input;
  input = document.createElement('input');
  Object.assign(input, { type: 'search', id: 'country-input', autocomplete: 'off', spellcheck: false });
  input.setAttribute('aria-label', 'Search countries');
  input.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;border:0;padding:0;pointer-events:none;';
  input.addEventListener('input', () => typing?.set(input.value));
  input.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === 'Escape') input.blur(); });
  for (const type of ['focus', 'blur']) input.addEventListener(type, () => { if (typing?.field.alive) typing.field.redraw(); });
  document.body.appendChild(input);
  return input;
}
function stopTyping() {
  if (input && document.activeElement === input) input.blur();
  typing = null;
}

export function country(ctx) {
  const { kit, nav, menu, params } = ctx;
  const vr = Boolean(menu.xr.active), keys = vr && params.typing;
  const INNER = onboardingGeometry(menu).w - 48;
  stopTyping();
  params.query ??= '';
  params.code ??= initialCountryCode();
  let matches = countryMatches(params.query), shown = [];
  if (params.offset == null) {
    // Scroll the pre-selected country into view, a couple of rows from the top.
    const at = matches.findIndex(c => c.code === params.code);
    params.offset = Math.max(0, at - 2);
  }
  const limit = () => Math.max(0, matches.length - VISIBLE);
  const parts = [onboardingPanel(kit, 'ob-panel', null, { title: 'Where do you live?' })];

  const field = plate(kit, 'country-field', 800, FIELD_Y, INNER, 56, (g, W, H, it) => {
    const focused = keys || (input && document.activeElement === input && typing?.field === it);
    rr(g, 1, 1, W - 2, H - 2, 16); g.fillStyle = palette.rowFill; g.fill();
    g.strokeStyle = focused ? palette.highlight : palette.mutedText; g.lineWidth = 2; g.stroke();
    glyph(g, 'search', 28, H / 2, 9, palette.mutedText);
    const q = params.query;
    const w = T(g, q || 'Search countries', 48, H / 2 + 6, { size: 18, weight: q ? 700 : 400, color: q ? palette.text : palette.mutedText, max: W - 72 });
    if (focused) { g.fillStyle = palette.highlight; g.fillRect(48 + (q ? w : 0) + 2, H / 2 - 11, 2, 22); }
  }, () => {
    if (vr) { if (!params.typing) { params.typing = true; nav.refresh(); } return; }
    typing = { field, set: v => { if (!field.alive || field.removing) { stopTyping(); return; } setQuery(v); } };
    const el = domInput(); el.value = params.query; el.focus({ preventScroll: true }); field.redraw();
  }, { depth: 1.69 });
  parts.push(field);

  function setQuery(value) {
    params.query = value.slice(0, 40); params.offset = 0;
    field.redraw(); update();
  }

  const rows = [], arrows = [];
  let empty = null;
  if (keys) {
    // VR: the shared world keyboard replaces the list until Done.
    parts.push(...keyboard(kit, { x: 800, y: ROW_TOP + 40, onKey: k => setQuery(k === 'back' ? params.query.slice(0, -1) : params.query + (k === '_' ? ' ' : k)) }));
    parts.push(kit.add({ kind: 'pill', name: 'country-keyboard-done', x: 800, y: ROW_TOP + 250, w: 220, h: 58, label: 'Done', size: 21, depth: 1.7,
      onSelect: () => { params.typing = false; nav.refresh(); } }));
  } else {
    for (let i = 0; i < VISIBLE; i++) {
      const row = plate(kit, `country-row-${i}`, 800, ROW_TOP + ROW_H / 2 + i * PITCH, INNER, ROW_H, (g, W, H) => {
        const c = shown[i]; if (!c) return;
        const on = c.code === params.code;
        if (on) { rr(g, 1, 1, W - 2, H - 2, 16); g.fillStyle = palette.selectedFill; g.fill(); }
        rr(g, 1, 1, W - 2, H - 2, 16); g.strokeStyle = on ? palette.highlight : palette.disabled; g.lineWidth = 2; g.stroke();
        g.beginPath(); g.arc(34, H / 2, 9, 0, Math.PI * 2); g.strokeStyle = on ? palette.highlight : palette.text; g.stroke();
        if (on) { g.beginPath(); g.arc(34, H / 2, 4.5, 0, Math.PI * 2); g.fillStyle = palette.highlight; g.fill(); }
        T(g, c.name, 58, H / 2 + 7, { size: 20, color: palette.text, max: W - 58 - 24 });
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
    empty = plate(kit, 'country-empty', 800, ROW_TOP + 60, INNER, 60, (g, W) =>
      T(g, 'No countries found', W / 2, 36, { size: 20, color: palette.mutedText, align: 'center', max: W }));
    const page = VISIBLE - 1;
    arrows.push(homeV2Chevron({ kit, menu }, 'country-up', 764, ACTION_Y, 'up', true, () => scroll(-page)),
      homeV2Chevron({ kit, menu }, 'country-down', 836, ACTION_Y, 'down', true, () => scroll(page)));
    parts.push(...rows, empty, ...arrows);
  }
  function scroll(delta) {
    const next = Math.max(0, Math.min(limit(), params.offset + delta));
    if (next !== params.offset) { params.offset = next; update(); }
  }
  function update() {
    matches = countryMatches(params.query);
    params.offset = Math.max(0, Math.min(limit(), params.offset));
    shown = matches.slice(params.offset, params.offset + VISIBLE);
    rows.forEach((r, i) => { const absent = !shown[i]; r.hidden = absent; setDisabled(menu, r, absent); if (!absent) r.redraw(); });
    if (empty) empty.hidden = matches.length > 0;
    arrows.forEach((a, i) => { if (setDisabled(menu, a, i === 0 ? params.offset <= 0 : params.offset >= limit())) a.redraw(); });
  }
  update();

  // Next (ob-next) replaces Continue: enabled while a known country is selected.
  const ob = buildOnboarding(ctx, { step: 'country', canNext: Boolean(COUNTRIES.find(c => c.code === params.code)),
    onBack: () => { stopTyping(); nav.back(); },
    onNext: () => {
      if (!saveCountry(params.code)) return;
      stopTyping();
      nav.go(...countryNext(params));
    } });
  parts.push(...ob.parts);
  return parts;
}

// Signup: "Where do you live?" between Birthday and Multiplayer Options.
// Review-local only: the choice is kept in page state; no location or account service is called.
// The default comes from the device locale (Intl), never from a location permission.
import { createCountryScreen } from '@aerobeat/web-ui/screens';
import { mountScreen } from './shared-screen.js';
import { state } from './data.js';
import { buildOnboardingNav } from './onboarding-nav.js';
import { kaiConsentAge, needsParentConsent } from './kai-mock.js';
import { restrictMultiplayer } from './screens-multiplayer.js';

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

// ---- Body: the kit's shared Country presenter (@aerobeat/web-ui/screens createCountryScreen) ----------------
// This host supplies the filtered rows (countryMatches), the query, the draft selection (nav.params.code) and typing
// truth, and opens the kit's ONE query entry (ctx.textEntry: hidden DOM input flat, world keyboard in XR, which then
// replaces the rows). The onboarding shell (tracker, Back/Next) stays here.
const NO_MATCH = 'No countries found';
export function country(ctx) {
  const { nav, menu, params, textEntry } = ctx;
  params.query ??= '';
  params.code ??= initialCountryCode();
  let entryOpen = false;
  const model = () => {
    const rows = countryMatches(params.query);
    return { countries: rows.map(c => ({ id: c.code, label: c.name, selected: c.code === params.code })), query: params.query,
      status: 'ready', typing: Boolean(params.typing) || entryOpen, message: rows.length ? null : NO_MATCH };
  };
  const publish = () => { if (nav.current === 'country' && nav.params === params) screen.update(model()); };
  const screen = mountScreen(ctx, createCountryScreen, { model: model(), actions: {
    chooseCountry(id) { params.code = id; publish(); },
    requestQuery(value) {
      const end = () => { entryOpen = false; params.typing = false; publish(); };
      const cancel = textEntry.requestQuery({ value, label: 'Search countries', maxLength: 40,
        onChange: next => { params.query = next.slice(0, 40); publish(); }, onSubmit: end, onCancel: end });
      entryOpen = true; if (menu.xr.active) params.typing = true;
      publish();
      return () => { entryOpen = false; cancel?.(); };
    },
  } });
  // Next (ob-next) replaces Continue: enabled while a known country is selected.
  const ob = buildOnboardingNav(ctx, { step: 'country', canNext: Boolean(COUNTRIES.find(c => c.code === params.code)),
    onBack: () => nav.back(),
    onNext: () => {
      if (!saveCountry(params.code)) return;
      nav.go(...countryNext(params));
    } });
  return [...screen.parts, ...ob.parts];
}

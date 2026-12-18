import { isNarrow, NARROW } from '@aerobeat/web-ui/menu-kit';
import { PROFILE, VR_PAGE_W } from './tokens.js';
export { buildSettingsPage as nkPage } from '@aerobeat/web-ui/screens';

export const nkInner = menu => (isNarrow(menu) ? NARROW.width : PROFILE === 'vr' ? VR_PAGE_W : 1300) - 48;
export const withoutPage = ({ nkTab, nkPage, ...rest } = {}) => rest;
export const firstPage = nav => nav.go(nav.current, { ...nav.params, nkPage: 0 });

// Thin review-host adapter. This is supplied review fixture copy, NOT a runtime
// dependency inventory. Root467 owns live decoder notices and legal copy.
// The project notice is verbatim from this repository's LICENSE. GPL-3 is a
// verbatim reference document (including its own copying notice), not a claim
// that this app or a named decoder is GPL licensed. No service is called.
import { narrowFramedScreens } from '@aerobeat/web-ui/menu-kit';
import { createInfoScreen } from '@aerobeat/web-ui/screens';
import projectLicense from '../../../LICENSE?raw';
import gplReference from './info-gpl-3.txt?raw';
import { homeV2State, registerSettingsEntries } from './screens-home-v2.js';
import { mountScreen } from './shared-screen.js';

// A genuine project source destination with a deliberately long unbroken
// fragment for wrapping coverage. Opening is optional: this review supplies no
// openSource action and never reports a fabricated navigation success.
export const INFO_SOURCE_URL = 'https://github.com/AeroBeat-Workouts/aerobeat-web-assembly/blob/menu-layouts/LICENSE#project-license-reference-full-notice-copyright-permission-conditions-and-warranty';
export const infoV2Model = Object.freeze({ title: 'Info', notices: Object.freeze([
  Object.freeze({ id: 'project', name: 'AeroBeat Web Assembly', license: 'MIT License',
    copyright: null, body: projectLicense, sourceUrl: INFO_SOURCE_URL }),
  Object.freeze({ id: 'gpl-reference', name: 'GNU General Public License — reference document',
    license: 'Version 3, 29 June 2007', copyright: null,
    body: gplReference, sourceUrl: 'https://www.gnu.org/licenses/gpl-3.0.txt' }),
]) });

narrowFramedScreens.add('home-v2-info');
import { accountLegalUrls } from './issue-links.js';
registerSettingsEntries(({ nav }) => [
  ['info', 'Info', () => nav.go('home-v2-info')],
  ...[['terms', 'Terms of Service'], ['privacy', 'Privacy Policy'], ['copyright', 'Copyright / DMCA']]
    .map(([id, label]) => [id, label, () => window.open(accountLegalUrls[id], '_blank', 'noopener,noreferrer')]),
]);
export const infoV2Screens = {
  'home-v2-info': {
    build(ctx) {
      homeV2State.panel = 'settings';
      // Shared persistent navigation owns Back/Settings, as on other v2 pages.
      // Omitting optional callbacks means no inert Open source or duplicate Back.
      return mountScreen(ctx, createInfoScreen, { model: infoV2Model, actions: {} }).parts;
    },
    back: () => ['home-v2', { panel: 'settings' }],
  },
};

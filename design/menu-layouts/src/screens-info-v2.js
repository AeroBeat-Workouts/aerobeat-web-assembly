// Credit the Demo engine separately from the game's reference notices.
// The Assembly codec inventory already includes the full GPL and LGPL texts.
import { narrowFramedScreens } from '@aerobeat/web-ui/menu-kit';
import { createInfoScreen } from '@aerobeat/web-ui/screens';
import projectLicense from '../../../LICENSE?raw';
import engineLicense from '../../theme-demo/frutiger-aqua/lib/PLAYCANVAS-LICENSE?raw';
import gameNotices from '../../../THIRD_PARTY_LICENSES.txt?raw';
import { homeV2State } from './screens-home-v2.js';
import { mountScreen } from './shared-screen.js';

// Pin the reference to the Assembly revision that supplied these notices.
export const INFO_SOURCE_URL = 'https://github.com/AeroBeat-Workouts/aerobeat-web-assembly/blob/9209782993fbec16d4df8c47c5cad17dab157df4/THIRD_PARTY_LICENSES.txt';
export const infoV2Model = Object.freeze({ title: 'Info', notices: Object.freeze([
  Object.freeze({ id: 'project', name: 'AeroBeat Web Assembly', license: 'MIT License',
    copyright: null, body: projectLicense.replace(/^MIT License\r?\n\r?\n/, ''), sourceUrl: 'https://github.com/AeroBeat-Workouts/aerobeat-web-assembly/blob/menu-layouts/LICENSE' }),
  Object.freeze({ id: 'engine', name: 'PlayCanvas Engine', license: 'MIT License',
    copyright: null, body: engineLicense, sourceUrl: 'https://github.com/playcanvas/engine' }),
  Object.freeze({ id: 'game-codecs', name: 'Game codec notices (reference only; not bundled in Demo)',
    license: 'Ogg Vorbis · includes GPL and LGPL version 3', copyright: null,
    body: `${gameNotices}\nGPL v3: https://www.gnu.org/licenses/gpl-3.0.txt`, sourceUrl: INFO_SOURCE_URL }),
]) });

narrowFramedScreens.add('home-v2-info');
export const infoV2Screens = {
  'home-v2-info': {
    build(ctx) {
      homeV2State.panel = 'settings';
      // Shared persistent navigation owns Back/Settings, as on other v2 pages.
      // Omitting optional callbacks means no inert Open source or duplicate Back.
      // Reuse the validated Latest identifier already shown by the Demo picker.
      const build = document.querySelector('[data-demo-options="build"]')?.textContent;
      const model = build ? { ...infoV2Model, title: `Info / About · Demo ${build}` } : infoV2Model;
      return mountScreen(ctx, createInfoScreen, { model, actions: {} }).parts;
    },
    back: () => ['settings-data', {}],
  },
};

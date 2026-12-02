// Theme kit components for the component review gallery (design/components/registry.js).
// Each entry: { id, name, theme, group, states, view, build(ctx, options) -> { root, setState(state), dispose(), ... } }.
// ctx is the menu runtime's theme context (src/menu/runtime.js). `view.pitch` is the camera pitch
// (degrees) that frames the component on a screen; in VR look there. Spread into the registry:
//   import kit from './kit/entries.js';  export default [...others, ...kit];
import snowParticles from './snow-particles.js';
import snowDrawSurface from './snow-draw-surface.js';
import aurora from './aurora.js';
import fireworks from './fireworks.js';

export { PALETTES } from './common.js';
export default [snowParticles, snowDrawSurface, aurora, fireworks];

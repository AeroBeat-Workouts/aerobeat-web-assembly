// @ts-check
// Root supplies exact source/settings/availability facts; no readiness or source inference here.
import { createPreviewScreen } from '@aerobeat/web-ui/screens';
import { withPrimaryChrome } from './home-v2.js';

export function renderPreviewV2(kit, initial, actions) {
  let view = initial;
  const model = snapshot => {
    if (!snapshot.model) throw new Error('Preview requires the authoritative public PreviewModel from Root.');
    return snapshot.model;
  };
  const initialModel = model(initial);
  return withPrimaryChrome(kit, initial, actions, 'home', () => {
    let previewPart = null;
    const previewActions = { ...actions.previewActions };
    if (previewActions.setSongPreview) {
      const request = previewActions.setSongPreview;
      previewActions.setSongPreview = (id, playing, part, input) => {
        previewPart = playing ? part : null;
        return request(id, playing, part, input);
      };
    }
    const body = createPreviewScreen({ kit }, { model: initialModel, actions: {
      ...(actions.selectMode && { selectMode: (id, part, input) => actions.selectMode(id, part, input) }),
      ...(actions.setModifier && {
        setOneHanded: (_id, value, part, input) => actions.setModifier('oneHanded', value === 'off' ? null : value, part, input),
        setPlaybackRate: (_id, value, part, input) => actions.setModifier('speed', value, part, input),
      }),
      ...(actions.setLane && { setLane: (_id, value, part, input) => actions.setLane(value, part, input) }),
      ...((actions.setModifier || actions.setKnees) && { selectModifier(id, part, input) {
        const choice = model(view).modifiers.find(c => c.id === id);
        if (!choice) return;
        if (id === 'knees') actions.setKnees?.(!choice.selected, part, input);
        else if (['seated', 'noBombs', 'mirror', 'noObstacles'].includes(id)) actions.setModifier?.(id, !choice.selected, part, input);
      } }),
      ...(actions.setDifficulty && { setDifficulty: (value, part, input) => actions.setDifficulty(value, part, input) }),
      ...(actions.setUseTheme && { setUseTheme: (value, part, input) => actions.setUseTheme(value, part, input) }),
      ...(actions.play && { start: (_id, part, input) => actions.play(part, input) }),
      ...previewActions,
    } });
    // Song selection/Close are producer-owned presentation changes. Observe its
    // public part lifetime; do not replace controls or invent selection actions.
    const checkPreviewOwner = () => {
      if (previewPart && !body.parts.includes(previewPart)) { previewPart = null; actions.stopSongPreview?.(); }
    };
    if (actions.stopSongPreview) kit.menu.app.on('update', checkPreviewOwner);
    return { get parts() { return body.parts; }, reveal: options => body.reveal(options),
      remove() { kit.menu.app.off('update', checkPreviewOwner); previewPart = null; actions.stopSongPreview?.(); body.remove(); },
      update(next) { view = next; body.update(model(next)); checkPreviewOwner(); } };
  });
}

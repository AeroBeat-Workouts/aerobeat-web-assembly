// Mount one of the kit's public shared screen bodies (@aerobeat/web-ui/screens) for the route being built.
// The route keeps the returned handle (local state changes call handle.update(model)); main.js's ctx.adopt reveals
// it and removes it on the next route change (including a refresh), so its scroll ticker and any open text-entry
// request close with it. Persistent bars and onboarding shells stay host-owned.
/**
 * @param {{kit:object,menu:object,adopt:Function}} ctx the main.js build context
 * @param {Function} create a create*Screen factory from '@aerobeat/web-ui/screens'
 * @param {{model:object,actions:object}} options
 */
export function mountScreen(ctx, create, { model, actions }) {
  return ctx.adopt(create({ kit: ctx.kit, menu: ctx.menu }, { model, actions }));
}

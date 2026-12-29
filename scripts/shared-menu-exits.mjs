// Use the integration runner's real mouse or controller driver, never invoke onSelect.
export async function checkSharedMenuExits({ page, select, snapshot, xr }) {
  const destinations = {
    account: 'account-panel', settings: 'v2-settings', library: 'search-radio-1',
    search: 'search-tab-genre', lobby: 'v2-lobby-panel', create: 'create-heading', recordings: 'rec-heading',
  };
  async function ready(route, exit, body = 'v2-hero') {
    await page.waitForFunction(({ route, exit, body, xr }) => {
      const x = window.__integration, host = x.round5;
      if (host.route !== route || x.menu.moving || x.menu.xr.active !== xr || x.kitHost?.open) return false;
      const parts = [...host.kit.items].filter(p => p.alive && !p.hidden && !p.removing && p.root.enabled && p.show >= .99);
      return parts.some(p => p.key === 'v2-header-bg') && parts.some(p => p.key === body) &&
        parts.some(p => p.key === exit && p.target?.live && !p.disabled && !p.target.disabled);
    }, { route, exit, body, xr }, { timeout: 20000 });
  }
  const utilities = () => page.evaluate(() => [...window.__integration.round5.kit.items]
    .filter(p => p.alive && !p.hidden && !p.removing && p.key?.startsWith('v2-utility-')).map(p => p.key));
  let homeUtilities;
  for (const [route, body] of Object.entries(destinations)) {
    const key = route === 'account' ? 'v2-top-bar' : `v2-nav-${route}`;
    await ready('home', key);
    homeUtilities ??= await utilities();
    await select(key);
    await ready(route, 'v2-nav-home', body);
    await snapshot(`shared-${route}`);
    if (route === 'account' && !xr) {
      // bfbg.33: Account keeps the standard top nav, Volume included, and it opens Audio.
      const accountUtilities = await utilities();
      if (JSON.stringify(accountUtilities) !== JSON.stringify(homeUtilities)) throw new Error(`Account top nav ${JSON.stringify(accountUtilities)} differs from Home ${JSON.stringify(homeUtilities)}`);
      await select('v2-utility-sound');
      await page.waitForFunction(() => window.__integration.round5.route === 'audio', null, { timeout: 20000 });
      await snapshot('shared-account-volume');
      await select('v2-top-bar');
      await ready('account', 'v2-nav-home', body);
    }
    await select('v2-nav-home');
    await ready('home', 'v2-top-bar');
  }
  await snapshot('shared-returned-home');
}

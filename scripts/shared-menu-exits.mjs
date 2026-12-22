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
  for (const [route, body] of Object.entries(destinations)) {
    const key = route === 'account' ? 'v2-top-bar' : `v2-nav-${route}`;
    await ready('home', key);
    await select(key);
    await ready(route, 'v2-nav-home', body);
    await snapshot(`shared-${route}`);
    await select('v2-nav-home');
    await ready('home', 'v2-top-bar');
  }
  await snapshot('shared-returned-home');
}

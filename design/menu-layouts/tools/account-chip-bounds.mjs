// The legacy account chip was intentionally deleted (C4). Keep this existing caller API
// as a strict absence gate, not a raster replay or a dependency on retired state.chrome.parts.
// Current shared top-bar bounds remain covered by the existing text/layout checks.
export async function checkAccountChipBounds(page, label) {
  return page.evaluate((label) => {
    const it = [...window.__ml.kit.items].find(i => i.key === 'account-chip'
      && i.alive && !i.removing && i.want === 1 && !i.hidden);
    if (it) throw new Error(`Retired legacy account-chip is live (${label}): ${it.id ?? it.key}`);
    return null;
  }, label);
}

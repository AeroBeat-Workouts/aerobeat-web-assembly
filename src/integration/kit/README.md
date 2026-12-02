# Vendored glass kit (temporary)

`kit.js` is a copy of `design/menu-layouts/src/kit.js` from the `menu-layouts` branch (file last
changed in 440502a; worktree head 2c993cf when copied). The only change is that its theme imports
point at `@aerobeat/theme-frutiger-aqua`.

It is a stopgap. Once Derrick approves the menu layouts, the kit moves to the shared
`src/menu/kit/` (owned by the menu themes Lead), with the theme supplying its parts. Then delete this
folder and change the one import in `adapter.js`. Nothing else imports `kit.js`.

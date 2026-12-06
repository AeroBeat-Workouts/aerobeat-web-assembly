// Binds the loaded owning theme's services (the frutiger-aqua review copy) to the shared kit.
// main.js imports this FIRST, so screen modules that read live kit tokens (C, FONT, palette)
// at module evaluation already see the bound theme.
import { bindMenuTheme } from '@aerobeat/web-ui/menu-kit';
import { C, FONT } from '@aerobeat/theme-aqua/palette.js';
import { VS, FS_GLASS_TINT, FS_TEX } from '@aerobeat/theme-aqua/shaders.js';
import { sphereMesh, torusMesh, roundedBox } from '@aerobeat/theme-aqua/geometry.js';

bindMenuTheme({ C, FONT, VS, FS_GLASS_TINT, FS_TEX, sphereMesh, torusMesh, roundedBox });

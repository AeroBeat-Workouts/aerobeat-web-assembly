// Run from any cwd: node design/theme-panel-style/webgl/build.mjs
import { build } from 'rolldown';
import { fileURLToPath } from 'node:url';
const here = new URL('./', import.meta.url);
const native = new URL('../../../../aerobeat-theme-frutiger-aqua/', here);
await build({
  input: fileURLToPath(new URL('renderer.js', here)),
  external: ['../panel.js'],
  resolve: { alias: {
    playcanvas: fileURLToPath(new URL('node_modules/playcanvas/build/playcanvas/src/index.js', native)),
    'aerobeat-native-geometry': fileURLToPath(new URL('native/geometry.js', here)),
    'aerobeat-native-shaders': fileURLToPath(new URL('native/shaders.js', here)),
  } },
  output: { file: fileURLToPath(new URL('panel.bundle.js', here)), format: 'es', minify: true, legalComments: 'inline' },
});

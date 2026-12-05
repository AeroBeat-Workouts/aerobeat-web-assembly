// Existing theme imagery only. No generated substitutes or new captures.
// Captures are rectilinear; panorama assets are equirectangular, not camera frames.
export const environments = {
  aqua: {
    src: './environments/aqua-sea.png', kind: 'capture', width: 1280, height: 800,
    position: 'center', label: 'Aqua sea and clear glass scenery',
    source: 'aerobeat-theme-frutiger-aqua/shots/env-xr-S.png',
    sourceCommit: null, inspectedCheckout: 'b6c09ceccbc78fc3370aca8c0d594d3262775578',
    provenance: 'Existing ignored real-rendered south-view capture; exact capture revision is unrecorded.',
  },
  winter: {
    src: './environments/winter-panorama.webp', kind: 'panorama', width: 4096, height: 2048,
    position: 'center', label: 'Winter Holidays snowy clearing',
    source: 'aerobeat-theme-winter-holidays/assets/sky/winter-holidays-360-4k.webp',
    sourceCommit: '7a45fde8ca08b39703765409c78476296385865e',
    provenance: 'Current W4s16 v3 theme panorama, byte-identical copy.',
  },
  newyear: {
    src: './environments/newyear-harbour.webp', kind: 'capture', width: 1280, height: 720,
    position: 'center', label: 'New Year’s harbour and fireworks',
    source: 'aerobeat-theme-new-years/assets/preview.webp',
    sourceCommit: '5dfc9ff6d2af3474df13b712ac95497709f15e23',
    provenance: 'Existing actual north-facing scene capture with menu and DOM controls hidden.',
  },
  aero: {
    src: './environments/aero-panorama.jpg', kind: 'panorama', width: 4096, height: 2048,
    position: 'center', label: 'Frutiger Aero lagoon and meadow',
    source: 'aerobeat-theme-frutiger-aero/assets/sky/frutiger-aero-360-V4d.jpg',
    sourceCommit: '5f2ec322cb3e4a3eb6a5be2d2bdd020383276203',
    provenance: 'Approved V4d theme panorama, byte-identical copy; shared by both Home v2 palette comparisons.',
  },
};

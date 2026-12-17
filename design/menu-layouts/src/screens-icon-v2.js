import { createIconSelectorScreen } from '@aerobeat/web-ui/screens';
import { narrowFramedScreens } from '@aerobeat/web-ui/menu-kit';
import { mountScreen } from './shared-screen.js';
import { state, isPaid, signedIn } from './data.js';
import { AVATAR_ICONS, avatarV2State, drawAvatarIcon } from './screens-avatar-v2.js';
import { homeV2State } from './screens-home-v2.js';

const ROUTE = 'home-v2-icon';
narrowFramedScreens.add(ROUTE);

const collections = {
  tide: ['Breakwater', 'Daybreak', 'Alpine', 'Aurora', 'Eclipse', 'Starfall'],
  orbit: ['Pip', 'Kick', 'Loop', 'Vox', 'Glitch', 'Tempo'],
};
function collection(key, label) {
  const icons = collections[key].map(art => ({ id: `${key}-${art.toLowerCase()}`,
    draw: (g, x, y, r) => paintAvatarIcon(g, { art }, x, y, r) }));
  return { label, free: icons.slice(0, 3), premium: icons.slice(3) };
}
const sample = ([id]) => ({ id, draw: (g, x, y, r) => drawAvatarIcon(g, id, x, y, r) });
function build(ctx) {
  homeV2State.panel = 'settings';
  const { free, paid, achievements } = AVATAR_ICONS;
  const categories = [collection('tide', 'Tide'), collection('orbit', 'Orbit'),
    { label: 'Classics', free: free.slice(0, 6).map(sample), premium: paid.map(sample) },
    { label: 'Nature', free: free.slice(6).map(sample), premium: [] },
    { label: 'Achievements', freeLabel: 'Earned', free: achievements.map(({ id, earned }) => ({ ...sample([id]), disabled: !signedIn() || !earned })), premium: [] },
  ];
  const model = () => ({ categories, selected: avatarV2State.icon, premium: isPaid(),
    profile: { name: signedIn() ? state.handle : 'Guest', sessions: signedIn() ? 42 : 0, streak: signedIn() ? state.streak : 0 } });
  const screen = mountScreen(ctx, createIconSelectorScreen, { model: model(), actions: {
    chooseIcon(id) {
      const allowed = icons => icons.some(icon => icon.id === id && !icon.disabled);
      if (!categories.some(category => allowed(category.free) || (isPaid() && allowed(category.premium)))) return;
      avatarV2State.icon = id;
      screen.update(model());
    },
    openAvatar: () => ctx.nav.go('home-v2-avatar', { from: ROUTE }),
  } });
  return screen.parts;
}
export const iconV2Screens = { [ROUTE]: { build, back: () => ['home-v2', { panel: 'settings' }] } };

// Reviewed SDK concepts/icons/art.js: only the approved Tide and Orbit painters.
function paintAvatarIcon(g, icon, cx, cy, r) {
  g.save(); g.translate(cx,cy); g.scale(r/40,r/40);
  g.lineJoin = g.lineCap = 'round';
  const ink = '#082341', white = '#fffef2';
  function gradient(...colors) {
    const fill = g.createLinearGradient(-8,-32,8,33);
    colors.forEach((color,i) => fill.addColorStop(i/(colors.length-1), color));
    return fill;
  }
  function draw(path, fill, width=0, color=ink) {
    if (fill) { g.fillStyle=fill; g.fill(path); }
    if (width) { g.strokeStyle=color; g.lineWidth=width; g.stroke(path); }
    return path;
  }
  const shape = (d,...args) => draw(new Path2D(d),...args);
  function dot(x,y,r,...args) {
    const p = new Path2D(); p.arc(x,y,r,0,Math.PI*2); return draw(p,...args);
  }
  function box(x,y,w,h,corner,...args) {
    const p = new Path2D(); p.roundRect(x,y,w,h,corner); return draw(p,...args);
  }
  function star(x,y,s) {
    g.save(); g.translate(x,y); g.scale(s,s);
    shape('M0 -8 Q1 -1 7 0 Q1 1 0 8 Q-1 1 -7 0 Q-1 -1 0 -8',white); g.restore();
  }
  const i = collections.tide.indexOf(icon.art);
  if (i !== -1) {
    const metal = i<3 ? gradient(white,'#79c4df',white,'#3386ad') : gradient('#fffac7','#ffae39','#fff8c7','#dc702f');
    dot(0,0,38,metal,3);
    const sky = [['#0396e5','#76f7ef',white],['#ff475f','#ffae58','#ffeaa3'],['#1b7ed2','#76eaea',white],
      ['#160e5c','#414cc8','#04edca'],['#390955','#e32377','#ffc33e'],['#00185b','#6842e2','#ff9adb']][i];
    g.save(); g.clip(dot(0,0,33,gradient(...sky),2));
    if (i===0) {
      dot(15,-14,8,'#ffffc5');
      shape('M-39 5 Q-20 -34 4 -14 Q12 -7 6 -2 C-6 -9 -6 19 36 3 V37 H-40Z',gradient('#b6ffff','#02c2da','#003d9d'),3,white);
      shape('M-34 15 Q-22 -11 -8 -11 Q-17 10 20 24 Q-13 24 -18 6Z','#006ab7');
      shape('M-32 21 Q-21 15 -8 23 T32 20',null,3,'#8fffee'); dot(-5,-22,2,white);
    } else if (i===1) {
      dot(4,-4,18,'#fff9c1');
      shape('M-36 -6 L-14 3 L-7 10 L26 -3 L37 -2 V36 H-36Z','#963764');
      shape('M-36 6 H36 V36 H-36Z',gradient('#ffb163','#ff6953','#9e2866'));
      shape('M-9 8 H17 M-5 14 H11 M-2 20 H7 M1 26 H4',null,3,'#fff7ad');
      shape('M-34 11 L-15 18 L-7 33 H-36Z M36 14 L18 22 L13 32 H36Z',ink);
    } else if (i===2) {
      dot(-17,-13,8,white);
      shape('M-37 18 L-19 -4 L-11 2 L4 -24 L35 15 V36 H-36Z','#174990');
      shape('M-22 19 L4 -24 L6 1 L14 13 L3 9 L-6 21Z','#49bce9');
      shape('M-11 1 L4 -24 L22 0 L10 -6 L6 0 L1 -8Z',white);
      shape('M-34 7 Q-10 27 34 7 L34 35 H-34Z','#0b365d');
      shape('M-24 25 Q-1 13 28 16 Q3 19 -6 34Z','#40eedc');
    } else if (i===3) {
      shape('M-38 -27 Q-19 13 -4 -15 T39 -23 L35 -5 Q16 -19 5 -1 T-34 -4Z',gradient('#0ab7c9','#96ff9f','#07fbe6'));
      shape('M-36 -20 Q-20 13 -3 -11 T37 -17',null,3,'#edffac');
      star(-13,-18,.75); star(16,1,.6);
      shape('M-35 21 L-21 2 L-7 16 L4 3 L17 12 L31 3 L35 36 H-36Z',ink);
      shape('M-23 25 Q-3 14 29 20 Q10 20 1 33Z','#56fada');
    } else if (i===4) {
      dot(0,-4,19,'#ff931e',7,'#ff7044'); dot(0,-4,18,'#270e46',4,'#fffac1'); star(-14,-17,1.35);
      shape('M-38 12 Q-23 4 -6 18 Q17 7 35 13 V35 H-38Z','#581654');
      shape('M-36 10 Q-7 27 37 15 L37 37 H-36Z',ink);
      shape('M-16 16 Q3 23 27 17',null,2,'#ff9459');
    } else {
      star(-15,-16,.74); star(21,2,.66); star(2,-24,.4);
      shape('M-20 6 Q-8 -9 30 -26 Q9 -4 -9 15Z','#ff6d99');
      shape('M-17 7 Q0 -11 25 -21 L-10 11Z','#ffe878'); dot(-13,8,7,white); star(-13,8,1.65);
      shape('M-36 22 Q-23 14 0 20 Q18 5 34 14 V36 H-36Z','#352777');
      shape('M-29 28 Q-4 12 33 25 V36 H-29Z',ink);
    }
    g.restore(); shape('M-31 -15 Q-23 -31 -7 -34',null,2.5,white);
  } else {
    const n=collections.orbit.indexOf(icon.art);
    const [light,mid,dark] = [['#bafffc','#20e9dc','#0187b9'],['#fff6ac','#ffaf31','#f55231'],['#f4edff','#ac96ff','#6642d6'],
      ['#fff7e4','#ff7393','#ca1269'],['#faff9d','#aee831','#0f9f7d'],['#d0efff','#4cbcff','#553ce1']][n];
    const coat = gradient(light,mid,dark), glass=gradient('#4592a5','#14214c','#050f2c');
    g.rotate([-.12,.12,-.1,.1,-.09,.12][n]);
    if (n===0) {
      shape('M0 -17 L-6 -30',null,5); dot(-7,-30,6,'#ffbf40',3);
      shape('M-26 6 H-37 L-32 22 L-19 18 M26 6 H37 L32 22 L19 18',coat,3);
    } else if (n===1) {
      shape('M-23 3 V-7 A23 23 0 0 1 23 -7 V3',null,10); shape('M-23 3 V-7 A23 23 0 0 1 23 -7 V3',null,4,mid);
      for (const x of [-37,23]) box(x,-8,14,28,6,coat,3);
    } else if (n===2) {
      for(const side of [-1,1]) {
        g.save(); g.scale(side,1); shape('M4 -12 Q11 -39 22 -35 Q33 -32 18 -7Z',coat,3);
        shape('M13 -14 L21 -28',null,4,dark); g.restore();
      }
    } else if (n===3) {
      shape('M-29 3 L-33 -29 Q-32 -34 -26 -31 L-6 -16 H6 L26 -31 Q32 -34 33 -29 L29 3Z',coat,3);
      shape('M-26 -23 L-14 -14 L-24 -9Z M26 -23 L14 -14 L24 -9Z','#802156');
    } else if (n===4) {
      shape('M-14 -12 L-5 -34 H12 L4 -24 H22 L-3 -6Z',coat,3);
      shape('M-25 0 L-39 -9 L-31 15 L-18 17 M25 0 L39 -9 L31 15 L18 17',coat,3);
    } else {
      shape('M-21 -10 L-25 -31 L-10 -23 L0 -36 L10 -23 L25 -31 L21 -10Z',gradient(white,'#ffc53e','#f54d43'),3);
      for (const x of [-29,29]) { dot(x,5,10,coat,3); dot(x,5,4,light); }
    }
    const top = [-17,-19,-14,-17,-15,-15][n];
    box(-28,top,56,31-top,n===4?9:20,coat,3.5);
    box(-23,top+6,46,33,n===4?6:16,glass,2.5);
    shape(`M-16 ${top+13} q5 -5 17 -4`,null,2,'#ffffff55');
    g.translate(0,top+22);
    if(n===0) {
      for (const x of [-10,10]) box(x-3,-6,6,12,3,mid);
      shape('M-4 6 Q0 11 4 6',null,2,white);
    } else if(n===1) {
      shape('M-16 -4 L-7 0 L-16 4 M16 -4 L7 0 L16 4',null,4,'#ffdb59');
      shape('M-5 5 H5 Q0 16 -5 5',white);
    } else if(n===2) {
      for (const x of [-10,10]) { dot(x,0,6,'#a8fbff'); dot(x,1,3,ink); }
      dot(0,7,2.5,'#ffae86');
    } else if(n===3) {
      shape('M-16 -2 Q-12 -6 -8 -2 M8 -2 Q12 -6 16 -2 M-6 4 Q-4 10 0 5 Q4 10 6 4',null,3.2,'#ffbbd3');
      shape('M-17 5 h3 M14 5 h3',null,3,mid);
    } else if(n===4) {
      shape('M-15 -5 L-6 4 M-15 4 L-6 -5 M6 -2 H16 M-4 8 Q4 10 8 4',null,3.5,mid);
    } else {
      [6,14,9,20,12,16,6].forEach((h,k) => box(k*5-16.5,-h/2,3.5,h,2,k===3?'#ffda61':'#62ffef'));
    }
    shape('M-6 20 H6',null,2.5,light);
  }
  g.restore();
}

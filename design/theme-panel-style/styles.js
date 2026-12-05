// Home v2 geometry is never supplied by a theme. Border studies remain proposals.
// Aero comparison uses Layouts eb43f517 TOKEN_SETS.light/dark on Aero scenery,
// as clarified by Coordinator434 for Derrick's December4 19:03 feedback.
export const aqua = {id:'aqua',name:'Frutiger Aqua',finish:'Glass bubble · reference',surface:'#0B4566',text:'#F6F9FC',muted:'#B4C5CF',accent:'#FFD978',border:'#F6F9FC',backing:'#0B4566',borderStyle:'glass-bubble'};
export const aeroWhite = {id:'aero-white',name:'Original white',finish:'Frutiger Aero',surface:'#F6F9FC',text:'#0B4566',muted:'#41657B',accent:'#00687F',border:'#F6F9FC',backing:'#F6F9FC',borderStyle:'white-lacquer'};
export const themes = [
  {id:'winter',name:'Winter Holidays',finish:'Winter Holidays',surface:'#123E8C',text:'#FFFFFF',muted:'#BFE3FF',accent:'#F2B642',border:'#EEF4FF',backing:'#0A1E4A',borderStyle:'christmas-lights'},
  {id:'newyear',name:'New Year’s',finish:'New Year’s',surface:'#F7EED9',text:'#0E1B3D',muted:'#344565',accent:'#E9B949',border:'#E9B949',backing:'#F7EED9',borderStyle:'gold-sparkle'},
  {id:'aero',name:'Frutiger Aero',finish:'Current dark (Home v2)',surface:'#0B4566',text:'#F6F9FC',muted:'#B4C5CF',accent:'#FFD978',border:'#F6F9FC',backing:'#0B4566',borderStyle:'white-lacquer'}
];
export const borderOptions = {
  winter:[{id:'christmas-lights',label:'Christmas lights',animated:true},{id:'peppermint',label:'Peppermint candy',animated:false}],
  newyear:[{id:'gold-sparkle',label:'Gold sparkle',animated:true},{id:'confetti',label:'Confetti celebration',animated:false}],
  aero:[{id:'aero-bevel',label:'Chrome-aqua bevel',animated:true},{id:'aero-aurora',label:'Aurora ribbons',animated:true},{id:'aero-droplets',label:'Dew & lens flare',animated:true},{id:'white-lacquer',label:'White glossy edge',animated:false},{id:'chrome-cobalt',label:'Chrome & cobalt',animated:false}]
};

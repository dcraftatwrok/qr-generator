import type { LogoPreset, QRShape } from '@/domain/qr-decoration';
// Trusted vector geometry shared by picker illustrations and export adapters.
export const presetArt:Record<LogoPreset,{color:string;path?:string;text?:string}>={
 phone:{color:'#35bf45',path:'M7 3L4 5c-1 8 7 16 15 15l2-3-5-3-2 2-6-6 2-2z'},
 link:{color:'#7047cc',path:'M10 14l4-4 M8 16l-1 1a4 4 0 01-6-6l5-5a4 4 0 016 0 M16 8l1-1a4 4 0 016 6l-5 5a4 4 0 01-6 0'},
 location:{color:'#ed4455',path:'M12 22S3 14 3 9a9 9 0 0118 0c0 5-9 13-9 13z M15 9a3 3 0 11-6 0 3 3 0 016 0'},
 wifi:{color:'#30a7ad',path:'M2 8Q12-1 22 8 M5 12q7-6 14 0 M8 16q4-3 8 0 M12 20h.01'},
 contact:{color:'#285afe',path:'M3 5h18v16H3z M8 5V2h8v3 M7 10a2 2 0 110 4 2 2 0 010-4 M14 10h4 M14 14h4 M5 18h5'},
 email:{color:'#c4ad27',path:'M2 4h20v16H2z M2 5l10 8L22 5'},
 scan:{color:'#cf43c3',path:'M8 2H2v6 M16 2h6v6 M2 16v6h6 M22 16v6h-6 M5 12h14 M8 7v3 M16 7v3 M8 15v3 M16 15v3'},
 shop:{color:'#35bf45',path:'M3 10h18v12H3z M2 10l3-8h14l3 8 M9 22v-8h6v8 M3 10q3 4 6 0 3 4 6 0 3 4 6 0'},
 menu:{color:'#7047cc',path:'M3 2v7q3 4 6 0V2 M6 2v20 M19 2q-6 7 0 11v9 M19 2v11'},
 'scan-me':{color:'#ed4455',text:'SCAN ME'},paypal:{color:'#285afe',text:'P'},bitcoin:{color:'#f7931a',text:'₿'},
};
export function presetSVG(id:LogoPreset):string{
 const a=presetArt[id];
 return `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="${a.color}"/>${a.path?`<path d="${a.path}" transform="translate(7 7) scale(.75)" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`:`<text x="16" y="17" dominant-baseline="middle" text-anchor="middle" fill="white" font-family="Arial,sans-serif" font-weight="bold" font-size="${id==='scan-me'?5:22}">${a.text}</text>`}</svg>`;
}
export const nativeShapes: readonly QRShape[]=['square','rounded','extra-rounded','dots','classy','classy-rounded'];
// Module geometry in a 0..1 square. Never accepts user path data.
export function modulePath(shape:QRShape,row=0,col=0):string {
 switch(shape){
 case 'dots':return 'M.5 0a.5.5 0 110 1 .5.5 0 010-1';
 case 'rounded':case 'extra-rounded':case 'classy-rounded':return 'M.25 0H.75Q1 0 1 .25V.75Q1 1 .75 1H.25Q0 1 0 .75V.25Q0 0 .25 0';
 case 'horizontal':return 'M.18 .1H.82Q1 .1 1 .5T.82 .9H.18Q0 .9 0 .5T.18 .1';
 case 'vertical':return 'M.1 .18Q.1 0 .5 0T.9 .18V.82Q.9 1 .5 1T.1 .82Z';
 case 'beveled':return 'M.2 0H.8L1 .2V.8L.8 1H.2L0 .8V.2Z';
 case 'arrow':return 'M0 0H1L.8 .5 1 1H0L.2 .5Z';
 case 'star':return 'M.5 0 .67 .24 1 .2 .88 .53 1 .86 .67 .83 .5 1 .33 .83 0 .86 .12 .53 0 .2 .33 .24Z';
 case 'diamond':return 'M.5 0 1 .5 .5 1 0 .5Z';
 case 'flower':return 'M.1 0Q.5 -.05 .5 .15Q.5 -.05 .9 0Q1 .25 .85 .5Q1 .75 .9 1Q.5 1.05 .5 .85Q.5 1.05 .1 1Q0 .75 .15 .5Q0 .25 .1 0';
 case 'clover':return 'M.5 .15C.1 -.3-.3 .2.15 .5C-.3 .8.1 1.3.5 .85C.9 1.3 1.3 .8 .85 .5C1.3 .2.9 -.3 .5 .15';
 case 'plus':return 'M.25 0H.75V.25H1V.75H.75V1H.25V.75H0V.25H.25Z';
 case 'rounded-plus':return 'M.3 .15Q.3 0 .5 0T.7 .15V.3H.85Q1 .3 1 .5T.85 .7H.7V.85Q.7 1 .5 1T.3 .85V.7H.15Q0 .7 0 .5T.15 .3H.3Z';
 case 'heart':return 'M.5 1C.2 .78 0 .55 0 .3C0 -.05 .35 -.1 .5 .16C.65 -.1 1 -.05 1 .3C1 .55 .8 .78 .5 1Z';
 case 'sparkle':return 'M.5 0Q.65 .35 1 .5Q.65 .65 .5 1Q.35 .65 0 .5Q.35 .35 .5 0';
 case 'scattered':return (row+col)%2?'M.1 0 1 .1 .9 1 0 .9Z':'M0 .1 .9 0 1 .9 .1 1Z';
 case 'classy':return 'M0 0H.6Q1 0 1 .4V1H.4Q0 1 0 .6Z';
 default:return 'M0 0H1V1H0Z';
 }
}

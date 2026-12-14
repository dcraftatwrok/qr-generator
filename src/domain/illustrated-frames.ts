// Vector artwork shared by the picker and exports. No user markup is accepted.
export type Ornament = { tag: "path" | "rect" | "circle"; attrs: Record<string, string | number> };
const path = (d: string): Ornament => ({ tag: "path", attrs: { d } });
export const illustratedFrames: Record<string, Ornament[]> = {
  envelope: [path("M130 440L512 180 894 440V838H130Z"), path("M240 590V76H784V590"), path("M130 440L512 710 894 440M130 838L405 635M894 838L619 635")],
  placard: [{tag:"rect",attrs:{x:224,y:68,width:576,height:590,rx:20}},path("M512 658V806M360 814H664")],
  hand: [{tag:"rect",attrs:{x:224,y:68,width:576,height:590,rx:12}},path("M180 690L330 650 580 678Q650 700 590 730L440 728M180 690L112 790 230 836 354 780 600 780 846 674Q880 630 830 632L650 700M120 748L212 800")],
  sketch: [{tag:"rect",attrs:{x:224,y:68,width:576,height:590}},path("M192 120L265 48M202 200L280 122M738 66L820 28M772 152L846 96M192 568L260 510M760 620L842 552M236 698L300 638M704 694L790 628")],
  beer: [path("M224 200V760Q224 812 280 812H744Q800 812 800 760V200M800 290H910V626H800M842 340H866V575H842"),path("M200 200Q140 130 212 94Q220 20 300 48Q350 -4 420 48Q484 2 548 54Q630 4 688 66Q786 40 816 134Q856 198 800 208"),path("M310 692V758M512 692V758M714 692V758")],
  scooter: [path("M190 650H560L690 750H850Q902 740 868 676L792 510 762 422H838M744 430H802M740 460L700 690H400M200 610H550"),{tag:"circle",attrs:{cx:280,cy:756,r:76}},{tag:"circle",attrs:{cx:780,cy:756,r:76}}, {tag:"rect",attrs:{x:224,y:68,width:576,height:550,rx:12}}],
  coffee: [path("M202 210H818V680Q818 796 704 796H316Q202 796 202 680ZM818 300H874Q988 300 946 460Q924 528 818 528M160 824H860"),path("M360 160Q310 120 360 80Q400 40 360 16M512 160Q462 120 512 80Q552 40 512 16M664 160Q614 120 664 80Q704 40 664 16")],
};
export function isIllustrated(frame: string) { return Object.hasOwn(illustratedFrames, frame); }
export const illustratedQRBox = { x: 256, y: 240, size: 512 };
export function frameQRBox(frame: string) { return { ...illustratedQRBox, y: frame === "coffee" || frame === "beer" ? 240 : 100 }; }

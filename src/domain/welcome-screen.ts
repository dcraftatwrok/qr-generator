import { validateImageAsset, type ImageAsset } from "./image-asset";
export { IMAGE_MAX_BYTES as WELCOME_MAX_BYTES } from "./image-asset";
type WelcomeImage=ImageAsset;
export const welcomeEffects=["none","fade"] as const;
export type WelcomeEffect=typeof welcomeEffects[number];
export type WelcomeScreenConfig={enabled:boolean;seconds:number;image?:WelcomeImage;effect?:WelcomeEffect};
export const defaultWelcomeScreen=():WelcomeScreenConfig=>({enabled:false,seconds:2.5});
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function validateWelcomeScreen(raw:unknown):WelcomeScreenConfig{
 if(!object(raw)||Object.keys(raw).some(k=>!['enabled','seconds','image','effect'].includes(k))||typeof raw.enabled!=='boolean'||typeof raw.seconds!=='number'||!Number.isFinite(raw.seconds)||raw.seconds<2.5||raw.seconds>10||!Number.isInteger(raw.seconds*2))throw new Error('invalidWelcome');
 if(raw.effect!==undefined&&!welcomeEffects.includes(raw.effect as WelcomeEffect))throw new Error('invalidWelcome');
 let image:WelcomeImage|undefined;
 if(raw.image!==undefined){const i=raw.image;
  image=validateImageAsset(i);
 }
 if(raw.enabled&&!image)throw new Error('invalidWelcome');
 return {enabled:raw.enabled,seconds:raw.seconds,...(image?{image}:{}),...(raw.effect!==undefined?{effect:raw.effect as WelcomeEffect}:{})};
}

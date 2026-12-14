import {expect,it} from 'vitest';
import {defaultWelcomeScreen,validateWelcomeScreen} from './welcome-screen';
import {defaultPDFPage,validatePDFPage} from './pdf-page';
const image={id:'11111111-1111-4111-8111-111111111111',name:'welcome.png',size:100};
it('accepts optional legacy welcome and canonical enabled duration/image settings',()=>{
 expect(validateWelcomeScreen(defaultWelcomeScreen())).toEqual({enabled:false,seconds:2.5});
 for(const seconds of [2.5,5,10])expect(validateWelcomeScreen({image,seconds,enabled:true})).toEqual({enabled:true,seconds,image});
 const page={...defaultPDFPage('https://example.com/a.pdf'),title:'A'};
 expect(validatePDFPage(page)).toEqual(page);
 expect(validatePDFPage({...page,welcome:{enabled:true,seconds:5,image}}).welcome?.image).toEqual(image);
});
it('rejects unsupported durations, missing enabled image and untrusted asset references',()=>{
 for(const change of [{seconds:0},{seconds:10.5},{seconds:3.1},{seconds:NaN},{enabled:'yes'},{image:undefined},{image:{...image,id:'../secret'}},{image:{...image,name:'x\ny.png'}},{image:{...image,size:6000000}},{image:{...image,url:'https://evil.test'}},{extra:1}])expect(()=>validateWelcomeScreen({enabled:true,seconds:2.5,image,...change})).toThrow();
});

it('allowlists optional effects, preserves legacy values and canonicalizes saved settings',()=>{
 const legacy={enabled:true,seconds:2.5,image};
 expect(validateWelcomeScreen(legacy)).toEqual(legacy);
 for(const effect of ['none','fade']){
  const saved=validateWelcomeScreen({effect,image,seconds:2.5,enabled:true});
  expect(saved).toEqual({...legacy,effect});
  expect(JSON.stringify(validateWelcomeScreen(saved))).toBe(JSON.stringify(saved));
  expect(validatePDFPage({...defaultPDFPage('https://example.com/a.pdf'),title:'A',welcome:saved}).welcome).toEqual(saved);
 }
 for(const effect of [null,0,{},'zoom','FADE','url(https://evil.test)'])expect(()=>validateWelcomeScreen({...legacy,effect})).toThrow();
});

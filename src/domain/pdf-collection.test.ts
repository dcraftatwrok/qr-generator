import {expect,it} from 'vitest';
import {defaultPDFPage,validatePDFPage,pdfDocuments,pdfDocumentPage,PDF_MAX_BYTES,type PDFCollection} from './pdf-page';
import {validateConfig} from './qr-library';
const ids=['11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222'];
const {source,...base}=defaultPDFPage('https://example.com/a.pdf');
const collection:PDFCollection={...base,title:'Collection',schemaVersion:2,startView:'list',documents:ids.map((id,i)=>({id,enabled:true,title:`Document ${i}`,description:'ไทย 中文',button:'',source}))};
it('canonicalizes collections through server config, preserves document IDs on reorder and leaves legacy unchanged',()=>{
 const canonical=validatePDFPage(collection);expect(canonical).toEqual(collection);
 const reordered=Object.fromEntries(Object.entries(collection).reverse());expect(JSON.stringify(validatePDFPage(reordered))).toBe(JSON.stringify(canonical));
 const saved=validateConfig({kind:'pdf',values:{value:''},color:'#172b36',shape:'square',size:1024,frame:'none',frameColor:'#164c42',brand:'',caption:'',pdf:collection});
 expect(saved.mode).toBe('dynamic');expect(saved.values.value).toBe('');expect(validateConfig(saved)).toEqual(saved);
 expect(validatePDFPage({...collection,documents:[...collection.documents].reverse()})).toMatchObject({documents:[{id:ids[1]},{id:ids[0]}]});
 const legacy={...defaultPDFPage('https://example.com/a.pdf'),title:'Legacy'};expect(validatePDFPage(legacy)).toEqual(legacy);expect(pdfDocuments(legacy)).toHaveLength(1);
 expect(pdfDocumentPage(collection,collection.documents[1])).toMatchObject({title:'Document 1',source});
});
it('rejects empty, duplicate, oversized, hidden-only and untrusted document collections',()=>{
 for(const patch of [{schemaVersion:3},{source},{startView:'url(x)'},{documents:[]},{documents:Array(11).fill(collection.documents[0])},{documents:[collection.documents[0],collection.documents[0]]},{documents:collection.documents.map(d=>({...d,enabled:false}))},{documents:[{...collection.documents[0],id:'../other'}]},{documents:[{...collection.documents[0],source:{type:'url',url:'javascript:alert(1)'}}]},{documents:[{...collection.documents[0],enabled:false,source:{type:'url',url:'https://user:password@example.com'}},collection.documents[1]]},{documents:[{...collection.documents[0],owner:'bob'}]}])expect(()=>validatePDFPage({...collection,...patch})).toThrow();
 const uploads=Array.from({length:6},(_,i)=>({...collection.documents[0],id:`00000000-0000-4000-8000-${String(i).padStart(12,'0')}`,source:{type:'upload',fileId:`00000000-0000-4000-8000-${String(i).padStart(12,'0')}`,name:'a.pdf',size:PDF_MAX_BYTES}}));
 expect(()=>validatePDFPage({...collection,documents:uploads})).toThrow();expect(()=>validatePDFPage({...collection,documents:uploads.slice(0,5)})).not.toThrow();
 expect(()=>validatePDFPage({...collection,documents:uploads.map(d=>({...d,source:uploads[0].source}))})).not.toThrow();
});


it('checks shared draft capacity independently of ready-to-save validation', async () => {
 const {withinPDFCollectionCapacity,PDF_MAX_DOCUMENTS,PDF_COLLECTION_MAX_BYTES}=await import('./pdf-page');
 expect(withinPDFCollectionCapacity(0,0)).toBe(true);
 expect(withinPDFCollectionCapacity(PDF_MAX_DOCUMENTS,PDF_COLLECTION_MAX_BYTES)).toBe(true);
 for(const [count,bytes] of [[PDF_MAX_DOCUMENTS+1,0],[1,PDF_COLLECTION_MAX_BYTES+1],[-1,0],[1,-1],[1,NaN]])expect(withinPDFCollectionCapacity(count,bytes)).toBe(false);
});

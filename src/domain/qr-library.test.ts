import { describe, it, expect } from "vitest";
import { validateFolderInput, validateConfig, validateDetails, applyQRChanges, type SavedQR } from "./qr-library";
const config={kind:'url',values:{value:'https://example.com'},color:'#172b36',shape:'square',size:1024,frame:'none',frameColor:'#164c42',brand:'',caption:''};
const details={name:'Menu',note:'',tags:[],folderId:null,favorite:false,config};
describe('saved QR validation',()=>{
  it('keeps a valid configuration and only stores the selected type',()=>{expect(validateConfig(config)).toEqual(config);expect(()=>validateConfig({...config,values:{...config.values,password:'unrelated secret'}})).toThrow('invalid');});
  it('rejects invalid URLs, scripts and empty content',()=>{for(const value of ['javascript:alert(1)','https://user:pass@example.com',''])expect(()=>validateConfig({...config,values:{value}})).toThrow('invalid');});
  it('rejects invalid design, sizes and unbounded strings',()=>{for(const change of [{color:'red'},{shape:'circle'},{size:'1024'},{size:4096},{frame:'unknown'},{brand:'x'.repeat(29)},{caption:'x'.repeat(41)}])expect(()=>validateConfig({...config,...change})).toThrow('invalid');});
  it('validates metadata limits and folder IDs',()=>{for(const change of [{name:''},{name:'x'.repeat(121)},{note:'x'.repeat(2001)},{tags:Array(11).fill('tag')},{tags:['x'.repeat(33)]},{folderId:'other-user-folder'},{favorite:1}])expect(()=>validateDetails({...details,...change})).toThrow('invalid');});
  it('keeps notes as plain text and deduplicates tags',()=>{const d=validateDetails({...details,note:'<script>alert(1)</script>\nnotes',tags:[' sale ','sale']});expect(d.tags).toEqual(['sale']);expect(d.note).toContain('<script>');});
  it('requires current version and rejects ownership/unknown field changes',()=>{const current={...validateDetails(details),id:'test',version:2,createdAt:'',updatedAt:''} as SavedQR;expect(()=>applyQRChanges(current,{version:1,name:'Changed'})).toThrow('conflict');expect(()=>applyQRChanges(current,{version:2,owner_id:'other'})).toThrow('invalid');expect(applyQRChanges(current,{version:2,note:'Update'}).config).toEqual(config);});
});

describe('folder input validation',()=>{
  it('normalizes Unicode names and accepts a root or parent UUID',()=>{
    expect(validateFolderInput({name:'  ร้านค้า 你好 🥳  '})).toEqual({name:'ร้านค้า 你好 🥳',parentId:null});
    const parentId='11111111-1111-1111-1111-111111111111';
    expect(validateFolderInput({name:'Menu',parentId})).toEqual({name:'Menu',parentId});
    expect(validateFolderInput({name:'🥳'.repeat(80)}).name).toHaveLength(160);
  });
  it('rejects malformed names, parent IDs and client-supplied ownership',()=>{
    for(const input of [null,[],{}, {name:''},{name:'  '},{name:'a'.repeat(81)},{name:'a\n'}, {name:'a',parentId:''},{name:'a',parentId:3},{name:'a',parentId:'other-owner'},{name:'a',owner_id:'other'},{name:'a',id:'override'}])expect(()=>validateFolderInput(input)).toThrow('invalid');
  });
});

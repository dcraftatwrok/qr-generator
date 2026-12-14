import {describe,it,expect} from "vitest";
import {defaultQRProperties,validateQRProperties,activeAt,destinationFor,parameterizedURL} from "./qr-properties";
import {validateConfig,savedPayload} from "./qr-library";
const config={kind:"url",values:{value:"https://example.com/base?keep=1#section"},color:"#172b36",shape:"square",size:1024,frame:"none",frameColor:"#164c42",brand:"",caption:""};
describe("QR properties",()=>{
 it("bounds rules, rejects unknown fields and unsafe destinations",()=>{
  const p=defaultQRProperties();expect(validateQRProperties(p)).toEqual(p);
  for(const change of [{extra:true},{domain:"https://evil.test"},{scanLimit:{enabled:true,max:0}},{languages:{enabled:true,rules:[]}},{languages:{enabled:true,rules:[{code:"en",url:"javascript:alert(1)"}]}},{parameters:[{name:"a",value:"1"},{name:"a",value:"2"}]}])expect(()=>validateQRProperties({...p,...change})).toThrow();
 });
 it("uses schedule timezone and inclusive start/exclusive end",()=>{
  const p=defaultQRProperties();p.schedule.enabled=true;
  expect(activeAt(p,new Date("2026-11-23T02:00:00Z"))).toBe(true);
  expect(activeAt(p,new Date("2026-11-23T11:00:00Z"))).toBe(false);
  expect(activeAt(p,new Date("2026-11-22T04:00:00Z"))).toBe(false);
  p.validity={enabled:true,startsAt:"2026-11-24T09:00",endsAt:"2026-11-25T18:00"};
  expect(activeAt(p,new Date("2026-11-23T04:00:00Z"))).toBe(false);
 });
 it("opens at publication time without an end date and also respects weekly hours",()=>{
  const p=defaultQRProperties();
  p.validity={enabled:true,startsAt:"2026-11-24T09:00",endsAt:""};
  expect(validateQRProperties(p).validity).toEqual(p.validity);
  expect(activeAt(p,new Date("2026-11-24T01:59:59Z"))).toBe(false);
  expect(activeAt(p,new Date("2026-11-24T02:00:00Z"))).toBe(true);
  expect(activeAt(p,new Date("2027-11-24T02:00:00Z"))).toBe(true);
  p.schedule.enabled=true;p.schedule.from="10:00";
  expect(activeAt(p,new Date("2026-11-24T02:00:00Z"))).toBe(false);
  expect(activeAt(p,new Date("2026-11-24T03:00:00Z"))).toBe(true);
  p.schedule.enabled=false;p.schedule.timeZone="UTC";
  expect(activeAt(p,new Date("2026-11-24T02:00:00Z"))).toBe(false);
  expect(activeAt(p,new Date("2026-11-24T09:00:00Z"))).toBe(true);
  p.validity.enabled=false;
  expect(activeAt(p,new Date("2026-11-23T09:00:00Z"))).toBe(true);
  for(const validity of [{enabled:true,startsAt:"",endsAt:""},{enabled:true,startsAt:"2026-02-30T09:00",endsAt:""},{enabled:true,startsAt:"2026-11-24T09:00",endsAt:"2026-11-24T08:59"}])expect(()=>validateQRProperties({...p,validity})).toThrow();
 });
 it("resolves country, language and default destinations then adds escaped parameters",()=>{
  const p=defaultQRProperties();p.languages={enabled:true,rules:[{code:"en",url:"https://example.com/en"}]};p.countries={enabled:true,rules:[{code:"TH",url:"https://example.com/th"}]};p.parameters=[{name:"utm_source",value:"qr & café"}];
  expect(destinationFor(config.values.value,p,["en-US"],"TH").data).toContain("/th?");
  expect(destinationFor(config.values.value,p,["en-US"],"US").data).toContain("/en?");
  const result=parameterizedURL(config.values.value,p.parameters);expect(result.data).toContain("keep=1&utm_source=qr+%26+caf%C3%A9#section");
 });
 it("ignores client redirect injection and requires saved dynamic links for export",()=>{
  const p=defaultQRProperties();const validated=validateConfig({...config,mode:"dynamic",properties:p,redirect:"https://evil.test"});
  expect(validated.redirect).toBeUndefined();expect(savedPayload(validated).error).toBeTruthy();
  expect(savedPayload({...validated,redirect:"http://127.0.0.1:3000/r/test"}).data).toBe("http://127.0.0.1:3000/r/test");
  expect(()=>validateConfig({...config,kind:"text",mode:"dynamic"})).toThrow();
 });
});

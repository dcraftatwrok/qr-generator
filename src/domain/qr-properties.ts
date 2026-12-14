import { defaultQRURL, validateQRURL, type QRURLSettings } from "./qr-url";
import { makePayload } from "./qr-payload";

export type DestinationRule = { code: string; url: string };
export type URLParameter = { name: string; value: string };
export type QRProperties = {
  schedule: { enabled: boolean; timeZone: string; days: number[]; from: string; until: string };
  languages: { enabled: boolean; rules: DestinationRule[] };
  countries: { enabled: boolean; rules: DestinationRule[] };
  parameters: URLParameter[];
  validity: { enabled: boolean; startsAt: string; endsAt: string };
  scanLimit: { enabled: boolean; max: number };
  url?: QRURLSettings;
  domain: string;
  passwordEnabled: boolean;
};
export function defaultQRProperties(): QRProperties {
  return { schedule: { enabled: false, timeZone: "Asia/Bangkok", days: [1,2,3,4,5], from: "09:00", until: "18:00" }, languages: { enabled: false, rules: [] }, countries: { enabled: false, rules: [] }, url: defaultQRURL(), parameters: [], validity: { enabled: false, startsAt: "", endsAt: "" }, scanLimit: { enabled: false, max: 1000 }, domain: "", passwordEnabled: false };
}
export function parameterizedURL(value: string, parameters: URLParameter[]) {
  const base = makePayload("url", value); if (!base.data) return base;
  const url = new URL(base.data);
  for (const {name, value} of parameters) url.searchParams.set(name, value);
  return makePayload("url", url.href);
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const fail = (): never => { throw new Error("invalidProperties"); };
function keys(value: unknown, allowed: string[]): asserts value is Record<string, unknown> { if (!isObject(value) || Object.keys(value).some(k => !allowed.includes(k))) fail(); }
function text(value: unknown, max: number): asserts value is string { if (typeof value !== "string" || value.length>max || /[\u0000-\u001f\u007f]/.test(value)) fail(); }
function flag(value: unknown): asserts value is boolean { if (typeof value!=="boolean") fail(); }
export function validateQRProperties(raw: unknown): QRProperties {
 keys(raw,["schedule","languages","countries","parameters","validity","scanLimit","domain","passwordEnabled","url"]);
 keys(raw.schedule,["enabled","timeZone","days","from","until"]); const schedule=raw.schedule;
 flag(schedule.enabled);text(schedule.timeZone,64);text(schedule.from,5);text(schedule.until,5);
 try { new Intl.DateTimeFormat("en",{timeZone:schedule.timeZone}); } catch { fail(); }
 const time=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
 if (!Array.isArray(schedule.days)||schedule.days.length>7||schedule.days.some(d=>!Number.isInteger(d)||d<0||d>6)||!time.test(schedule.from)||!time.test(schedule.until)||(schedule.enabled&&(!schedule.days.length||schedule.from>=schedule.until))) fail();
 for (const key of ["languages","countries"] as const) {
  keys(raw[key],["enabled","rules"]); const group=raw[key];flag(group.enabled);
  if (!Array.isArray(group.rules)||group.rules.length>10||(group.enabled&&!group.rules.length)) fail();
  const seen=new Set<string>();
  for (const rule of group.rules as unknown[]) { keys(rule,["code","url"]);text(rule.code,16);text(rule.url,800);if (!(key==="languages"?/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i:/^[A-Z]{2}$/i).test(rule.code)||makePayload("url",rule.url).error||seen.has(rule.code.toLowerCase())) fail();seen.add(rule.code.toLowerCase()); }
 }
 if (!Array.isArray(raw.parameters)||raw.parameters.length>10) fail();const names=new Set();
 for (const param of raw.parameters as unknown[]) { keys(param,["name","value"]);text(param.name,64);text(param.value,200);if (!/^[a-z0-9_.~-]+$/i.test(param.name)||names.has(param.name)) fail(); names.add(param.name); }
 keys(raw.validity,["enabled","startsAt","endsAt"]);const validity=raw.validity;flag(validity.enabled);text(validity.startsAt,16);text(validity.endsAt,16);
 for (const date of [validity.startsAt,validity.endsAt]) { if (date && (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(date)||Number.isNaN(Date.parse(date+"Z"))||new Date(date+"Z").toISOString().slice(0,16)!==date)) fail(); }
 if (validity.enabled&&(!validity.startsAt&&!validity.endsAt || validity.startsAt&&validity.endsAt&&validity.startsAt>=validity.endsAt)) fail();
 keys(raw.scanLimit,["enabled","max"]);flag(raw.scanLimit.enabled);if (typeof raw.scanLimit.max!=="number"||!Number.isInteger(raw.scanLimit.max)||raw.scanLimit.max<1||raw.scanLimit.max>1000000000) fail();
 text(raw.domain,253);if(raw.domain&&!/^[a-z0-9.-]+(?::\d{1,5})?$/i.test(raw.domain)) fail();flag(raw.passwordEnabled);
 // Clone the bounded, allowlisted data; no framework or storage dependency.
 const p=raw as unknown as QRProperties;
 const url=validateQRURL(raw.url);
 for (const rule of [...p.languages.rules,...p.countries.rules]) if(parameterizedURL(rule.url,p.parameters).error) fail();
 return {url,schedule:{enabled:p.schedule.enabled,timeZone:p.schedule.timeZone,days:[...p.schedule.days].sort(),from:p.schedule.from,until:p.schedule.until},languages:{enabled:p.languages.enabled,rules:p.languages.rules.map(r=>({code:r.code,url:r.url}))},countries:{enabled:p.countries.enabled,rules:p.countries.rules.map(r=>({code:r.code,url:r.url}))},parameters:p.parameters.map(r=>({name:r.name,value:r.value})),validity:{enabled:p.validity.enabled,startsAt:p.validity.startsAt,endsAt:p.validity.endsAt},scanLimit:{enabled:p.scanLimit.enabled,max:p.scanLimit.max},domain:p.domain,passwordEnabled:p.passwordEnabled};
}
export function requiresDynamic(properties: QRProperties) {
 return properties.url?.automatic === false || properties.schedule.enabled||properties.languages.enabled||properties.countries.enabled||properties.validity.enabled||properties.scanLimit.enabled||properties.passwordEnabled||!!properties.domain;
}

export function activeAt(properties: QRProperties, now: Date): boolean {
 const zone=properties.schedule.timeZone;
 const parts=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23",weekday:"short"}).formatToParts(now).map(p=>[p.type,p.value]));
 const local=`${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
 const v=properties.validity;
 if(v.enabled && (v.startsAt && local<v.startsAt || v.endsAt && local>=v.endsAt)) return false;
 const s=properties.schedule,time=`${parts.hour}:${parts.minute}`,day=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(parts.weekday);
 return !s.enabled || s.days.includes(day)&&time>=s.from&&time<s.until;
}
export function destinationFor(base: string, properties: QRProperties, languages: string[], country: string) {
 const countryRule=properties.countries.enabled ? properties.countries.rules.find(r=>r.code.toUpperCase()===country.toUpperCase()):undefined;
 const languageRule=properties.languages.enabled ? languages.flatMap(language=>properties.languages.rules.filter(r=>r.code.toLowerCase()===language.toLowerCase()||r.code.toLowerCase()===language.toLowerCase().split("-")[0]))[0]:undefined;
 return parameterizedURL(countryRule?.url ?? languageRule?.url ?? base,properties.parameters);
}

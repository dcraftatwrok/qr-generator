import { afterEach, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { neonConfig } from "@neondatabase/serverless";
import { qrRepository } from "./repository";

const originalFetch = neonConfig.fetchFunction;
afterEach(() => { neonConfig.fetchFunction = originalFetch; vi.unstubAllEnvs(); });
it("lists legacy folders using the real driver and an offline transport", async () => {
  vi.stubEnv("DATABASE_URL", "postgresql://test:test@localhost/test");
  const fetch = vi.fn(async (_input: string | URL | Request, _init?: RequestInit) => new Response(JSON.stringify({ results: [
    { fields: [{name:"id",dataTypeID:25},{name:"name",dataTypeID:25},{name:"parentId",dataTypeID:25}], rows: [["folder-id","ร้านค้า",null]] },
    { fields: [{name:"supportsHierarchy",dataTypeID:16}], rows: [["f"]] },
  ] }), { status: 200, headers: { "Content-Type": "application/json" } }));
  neonConfig.fetchFunction = fetch;
  expect(await qrRepository.listFolders("owner")).toEqual({ folders: [{id:"folder-id",name:"ร้านค้า",parentId:null}], supportsHierarchy:false });
  expect(fetch).toHaveBeenCalledOnce();
  const body = JSON.parse(String(fetch.mock.calls[0]?.[1]?.body));
  expect(body.queries[0].params).toEqual(["owner"]);
});

import { defaultQRProperties } from "@/domain/qr-properties";
import { validateDetails } from "@/domain/qr-library";
const properties = defaultQRProperties();
const details = validateDetails({ name:"Menu", note:"", tags:[], folderId:null, favorite:false, config:{ mode:"dynamic", properties, kind:"url", values:{value:"https://example.com"}, color:"#172b36", shape:"square", size:1024, frame:"none", frameColor:"#164c42", brand:"", caption:"" } });
const result = (fields: {name:string;dataTypeID:number}[], rows: unknown[][]) => new Response(JSON.stringify({fields,rows}), {status:200,headers:{"Content-Type":"application/json"}});
it("rejects issued-link edits and preserves the runtime ID on ordinary edits", async () => {
  vi.stubEnv("DATABASE_URL", "postgresql://test:test@localhost/test");
  const config = { ...details.config, properties: { ...properties, url: {automatic:false,slug:"original-menu"} } };
  const fetch = vi.fn(async (_input: string | URL | Request, init?: RequestInit) => {
    const body=JSON.parse(String(init?.body));
    if(body.query.startsWith("SELECT r.public_id"))return result([{name:"public_id",dataTypeID:25},{name:"password_hash",dataTypeID:25},{name:"config",dataTypeID:3802}], [["original-menu",null,JSON.stringify(config)]]);
    return result([{name:"id",dataTypeID:25}], [["saved-id"]]);
  });
  neonConfig.fetchFunction=fetch;
  await expect(qrRepository.update("owner","saved-id",1,details)).rejects.toMatchObject({code:"urlLocked"});
  expect(fetch).toHaveBeenCalledOnce();
  await qrRepository.update("owner","saved-id",1,{...details,config});
  const body=JSON.parse(String(fetch.mock.calls.at(-1)?.[1]?.body));
  expect(body.params.slice(0,3)).toEqual(["owner","saved-id","1"]);
  expect(body.params[9]).toBe("original-menu");
  expect(JSON.parse(body.params[8]).redirect).toBe("http://127.0.0.1:3000/r/original-menu");
});
it("blocks custom names on legacy schemas and translates atomic uniqueness errors", async () => {
  vi.stubEnv("DATABASE_URL", "postgresql://test:test@localhost/test");
  const custom = {...details,config:{...details.config,properties:{...properties,url:{automatic:false,slug:"my-menu"}}}};
  let supported=false;
  const fetch=vi.fn(async (_input:string|URL|Request,init?:RequestInit)=>{
    const body=JSON.parse(String(init?.body));
    if(body.query.includes("information_schema"))return result([{name:"supported",dataTypeID:16}],[[supported?"t":"f"]]);
    return new Response(JSON.stringify({message:"duplicate",code:"23505",constraint:"qr_public_ids_pkey"}),{status:400,headers:{"Content-Type":"application/json"}});
  });
  neonConfig.fetchFunction=fetch;
  await expect(qrRepository.create("owner",custom)).rejects.toMatchObject({code:"urlSetupRequired"});
  expect(fetch).toHaveBeenCalledOnce(); supported=true;
  await expect(qrRepository.create("owner",custom)).rejects.toMatchObject({code:"urlTaken"});
});

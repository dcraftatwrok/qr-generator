import "server-only";
import { join } from "node:path";
import { createLocalAssetStorage } from "@/infrastructure/assets/local-storage";
import { validPDFBytes } from "@/domain/pdf-page";
export function createLocalPDFStorage(root:string){return createLocalAssetStorage(root,{extension:"pdf",valid:(name,bytes)=>name.toLowerCase().endsWith(".pdf")&&validPDFBytes(bytes)});}
export const localPDFStorage=createLocalPDFStorage(join(process.cwd(),".local-data","pdf"));

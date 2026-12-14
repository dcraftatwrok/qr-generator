"use client";
import { LibraryError, type QRFolder, type QRFolderInput } from "@/domain/qr-library";
export async function libraryFetch<T>(path: string, method = 'GET', input?: unknown): Promise<T> {
  const response=await fetch(`/api/library${path}`,{method,credentials:'same-origin',cache:'no-store',headers:input?{'Content-Type':'application/json'}:undefined,body:input?JSON.stringify(input):undefined});
  let data;try{data=await response.json();}catch{throw new LibraryError('unavailable');}
  if(!response.ok)throw new LibraryError(data.code??'unavailable');return data as T;
}

export const createLibraryFolder = (input: QRFolderInput) => libraryFetch<QRFolder>("/folders", "POST", input);

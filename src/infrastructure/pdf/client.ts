import { PDF_MAX_BYTES, validPDFBytes, validatePDFSource, type PDFSource } from '@/domain/pdf-page';
export class PDFUploadError extends Error {constructor(public code:'invalid'|'limit'|'failed'){super(code);}}
export async function uploadPDF(file:File,signal:AbortSignal):Promise<PDFSource>{
 if(file.size>PDF_MAX_BYTES||!file.name.toLowerCase().endsWith('.pdf')||!validPDFBytes(new Uint8Array(await file.arrayBuffer())))throw new PDFUploadError('invalid');
 const response=await fetch('/api/library/pdf-assets',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/pdf','X-File-Name':encodeURIComponent(file.name)},body:file,signal});
 const data=await response.json();
 if(!response.ok)throw new PDFUploadError(data.code==='limit'?'limit':['invalid','tooLarge'].includes(data.code)?'invalid':'failed');
 return validatePDFSource({type:'upload',fileId:data.id,name:data.name,size:data.size});
}

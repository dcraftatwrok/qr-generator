import "server-only";
import { LibraryError } from "@/domain/qr-library";
export function publicOrigin() {
 const origin=new URL(process.env.QR_PUBLIC_ORIGIN || "http://127.0.0.1:3000");
 if(!["http:","https:"].includes(origin.protocol)||origin.username||origin.password||origin.pathname!=="/"||origin.search||origin.hash)throw new LibraryError("unavailable");
 return origin;
}

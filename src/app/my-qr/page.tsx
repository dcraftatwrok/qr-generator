import { isId } from "@/domain/qr-library";
import { redirect } from "next/navigation";
import { auth, getCurrentSession } from "@/infrastructure/auth/server";
import { QRLibraryScreen } from "@/components/qr-library-screen";
import { isLocale } from "@/i18n/messages";
export const dynamic="force-dynamic";
export default async function MyQR({searchParams}:{searchParams:Promise<{lang?:string;saved?:string}>}){
  const {lang,saved}=await searchParams,locale=lang&&isLocale(lang)?lang:'th';
  if(!auth||(await getCurrentSession()).data?.user==null)redirect(`/login?lang=${locale}`);
  return <QRLibraryScreen initialLocale={locale} savedId={isId(saved)?saved:undefined}/>;
}

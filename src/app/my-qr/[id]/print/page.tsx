import { notFound, redirect } from "next/navigation";
import { auth, getCurrentSession } from "@/infrastructure/auth/server";
import { qrRepository } from "@/infrastructure/library/repository";
import { isId } from "@/domain/qr-library";
import { isLocale } from "@/i18n/messages";
import { QRPrintScreen } from "@/components/qr-print-screen";
export const dynamic="force-dynamic";
export default async function PrintQR({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{lang?:string}>}){
  const {lang}=await searchParams,locale=lang&&isLocale(lang)?lang:'th',user=auth&&(await getCurrentSession()).data?.user;
  if(!user)redirect(`/login?lang=${locale}`);
  const {id}=await params;if(!isId(id))notFound();const item=await qrRepository.get(user.id,id);if(!item)notFound();return <QRPrintScreen item={item} locale={locale}/>;
}

import { publicOrigin } from "@/infrastructure/library/public-origin";
import { notFound, redirect } from "next/navigation";
import { auth, getCurrentSession } from "@/infrastructure/auth/server";
import { qrRepository } from "@/infrastructure/library/repository";
import { isId } from "@/domain/qr-library";
import { isLocale } from "@/i18n/messages";
import { QRStudio } from "@/components/qr-studio";
export const dynamic="force-dynamic";
export default async function EditQR({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{lang?:string;focus?:string}>}){
  const {lang,focus}=await searchParams,locale=lang&&isLocale(lang)?lang:'th',user=auth&&(await getCurrentSession()).data?.user;
  if(!user)redirect(`/login?lang=${locale}`);
  const {id}=await params;if(!isId(id))notFound();
  const item=await qrRepository.get(user.id,id);if(!item)notFound();
  return <QRStudio publicDomain={publicOrigin().host} publicURLOrigin={publicOrigin().origin} key={item.id} signedIn initialLocale={locale} initialRecord={item} focusType={focus==='type'}/>;
}

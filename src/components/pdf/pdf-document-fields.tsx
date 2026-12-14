import {pdfMessages} from '@/i18n/pdf-messages';
import type {Locale} from '@/i18n/messages';
type Fields={title:string;description:string;button:string;brand?:string};
export function PDFDocumentFields({value,onChange,locale,id='pdf',titleLabel}:{value:Fields;onChange:(patch:Partial<Fields>)=>void;locale:Locale;id?:string;titleLabel?:string}){
 const t=pdfMessages[locale];return <>
 <label className="library-field" htmlFor={`${id}-title`}>{titleLabel??t.title}<input id={`${id}-title`} value={value.title} onChange={e=>onChange({title:e.target.value})} maxLength={120} placeholder={t.titlePlaceholder} required/></label>
 {value.brand!==undefined&&<label className="library-field" htmlFor={`${id}-brand`}>{t.brand}<input id={`${id}-brand`} value={value.brand} onChange={e=>onChange({brand:e.target.value})} maxLength={80}/></label>}
 <label className="library-field" htmlFor={`${id}-description`}>{t.description}<textarea id={`${id}-description`} value={value.description} onChange={e=>onChange({description:e.target.value})} maxLength={600} rows={3}/></label>
 <label className="library-field" htmlFor={`${id}-button`}>{t.button}<input id={`${id}-button`} value={value.button} onChange={e=>onChange({button:e.target.value})} maxLength={40} placeholder={t.open}/></label>
 </>;
}

"use client";
import { useState } from "react";
// Shared presentation for a native color swatch and an editable hex value.
export function ColorField({id,label,value,onChange,invalidMessage}:{id:string;label:string;value:string;onChange:(value:string)=>void;invalidMessage:string}){
 const [draft,setDraft]=useState<{base:string;text:string}|null>(null);
 const text=draft?.base===value?draft.text:value;
 const valid=/^#[0-9a-f]{6}$/i.test(text);
 function change(next:string){setDraft({base:value,text:next});if(/^#[0-9a-f]{6}$/i.test(next)){onChange(next.toLowerCase());setDraft(null);}}
 return <div className="ui-color-field"><label htmlFor={id}>{label}</label><div className="ui-color-control">
  <input id={id} type="text" value={text} maxLength={7} spellCheck={false} autoComplete="off" aria-invalid={!valid} aria-describedby={!valid?`${id}-error`:undefined} onChange={e=>change(e.target.value)} onBlur={()=>{if(valid)setDraft(null);}}/>
  <input type="color" aria-label={label} value={value} onChange={e=>{onChange(e.target.value);setDraft(null);}}/>
 </div>{!valid&&<small id={`${id}-error`} role="alert">{invalidMessage}</small>}</div>;
}

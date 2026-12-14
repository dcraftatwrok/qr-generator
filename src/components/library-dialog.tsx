"use client";
import { type ReactNode, type RefObject } from "react";
import { useModalDialog } from "./hooks/use-modal-dialog";
import { X } from "lucide-react";
export function LibraryDialog({title,closeLabel,onClose,children,dismissible=true,initialFocusRef}:{title:string;closeLabel:string;onClose:()=>void;children:ReactNode;dismissible?:boolean;initialFocusRef?:RefObject<HTMLElement|null>}){
  const {ref, close, dialogProps} = useModalDialog({onClose, initialFocusRef, dismissible});
  return <dialog ref={ref} className="library-dialog" aria-label={title} {...dialogProps}>
    <div className="library-dialog-heading"><h2>{title}</h2><button type="button" aria-label={closeLabel} disabled={!dismissible} className="shell-icon-button" onClick={close}><X size={20}/></button></div>{children}
  </dialog>;
}

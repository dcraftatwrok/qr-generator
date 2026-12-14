import Image from 'next/image';
export function GoogleButton({label,disabled,onClick}:{label:string;disabled?:boolean;onClick:()=>void}) {
 return <button type="button" className="google-button" onClick={onClick} disabled={disabled}><Image src="/brand/google-g.png" width={20} height={20} alt="" unoptimized/>{label}</button>;
}

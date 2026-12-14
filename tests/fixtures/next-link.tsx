import type {AnchorHTMLAttributes} from 'react';
export default function Link({href,...props}:AnchorHTMLAttributes<HTMLAnchorElement>){return <a {...props} href={href} onClick={e=>{props.onClick?.(e);if(!e.defaultPrevented&&href?.startsWith('/')){e.preventDefault();history.pushState({},'',href);window.dispatchEvent(new Event('popstate'));}}}/>;}

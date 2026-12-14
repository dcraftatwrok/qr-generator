import type { ImgHTMLAttributes } from 'react';
// Next image optimization is unavailable in the isolated presentation fixture.
export default function Image({unoptimized, ...props}:ImgHTMLAttributes<HTMLImageElement>&{unoptimized?:boolean}){void unoptimized;return <img {...props}/>;}

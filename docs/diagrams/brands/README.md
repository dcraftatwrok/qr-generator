# Brand assets สำหรับ Tech stack diagram

รวบรวมจากเว็บไซต์ทางการวันที่ 18 พฤศจิกายน 2026 ใช้ระบุเทคโนโลยีในสถาปัตยกรรมที่เสนอ รายการ URL ของไฟล์จริงอยู่ใน [sources.json](sources.json)

| แบรนด์ | แหล่งที่มา | ไฟล์ |
| --- | --- | --- |
| Vercel | [Brand assets](https://vercel.com/geist/brands) | vercel.svg |
| Next.js | [Brand assets](https://vercel.com/geist/brands) | nextjs.svg |
| React | [เว็บไซต์ทางการ](https://react.dev) | react.svg |
| TypeScript | [เว็บไซต์ทางการ](https://www.typescriptlang.org) | typescript.png |
| Tailwind CSS | [เว็บไซต์ทางการ](https://tailwindcss.com) | tailwind.svg |
| shadcn/ui | [เว็บไซต์ทางการ](https://ui.shadcn.com) | shadcn.png |
| qr-code-styling | [เว็บไซต์โครงการ](https://qr-code-styling.com) | qrcode.png |
| Drizzle | [เว็บไซต์ทางการ](https://orm.drizzle.team) | drizzle.svg |
| Neon | [เว็บไซต์ทางการ](https://neon.com) | neon.svg |
| Better Auth | [เว็บไซต์ทางการ](https://www.better-auth.com) | betterauth.svg |
| PostgreSQL | [Press resources](https://www.postgresql.org/about/press/) | postgresql.png |
| Vitest | [เว็บไซต์ทางการ](https://vitest.dev) | vitest.svg |
| Playwright | [เว็บไซต์ทางการ](https://playwright.dev) | playwright.svg |

React, Drizzle และ Better Auth ดึงจาก inline SVG ของเว็บไซต์ทางการ โดยนำ class ของหน้าเว็บออกและกำหนดสีของ theme ให้แสดงผลได้เอง ส่วน qr-code-styling และ shadcn/ui ใช้ icon ที่เว็บไซต์เผยแพร่

ภาพหลักคงรูปทรงและสัดส่วนของโลโก้ SVG ฝัง vector และ PNG ฝังเป็น data URI จึงไม่ต้องพึ่ง external asset เมื่อเปิดไฟล์ ภายใน diagram เปลี่ยนชื่อ SVG ID เพื่อป้องกัน mask/gradient ชนกันเมื่อใช้โลโก้ซ้ำ

เครื่องหมายการค้าเป็นของเจ้าของแต่ละราย การใช้ใน diagram นี้แสดงชื่อเทคโนโลยี ไม่ได้สื่อถึงการรับรองหรือความเป็นพันธมิตร

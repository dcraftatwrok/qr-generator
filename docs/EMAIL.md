# Email Service กลาง

อัปเดต 30 พฤศจิกายน 2026 · D-040/D-042 · P2-21/P2-23 · โมดูลฝั่ง server ภายในแอป ไม่ใช่ service ที่ deploy แยก

ขั้นตอนใหม่รับ `EmailService` ผ่าน dependency injection โดย composition ฝั่ง server เรียก `getEmailService()` เพื่อเลือก Gmail/SMTP จาก config ไม่มี public API ส่งอีเมลทั่วไป; P2-23 เชื่อม auth ผ่าน signed webhook ตามหัวข้อด้านล่าง

## โครงสร้างและการเรียกใช้

| ไฟล์ | หน้าที่ |
| --- | --- |
| `src/domain/email.ts` | Message contract และ validation หนึ่งผู้รับ/subject/text |
| `src/application/email-service.ts` | Service/transport contracts ตรวจข้อมูลและคืนผลมาตรฐาน |
| `src/infrastructure/email/config.ts` | อ่านและตรวจ config ฝั่ง server |
| `src/infrastructure/email/smtp.ts` | Nodemailer adapter เดียวสำหรับ Gmail และ SMTP อื่น |
| `src/infrastructure/email/server.ts` | Lazy singleton composition; import ไม่เปิด connection |

ตัวอย่าง server หลัง workflow ตรวจสิทธิ์และเลือกผู้รับจากข้อมูลที่เชื่อถือได้:

```ts
import "server-only";
import { getEmailService } from "@/infrastructure/email/server";

const result = await getEmailService().send({
  to: recipientEmail,
  subject: "QR Studio — แจ้งเตือน",
  text: "ข้อความจากขั้นตอนที่ต้องการแจ้งผู้ใช้",
});
```

Application use case ให้รับ `EmailService` จาก `@/application/email-service` ผ่าน argument ไม่ import infrastructure เข้าชั้น application/domain Next route/action ที่ประกอบ use case ต้องใช้ Node runtime ไม่ใช่ Edge

รองรับ plain text ไทย/อังกฤษ/จีน/emoji และ bare ASCII mailbox หนึ่งผู้รับ รวม plus addressing ไม่รับ display name, หลายผู้รับ, CC/BCC, HTML, attachments หรือ caller-supplied headers/sender การรับ email ใน auth เป็นคนละนโยบายกับ SMTP recipient grammar จึงไม่เปลี่ยน credential validator เดิม

## เลือกผู้ให้บริการ

D-041 (30พ.ย.): บัญชีผู้ส่งที่ยืนยันสำหรับทุกenvironmentคือ `dcraft.atwork@gmail.com` ตั้งใน `.env.local` แล้วพร้อมAppPassword ตรวจconfig readyผ่านโดยไม่แสดงsecret ขณะตั้งค่า D-041 ยังไม่ทดสอบ SMTP; P2-23 ตรวจ handshake/authentication และการส่งจริงแล้วตามหัวข้อด้านล่าง Environmentที่ยังไม่สร้างให้ตั้งบัญชีเดียวกันในsecret settingsของปลายทาง; automated testsไม่ใช้ส่งจริง รีสตาร์ตprocessก่อนทดสอบหากมีservice instanceเดิม

ค่าเริ่มต้น `EMAIL_PROVIDER=disabled` คืน `notConfigured` โดยไม่ต่อ network เก็บค่าเฉพาะ server ใน `.env.local` ที่ไม่ commit หรือ secret store ของ deployment แล้ว restart server

```dotenv
EMAIL_PROVIDER=gmail
EMAIL_SMTP_USER=your-project-mailbox@gmail.com
EMAIL_SMTP_PASSWORD=your-app-password
EMAIL_FROM_NAME="QR Studio"
```

ใช้บัญชีโครงการที่เปิด 2-Step Verification และสร้าง App Password ได้ ไม่ใช้รหัส Google ปกติ ไม่ส่ง secret ใน chat/log/browser Gmail adapter ล็อก host `smtp.gmail.com`, port465 และ From เป็นบัญชีที่ใช้ authentication รองรับ Workspace mailbox ตามนโยบายบัญชีด้วย

SMTP อื่นเลือก `EMAIL_PROVIDER=smtp` และใช้ `EMAIL_SMTP_USER`, `EMAIL_SMTP_PASSWORD`, `EMAIL_FROM_NAME` เดิม พร้อมตั้ง `EMAIL_SMTP_HOST`, `EMAIL_SMTP_PORT`, `EMAIL_FROM_ADDRESS` ดูค่าตัวอย่างใน `.env.example`

อนุญาตเฉพาะ465 (TLSตั้งแต่เริ่ม) หรือ587 (บังคับSTARTTLS) ตรวจcertificateและTLS1.2ขึ้นไป Host มาจากผู้ดูแลใน config เท่านั้น ไม่รับจาก request ไม่มี pool; หนึ่งการส่งหนึ่ง connection, connection/greeting timeout10วินาที และ socket idle timeout20วินาที ยังไม่มี global concurrency limit/queue/distributed quota ต้องเพิ่มตาม workflow ก่อนเปิดส่งปริมาณมาก

## ผลลัพธ์

| ผล | ความหมาย |
| --- | --- |
| `status: accepted` | SMTP รับข้อความแล้ว ยังไม่ยืนยัน inbox/การอ่าน |
| `invalidMessage` | ข้อมูลไม่ผ่าน validation ไม่เรียก SMTP |
| `notConfigured` | ปิดบริการ/ยังไม่ตั้ง provider |
| `configuration` | config หรือ authentication ผิด |
| `rejected` | provider ปฏิเสธข้อความ/ผู้รับ |
| `unavailable` | connection หรือ DNS ล้มเหลว |
| `deliveryUnknown` | อาจส่งไปแล้ว เช่น timeout/socket ขาด ห้าม retry อัตโนมัติโดยไม่มี deduplication |

ไม่มี raw provider error, response, recipient, password หรือเนื้อหาเมลใน logs/results ไม่มี automatic retry ทุก workflow ต้องกำหนดสถานะรอส่ง/ล้มเหลวและการจัดการ transaction/outbox ของตนเอง

## ระบบสมาชิกและงานถัดไป

P2-23 เชื่อม signup/recovery ผ่าน Neon email webhook ที่ตรวจ signature, timestamp/replay, event schema และ durable deduplication ก่อนแปลงเป็นข้อความแล้วเรียก service ใช้รหัส/ลิงก์ที่ Neon สร้าง ไม่สร้าง OTP เอง การตั้ง Gmail ตรงใน Neon จะข้าม service นี้ จึงเป็นคนละทางกับ D-040

การเปิดใช้ถาวรยังต้อง HTTPS endpoint ที่พร้อมให้บริการและ distributed quota; การทดสอบชั่วคราวและวิธีหยุดดู P2-23 ด้านล่าง

## Validation และ security review

TypeScript และ production build ผ่าน Tests31เคสผ่าน: validation/field allowlist/config fail-closed/Gmail sender/TLS options/timeouts/error mapping/singleton/MIMEจริงใน memory และ architecture boundaries ชุด MIME รอบแรกคาดว่า encoding เป็นbase64แต่libraryเลือกquoted-printable จึงแก้ตัวทดสอบให้decodeทั้งสองแบบ; buildรอบแรกพบtype importในtest แก้แล้วbuildผ่าน ไม่มีการส่งออก network

ใช้ [OWASP ASVS 5.0.0](https://github.com/OWASP/ASVS/tree/v5.0.0/5.0) เป็นฐาน review: V1 encoding/injection (CRLF/address list), V2 validation (ชนิด/ขนาด/หนึ่งผู้รับ), V12.1.1/V12.3.1 (TLS config unit-tested; handshakeจริงยัง NOT_TESTED), V13.3 secrets (server-only/env/no logs; production rotation/secret storeยัง NOT_TESTED), V16 error handling (คืนรหัสมาตรฐาน) ไม่อ้าง compliance ทั้งระดับ

OWASP Top10 review: ไม่มี public send endpoint; future workflow ต้องมี authorization/rate limits ปิดfile/URL accessและไม่รับ arbitrary mail options ไม่มี UI เปลี่ยน จึงไม่มีผล device/browser matrix ใหม่ ผล ณ P2-21 ยังไม่ได้ตรวจ live; P2-23 เพิ่ม SMTP/webhook/live auth/durable idempotency ตามด้านล่าง Deliverability/inbox, durable queue และ distributed quota ยังไม่ปิด

Dependenciesล็อก nodemailer10.6.1/@types/nodemailer8.0.2; npm install audit132packagesรายงาน0vulnerabilities ไม่ใช่หลักฐานความปลอดภัยทั้งหมด มีpeer warningเดิม @neon/auth oauth-providerต้องการbetter-fetch1.3.3แต่Neon pin1.3.2 ไม่แก้vendor/authในงานนี้

อ้างอิง: [Nodemailer SMTP](https://nodemailer.com/smtp), [Google App Password](https://support.google.com/accounts/answer/185833), [Neon email webhooks](https://neon.com/docs/auth/guides/customize-emails)


## P2-23 — Neon → webhook → Email Service → Gmail

30 พฤศจิกายน 2026: SMTP TLS/authentication จริงผ่านแล้ว ทดสอบ signed send.otp ผ่าน ngrok ที่ผู้ใช้อนุญาตเข้ามายัง relay ซึ่งรับเฉพาะ POST `/api/webhooks/neon-auth` จากนั้นแอปตรวจลายเซ็นก่อนเรียก EmailService เดิม Gmail รับข้อความทดสอบจริง (SMTP accepted ไม่ใช่การยืนยัน inbox/การอ่าน)

`domain/auth-email.ts` ตรวจ schema/recipient/code/purpose/expiry, `application/auth-email-delivery.ts` เลือกข้อความและ durable-delivery contract, `infrastructure/auth/webhook.ts` ตรวจ signature, `infrastructure/email/delivery-ledger.ts` บันทึก receipt SHA256 ไม่บันทึก email/code พร้อมกันหลาย request ส่งครั้งเดียว; ambiguous SMTP failure ไม่ retry ส่งซ้ำ ผู้ใช้ขอ OTP ใหม่แทน จำกัดการส่งจริงอีกชั้นด้วย limiter contract/adapter เดียวกับ API เพื่อกันผู้เรียก provider โดยตรงข้าม quota ของแอป

Email-first signup ใช้ forget-password OTP เพื่อยืนยัน mailbox และตั้ง password ใน operation เดียว Managed provider ออก verification OTP อีกชุดโดยอัตโนมัติ: เมื่อ AUTH_EMAIL_FLOW_ENABLED=true use case acknowledge email-verification event โดยไม่ส่งรหัสที่ใช้กับฟอร์มนี้ไม่ได้ Standalone delivery ยังรองรับ purpose นั้นเมื่อไม่ได้เปิดนโยบายนี้ ห้ามนำ flow verification อื่นมาใช้โดยไม่ทบทวน flag

### Tunnel ชั่วคราว

`node scripts/email-webhook-relay.mjs` bind127.0.0.1:3001 และส่งต่อเฉพาะ webhook ไป127.0.0.1:3000; EMAIL_RELAY_UPSTREAM ใช้เปลี่ยนเป็น test server3100 ได้ ก่อนเปิด ngrok ต้องได้รับอนุญาตเปิดช่องรับภายนอกพร้อมยอมรับการผ่าน email/OTP (ได้รับสำหรับการทดสอบรอบนี้แล้ว) ใช้ `ngrok http http://127.0.0.1:3001 --inspect=false` เปิดเฉพาะ relay ไม่ชี้ tunnel ตรงไปเว็บทั้งแอป ไม่ส่ง credentials ลงคำสั่ง

เมื่อต้องหยุดทดสอบ: ปิด AUTH_EMAIL_FLOW_ENABLED ใน local env และหยุด webhook subscription ของ branch ที่เชื่อมก่อนปิด relay/ngrok เพื่อไม่ทิ้งผู้ใช้รอ OTP จาก endpoint ที่หยุดแล้ว ก่อนใช้งานถาวรต้องมี HTTPS endpoint ที่พร้อมให้บริการ ไม่ถือว่า tunnel เป็น deployment/automation

ชุด live test ต้อง opt-in QR_AUTH_LIVE_TEST=1 + QR_AUTH_BRANCH=test-auth-* + QR_AUTH_TEST_BASE_URL + QR_AUTH_TEST_RECIPIENT ของผู้ใช้เท่านั้น `tests/auth-live.spec.ts` เปิด relay ชั่วคราวและจับ OTP เฉพาะ alias ทดสอบใน memory หลัง app คืน204 ไม่มี endpointอ่านOTP ไม่มีtrace/video/screenshot และปิด Playwright failure DOM snapshots; ปิดrelayและล้างmemoryหลังtest cleanup ทั้งbranchภายหลัง ไม่ใช้บัญชีผู้ใช้จริงเปลี่ยนรหัส

ASVS5.0.0 review เพิ่ม: V2 validation/bounds, V6 authentication/OTP, V7 session revocation, V12.1.1/V12.3.1 SMTP TLS handshake จริง, V13.3 server secrets, V16 safe errors; signature tampering/stale/replay/concurrency และ revoke session มี tests ไม่ใช่ผล compliance ทั้งระดับ รายละเอียด requirement-by-requirement backlog P1-07 ยังเปิด

# Git workflow

ยืนยันวันที่ 14 ธันวาคม 2026: ทำงานบน `dev` แล้วส่งต่อการเปลี่ยนแปลงตามลำดับ `dev → uat → prod` และ push ทั้งสาม branch ขึ้น GitHub

| Branch | หน้าที่ |
| --- | --- |
| `dev` | branch สำหรับพัฒนาปัจจุบัน กลับมาที่ branch นี้เมื่อจบการส่งต่อ |
| `uat` | รับ merge จาก `dev` เพื่อทดสอบก่อนส่งต่อ |
| `prod` | รับ merge จาก `uat` เก็บ snapshot ที่ส่งต่อแล้ว |

การมี branch `prod` ไม่ใช่การ deploy เว็บไซต์ และไม่หมายความว่าข้อพบจาก code review ได้รับการแก้แล้ว ดู [สถานะล่าสุด](STATUS.md) และ [รายงานรีวิว](CODE_REVIEW_2026-12-14.md)

## ส่งต่อการเปลี่ยนแปลง

หลังตรวจและ commit งานบน `dev` แล้ว:

```sh
git switch uat
git merge --no-ff dev
git switch prod
git merge --no-ff uat
git switch dev
git push --atomic origin dev uat prod
```

ตรวจ working tree ให้สะอาดก่อนเปลี่ยน branch หากมี remote changes ให้อ่านและ reconcile ก่อน merge/push ไม่ force-push เพื่อทับประวัติ ใช้ merge commits เพื่อให้เห็นการส่งต่อแต่ละขั้น

## ไฟล์ที่เก็บใน Git

เก็บ source, tests, migrations, package manifest/lockfile, `.env.example`, เอกสารและภาพอ้างอิงใน docs ส่วน `.env.local`, `.neon`, `.local-data/`, dependency/build/cache/test artifacts และ `next-env.d.ts` ที่ Next สร้างให้ถูก ignore ไม่คัดลอก secrets ลง branch ใด

ใช้ Git identity เฉพาะ repository นี้ให้ตรงบัญชีเจ้าของงาน ไม่เปลี่ยนชื่อหรืออีเมลของโปรเจกต์อื่น การตั้ง GitHub default branch และ upstream จะบันทึกใน STATUS หลังตรวจ remote จริง

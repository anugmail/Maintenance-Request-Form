# ปลั๊กอิน Flowchart บำรุงรักษา · Safety

ปลั๊กอิน Figma ตัวเดียวที่สร้าง flowchart ของหลายงาน (4 ธ.ค. 2569) เลือกงานที่จะสร้างได้จากหน้าต่างปลั๊กอิน

| ปุ่ม | ได้อะไร |
|---|---|
| สร้าง flowchart กิจกรรม | กรอบละ scenario อ่านบนลงล่าง + กรอบคำอธิบาย |
| สร้าง flowchart ยาวทั้งเส้น | ทุก scenario ต่อกันซ้ายไปขวาตามลำดับงาน รวมอยู่ในกรอบ `<key> · flowchart ยาวทั้งเส้น` |
| สร้างทั้งสองแบบ | สองอย่างข้างบน |

- ผังของแต่ละงานวางบนหน้าของงานนั้น (`page` ใน build.json) ไม่ปนกับหน้าจอ
- กดซ้ำจะแทนชุดเดิมบนหน้านั้น ไม่ซ้อน
- หน้าตากล่อง เส้น ป้าย ใช้ตัววาดเดียวกับปุ่ม flowchart ของปลั๊กอินบำรุงรักษา (`plugin-lib/core.js`)
- เปิดในไฟล์ที่ใช้ไลบรารี VMS Plus จะได้แถบหัวเป็น component Header · ไม่มีก็ใช้แถบธรรมดา

## ใช้ใน Figma

Plugins → Development → Import plugin from manifest… → `figma-export/flowchart-plugin/manifest.json`

## เพิ่มงาน

แถวใน `build.json` `works`:

```json
{ "key": "SI", "name": "Safety Inspection", "from": "safety-inspection-plugin", "page": "Flowchart Safety Inspection" }
```

- `from` = โฟลเดอร์ปลั๊กอินสร้างจอของงานนั้น · ปลั๊กอินนี้อ่าน `activity` และ `journey` จาก `build.json` ของโฟลเดอร์นั้น ต้นทางผังจึงอยู่ที่เดียว
- `activity` = ไฟล์ flowchart กิจกรรม (.md) หัวข้อ `### Scenario N · ชื่อ` ตามด้วยบล็อก mermaid แบบไฟล์ 27 ของบำรุงรักษา · `["…"]` กิจกรรม · `{…}` ทางเลือก · `(["…"])` เริ่ม/จบ
- `journey` = `{ cols, row, links, phases, titleActivity }` แบบ `maintainance-plugin/build.json` · ไม่มีก็สร้างได้เฉพาะ flowchart กิจกรรม
- ใส่ `activity` / `journey` ในแถวของ works เองก็ได้ (ทับค่าจาก `from`)

## build และเทส

```bash
node figma-export/build-flowchart-plugin.js     # ตั้ง MAINT_REPO ถ้ารีโปบำรุงรักษาไม่ได้อยู่ข้างกัน
node figma-export/test-flowchart-plugin.js      # กดสร้างทั้งสองแบบ 2 รอบ · ต้องจบด้วย "คำเตือน 0 ✓"
```

`code.js` ประกอบขึ้นจาก core.js + ผังของทุกงาน + `main.js` อย่าแก้ตรง · แก้ไฟล์ผังของงานไหนแล้วต้อง build ใหม่ แล้วปิด-เปิดปลั๊กอินใน Figma

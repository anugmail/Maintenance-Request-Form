#!/usr/bin/env node
/* ทดสอบ flowchart-plugin/code.js บน mock Plugin API ของ test-overhaul2-plugin.js (4 ธ.ค. 2569)
   รัน:  node figma-export/build-flowchart-plugin.js && node figma-export/test-flowchart-plugin.js
   กด "สร้างทั้งสองแบบ" 2 รอบติดกัน (PRE_MODE) แล้วตรวจหน้าของแต่ละงานใน build.json:
     กรอบ flowchart กิจกรรม = จำนวน scenario + กรอบคำอธิบาย 1 · กรอบ flowchart ยาวทั้งเส้น 1 · กดซ้ำไม่ซ้อน · ไม่ทับกัน */
const path = require('path'), vm = require('vm');
process.env.CODE = process.env.CODE || path.join(__dirname, 'flowchart-plugin', 'code.js');
process.env.PREFIX = process.env.PREFIX || 'FC';
process.env.R19 = '0';
process.env.PRE_MODE = process.env.PRE_MODE === undefined ? 'all' : process.env.PRE_MODE;
process.env.MODE = process.env.MODE || 'all';
const fs = require('fs');
const WORKS = JSON.parse(fs.readFileSync(process.env.CODE, 'utf8').match(/\nconst WORKS = (.*);\n/)[1]);
let F = null;
const run = vm.runInNewContext;
vm.runInNewContext = (code, ctx, o) => { if (ctx && ctx.figma) F = ctx.figma; return run(code, ctx, o); };
process.on('exit', (codeIn) => {
  const bad = [];
  if (!F) bad.push('ไม่ได้รันปลั๊กอิน');
  for (const w of F ? WORKS : []) {
    const pg = F.root.children.find(p => p.name === w.page);
    if (!pg) { bad.push(w.key + ': ไม่มีหน้า "' + w.page + '"'); continue; }
    const act = pg.children.filter(n => n.name.indexOf(w.key + ' · flowchart กิจกรรม · ') === 0);
    const jr = pg.children.filter(n => n.name === w.key + ' · flowchart ยาวทั้งเส้น');
    const wantAct = w.activity ? w.activity.scenarios.length + 1 : 0, wantJr = w.journey ? 1 : 0;
    if (act.length !== wantAct) bad.push(w.key + ': กรอบ flowchart กิจกรรม ' + act.length + ' ต้องเป็น ' + wantAct + ' (กดซ้ำแล้วซ้อน?)');
    if (jr.length !== wantJr) bad.push(w.key + ': กรอบ flowchart ยาวทั้งเส้น ' + jr.length + ' ต้องเป็น ' + wantJr);
    const stray = pg.children.filter(n => act.indexOf(n) < 0 && jr.indexOf(n) < 0);
    if (stray.length) bad.push(w.key + ': มีของหลุดนอกกรอบบนหน้า ' + stray.length + ' ชิ้น เช่น ' + stray[0].name);
    if (jr[0]) for (const a of act) if (a.y + a.height > jr[0].y && jr[0].y + jr[0].height > a.y && a.x + a.width > jr[0].x && jr[0].x + jr[0].width > a.x) { bad.push(w.key + ': flowchart ยาวทั้งเส้นทับ ' + a.name); break; }
    if (jr[0] && w.journey) {
      const sc = jr[0].children.filter(n => / · journey flowchart S\d+$/.test(n.name)).length, arrows = jr[0].children.filter(n => / · journey S\d+ → S\d+/.test(n.name)).length;
      if (sc !== Object.keys(w.journey.scenarios).length) bad.push(w.key + ': flowchart ยาวทั้งเส้นมี scenario ' + sc + ' ต้องเป็น ' + Object.keys(w.journey.scenarios).length);
      if (arrows !== w.journey.links.length) bad.push(w.key + ': ลูกศรระหว่าง scenario ' + arrows + ' ต้องเป็น ' + w.journey.links.length);
    }
    console.log(w.key + ' ' + w.name + ': หน้า "' + w.page + '" · กรอบกิจกรรม ' + act.length + ' · ทั้งเส้น ' + jr.length);
  }
  bad.forEach(b => console.log('⚠ ' + b));
  console.log('— ผลทดสอบ flowchart — งาน ' + WORKS.length + ' · คำเตือน ' + bad.length + (bad.length ? '' : ' ✓'));
  if (bad.length) process.exitCode = 1;
});
require('./test-overhaul2-plugin.js');

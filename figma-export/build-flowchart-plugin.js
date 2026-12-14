#!/usr/bin/env node
/* ============================================================
   ประกอบ flowchart-plugin/code.js = plugin-lib/core.js + const WORKS (ผังของทุกงาน คำนวณตอน build) + flowchart-plugin/main.js
   ------------------------------------------------------------
   4 ธ.ค. 2569 เจ้าของงาน "อยากให้ช่วยทำ plugin สร้าง flowchart ของงานบำรุงรักษา และ safety" · ปลั๊กอินใหม่ตัวเดียว วางลง Figma
   งานแต่ละงาน = แถวใน flowchart-plugin/build.json "works": { key, name, page, from }
     from = โฟลเดอร์ปลั๊กอินสร้างจอของงานนั้น ⇒ อ่าน build.json ของมัน
       activity: ไฟล์ flowchart กิจกรรม (.md · หัวข้อ "### Scenario N · ชื่อ" + mermaid) → flowchart กิจกรรมราย scenario (activity-layout.js แนวตั้ง)
       journey:  { cols, row, links, phases, title, titleActivity } → flowchart ยาวทั้งเส้น (ผังเดียวกันแนวนอน ต่อตามลำดับ)
     งานที่ปลั๊กอินสร้างจอยังไม่มี activity/journey (เช่น Safety Inspection) ⇒ เพิ่มแถวใน works พร้อมช่อง activity/journey ของตัวเองได้ (ทับค่าจาก from)
   รัน:  node figma-export/build-flowchart-plugin.js
   ============================================================ */
const fs = require('fs');
const path = require('path');
const { docPath } = require('./plugin-lib/maint-docs.js');
const layout = require('./plugin-lib/activity-layout.js');
const dir = path.join(__dirname, 'flowchart-plugin');
const cfg = JSON.parse(fs.readFileSync(path.join(dir, 'build.json'), 'utf8'));
const fail = (m) => { console.error('✗ ' + m); process.exit(1); };
const notes = [];
const works = cfg.works.map(w => {
  if (!w.key || !w.name || !w.page) fail('works ต้องมี key name page: ' + JSON.stringify(w));
  const fromFile = w.from ? path.join(__dirname, w.from, 'build.json') : null;
  if (fromFile && !fs.existsSync(fromFile)) fail(w.key + ': ไม่พบ ' + w.from + '/build.json');
  const src = Object.assign({}, fromFile ? JSON.parse(fs.readFileSync(fromFile, 'utf8')) : {}, w);
  const out = { key: w.key, name: w.name, page: w.page, activity: null, journey: null };
  if (src.activity) {
    const a = layout.build(docPath(src.activity));
    if (a.problems.length) fail(w.key + ' flowchart กิจกรรม จัดวางไม่ผ่าน:\n' + a.problems.join('\n'));
    a.title = w.name + ' — flowchart กิจกรรมราย scenario';
    out.activity = Object.assign({ src: src.activity }, a);
  }
  if (src.activity && src.journey) {
    const j = src.journey, used = new Set(j.cols.flat().map(String)), scenarios = {};
    layout.build(docPath(src.activity), true).scenarios.forEach(sc => { if (used.has(String(sc.n))) scenarios[sc.n] = sc; });
    const missing = j.cols.flat().filter(n => !scenarios[n]);
    if (missing.length) fail(w.key + ' journey: ไม่มีผัง S' + missing.join(' S') + ' ในไฟล์ ' + src.activity);
    out.journey = { src: src.activity, kind: 'activity', title: j.titleActivity || j.title, cols: j.cols, row: j.row || {}, links: j.links, phases: j.phases || [], scenarios };
  }
  if (!out.activity && !out.journey) fail(w.key + ': ไม่มีผังให้สร้าง (ไม่มี activity ทั้งใน works และ ' + (w.from || '-') + '/build.json)');
  notes.push(w.key + ' ' + w.name + ': กิจกรรม ' + (out.activity ? out.activity.scenarios.length : 0) + ' scenario · ทั้งเส้น ' + (out.journey ? out.journey.cols.flat().length + ' scenario ' + out.journey.links.length + ' จุดต่อ' : '-'));
  return out;
});
const core = fs.readFileSync(path.join(__dirname, 'plugin-lib', 'core.js'), 'utf8');
const main = fs.readFileSync(path.join(dir, 'main.js'), 'utf8');
const code = '/* ⚠ ไฟล์นี้ประกอบอัตโนมัติจาก plugin-lib/core.js + flowchart-plugin/main.js ด้วย build-flowchart-plugin.js — แก้ที่ต้นทางแล้วรัน  node figma-export/build-flowchart-plugin.js */\n\n' +
  core + '\nlet USERFLOW = null;\nconst AC = null;\nconst DOCS = null;\nconst SWIMLANE = null;\nlet ACTIVITY = null;\nconst IMAGES = null;\nconst INCLUDE = {};\n' +
  '\n/* ======================== ผังของทุกงาน (ฝังตอน build จาก flowchart-plugin/build.json) ======================== */\nconst WORKS = ' + JSON.stringify(works) + ';\n' +
  '\n/* ======================== flowchart-plugin/main.js ======================== */\n' + main;
fs.writeFileSync(path.join(dir, 'code.js'), code);
console.log('flowchart-plugin/code.js: ' + code.split('\n').length + ' บรรทัด · ' + notes.join(' · '));

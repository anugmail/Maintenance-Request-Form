#!/usr/bin/env node
/* ============================================================
   ประกอบ out/board.json — สเปกบอร์ด FigJam จาก manifest ของ capture ทุกชุด
   ------------------------------------------------------------
   ค่าเริ่มต้น = เฉพาะโฟลว์สร้างแผน/ออกเลขงาน ตามที่เจ้าของงานสั่ง 12 ส.ค. 2569
   ("ทำแค่ flow ที่บอก ไม่ใช่ทั้งหมด") — ชุดอื่นเป็นตัวเลือกเมื่อถูกขอเท่านั้น:

     node figma-export/3-figjam-board.js            ผังโฟลว์สร้างแผน + capture 8 หน้าจอ
     node figma-export/3-figjam-board.js --after    + โฟลว์หลังออกเลขงาน (พัสดุ/ยืนยันรถ)
     node figma-export/3-figjam-board.js --maint    + เฟส 2 ดำเนินการบำรุงรักษา (ผัง + capture ถ้ามี)
     node figma-export/3-figjam-board.js --swimlane + swimlane โฟลว์แจ้งซ่อมทั้งเส้น 19 สถานะ (ผังล้วน)
     node figma-export/3-figjam-board.js --state    + ผังสถานะ/เงื่อนไขการเปลี่ยนสถานะ (ผังล้วน)
     node figma-export/3-figjam-board.js --disposal + flow จำหน่ายยานพาหนะ (ผังล้วน · ตาม Template บอร์ด Planning 1-2)
     node figma-export/3-figjam-board.js --inventory + flow เบิกวัสดุผ่าน Smart Inventory (swimlane 5 เลน · Template เดียวกัน)
     node figma-export/3-figjam-board.js --swimlane --only   เอาเฉพาะ swimlane อย่างเดียว (ไม่เอาชุดตั้งต้น)
     node figma-export/3-figjam-board.js --overhaul2 --only --out=board-overhaul2.json
                                                    Overhaul v2 ครบ 14 scenario (section ละ scenario · capture จาก flow-overhaul2-capture.js)
                                                    --out= เขียนไฟล์ชื่ออื่น ไม่ทับ board.json (ปลั๊กอินใส่ชื่อไฟล์ในช่องที่อยู่ได้)
     node figma-export/3-figjam-board.js --maintainance-flow-ui --only --scen=S1,S2 --out=board-maintainance-flow-ui.json   (เฉพาะ S ที่ระบุ · 9 พ.ย. 2569)
     node figma-export/3-figjam-board.js --maintainance-ui --only --split-scen --out=board-maintainance-ui.json   (+ แยกไฟล์ละ S board-maintainance-ui-S<n>.json ให้ติ๊กทีละ S ในปลั๊กอินบอร์ด · 9 พ.ย. 2569)
     node figma-export/3-figjam-board.js --maintainance --only --out=board-maintainance.json   (มี out/figjam/flow-maintainance/manifest.json = ใส่ภาพจอจาก Figma ต่อจากผังแต่ละ scenario · --shots-dir= เปลี่ยนโฟลเดอร์)
     node figma-export/3-figjam-board.js --maintainance-journey --only --out=board-maintainance-journey.json
                                                    userflow บำรุงรักษา 18 scenario เป็นผังเดียวต่อกัน (start จุดเดียว · 8-flow-userflow.js --journey)
                                                    userflow บำรุงรักษาตามวาระ 17 scenario (section ละ scenario · ผังรูปทรง Template
                                                    จาก Diagram/01-…/14-บำรุงรักษา-userflow.md ผ่าน 8-flow-userflow.js — ไม่มีรูป capture)
     node figma-export/3-figjam-board.js --eval-ui --only   แบบประเมิน 2 แบบ (ภาพจอจากปลั๊กอินแบบประเมิน) → board-eval-contractor.json · board-eval-satisfaction.json (13 พ.ย. 2569)
     node figma-export/3-figjam-board.js --pages    + หน้ารวมทุกหน้าจัดหมวด
     node figma-export/3-figjam-board.js --all      ทุกชุด

   ส่วนผัง (kind:diagram) อ่านจาก out/diagram-plan.json — สร้างด้วย 4-figjam-diagram.js ก่อน

   ปลั๊กอิน figjam-plugin/ เป็นคนอ่าน board.json นี้แล้วสร้างของจริง
   (รันซ้ำ: ปลั๊กอินล้างเฉพาะ section ที่ชื่ออยู่ใน board.json ปัจจุบัน)
   ============================================================ */

const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, 'out');
const FJ = path.join(OUT, 'figjam');

const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

/* palette section ของ FigJam (ค่าอนุญาตตายตัวของ FigJam ไม่ใช่สีแบรนด์เรา) */
const COLORS = {
  violet: [248, 245, 255], blue: [245, 251, 255], teal: [241, 254, 253],
  gray: [249, 249, 249], yellow: [255, 251, 240], pink: [255, 240, 250],
  green: [235, 255, 238]
};

function flowSection(name, color, dir, manifest) {
  return {
    name, color, connect: 'sequence',
    cols: manifest.shots.map(s => ({
      label: s.file.slice(0, 2) + ' · ' + s.name,
      note: s.note || '',
      images: [{ src: 'figjam/' + dir + '/' + s.file, w: s.w, h: s.h }]
    }))
  };
}

function main() {
  const args = new Set(process.argv.slice(2));
  const all = args.has('--all');
  // --only = เอาเฉพาะ section ที่สั่งมาเท่านั้น ไม่เอาชุดตั้งต้น (ผัง+3 โฟลว์ทีละหน้าจอ)
  // ใช้ตอนอยากขึ้นบอร์ดทีละผัง เช่น  node figma-export/3-figjam-board.js --swimlane --only
  const only = args.has('--only');

  const sections = [];

  /* --eval-ui (13 พ.ย. 2569 เจ้าของงาน "อยาก export แบบประเมิน figjam" · "แบบประเมินมี 2 แบบ" หัวข้อต่างกัน)
     ภาพจอจากปุ่ม "ส่งภาพจอ…ไป FigJam" ของปลั๊กอินแบบประเมิน (out/figjam/flow-eval-contractor/ · flow-eval-satisfaction/)
     → บอร์ดแยกไฟล์ละแบบ board-eval-contractor.json · board-eval-satisfaction.json (ติ๊กทีละแบบในปลั๊กอินบอร์ด · ไม่ชนชื่อ section กัน)
     section ละบล็อก (A · B1 B2 B3 · C1 …) แถว Desktop / Mobile แบบบอร์ด UI ของบำรุงรักษา · มีแค่แบบเดียว = เขียนแบบนั้นแบบเดียว */
  if (args.has('--eval-ui')) {
    const FORMS = [['flow-eval-contractor', 'board-eval-contractor.json', 'ประเมินผู้รับจ้าง', COLORS.violet], ['flow-eval-satisfaction', 'board-eval-satisfaction.json', 'ประเมินความพึงพอใจ (XCHO)', COLORS.teal]];
    let wrote = 0;
    for (const [dir, file, title, color] of FORMS) {
      const mf = path.join(FJ, dir, 'manifest.json');
      if (!fs.existsSync(mf)) { console.log('⚠ ข้าม ' + title + ' — ยังไม่มี ' + path.relative(path.join(__dirname, '..'), mf) + ' (กดปุ่มส่งภาพจอของแบบนี้ในปลั๊กอินแบบประเมินก่อน)'); continue; }
      const sm = read(mf), titles = sm.titles || {}, dev = (x) => x.device || 'desktop';
      const groups = [...new Set(sm.shots.map(x => x.group || x.code.split('.')[0]))];
      const secs = groups.map(g => {
        const shots = sm.shots.filter(x => (x.group || x.code.split('.')[0]) === g), f = shots[0];
        const codes = [...new Set(shots.map(x => x.code))], hasMob = shots.some(x => dev(x) === 'mobile');
        const rowH = (d) => Math.max(0, ...shots.filter(x => dev(x) === d).map(x => x.h));
        const im = (x, row) => ({ src: 'figjam/' + dir + '/' + x.file, w: x.w, h: x.h, row });
        return {
          name: 'แบบประเมิน · ' + title + ' · ' + g + ' · ' + f.scenario + (f.groupName ? ' ' + f.groupName : '') + (titles[f.scenario] ? ' · ' + titles[f.scenario] : ''), color, connect: 'sequence',
          rows: hasMob ? [{ label: 'Desktop', h: rowH('desktop') }, { label: 'Mobile', h: rowH('mobile') }] : undefined,
          cols: codes.map(code => {
            const d = shots.find(x => x.code === code && dev(x) === 'desktop'), mo = shots.find(x => x.code === code && dev(x) === 'mobile');
            return { label: code + ' · ' + (d || mo).name, note: '', images: [d && im(d, 0), mo && im(mo, hasMob ? 1 : 0)].filter(Boolean) };
          })
        };
      });
      const board = { version: 1, anchor: 'below', title: 'แบบประเมิน · ' + title, generatedAt: new Date().toISOString(), font: { family: 'IBM Plex Sans Thai', style: 'Medium' }, fallbackFont: { family: 'Inter', style: 'Medium' }, sections: secs };
      fs.writeFileSync(path.join(OUT, file), JSON.stringify(board));
      console.log(file + ': ' + title + ' · ' + secs.length + ' section (' + groups.join(' ') + ') · ' + secs.reduce((a, x) => a + x.cols.length, 0) + ' จอ · ' + sm.shots.length + ' รูป · export ' + sm.exportedAt);
      wrote++;
    }
    if (!wrote) process.exit(1);
    return;
  }

  if (!only) {
  const diagFile = path.join(OUT, 'diagram-plan.json');
  if (!fs.existsSync(diagFile)) {
    console.error('ไม่พบ out/diagram-plan.json — รัน 4-figjam-diagram.js ก่อน');
    process.exit(1);
  }
  const diag = read(diagFile);
  sections.push({
    name: 'แผนผังโฟลว์สร้างแผน / ออกเลขงาน',
    color: COLORS.violet,
    kind: 'diagram',
    diagram: diag
  });

  sections.push(flowSection('โฟลว์สร้างแผน / ออกเลขงาน — ทีละหน้าจอ', COLORS.green, 'flow-plan',
    read(path.join(FJ, 'flow-plan', 'manifest.json'))));

  sections.push(flowSection('โฟลว์วางแผนการเดินทาง — ทีละหน้าจอ', COLORS.blue, 'flow-trips',
    read(path.join(FJ, 'flow-trips', 'manifest.json'))));

  sections.push(flowSection('โฟลว์แจ้งซ่อม — ฝั่งผู้แจ้ง ทีละหน้าจอ', COLORS.yellow, 'flow-report',
    read(path.join(FJ, 'flow-report', 'manifest.json'))));
  }

  if (all || args.has('--after')) {
    sections.push(flowSection('โฟลว์หลังออกเลขงาน — พัสดุรับทราบ + ยืนยันรถ', COLORS.teal,
      'flow-after-issue', read(path.join(FJ, 'flow-after-issue', 'manifest.json'))));
  }

  // เฟส 2 — ผังมาก่อน capture เพราะหน้าจอจริงยังทยอยทำ · ไม่มี capture ก็ลงผังอย่างเดียวได้
  if (all || args.has('--maint')) {
    const maintDiag = path.join(OUT, 'diagram-maint.json');
    if (!fs.existsSync(maintDiag)) {
      console.error('ไม่พบ out/diagram-maint.json — รัน 4-figjam-diagram.js --src=…03-เฟส2-… --out=diagram-maint.json ก่อน');
      process.exit(1);
    }
    sections.push({
      name: 'แผนผังเฟส 2 — ดำเนินการบำรุงรักษา',
      color: COLORS.pink,
      kind: 'diagram',
      diagram: read(maintDiag)
    });

    const maintShots = path.join(FJ, 'flow-maint', 'manifest.json');
    if (fs.existsSync(maintShots)) {
      sections.push(flowSection('โฟลว์เฟส 2 ดำเนินการบำรุงรักษา — ทีละหน้าจอ', COLORS.pink,
        'flow-maint', read(maintShots)));
    } else {
      console.log('— ยังไม่มี capture เฟส 2 (out/figjam/flow-maint/) ลงเฉพาะผัง');
    }
  }

  // Swimlane โฟลว์แจ้งซ่อมทั้งเส้น 19 สถานะ (15 ก.ย. 2569) — ผังล้วน ไม่มี capture คู่
  // ต้นทาง: Diagram/02-แจ้งซ่อม-กบค/06-swimlane-โฟลว์ซ่อมทั้งเส้น.md
  if (all || args.has('--swimlane')) {
    const swimFile = path.join(OUT, 'diagram-repair-swimlane.json');
    if (!fs.existsSync(swimFile)) {
      console.error('ไม่พบ out/diagram-repair-swimlane.json — รัน  node figma-export/5-swimlane.js');
      process.exit(1);
    }
    sections.push({
      name: 'Swimlane — โฟลว์แจ้งซ่อมทั้งเส้น (21 สถานะ)',
      color: COLORS.teal,
      kind: 'diagram',
      diagram: read(swimFile)
    });
  }

  // ผังสถานะ + เงื่อนไขการเปลี่ยนสถานะ (15 ก.ย. 2569) — คู่กับ swimlane
  // swimlane บอก "ใบอยู่ในมือใคร" · ผังนี้บอก "อะไรทำให้สถานะเปลี่ยน"
  if (all || args.has('--state')) {
    const stFile = path.join(OUT, 'diagram-repair-state.json');
    if (!fs.existsSync(stFile)) {
      console.error('ไม่พบ out/diagram-repair-state.json — รัน\n' +
        '  node figma-export/4-figjam-diagram.js --src="Diagram/02-แจ้งซ่อม-กบค/07-state-เงื่อนไขเปลี่ยนสถานะ.md" --out=diagram-repair-state.json');
      process.exit(1);
    }
    sections.push({
      name: 'ผังสถานะ + เงื่อนไขการเปลี่ยนสถานะ — ใบแจ้งซ่อม',
      color: COLORS.violet,
      kind: 'diagram',
      diagram: read(stFile)
    });
  }

  // Flow จำหน่ายยานพาหนะ (5 ต.ค. 2569) — หน้าตาตาม Template ของบอร์ด Planning 1-2 หน้า "โอนย้าย--จำหน่าย"
  // ต้นทาง: Diagram/06-จำหน่ายทรัพย์สิน/01-จำหน่ายยานพาหนะ.md · สเปกจาก 6-flow-disposal.js
  // บอร์ดนั้นมีงานคนอื่นอยู่แล้ว ⇒ ตั้ง anchor = below ให้ปลั๊กอินวางต่อใต้ของเดิม ไม่ทับ
  if (all || args.has('--disposal')) {
    const dispFile = path.join(OUT, 'diagram-disposal.json');
    if (!fs.existsSync(dispFile)) {
      console.error('ไม่พบ out/diagram-disposal.json — รัน  node figma-export/6-flow-disposal.js');
      process.exit(1);
    }
    sections.push({
      name: 'จำหน่ายยานพาหนะ — ร่าง 5 ต.ค. 2569 (หลักเกณฑ์ยานพาหนะ 2569 หมวด 8 ข้อ 24–25 · ❓/เส้นประ = ยังไม่ยืนยัน)',
      color: [255, 255, 255],
      kind: 'diagram',
      diagram: read(dispFile)
    });
  }

  // Flow เบิกวัสดุผ่าน Smart Inventory (9 ต.ค. 2569) — ต้นทาง "flow-smart inventory.pdf" (sequence diagram)
  // สเปกจาก 7-flow-smart-inventory.js · หน้าตาตาม Template เดียวกับ flow จำหน่าย
  if (all || args.has('--inventory')) {
    const invFile = path.join(OUT, 'diagram-smart-inventory.json');
    if (!fs.existsSync(invFile)) {
      console.error('ไม่พบ out/diagram-smart-inventory.json — รัน  node figma-export/7-flow-smart-inventory.js');
      process.exit(1);
    }
    sections.push({
      name: 'เบิกวัสดุผ่าน Smart Inventory — 9 ต.ค. 2569 (เลือกวัสดุ → จอง → คลังเบิก → SAP ตัด Stock → Callback)',
      color: [255, 255, 255],
      kind: 'diagram',
      diagram: read(invFile)
    });
  }

  // Overhaul v2 ครบ 14 scenario (19 ต.ค. 2569) — 1 section ต่อ scenario เรียงตาม userflow · ลูกศรต่อจอในแต่ละ section
  // ไฟล์ Figma design ทำด้วย component จริงที่ overhaul2-plugin/ · บอร์ดนี้ใช้รีวิว flow (ภาพ capture จาก HTML)
  if (all || args.has('--overhaul2')) {
    const mf = path.join(FJ, 'flow-overhaul2', 'manifest.json');
    if (!fs.existsSync(mf)) { console.error('ไม่พบ ' + mf + ' — รัน flow-overhaul2-capture.js ก่อน'); process.exit(1); }
    const m = read(mf);
    const order = [...new Set(m.shots.map(s => s.scenario))];
    const tint = [COLORS.violet, COLORS.blue, COLORS.teal, COLORS.yellow, COLORS.pink, COLORS.green, COLORS.gray];
    order.forEach((sc, i) => {
      const shots = m.shots.filter(s => s.scenario === sc);
      sections.push({
        name: 'Overhaul v2 · ' + sc, color: tint[i % tint.length], connect: 'sequence',
        cols: shots.map((s, j) => ({ label: (j + 1) + ' · ' + s.name, note: '', images: [{ src: 'figjam/flow-overhaul2/' + s.file, w: s.w, h: s.h }] }))
      });
    });
  }

  // userflow บำรุงรักษาตามวาระ (19 ต.ค. 2569) — 17 scenario ที่เขียนตามบอร์ดเจ้าของงาน · ผังล้วน ไม่มีรูป capture
  // ต้นทาง: Diagram/01-บำรุงรักษาตามวาระ/14-บำรุงรักษา-userflow.md → 8-flow-userflow.js → out/diagram-userflow-maintainance.json
  // แยกไฟล์จากชุดซ่อม (board.json) และ Overhaul (board-overhaul2.json) ตามคำสั่ง "ซ่อมอันนึง บำรุงอันนึง"
  /* บำรุงรักษา 3 ส่วนแยกกัน (30 ต.ค. 2569 เจ้าของงาน "อยากให้กด export ได้ทั้งหมด และเลือกทีละอย่างได้"):
     --maintainance          userflow ผังล้วนรายscenario
     --maintainance-ui       UI scenario: ภาพจอจาก Figma รายscenario (จากปุ่ม "ส่งภาพจอบนหน้านี้ไป FigJam" → out/figjam/<shots-dir>/manifest.json)
     --maintainance-flow-ui  ผังกับภาพจอคู่กัน (section ภาพจอต่อจากผังของ scenario เดียวกัน) */
  const MAINT_FLAGS = ['--maintainance', '--maintainance-ui', '--maintainance-flow-ui'];
  if (all || MAINT_FLAGS.some(f => args.has(f))) {
    const uf = path.join(OUT, 'diagram-userflow-maintainance.json');
    if (!fs.existsSync(uf)) {
      console.error('ไม่พบ ' + uf + ' — รัน  node figma-export/8-flow-userflow.js  ก่อน');
      process.exit(1);
    }
    const u = read(uf);
    const tint = [COLORS.violet, COLORS.blue, COLORS.teal, COLORS.yellow, COLORS.pink, COLORS.green, COLORS.gray];
    const shotDir = (process.argv.find(a => a.startsWith('--shots-dir=')) || '--shots-dir=flow-maintainance').slice(12);
    const smf = path.join(FJ, shotDir, 'manifest.json');
    const sm = fs.existsSync(smf) ? read(smf) : null;
    const wantFlow = all || args.has('--maintainance') || args.has('--maintainance-flow-ui');
    const wantShots = args.has('--maintainance-ui') || args.has('--maintainance-flow-ui');
    if (wantShots) console.log(sm ? 'ภาพจอจาก Figma: ' + sm.shots.length + ' จอ (หน้า "' + sm.page + '" · export ' + sm.exportedAt + ')' : '⚠ ยังไม่มีภาพจอ (' + path.relative(path.join(__dirname, '..'), smf) + ') — กด "ส่งภาพจอบนหน้านี้ไป FigJam" ในปลั๊กอิน Figma ก่อน');
    /* 9 พ.ย. 2569 เจ้าของงาน "อยากแยกการ export figjam ออกเป็น S เหมือนกันได้หรือไม่" ⇒ --scen=S1,S2 เอาเฉพาะ scenario นั้น · ไม่ใส่แต่ manifest มาจากปุ่มส่งราย S (sm.scen) = ใช้ชุดนั้น */
    const scenArg = process.argv.find(a => a.startsWith('--scen='));
    const scenOnly = scenArg ? scenArg.slice(7).split(',').map(x => x.trim().toUpperCase()).filter(Boolean) : null;   // ใส่ --scen เท่านั้น (manifest รวมภาพทุก S ไว้แล้ว · ไม่กรองตาม sm.scen กันชุดเต็มหดเหลือ S ที่ส่งล่าสุด)
    if (scenOnly) console.log('เฉพาะ scenario: ' + scenOnly.join(' '));
    const noSubScen = [];
    u.sections.forEach((sec, i) => {
      const color = i === 0 ? [255, 255, 255] : tint[(i - 1) % tint.length];
      const sm1 = sec.name.match(/Scenario (\d+) · /);
      if (scenOnly && (!sm1 || scenOnly.indexOf('S' + sm1[1]) < 0)) return;
      if (wantFlow) sections.push({ name: sec.name, color, kind: 'diagram', diagram: sec.diagram });
      const m = sec.name.match(/Scenario (\d+) · (.+)$/), shots = wantShots && sm && m ? sm.shots.filter(x => x.scenario === 'S' + m[1]) : [];
      if (shots.length) {
        /* 5 พ.ย. 2569 แถว Desktop / Mobile ตามผัง R19 ของไฟล์ Figma — จอเดียวกันอยู่คอลัมน์เดียว desktop บน mobile ล่าง · ป้ายแถวซ้ายสุด */
        const dev = (x) => x.device || 'desktop';
        /* 24 พ.ย. 2569 จอเรื่องย่อย (รหัส A1.3 · group A1) แยก section ละเรื่องย่อย ชื่อจาก sm.titles · ชื่อลงท้าย "· S<n> · ชื่อ scenario" ให้ --split-scen รวมไว้ไฟล์ S เดียวกัน */
        const subOf = (x) => (x.group && /\d/.test(x.group) ? x.group : '');
        const subs = [...new Set(shots.map(subOf))];
        const tOrder = Object.keys(sm.titles || {});
        const subOnly = subs.filter(Boolean).sort((a, b) => (tOrder.indexOf(a) < 0 ? 999 : tOrder.indexOf(a)) - (tOrder.indexOf(b) < 0 ? 999 : tOrder.indexOf(b)));
        if (subOnly.length && subs.includes('')) console.log('S' + m[1] + ': ข้ามจอรหัสแบบเก่า ' + shots.filter(x => !subOf(x)).length + ' จอ (มีจอเรื่องย่อยแล้ว · ชุดเก่าที่ค้างบนหน้า Figma)');
        /* 25 พ.ย. 2569 เจ้าของงาน "s4 figjam ไม่ตรง figma" · "เช็คให้หมด ไม่ให้เรียงแบบเก่า": scenario ที่แตกเรื่องย่อยแล้ว (titles มีรหัส <ตัวอักษร><เลข> ของตัวอักษรเดียวกัน) ห้ามใช้จอรหัสเก่าแทน
           ยังไม่มีภาพจอเรื่องย่อย = ไม่สร้าง section · บอกให้ส่งภาพจอใหม่ */
        const letter = (shots[0].code.match(/^[A-Z]/) || [''])[0];
        if (!subOnly.length && tOrder.some(k => new RegExp('^' + letter + '\\d+$').test(k))) {
          const need = tOrder.filter(k => new RegExp('^' + letter + '\\d+$').test(k));
          console.log('⚠ S' + m[1] + ': ยังไม่มีภาพจอเรื่องย่อย ' + need[0] + '–' + need[need.length - 1] + ' (มีแต่จอรหัสเก่า ' + shots.length + ' จอ) — ไม่สร้างบอร์ด · ส่งภาพจอ S' + m[1] + ' จาก Figma ใหม่');
          noSubScen.push('S' + m[1]);
          return;
        }
        const parts = subOnly.length ? subOnly.map(g => ({ g, shots: shots.filter(x => subOf(x) === g) })) : [{ g: '', shots }];
        for (const part of parts) {
        const shots = part.shots;
        const codes = [...new Set(shots.map(x => x.code))];
        const hasMob = shots.some(x => dev(x) === 'mobile');
        const rowH = (d) => Math.max(0, ...shots.filter(x => dev(x) === d).map(x => x.h));
        sections.push({
          name: (args.has('--maintainance-ui') ? 'UI scenario บำรุงรักษา · ' + (part.g ? part.g + ' ' + ((sm.titles || {})[part.g] || '') + ' · ' : '') + 'S' + m[1] + ' · ' + m[2] : sec.name + (part.g ? ' · ' + part.g : '') + ' · จอจาก Figma'), color, connect: 'sequence',
          rows: hasMob ? [{ label: 'Desktop', h: rowH('desktop') }, { label: 'Mobile', h: rowH('mobile') }] : undefined,
          cols: codes.map(code => {
            const d = shots.find(x => x.code === code && dev(x) === 'desktop'), mo = shots.find(x => x.code === code && dev(x) === 'mobile');
            const im = (x, row) => ({ src: 'figjam/' + shotDir + '/' + x.file, w: x.w, h: x.h, row });
            return { label: code + ' · ' + (d || mo).name, note: '', images: [d && im(d, 0), mo && im(mo, hasMob ? 1 : 0)].filter(Boolean) };
          })
        });
        }
      }
    });
    if (noSubScen.length) console.log('⚠ ยังไม่มีภาพจอเรื่องย่อย ' + noSubScen.length + ' scenario: ' + noSubScen.join(' ') + ' — ในปลั๊กอินบำรุงรักษา (Figma) กด "ส่งภาพจอบนหน้านี้ไป FigJam" ใหม่ (อ่านทุกหน้า Maintainance แล้ว)');
  }

  // journey ต่อกันทั้งเรื่อง (22 ต.ค. 2569 · เจ้าของงาน "ที่ส่งไปไม่ได้ต่อกัน แต่สิ่งที่อยากได้คือต่อกัน")
  // ต้นทาง: ไฟล์ userflow เดียวกัน + ลำดับ/จุดต่อ maintainance-plugin/build.json → 8-flow-userflow.js --journey → out/diagram-userflow-maintainance-journey.json
  if (args.has('--maintainance-journey')) {
    const uf = path.join(OUT, 'diagram-userflow-maintainance-journey.json');
    if (!fs.existsSync(uf)) {
      console.error('ไม่พบ ' + uf + ' — รัน  node figma-export/8-flow-userflow.js --journey  ก่อน');
      process.exit(1);
    }
    read(uf).sections.forEach((sec, i) => sections.push({ name: sec.name, color: i === 0 ? [255, 255, 255] : [250, 250, 250], kind: 'diagram', diagram: sec.diagram }));
  }

  if (all || args.has('--pages')) {
    const pages = read(path.join(FJ, 'manifest.json'));
    const groupColor = {
      'โฟลว์บำรุงรักษาประจำปี': COLORS.violet, 'Insight / Outcome': COLORS.blue,
      'โฟลว์นัดหมายรับรถ': COLORS.teal, 'Admin / โครงสร้าง': COLORS.gray,
      'ฟอร์มแจ้งซ่อม (mock)': COLORS.yellow, 'ฮับ + Design system': COLORS.pink
    };
    sections.push(...pages.groups.map(g => ({
      name: g.group + ' — ทั้งหน้า',
      color: groupColor[g.group] || COLORS.gray,
      connect: 'none',
      cols: g.pages.map(p => ({
        label: p.name + '   ·   ' + p.path,
        note: '',
        images: p.slices.map(s => ({ src: 'figjam/' + s.file, w: s.w, h: s.h }))
      }))
    })));
  }

  const board = {
    version: 1,
    anchor: (args.has('--disposal') || args.has('--inventory') || args.has('--overhaul2') || args.has('--maintainance') || args.has('--maintainance-ui') || args.has('--maintainance-flow-ui') || args.has('--maintainance-journey')) ? 'below' : undefined,   // วางต่อใต้ของเดิมบนบอร์ด ไม่ทับ
    generatedAt: new Date().toISOString(),
    font: { family: 'IBM Plex Sans Thai', style: 'Medium' },
    fallbackFont: { family: 'Inter', style: 'Medium' },
    sections
  };

  /* --split-scen (9 พ.ย. 2569 เจ้าของงาน "figjam ยังไม่แยก S ต้องทำไง"): เขียนบอร์ดแยกไฟล์ละ scenario board-maintainance-ui-S<n>.json
     ปลั๊กอินบอร์ด FigJam (serve.js /boards.json) ขึ้นเป็นรายการ S ให้ติ๊กทีละ S · ไฟล์ราย S ชุดเก่าลบก่อนเขียนใหม่ */
  if (args.has('--split-scen')) {
    fs.readdirSync(OUT).filter(f => /^board-maintainance-ui-S\d+\.json$/.test(f)).forEach(f => fs.unlinkSync(path.join(OUT, f)));
    const by = new Map();
    sections.forEach(s => { const m = s.name.match(/Scenario (\d+) · (.+?)(?: · จอจาก Figma)?$/) || s.name.match(/· S(\d+) · (.+)$/); if (!m) return; const k = m[1]; if (!by.has(k)) by.set(k, { title: 'S' + k + ' · ' + m[2], sections: [] }); by.get(k).sections.push(s); });
    /* ชื่อ section ต้องไม่ซ้ำกับบอร์ดชุดเต็ม — ปลั๊กอินบอร์ดลบ section ชื่อเดียวกันก่อนวาง ติ๊กชุดเต็มคู่กับราย S แล้วภาพของชุดเต็มหายหลังเห็นแวบเดียว (เจ้าของงาน 9 พ.ย. 2569 "พอ export เห็นรูป จะกด ก็หายไป") */
    by.forEach((v, k) => fs.writeFileSync(path.join(OUT, 'board-maintainance-ui-S' + k + '.json'), JSON.stringify(Object.assign({}, board, { anchor: 'right', wrap: 'ราย scenario · ' + v.title, title: v.title, replace: { prefix: 'ราย scenario · ', suffix: ' · ' + v.title }, sections: v.sections.map(x => Object.assign({}, x, { name: 'ราย scenario · ' + x.name })) }))));
    console.log('แยกราย scenario: ' + by.size + ' ไฟล์ (' + [...by.keys()].map(k => 'S' + k).join(' ') + ') → out/board-maintainance-ui-S<n>.json');
  }
  const outArg = [...args].find(a => a.indexOf('--out=') === 0);
  const outFile = outArg ? outArg.slice(6) : 'board.json';
  fs.writeFileSync(path.join(OUT, outFile), JSON.stringify(board));
  const nImg = sections.reduce((a, s) => a + (s.cols || []).reduce((b, c) => b + c.images.length, 0), 0);
  const nDiag = sections.filter(s => s.kind === 'diagram').length;
  console.log(outFile + ': ' + sections.length + ' section (ผัง ' + nDiag + ') · ' +
    sections.reduce((a, s) => a + (s.cols || []).length, 0) + ' หน้าจอ · ' + nImg + ' รูป');
}

main();

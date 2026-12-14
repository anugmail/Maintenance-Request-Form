/* ⚠ ไฟล์นี้ประกอบอัตโนมัติจาก plugin-lib/core.js + flowchart-plugin/main.js ด้วย build-flowchart-plugin.js — แก้ที่ต้นทางแล้วรัน  node figma-export/build-flowchart-plugin.js */

/* ============================================================================
   plugin-lib/core.js — โค้ดส่วนกลางของปลั๊กอินสร้างจอจาก component จริง (แยกจาก overhaul2-plugin 20 ต.ค. 2569)
   ----------------------------------------------------------------------------
   ยกมาจาก overhaul2-plugin/code.js ฉบับ 19 ต.ค. 2569 (ตัดส่วนที่เป็นของ Overhaul: ข้อมูล · จอ · stepper · ปุ่มแก้เฉพาะจุด)
   ใช้ประกอบเป็น code.js ของปลั๊กอินแต่ละเรื่องด้วย  node figma-export/build-plugin.js <โฟลเดอร์ปลั๊กอิน>
   (Figma โหลด code.js ไฟล์เดียว ไม่มี require) · ปลั๊กอิน Overhaul ยังใช้สำเนาของตัวเองอยู่ จะย้ายมาใช้ไฟล์นี้หลัง commit รอบรีวิว 19 ต.ค.

   screens.js ของแต่ละปลั๊กอินต้องประกาศ: PLUGIN { prefix, page, menu, searchHint } · DIRECT · NESTED · LOCAL_OPTIONAL · NEEDED · NESTED_ONLY · SCENARIOS · build()
   ผัง userflow ข้างจอ (22 ต.ค. 2569): build-plugin.js ฝัง const USERFLOW จาก <ปลั๊กอิน>/build.json → buildGrid() วางผังซ้ายของแต่ละบล็อก scenario (userflowFrame)
   กติกาที่โค้ดนี้ทำให้ (component-rules.md): R1 Header Tablet · R2/R13 ไม่มี divider · R4 ปิด Info icon · R6–R7 ช่องกรอก · R8–R9 Table ทั้งก้อน (เกินขนาดค่อยประกอบ) ·
   R12 กล่องแสดงข้อมูล · R14 เฟรม 1440×1024 / 402×874 · ปุ่มท้ายซ้าย–ขวา · อัปโหลด 1 คอลัมน์ · mobile = การ์ด Mobile table / bottom sheet
   ============================================================================ */

figma.showUI(__html__, { width: 460, height: 520 });
const log = (text) => figma.ui.postMessage({ type: 'log', text });
const errors = [];
const warn = (where, e) => {   // แนบบรรทัดใน code.js ที่พัง — ข้อความอย่างเดียวบอกไม่ได้ว่าพังตรงไหน (20 ต.ค. 2569)
  const at = e && e.stack ? String(e.stack).split('\n').find(l => /code\.js|<anonymous>|at /.test(l) && !/warn/.test(l)) : '';
  const m = where + ' — ' + (e && e.message ? e.message : e) + (at ? '  [' + at.trim().slice(0, 90) + ']' : '');
  errors.push(m); log('⚠ ' + m);
};
/* ---------- หา component — 3 ทาง (19 ต.ค. 2569: ไฟล์ Maintain-D มี component ในตัวแค่บางส่วน) · รายชื่อที่ต้องใช้ (NEEDED · NESTED_ONLY · LOCAL_OPTIONAL) ประกาศใน screens.js ----------
   1) มีในไฟล์นี้เอง (local)  2) มี instance ของมันอยู่ในไฟล์แล้ว (ไลบรารี) → ใช้ main component ของ instance นั้น
   3) นำเข้าจากไลบรารี VMS Plus ด้วย key — ไฟล์ต้องเปิดใช้ไลบรารีนั้นอยู่ (Assets → Libraries)
   ทั้ง 3 ทางได้ instance ที่ผูกกับ component จริง ไม่มีการวาดเอง */
/* key ของ component ต้นฉบับในไฟล์ "component" ที่เราอ่านค่ามา (ดัมป์ 19 ต.ค. 2569 10:52 · เก็บ key ของ main component ตรงๆ) · [key, เป็น component set ไหม] */
const KEYS = {
  /* 10 พ.ย. 2569 เจ้าของงาน "ตอนออกแบบครั้งต่ออยากให้ใช้ design จาก component กลาง" = หน้า Design Annotations ของไฟล์ (UI) VMS Plus – Release#2
     แถบหัวบล็อก/ป้าย state (Header · Type=Header / Subheader) — key จากดัมป์ design-system/.figma-extract/ui-release2/1-56.json · นำเข้าไม่ได้ (ไฟล์นั้นไม่ได้เปิดเป็นไลบรารี) → หาในไฟล์/instance ตามเดิม */
  "Header": ["cbdb14c4c43c175124ce4c7bb138bb980fc2f4ae", true],
  "Mobile table": ["4ca09b73532ee1f8f21e3e0a6f2c7f151839ee62", true],
  "Mobile table item": ["754d62b4c29ea0f402f67950cfe7a4eae279e591", true],
  "Mobile progress steps": ["9154edd850c0be2201a44213fe6e94163a7a1516", true],
  "Step circles / 5 steps": ["998a4238f9644a495a163c6153656f3cad2442e2", true],
  "Bottom sheet header": ["8b8c40f9f3a569cf24b0c2207402d4cf6d2df6ff", false],
  "Bottom sheet footer": ["0f09ce0ff9507963e6129019503d00e0cf52c50d", false],
  "Modal header": ["8eebbafefb7a0db78e062e96c6cbb2feb9b5841a", true],
  "Sidebar navigation": ["44614a4b2e944d2921a8735bf39d89755dc08929", true],
  "Content divider": ["5df7bd211099b5c13967ca55809923011c1695b8", true],
  "Checkbox": ["431aec9aa85f5271ad209a8baf7c667d89394db1", true],
  "Modal header": ["8eebbafefb7a0db78e062e96c6cbb2feb9b5841a", true],
  "Featured icon": ["7924204fcda3126999753512ecb890a13a586498", true],
  "Card form row": ["838a872eb4065425e9335a11ad6377782e722d36", true],
  "Number input": ["ab8ab9ec5b4725d353971d3843b9e6325ec256ca", true],
  "Badge outline": ["8a652f68828860d38ce4b04953c826f6f2748d84", true],
  "Section label": ["a9baa20a14b45ef90e3e74cd5eef8ae17adac1c0", true],
  "Tabs": ["abbfc528e17b049b49dfa1dcc3c7bc26ab1cb76f", false],
  "Tab item": ["efb1391effff741a0bd41f92c8b8ebb5f7ae8fdc", true],
  "Progress steps": ["ad140301ab65437a50300845a46a423e4c7e3952", true],
  "Table": ["f1bf4ff71490cea64e92f210d8941eecb1d236e3", true],
  "Horizontal step item": ["c7f7e148cc3b16706d96e1c487f01c989bd6bd82", true],
  "Alert": ["2f2e06fa7d21aa4fff19dfce8881d3116c05b18e", true],
  "Progress bar": ["7896062a5845c131efe81e39c373d335102da12f", true],
  "_File upload item base": ["114c601616d02bb1afec21af83e4ece8bc9e10d6", true],
  "_File icon": ["d8c1ddb33805d573b0a431b159cd94e0e20e3fb4", true],
  "Modal footer": ["78e84b8dfd520b686df45c5219feaf5f64a4bcec", true],
  "Text area": ["7c785b9589252e678fd93790a7f7e14a5c4295ef", true],
  "Tertiary danger button": ["9bb3414bf62bfc8b4b678a17a539fbf0a8aa1660", true],
  "Section header": ["0c9fb1c08a612abd000d804a95c1c03b0a765462", true],
  "_File upload base": ["db2705beaf011d82fd9d2c9f3fd4b4209dbb7112", true],
  "File upload": ["82991026baf7e7e4063dc8b837e282678c3a252e", true],
  "_Content item base": ["a131ef189e777d69cebddfe4c9062fa42045b5ce", true],
  "Content item row": ["e8c610799a7f365e0cad447fa9b42d1fea9103dc", true],
  "List header item": ["3407ff1533898ceb3de86bd3fe73e6bc65d9b690", false],
  "List with checkbox item": ["3a4c16006b31a6a874d6a42f58798196d493e0c1", true],
  "List with checkbox": ["9a7807cf30ce63f749dd5041b49f444ea73816d8", false],
  "Date picker": ["aec5697b4e4cea8ef26f19f2803c0518c8d44498", true],
  "Secondary button": ["707d8f051bf2eb42aecb6b2b0af9ae1552b387b8", true],
  "Primary button": ["cf8aa9f0a6181051108f4dc3f32529ce3bf6520f", true],
  "Tertiary button": ["54f378df2a98f217edb5f4afdc06b8e4d17964b0", true],
  "Tertiary brand button": ["ae32e68f4168736350672eec7a8922acb0046b99", true],
  "Background overlay": ["7508216023c093b6775ecbdc8da566f002c42b35", false],
  "Input label": ["100b172084b1ad5149031c2be07b944e763d0614", false],
  "Checkbox with badge": ["56110090d18655cb65f9f66d5bb63de68ca14813", false],
  "Pill outline": ["9b2ab6144dd44edbe96c5f23607ecda2b649d353", true],
  "Text input": ["ee163422d91020d39770ea1da8b3b7029591f5c9", true],
  "Table header": ["4c2192715fe57cede2ebb34c09c440e480d326a8", true],
  "search-24-300-round": ["2686cdef98896d918405092d40c6c08ea6b6406a", false],
  "Input dropdown": ["8cacaddc8403f16136cdd9eef163fd7dc5efe835", true],
  "filter_list-24-400-round": ["5e274a00f056dc8b4802e262a414017f4725f40c", false],
  "Badge outline with remove icon": ["a285551749934eae24da851c1acf1247dd5e7c99", true],
  "Notification": ["fc959d9835c4148fa850540cf242c2167e05e9f0", true],
  "Side panel header": ["3ea502c415f48f8c0ecd06f1d68853d3ed4e7b6e", false],
  "Side panel footer": ["5c7bb5aaeee5919a801447690f4717e085eab59d", false],
  "more_horiz-20-400-round": ["eaff13f98af363da8bd768280924ecdf6713af2f", false],
  "Page header": ["69471f2ac8d0daf0fe58a85fddac8ac2d79fbd35", true],
  "Header navigation": ["7f45afc3a183edd34cdd943b3b6641ab1f71dd2b", true],
  "Nav button": ["fb0cf06df292e5bff53d7503855a3b943fb8225b", true],
  "quick_reference_all-24-300-round": ["9ed6481ba385035617f2491e6e7b5d6a58e9997c", false],
  "stylus-24-300-round": ["803aec7e2947f42a48164aa843ea6078b14cae1f", false],
  "check-24-300-round": ["8c1bd305deb686415a28e6999512f486d5b3d5b1", false],   // ไอคอนนำปุ่ม "รับทราบ" สีเขียว S13 (10 พ.ย. 2569 · แบบปุ่ม "ตรวจแล้ว" หน้า 5.14 - 5.15 UI Release#2)
  "delete-24-300-round": ["d0a4abe7a062d89630de6bd7cb8ce325d1fd8336", false],
  "Table cell": ["2c5b641cf63a8a66f18d2a702c0fddf3fe3b2b20", true],
  "Table header cell": ["d689fd327ddac63e712a5bb5a3b4f3e39fab435e", true],
  "Sort icon": ["928313a87632334f23fdab3838bfa254beea6487", true],
  "Table pagination": ["11f4baa0cf668c7223365b87083857c061746379", true],
  "Button groups pagination item": ["5e1bc247e077b6c16b789d24c6d7f00b12dad97c", true],
  "add-24-300-round": ["47c602564a20cd47b2a10f3c87a5e752321eeca4", false],
  "Dropdown list": ["e702e9f249a6bb7225014ce050e03b13a2b965ed", false],
  "Dropdown list item": ["74ddf5510c3e2082fb7324804c0f1500f532947b", true],
  "Primary danger button": ["b3e8e8e49e99d7d98f1b3865880a63c410e1566e", true],
  "Modal": ["34dca4d1ae5102bbe6181fb4524d5cf6b6e82fe1", true],
  "_Dropdown menu item": ["fbe755b4b02920368151d62c89564c2e38376b62", true],
  "Empty state/Search not found": ["32ec03005ee4bc44e7b30227d21bcfd04fa21ce6", false],
  "Empty state/Data empty": ["15a4fa89592939d4234a5e4f03760a76dc7f0a11", false],
  "Dropdown menu": ["640a71ed325bbbbd32290c9e81dfcd431fe2d6b2", false],
  "Secondary danger button": ["bb23b83c2d5b8b890f4a2990ffc4d4e4e6be25af", true],
  "keyboard_arrow_right-20-400-round": ["a01b27c1070404627f9a1e8127466603a83eb12c", false],
  "keyboard_arrow_left-20-400-round": ["32933c0651c04a63cb2aa78648cf8b15ebc7c266", false],
  "cloud_upload-24-300-round": ["bb12332b86d47144684d92bf7d358b9c2b7a4e50", false],
};
const SOFT_KEY = new Set(['Header']);   // นำเข้าด้วย key ไม่ได้ไม่ต้องเตือนเรื่องไลบรารี VMS Plus (อยู่คนละไฟล์) — ถอยไปหาในไฟล์ตามเดิม
const ALIAS = {};   // 19 ต.ค.: Sidebar navigation มี key ของไฟล์ component แล้ว ไม่ต้องอ้างชื่อ Sidebar ของ UI Release#2
const INDEX = new Map();     // ชื่อ → COMPONENT_SET / COMPONENT ที่ใช้ได้
const ROUTE = {};            // ชื่อ → ได้มาทางไหน
let IMPORT_ERR = '';
const holderOf = (c) => (c.parent && c.parent.type === 'COMPONENT_SET') ? c.parent : c;
/* ลดการโหลดทุกหน้า (10 พ.ย. 2569 เจ้าของงาน "ทำไมเวลาไฟล์เยอะๆ ถึงกินทรัพยากรของ figma เยอะ" · เลือกข้อ ก.)
   เดิมทุกครั้งที่กดสร้างจะ loadAllPagesAsync + ไล่ component ทั้งไฟล์ และถ้ามีตัวที่ไม่อยู่ในไฟล์ (เช่น Component 1) จะสแกน instance ทั้งไฟล์ทุกรอบ
   ⇒ 1) นำเข้าด้วย key ก่อน ไม่ต้องโหลดหน้าอื่น  2) ตัวที่ไม่มี key (component ยืมจากไฟล์ Maintain-D) เปิดตรงจาก id ที่จำไว้ในไฟล์ (pluginData ของ document)
   3) ยังไม่ได้ และรอบก่อนไม่ได้บันทึกว่าไม่มีในไฟล์ → โหลดทุกหน้าแล้วหาแบบเดิม  4) ตัวที่หาไม่เจอจำไว้ รอบหน้าข้าม (ไม่สแกน instance ทั้งไฟล์ซ้ำ)
   ปุ่ม "เช็ค component" (checkOnly) หาเต็มทุกครั้งแล้วเขียนที่จำไว้ใหม่ — วาง component ลงไฟล์ใหม่ให้กดปุ่มนี้ก่อน */
const COMP_CACHE = 'componentCache';
function readCompCache() { try { const c = JSON.parse(figma.root.getPluginData(COMP_CACHE) || '{}'); return { ids: c.ids || {}, absent: c.absent || [] }; } catch (e) { return { ids: {}, absent: [] }; } }
function writeCompCache(c) { try { figma.root.setPluginData(COMP_CACHE, JSON.stringify(c)); } catch (e) { /* เขียนไม่ได้ก็หาเต็มรอบหน้า */ } }
async function resolveAll(list, checkOnly) {
  list = list || NEEDED;
  const cache = checkOnly ? { ids: {}, absent: [] } : readCompCache();
  let local = null;
  const loadLocal = async () => {   // โหลดทุกหน้า + รายการ component ในไฟล์ — ทำเมื่อจำเป็นเท่านั้น ครั้งเดียวต่อรอบ
    if (local) return local;
    await figma.loadAllPagesAsync();
    local = new Map();
    for (const n of figma.root.findAllWithCriteria({ types: ['COMPONENT_SET', 'COMPONENT'] })) {
      if (n.type === 'COMPONENT' && n.parent && n.parent.type === 'COMPONENT_SET') continue;
      if (!local.has(n.name)) local.set(n.name, n);
    }
    log('โหลดทุกหน้าเพื่อหา component ในไฟล์นี้เอง ' + local.size + ' ตัว');
    return local;
  };
  /* ยืมจาก instance ในไฟล์ = ทางสุดท้าย — สแกนเฉพาะเมื่อมีตัวที่นำเข้าไม่ได้ (เดิมสแกนทุกรอบ: ไฟล์มี instance หลายพันตัว ช้ามาก) */
  const viaInst = new Map();
  let scanned = false;
  const scanInstances = async () => {
    if (scanned) return; scanned = true;
    await loadLocal();
    log('กำลังสแกน instance ในไฟล์ (มีตัวที่นำเข้าจากไลบรารีไม่ได้)…');
    const insts = figma.root.findAllWithCriteria({ types: ['INSTANCE'] });
    for (const i of insts) {
      try {
        const mc = await i.getMainComponentAsync();
        if (!mc) continue;
        const h = holderOf(mc);
        if (!viaInst.has(h.name)) viaInst.set(h.name, h);
      } catch (e) { /* ข้าม instance ที่เข้าไม่ถึง */ }
    }
  };
  const fromCache = async (x) => {   // id ที่จำไว้ → node · ถูกลบหรือเปลี่ยนชื่อแล้ว = ไม่ใช้
    const c = cache.ids[x]; if (!c || typeof figma.getNodeByIdAsync !== 'function') return null;
    try { const n = await figma.getNodeByIdAsync(c[0]); if (n && !n.removed && (n.type === 'COMPONENT' || n.type === 'COMPONENT_SET') && n.name === c[2]) return [n, c[1]]; } catch (e) { /* หาใหม่ */ }
    return null;
  };
  const skipped = [];
  const missing = [];
  for (const name of list) {
    const names = [name].concat(ALIAS[name] || []);
    let got = null, how = '';
    /* 19 ต.ค. 2569 เจ้าของงานต้องการให้ "Go to main component" พาไปไฟล์ (Component) VMS Plus ที่เราอ่านค่ามา
       ⇒ นำเข้าด้วย key (key ทั้งหมดอ่านจากไฟล์นั้น) มาก่อน · ยืมจาก instance ในไฟล์เป็นทางสุดท้าย (อาจชี้ไลบรารีอื่นที่เปิดไม่ได้) */
    // ลำดับ (19 ต.ค. 2569): นำเข้าจากไลบรารีไฟล์ component ก่อนเสมอ — แม้ไฟล์นี้มีสำเนาชื่อเดียวกัน (เช่น Page header ของ Maintain-D)
    // เพราะสำเนาในไฟล์กด Go to main component แล้ววนอยู่ในไฟล์นี้ ไม่ไปไฟล์ที่อ่านค่ามา
    let importErr = '';
    if (!got) for (const x of names) {
      const k = KEYS[x]; if (!k) continue;
      try { got = k[1] ? await figma.importComponentSetByKeyAsync(k[0]) : await figma.importComponentByKeyAsync(k[0]); how = 'นำเข้าจากไลบรารี'; break; }
      catch (e) { importErr = (e && e.message) || String(e); }
    }
    if (!got) for (const x of names) { const c = await fromCache(x); if (c) { [got, how] = c; break; } }
    const absent = !got && names.every(x => cache.absent.indexOf(x) >= 0);
    if (absent) skipped.push(name);
    if (!got && !absent) { const L = await loadLocal(); for (const x of names) { if (L.has(x)) { got = L.get(x); how = 'สำเนาในไฟล์นี้ ⚠ ลิงก์วนในไฟล์นี้'; break; } } }
    if (!got && !absent) await scanInstances();
    if (!got && !absent) for (const x of names) { if (viaInst.has(x)) { got = viaInst.get(x); how = 'จาก instance ในไฟล์ ⚠ อาจลิงก์ไปไลบรารีที่เปิดไม่ได้'; break; } }
    if (got && how.indexOf('นำเข้าจากไลบรารี') !== 0) cache.ids[name] = [got.id, how, got.name];
    if (got) cache.absent = cache.absent.filter(x => x !== name);
    else if (!absent && cache.absent.indexOf(name) < 0) cache.absent.push(name);
    if (!got && importErr) how = 'นำเข้าไม่ได้: ' + importErr;
    if (importErr && !IMPORT_ERR && !NESTED_ONLY.has(name) && !SOFT_KEY.has(name)) IMPORT_ERR = importErr;   // ชิ้นส่วนซ้อน (เช่น _Dropdown menu item ที่ Figma ไม่ publish) ไม่ต้องเตือน
    if (got) { INDEX.set(name, got); ROUTE[name] = how + (got.name !== name ? ' (ชื่อ ' + got.name + ')' : ''); }
    else missing.push(name + (how ? ' — ' + how : ''));
  }
  writeCompCache(cache);
  if (!local) log('ไม่ต้องโหลดทุกหน้า — นำเข้าจากไลบรารีด้วย key · ตัวในไฟล์ใช้ตำแหน่งที่จำไว้');
  if (skipped.length) log('ข้าม ' + skipped.length + ' ตัวที่รอบก่อนไม่เจอในไฟล์ (' + skipped.join(', ') + ') — ถ้าเพิ่งวางลงไฟล์ กด "เช็ค component" ก่อน');
  if (IMPORT_ERR) log('⚠ นำเข้าจากไลบรารีไม่ได้ (' + IMPORT_ERR + ') — ตัวที่ได้ "จาก instance ในไฟล์" จะกด Go to main component ไปไฟล์ Component ที่อ่านมาไม่ได้ · เปิดใช้ไลบรารี (Component) VMS Plus ในไฟล์นี้ (Assets → Libraries) แล้วรันใหม่');
  const by = {};
  for (const n of Object.keys(ROUTE)) { const r = ROUTE[n].split(' (')[0]; by[r] = (by[r] || 0) + 1; }
 log('หา component ได้ ' + list.filter(n => INDEX.has(n)).length + '/' + list.length + ' · ' + Object.keys(by).map(k => k + ' ' + by[k]).join(' · '));
  if (checkOnly) {
    if (!missing.length) log('✓ มีครบ ไม่ต้องเตรียมเพิ่ม');
    else { log('ยังไม่มีในไฟล์ ' + missing.length + ' ตัว — ลากจาก Assets มาวางในไฟล์อย่างละ 1 ชิ้น (หน้าไหนก็ได้):'); missing.forEach(m => log('  ✗ ' + m.split(' — ')[0])); }
    return;
  }
  const soft = missing.filter(m => NESTED_ONLY.has(m.split(' — ')[0]));
  missing.filter(m => LOCAL_OPTIONAL.includes(m.split(' — ')[0])).forEach(m => log('  · ไม่พบ ' + m.split(' — ')[0] + ' ในไฟล์นี้ (component ของไฟล์ Maintain-D) — ใช้แบบเดิมแทน'));
  const hard = missing.filter(m => !NESTED_ONLY.has(m.split(' — ')[0]) && !LOCAL_OPTIONAL.includes(m.split(' — ')[0]));
  soft.forEach(m => log('  · ไม่พบ ' + m.split(' — ')[0] + ' — ไม่เป็นไร ใช้ตัวที่ซ้อนอยู่ใน component อื่น'));
  if (hard.length) {
    log('ไม่พบ ' + hard.length + ' ตัวที่ต้องสร้างเอง:');
    hard.forEach(m => log('  ✗ ' + m));
    throw new Error('component ไม่ครบ — ถ้าขึ้น "นำเข้าไม่ได้" ให้เปิดใช้ไลบรารี VMS Plus ในไฟล์นี้ (Assets → Libraries) แล้วรันใหม่');
  }
}
function main(name, variant) {
  const n = INDEX.get(name);
  if (!n) throw new Error('ไม่พบ component "' + name + '"');
  if (n.type === 'COMPONENT') return n;
  const want = variant || {};
  const hit = n.children.find(c => Object.keys(want).every(k => c.variantProperties && c.variantProperties[k] === want[k]));
  if (!hit) throw new Error('ไม่พบ variant ' + JSON.stringify(want) + ' ของ "' + name + '"');
  return hit;
}
const icon = (name) => main(name).id;   // ใช้กับ property ชนิด INSTANCE_SWAP

/* ---------- ตัวช่วยแก้ instance ---------- */
function setProps(node, obj) {
  const cp = node.componentProperties || {};
  const out = {};
  for (const k of Object.keys(obj)) {
    const full = Object.keys(cp).find(x => x === k || x.split('#')[0].trim() === k);
    if (!full) { warn(node.name, 'ไม่มี property "' + k + '"'); continue; }
    out[full] = obj[k];
  }
  try { if (Object.keys(out).length) node.setProperties(out); } catch (e) { warn(node.name + ' setProperties ' + JSON.stringify(obj), e); }
}
const USED = new Set();
/* ชิ้นที่สร้างระหว่างประกอบจอปัจจุบัน (เฟรม + instance) — Figma วาง node ใหม่ไว้ที่ (0,0) ของหน้าจนกว่าจะถูก appendChild เข้าจอ
   ถ้าประกอบจอพังกลางทาง ชิ้นเหล่านี้จะค้างซ้อนกันที่มุมหน้า (เจ้าของงานเจอ 20 ต.ค. 2569) ⇒ build() ล้างด้วย dropCreated() */
let CREATED = [];
let PLACE = null;   // ตำแหน่งที่จอปัจจุบันจะไปอยู่ — shell() วางเฟรมจอทันทีที่สร้าง ไม่รอจบ
const INNER_FRAMES = new Set(['Section', 'Row', 'Content', 'Content item', 'Actions', 'Dual list', 'Gallery', 'Table', 'Page', 'Container', 'WBS', 'Sheet', 'Panel', 'Radio', 'Sign', 'Signed', 'Spacer', 'Mobile table', 'Page header']);
function sweepOrphans(page, names) {   // รอบก่อนพังกลางทาง → ชิ้นส่วนค้างซ้อนกันที่ (0,0) ของหน้าปลั๊กอิน (ไม่ใช่เฟรมจอ) — ลบเฉพาะที่เข้าเกณฑ์นี้บนหน้าของปลั๊กอินเท่านั้น
  let n = 0;
  for (const node of page.children.slice()) {
    if (node.x !== 0 || node.y !== 0) continue;
    if (node.name.indexOf(PLUGIN.prefix + ' / ') === 0) continue;
    const orphan = (node.type === 'FRAME' && INNER_FRAMES.has(node.name)) || (node.type === 'INSTANCE' && names.has(node.name));
    if (orphan) { try { node.remove(); n++; } catch (e) { /* ลบไม่ได้ ข้าม */ } }
  }
  return n;
}
function dropCreated(page) {
  let n = 0;
  for (const node of CREATED) { try { if (node.parent === page) { node.remove(); n++; } } catch (e) { /* ลบไปแล้ว */ } }
  CREATED = [];
  return n;
}
function inst(name, variant, props) {
  USED.add(name);
  const n = main(name, variant).createInstance();
  CREATED.push(n);
  if (props) setProps(n, props);
  return n;
}
const find = (root, name, nth) => {
  const all = root.findAll(n => n.name === name);
  return all[nth || 0] || null;
};
const FONTS = new Set();
/* ฟอนต์สำรองเมื่อ component ใช้ฟอนต์ที่เครื่องไม่มี (เจ้าของงานเจอ 20 ต.ค. 2569: แถบ Header/State ของทีมออกแบบใช้ LINE Seed Sans → แก้ข้อความไม่ได้ ป้ายเลยไม่ตรง scenario) */
let FALLBACK_FONT, FONT_SWAPPED = 0;
async function fallbackFont() {
  if (FALLBACK_FONT) return FALLBACK_FONT;
  for (const f of [{ family: 'IBM Plex Sans Thai', style: 'Bold' }, { family: 'IBM Plex Sans Thai', style: 'Medium' }, { family: 'Inter', style: 'Bold' }, { family: 'Inter', style: 'Regular' }]) {
    try { await figma.loadFontAsync(f); return (FALLBACK_FONT = f); } catch (e) { /* ลองตัวถัดไป */ }
  }
  return null;
}
async function text(root, layer, value, nth) {
  const t = typeof layer === 'string' ? find(root, layer, nth) : layer;
  if (!t || t.type !== 'TEXT') { warn(root.name, 'ไม่พบข้อความ "' + layer + '"'); return false; }
  try {
    const fonts = t.fontName === figma.mixed ? t.getRangeAllFontNames(0, t.characters.length) : [t.fontName];
    let missing = false;
    for (const f of fonts) { const k = f.family + '|' + f.style; if (FONTS.has(k)) continue; try { await figma.loadFontAsync(f); FONTS.add(k); } catch (e) { missing = true; } }   // โหลดฟอนต์ละครั้งเดียว
    if (missing) {   // ฟอนต์ของ component ไม่มีในเครื่อง → สลับเป็นฟอนต์ที่มี แล้วค่อยใส่ข้อความ
      const fb = await fallbackFont();
      if (!fb) throw new Error('ฟอนต์ ' + fonts.map(f => f.family + ' ' + f.style).join(', ') + ' ไม่มีในเครื่อง และไม่มีฟอนต์สำรอง');
      t.fontName = fb; FONT_SWAPPED++;
    }
    t.characters = value;
    return true;
  } catch (e) { warn('ข้อความ ' + (typeof layer === 'string' ? layer : layer.name), e); return false; }
}
function hide(root, name, all) {
  const list = root.findAll(n => n.name === name);
  if (!list.length) { warn(root.name, 'ไม่พบ layer "' + name + '" ให้ซ่อน'); return; }
  (all ? list : [list[0]]).forEach(n => { n.visible = false; });
}
function frame(name, dir, o) {
  const f = figma.createFrame();
  CREATED.push(f);
  f.name = name;
  f.fills = o && o.fill ? [{ type: 'SOLID', color: o.fill }] : [];
  if (dir) {
    f.layoutMode = dir;
    f.itemSpacing = (o && o.gap) || 0;
    const p = (o && o.pad) || 0;
    f.paddingTop = f.paddingBottom = Array.isArray(p) ? p[0] : p;
    f.paddingLeft = f.paddingRight = Array.isArray(p) ? p[1] : p;
    f.primaryAxisSizingMode = 'AUTO';
    f.counterAxisSizingMode = 'AUTO';
  }
  return f;
}
function add(parent, child, fill) {
  parent.appendChild(child);
  if (fill === 'h' || fill === 'both') child.layoutSizingHorizontal = 'FILL';
  if (fill === 'v' || fill === 'both') child.layoutSizingVertical = 'FILL';
  return child;
}
const WHITE = { r: 1, g: 1, b: 1 };

/* สีป้ายสถานะ (Badge outline มีแค่ 5 สี) */
const BADGE_OF = { Gray: 'Gray', Info: 'Brand', Success: 'Success', Warning: 'Brand', Error: 'Error', Brand: 'Brand' };   // Badge outline มีแค่ 5 สี
/* ---------- mobile (เจ้าของงานเคาะ 19 ต.ค. 2569) ----------
   ใช้กับจอ < 768 (รวม tablet) · ออกแบบเฟรม 402×874 (เจ้าของงานเปลี่ยนจาก 360×850 วันเดียวกัน) · component Breakpoint=Mobile ยืดเต็มกว้าง เว้นขอบ 16
   ตาราง → การ์ด Mobile table · กล่องเด้ง → bottom sheet (Background overlay + Bottom sheet header + เนื้อหา + Bottom sheet footer)
   ทุกฟังก์ชันประกอบหน้าดูตัวแปร MOB — สร้างจอ desktop แล้วสลับ MOB สร้างจอ mobile ด้วยข้อมูลชุดเดียวกัน */
let MOB = false;
const BP = () => (MOB ? 'Mobile' : 'Desktop');
const VW = () => (MOB ? 402 : 1440), VH = () => (MOB ? 874 : 1024);

/* ---------- ตัวช่วยประกอบ ---------- */
function btn(kind, label, o) {
  o = o || {};
  const variant = { State: o.disabled ? 'Disabled' : 'Default' };
  if (kind !== 'Tertiary brand button' && kind !== 'Tertiary danger button') variant.Size = o.size || 'md';   // Tertiary brand / Tertiary danger button ไม่มี Size (20 พ.ย. 2569 ส่งกลับแก้ไขที่หัวหน้า S2 S7)
  const props = { Text: label, 'Leading icon': !!o.icon, 'Trailing icon': false };
  if (o.icon) props['Leading icon swap'] = icon(o.icon);
  return inst(kind, variant, props);
}
function row(name, kids, o) {
  if (MOB && !(o && o.keep)) {   // mobile: แถวช่องกรอกเรียงลงล่าง เต็มกว้าง (ตัด Spacer ทิ้ง)
    const c = frame(name || 'Row', 'VERTICAL', { gap: 16 });
    kids.forEach(k => { if (!k) return; if (k.type === 'FRAME' && k.name === 'Spacer') { k.remove(); return; } add(c, k, 'h'); });
    return c;
  }
  const r = frame(name || 'Row', 'HORIZONTAL', { gap: (o && o.gap) != null ? o.gap : 24 });
  r.counterAxisAlignItems = (o && o.align) || 'MIN';
  kids.forEach(k => { if (k) { r.appendChild(k); if (!(o && o.hug)) k.layoutGrow = 1; } });
  return r;
}
function col(name, kids, gap) { const c = frame(name || 'Content', 'VERTICAL', { gap: gap == null ? 32 : gap }); kids.forEach(k => { if (k) add(c, k, 'h'); }); return c; }
/* ป้ายที่เห็นคือ Input label ที่ซ้อนอยู่ในช่อง (property ชั้นบนคุมป้ายชุดเก่าที่ซ่อนอยู่) ⇒ ตั้งทั้งสองชั้นให้ตรงกัน */
function syncLabel(n, label, optional) {
  const l = n && find(n, 'Input label');
  if (l) setProps(l, { 'Label text': label, Optional: !!optional, 'Info icon': false });
  return n;
}
function field(label, value, o) {   // Text input
  o = o || {};
  const st = o.state || (o.error ? 'Error' : value ? 'Filled' : 'Default');
  const n = inst('Text input', { State: st, Size: 'md' }, { 'Label text': label, Text: value || o.placeholder || '', Optional: !!o.optional,
    Helper: !!o.error, 'Helper text': o.error || '', 'Info icon': false, 'Leading icon': !!o.lead, 'Trailing icon': false,
    'Show Placeholder': !value });
  if (o.lead) setProps(n, { 'Leading icon swap': icon(typeof o.lead === 'string' ? o.lead : 'search-24-300-round') });
  return syncLabel(n, label, o.optional);
}
function dropdown(label, value, o) {   // Input dropdown
  o = o || {};
  const st = o.state || (o.error ? 'Error' : value ? 'Selected' : 'Default');
  const p = { 'Label text': label, Text: value || o.placeholder || 'เลือก', Optional: false, Helper: !!o.error, 'Helper text': o.error || '',
    'Info icon': false, 'Leading icon': !!o.lead, Supporting: false };
  if (o.lead) p['Leading icon swap'] = icon(o.lead);
  return syncLabel(inst('Input dropdown', { State: st, Size: 'md' }, p), label, false);
}
/* เลือกหลายค่า — Input dropdown with badges ค่าที่เลือกเป็นชิปในช่อง (Selected 4 ชิป · Focused 2 ชิป + ช่องพิมพ์) เกินช่องให้ชิปสุดท้ายเป็น "+n"
   ตาม Dropdown/Fleet card gas station หน้า 5.2 Vehicle Management ของ UI Release#2 (เจ้าของงาน 2 พ.ย. 2569 "ภาค เขต ประเภทรถ อยากให้มัลติซีเล็คได้") */
function multiDropdown(label, values, o) {
  o = o || {}; values = values || [];
  const st = o.state || (o.error ? 'Error' : values.length ? 'Selected' : 'Default');
  const n = inst('Input dropdown with badges', { State: st, Size: 'md' }, { 'Label text': label, Text: values.length ? '' : o.placeholder || 'เลือก', Optional: !!o.optional, Helper: !!o.error, 'Helper text': o.error || '', 'Info icon': false, 'Leading icon': false });   // o.optional = "(ถ้ามี)" ในแผงตัวกรอง (5 พ.ย. 2569)
  const chips = n.findAll(c => c.type === 'INSTANCE' && c.name === 'Badge outline with remove icon');
  chips.forEach((c, j) => {
    if (j >= values.length) { c.visible = false; return; }
    setProps(c, { Text: values.length > chips.length && j === chips.length - 1 ? '+' + (values.length - j) : values[j] });
  });
  return syncLabel(n, label, !!o.optional);
}
function area(label, value, o) {
  o = o || {};
  return syncLabel(inst('Text area', { State: o.error ? 'Error' : value ? 'Filled' : 'Default', Size: 'md' }, { 'Label text': label, Text: value || o.placeholder || '',
    Optional: !!o.optional, Helper: !!o.error, 'Helper text': o.error || '', 'Info icon': false, 'Trailing icon': false, 'Show Placeholder': !value }), label, o.optional);   // error แบบ area() ของ Overhaul (R29)
}
async function section(title, o) {   // Section header + ปุ่มขวา
  o = o || {};
  const sh = inst('Section header', { Breakpoint: BP() }, { Title: title, Badge: o.badge != null, 'Supporting text': false,
    Actions: !!(o.buttons && o.buttons.length), 'More actions': false });
  if (o.badge != null) { const b = find(sh, 'Badge outline'); if (b) setProps(b, { Text: String(o.badge) }); }
  const acts = find(sh, 'Actions');
  if (acts) acts.children.forEach(c => { c.visible = false; });
  (o.buttons || []).forEach((b, i) => {
    const slot = acts && acts.children.filter(c => c.name === b.kind)[i] || (acts && acts.children.find(c => c.name === b.kind && !c.visible));
    if (slot) {
      slot.visible = true; setProps(slot, { Text: b.text, 'Leading icon': !!b.icon, 'Trailing icon': false, State: b.disabled ? 'Disabled' : 'Default' }); if (b.icon) setProps(slot, { 'Leading icon swap': icon(b.icon) });
      // 2 พ.ย. 2569 ปุ่ม "เพิ่มอะไหล่" ในไฟล์จริงตัดคำเป็น 2 บรรทัด ⇒ ปุ่มและข้อความในปุ่มกว้างตามคำ
      try { slot.layoutSizingHorizontal = 'HUG'; } catch (e) { /* ไฟล์เก่าไม่รองรับ */ }
      const tx = slot.findOne(n => n.type === 'TEXT' && n.name === 'Text'); if (tx) try { tx.textAutoResize = 'WIDTH_AND_HEIGHT'; } catch (e) { /* ข้ามได้ */ }
    }
  });
  return sh;
}
/* Section label — หัวข้อของหน้า Detail (รีวิว 19 ต.ค. 2569: Section header ใช้เฉพาะหน้า Create/Edit)
   ไม่มี Badge ⇒ จำนวนต่อท้ายชื่อ "(n)" ตาม wireframe "รายการรถ (จำนวน xx)" · ปุ่ม: Primary action = Tertiary brand button · Secondary action = Tertiary button */
async function sectionLabel(title, o) {
  o = o || {};
  const bs = o.buttons || [];
  const pri = bs.find(b => b.kind === 'Primary button'), sec = bs.find(b => b.kind !== 'Primary button');
  const sl = inst('Section label', { Breakpoint: BP() }, { Title: o.badge != null ? title + ' (' + o.badge + ')' : title, Supporting: false, 'Info icon': false,
    'More actions': false, Actions: !!(pri || sec), 'Primary action': !!pri, 'Secondary action': !!sec });
  const put = (b, node) => { if (b && node) setProps(node, { Text: b.text, 'Leading icon': !!b.icon, 'Trailing icon': false, ...(b.icon ? { 'Leading icon swap': icon(b.icon) } : {}), ...(b.disabled ? { State: 'Disabled' } : {}) }); };   // b.disabled = State Disabled ของ Tertiary (brand) button (5 พ.ย. 2569 ปุ่มสร้างแผนเดินทางเมื่อรถครบทุกคัน)
  put(pri, find(sl, 'Tertiary brand button')); put(sec, find(sl, 'Tertiary button'));
  return sl;
}
/* กล่องแสดงข้อมูล (display) ตามตัวอย่างที่เจ้าของงานส่ง 19 ต.ค. 2569 (Maintain-D หน้า "Flow การซ่อม" — VehicleInfo > Content):
   พื้น Color/surface/secondary-subtle (gray-50) · มุม 8 · ขอบใน 24 · ระยะแถว 24 · แถวละ 4 ช่อง Content item row (Text with label ไม่มีไอคอน) */
const SURFACE_SUB = { r: 249 / 255, g: 250 / 255, b: 251 / 255 };
let SURFACE_VAR;
async function surfaceVar() {   // ผูกสีกับตัวแปรของไลบรารีถ้าหาได้ ไม่ได้ก็ใช้ค่าสีเดียวกัน
  if (SURFACE_VAR !== undefined) return SURFACE_VAR;
  SURFACE_VAR = null;
  const ok = (v) => /^Color\/surface\/secondary-sub/i.test(v.name);
  try { const l = (await figma.variables.getLocalVariablesAsync('COLOR')).find(ok); if (l) return (SURFACE_VAR = l); } catch (e) { /* ไม่มี API */ }
  try {
    for (const c of await figma.teamLibrary.getAvailableLibraryVariableCollectionsAsync()) {
      const v = (await figma.teamLibrary.getVariablesInLibraryCollectionAsync(c.key)).find(ok);
      if (v) return (SURFACE_VAR = await figma.variables.importVariableByKeyAsync(v.key));
    }
  } catch (e) { /* ไม่มีสิทธิ์ teamlibrary — ใช้ค่าสี */ }
  return SURFACE_VAR;
}
async function displayBox(box) {
  box.name = 'Content';
  box.itemSpacing = 24; box.paddingTop = box.paddingBottom = box.paddingLeft = box.paddingRight = 24; box.cornerRadius = 8;
  let paint = { type: 'SOLID', color: SURFACE_SUB };
  const v = await surfaceVar();
  if (v) try { paint = figma.variables.setBoundVariableForPaint(paint, 'color', v); } catch (e) { /* ใช้ค่าสี */ }
  box.fills = [paint];
  return box;
}
function kv(pairs, perRow) {   // Content item row ละ 4 ช่อง (Type=Text with label) · mobile แถวละ 2
  perRow = MOB ? 2 : (perRow || 4);
  const box = frame('Content item', 'VERTICAL', { gap: 8 });   // displayBox() แต่งเป็นกล่องแสดงข้อมูลตอนสร้างจอเสร็จ (ต้อง await ตัวแปรสี)
  for (let i = 0; i < pairs.length; i += perRow) {
    const r = inst('Content item row', { 'Column width': 'Full' });
    const items = r.children.filter(c => c.name === '_Content item base');
    const slice = pairs.slice(i, i + perRow);
    items.forEach((it, j) => {
      if (j >= slice.length) return;
      setProps(it, { Type: 'Text with label' });
      setProps(it, { Label: slice[j][0], Text: slice[j][1], Supporting: false, 'Leading icon': false });
    });
    setProps(r, { 'Item 2': slice.length > 1, 'Item 3': slice.length > 2, 'Item 4': slice.length > 3 });
    add(box, r, 'h');
  }
  return box;
}
async function upload(label, files, o) {   // File upload Type=Default
  o = o || {};
  const u = inst('File upload', { Type: 'Default' }, { 'File queue': files.length > 0, Helper: !!o.error, 'Helper text': o.error || '',
    'File upload': !o.readonly });   // หน้ารายละเอียด: แสดงเฉพาะรายการไฟล์ ไม่มีกล่องอัปโหลด
  const lb = find(u, 'Input label');
  if (lb) { await text(lb, 'Label', label); const op = find(lb, '(ถ้ามี)'); if (op) op.visible = !!o.optional; const ic = find(lb, 'info-24-300-round'); if (ic) ic.visible = false; const tb = find(lb, 'Tertiary brand button'); if (tb) tb.visible = false; }
  const base = find(u, '_File upload base'); if (base && o.error) setProps(base, { State: 'Error' });
  if (base) { await text(base, 'Supporting text', (o.hint || 'PDF, JPG · สูงสุด 10 ไฟล์') + ' · ' + files.length + '/10 ไฟล์'); }
  const items = u.findAll(n => n.name === '_File upload item base');
  items.forEach((it, i) => {
    if (i >= files.length) { it.visible = false; return; }
    const f = files[i];
    /* 4 พ.ย. 2569 เจ้าของงาน "upload เอกสาร pdf และ ภาพ จะใช้สัญลักษณ์ไม่เหมือนกัน และ upload แล้ว จะมี progress bar ด้วย อ้างอิงจากของเดิม"
       ไอคอน = _File icon Type=Image (jpg png) / Document (อื่น) ของไลบรารี · แถบ = Progress bar ในรายการไฟล์ แบบปลั๊กอิน Overhaul (บล็อก M):
       f.progress = กำลังอัปโหลด (State In progress · ตัวเลข = %) · f.bar หรือ o.bar = อัปโหลดเสร็จแล้วแสดงแถบ 100% */
    const pct = f.progress ? (typeof f.progress === 'number' ? Math.max(0, Math.min(100, Math.round(f.progress / 20) * 20)) : 40) : 100;
    setProps(it, { State: f.err ? 'Error' : f.progress ? 'In progress' : 'Completed' });
    setProps(it, { 'File name': f.name, 'File size': f.err ? 'อัปโหลดไม่สำเร็จ — รับเฉพาะไฟล์ PDF หรือ JPG' : f.size, 'Progress bar': !f.err && !!(f.progress || f.bar || o.bar),
      Actions: true, 'Download action': !f.err && !o.readonly && !f.progress, 'Delete action': !o.readonly });
    const fi = it.findOne(n => n.type === 'INSTANCE' && n.name === '_File icon'); if (fi) setProps(fi, { Type: /\.(jpe?g|png|gif|webp|heic)$/i.test(f.name) ? 'Image' : 'Document' });
    const pb = it.findOne(n => n.type === 'INSTANCE' && n.name === 'Progress bar'); if (pb && !f.err && (f.progress || f.bar || o.bar)) setProps(pb, { Progress: pct + '%' });
  });
  return u;
}
function mobileCards(cols, rows) {   // mobile: 1 แถวตาราง = 1 การ์ด Mobile table (หัวข้อ–ค่า เรียงลง · แถวสุดท้ายเป็นปุ่ม)
  if (rows.some(r => r.some(v => v && v.check != null))) {   // checklist → List with checkbox
    const l = inst('List with checkbox');
    const hd = find(l, 'List header item'); if (hd) { const b = find(hd, 'Badge outline'); if (b) b.visible = false; const cb = find(hd, 'Checkbox'); if (cb) setProps(cb, { Type: rows.every(r => r[0].check) ? 'Selected' : 'Unselected' }); }
    l.children.filter(c => c.name === 'List with checkbox item').forEach((it, i) => {
      if (i >= rows.length) { it.visible = false; return; }
      setProps(it, { State: rows[i][0].disabled ? 'Disabled' : rows[i][0].check ? 'Selected' : 'Default' });   // disabled = ติ๊กไม่ได้ (อยู่ไตรมาส/แผนเดินทางอื่น · 5 พ.ย. 2569)
      setProps(it, { Text: rows[i][0].text, Avatar: false, Supporting: !!rows[i][0].sub, 'Supporting text': rows[i][0].sub || '', 'Supporting 2': false });
    });
    const sc = find(l, 'Vertical scrollbar'); if (sc) sc.visible = false;
    l._title = cols[0][0];
    return l;
  }
  const box = frame('Mobile table', 'VERTICAL', { gap: 12 });
  rows.forEach((r, ri) => {
    const card = inst('Mobile table', { 'Alternating fills': 'False' });
    const items = card.children.filter(c => c.name === 'Mobile table item');
    const data = [], acts = [];
    cols.forEach(([head], ci) => { const v = r[ci]; if (v && (v.menu || v.icons)) acts.push(v); else if (head && v && v.pills) v.pills.forEach((pl, k) => data.push([k ? v.pillsHead || head : head, { pill: pl }])); else if (head) data.push([head, v]); });   // Mobile table item ไม่มี Multiple badges ⇒ ป้ายที่ 2 เป็นแถวของการ์ด (4 พ.ย. 2569)
    items.forEach((it, i) => {
      const last = i === items.length - 1;
      if (last) {
        if (!acts.length) { it.visible = false; return; }
        /* 4 พ.ย. 2569 เจ้าของงาน "ส่วนที่เป็น mobile อยากให้ expand view edit delete icon ออกมาแบบตัวอย่างทั้งหมด"
           ⇒ ช่องเมนู "…" ที่รู้รายการ (menu + items) บนมือถือเปิดปุ่มไอคอนของ Mobile table item Style=Action icons ตามรายการเลย
           (View = ดูรายละเอียด · Edit = แก้ไข · Delete = ลบ · Print ปิด · ไอคอนตั้งต้นของไลบรารีตรงอยู่แล้ว ไม่สลับ) · ไม่มี items = ปุ่ม … ปุ่มเดียวแบบเดิม */
        if (acts[0].menu && acts[0].items) {
          const has = (t) => acts[0].items.some(x => x[0] === t);
          setProps(it, { View: has('ดูรายละเอียด'), Edit: has('แก้ไข'), Print: false, Delete: has('ลบ') });
          return;
        }
        const ic = acts[0].menu ? ['more_horiz-20-400-round'] : acts[0].icons;
        setProps(it, { View: ic.length > 0, Edit: ic.length > 1, Print: false, Delete: false });
        it.findAll(n => n.name === 'Tertiary button').forEach((b, k) => { if (ic[k]) setProps(b, { 'Leading icon swap': icon(ic[k]) }); });
        return;
      }
      if (i >= data.length) { it.visible = false; return; }
      const [head, v] = data[i];
      if (v && v.pill) { setProps(it, { Style: 'Badge' }); setProps(it, { Header: head }); const p = find(it, 'Pill outline'); if (p) setProps(p, { Color: v.pill[1], Text: v.pill[0] }); }
      else if (v && typeof v === 'object' && v.text != null) { setProps(it, { Style: i === 0 ? 'Lead text' : 'Text' }); setProps(it, { Header: head, Text: v.text, Supporting: !!v.sub, 'Supporting text': v.sub || '' }); }   // บรรทัดรองใช้ช่อง Supporting text ของ Mobile table item (เจ้าของงาน 4 พ.ย. 2569 "รายละเอียดก็มีนี่นา") เดิมต่อท้ายด้วย ·
      else { setProps(it, { Style: i === 0 ? 'Lead text' : 'Text' }); setProps(it, { Header: head, Text: v == null ? '' : String(v), Supporting: false }); }
    });
    add(box, card, 'h');
  });
  return box;
}
/* ตารางประกอบเองแบบเดิม — ใช้เฉพาะตารางที่เกินขนาด component Table ของไลบรารี (8 คอลัมน์ × 10 แถว) */
function tblComposed(cols, rows) {   // cols: [หัว, กว้าง, Style, เรียงได้] · ช่อง: ข้อความ | {pill:[t,สี]} | {menu:1} | {icons:[..]} | {check:bool,text}
  const t = frame('Table', 'HORIZONTAL');
  cols.forEach(([head, w, style, sort], ci) => {
    const c = frame('Column', 'VERTICAL');
    t.appendChild(c);
    if (w) { c.layoutSizingHorizontal = 'FIXED'; c.resize(w, c.height); } else c.layoutGrow = 1;
    const hc = inst('Table header cell', { Checkbox: 'False' }, { Text: head || ' ', 'Sort icon': !!sort, 'Header text': !!head });
    add(c, hc, 'h');
    if (sort) { const s = find(hc, 'Sort icon'); if (s) setProps(s, { Icon: sort }); }
    rows.forEach((r, ri) => {
      const v = r[ci], alt = ri % 2 ? 'True' : 'False';
      const st = v && v.check != null ? 'Lead checkbox' : v && v.pills ? 'Multiple badges' : v && v.pill ? 'Badge' : v && (v.menu || v.icons) ? 'Action icons' : style || 'Text';
      const cell = inst('Table cell', { Style: st, 'Alternating fills': alt });
      add(c, cell, 'h');
      if (st === 'Multiple badges') fillPills(cell, v.pills);
      else if (st === 'Badge') { const p = find(cell, 'Pill outline'); if (p) setProps(p, { Color: v.pill[1], Text: v.pill[0] }); }
      else if (st === 'Action icons') {
        const ic = v.menu ? (v.lead || []).concat(['more_horiz-20-400-round']) : v.icons;   // v.lead = ไอคอนนำหน้าปุ่ม … ในช่องเดียวกัน (30 พ.ย. 2569 เบิกอะไหล่ของฟอร์มแผนบำรุงรักษา)
        setProps(cell, { View: ic.length > 0, Edit: ic.length > 1, Print: false, Delete: false });
        const bs = cell.findAll(n => n.name === 'Tertiary button');
        ic.forEach((name, i) => { if (bs[i]) setProps(bs[i], { 'Leading icon swap': icon(name) }); });
      } else if (st === 'Lead checkbox') {
        setProps(cell, { Text: v.text, Supporting: !!v.sub, 'Supporting text': v.sub || '' });
        const cb = find(cell, 'Checkbox'); if (cb) setProps(cb, { Type: v.check ? 'Selected' : 'Unselected', State: v.disabled ? 'Disabled' : 'Default' });
      } else setProps(cell, { Text: v == null ? '' : String(v), Supporting: false });
    });
  });
  return t;
}
/* ช่องตาราง 1 ช่อง — ใช้ทั้งกับ Table cell ที่ซ้อนใน Table (รีวิว 19 ต.ค. 2569) และ mobile */
/* ป้ายหลายอันในช่องเดียว (4 พ.ย. 2569 S12 สถานะงาน + "รอผลตรวจน้ำมัน") — Table cell Style=Multiple badges ของไลบรารีมี Pill outline 3 อัน (ป้าย · ป้าย · +n) ใช้ตามจำนวน ที่เหลือซ่อน */
function fillPills(cell, pills) {
  cell.findAll(n => n.type === 'INSTANCE' && n.name === 'Pill outline').forEach((p, k) => { if (k < pills.length) setProps(p, { Color: pills[k][1], Text: pills[k][0] }); else p.visible = false; });
}
function fillCell(cell, v, style, alt) {
  const st = v && v.check != null ? 'Lead checkbox' : v && v.pills ? 'Multiple badges' : v && v.pill ? 'Badge' : v && (v.menu || v.icons) ? 'Action icons' : style || 'Text';
  setProps(cell, { Style: st, 'Alternating fills': alt });
  if (st === 'Multiple badges') fillPills(cell, v.pills);
  else if (st === 'Badge') { const p = find(cell, 'Pill outline'); if (p) setProps(p, { Color: v.pill[1], Text: v.pill[0] }); }
  else if (st === 'Action icons') {
    const ic = v.menu ? (v.lead || []).concat(['more_horiz-20-400-round']) : v.icons;   // v.lead = ไอคอนนำหน้าปุ่ม … ในช่องเดียวกัน (30 พ.ย. 2569 เบิกอะไหล่ของฟอร์มแผนบำรุงรักษา)
    setProps(cell, { View: ic.length > 0, Edit: ic.length > 1, Print: false, Delete: false });
    const bs = cell.findAll(n => n.name === 'Tertiary button');
    ic.forEach((name, i) => { if (bs[i]) setProps(bs[i], { 'Leading icon swap': icon(name) }); });
  } else if (st === 'Lead checkbox') {
    setProps(cell, { Text: v.text, Supporting: !!v.sub, 'Supporting text': v.sub || '' });   // { check, text, sub, disabled } — แถวที่ติ๊กไม่ได้ = Checkbox State=Disabled + บรรทัดรองบอกเหตุผล (5 พ.ย. 2569)
    const cb = find(cell, 'Checkbox'); if (cb) setProps(cb, { Type: v.check ? 'Selected' : 'Unselected', State: v.disabled ? 'Disabled' : 'Default' });
  } else if (v && typeof v === 'object' && v.text != null) {   // { text, sub } = 2 บรรทัด ตามแบบ Overhaul
    setProps(cell, { Text: v.text, Supporting: !!v.sub, 'Supporting text': v.sub || '' });
    if (v.tone && v.sub) toneText(find(cell, 'Supporting text'), v.tone);   // บรรทัดรองสีเตือน/แดง แบบ Vehicle list ของ UI Release#2 (S24)
  }
  else setProps(cell, { Text: v == null ? '' : String(v), Supporting: false });
}
/* บรรทัดรองสีตามสถานะ — Vehicle list ของ UI Release#2 ใช้ Supporting text ผูกตัวแปร Color/text/warning (#DC6803) · Color/text/error (#D92D20) ("ใกล้ครบกำหนดบำรุงรักษา" · "ครบกำหนดบำรุงรักษา")
   ใส่ค่าสีทันที แล้ว bindTones() ผูกตัวแปรของไลบรารีหลังประกอบจอ (หาไม่ได้ก็คงค่าสี) */
const TONE_HEX = { warning: '#DC6803', error: '#D92D20' };
let TONED = [];
const TONE_VARS = {};
function toneText(t, tone) {
  if (!t || t.type !== 'TEXT' || !TONE_HEX[tone]) return;
  try { t.fills = [{ type: 'SOLID', color: rgbOf(TONE_HEX[tone]) }]; TONED.push([t, tone]); } catch (e) { warn('สีบรรทัดรอง', e); }
}
async function libVar(re) {   // ตัวแปรสีของไลบรารีตามชื่อ (แบบ surfaceVar)
  try { const l = (await figma.variables.getLocalVariablesAsync('COLOR')).find(v => re.test(v.name)); if (l) return l; } catch (e) { /* ไม่มี API */ }
  try {
    for (const c of await figma.teamLibrary.getAvailableLibraryVariableCollectionsAsync()) {
      const v = (await figma.teamLibrary.getVariablesInLibraryCollectionAsync(c.key)).find(x => re.test(x.name));
      if (v) return await figma.variables.importVariableByKeyAsync(v.key);
    }
  } catch (e) { /* ไม่มีสิทธิ์ teamlibrary */ }
  return null;
}
async function bindTones() {
  const list = TONED; TONED = [];
  for (const [t, tone] of list) {
    if (!(tone in TONE_VARS)) TONE_VARS[tone] = await libVar(new RegExp('^Color/text/' + tone + '$', 'i'));
    const v = TONE_VARS[tone]; if (!v) continue;
    try { t.fills = [figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: rgbOf(TONE_HEX[tone]) }, 'color', v)]; } catch (e) { /* คงค่าสี */ }
  }
}
/* กว้างคอลัมน์ใน instance: w = คงที่ · 0 = ยืดเต็ม — Figma ยอมให้ override ขนาดลูกใน instance ที่เป็น auto layout */
function sizeCol(c, w) {
  try {
    if (w) { c.layoutSizingHorizontal = 'FIXED'; c.resize(w, c.height); } else c.layoutSizingHorizontal = 'FILL';
    c.children.forEach(x => { x.layoutSizingHorizontal = 'FILL'; });
  } catch (e) { warn('ปรับกว้างคอลัมน์ ' + c.name, e); }
}
/* ตาราง = instance ของ component "Table" (รีวิว 19 ต.ค. 2569: เดิมประกอบเองจาก Table cell/Table header cell ⇒ ไม่มีกรอบตาราง)
   Table ของไลบรารีมี 8 คอลัมน์ × 10 แถว ⇒ ซ่อนส่วนที่เกิน · ปิด Scrollbar · Pagination ตาม o.pagination (จำนวนรายการ) */
const TABLE_MAX = { cols: 8, rows: 10 };   // ขนาด component Table ของไลบรารี
const OVERSIZE = [];
async function tbl(cols, rows, o) {   // cols: [หัว, กว้าง, Style, เรียงได้] · ช่อง: ข้อความ | {pill:[t,สี]} | {menu:1} | {icons:[..]} | {check:bool,text}
  o = o || {};
  if (MOB) {
    const m = mobileCards(cols, rows);
    if (!o.pagination) return m;
    const box = col('Table', [m], 20); add(box, await pagination(o.pagination), 'h'); return box;
  }
  if (cols.length > TABLE_MAX.cols || rows.length > TABLE_MAX.rows) {   // ไลบรารีขยายไม่ได้ (instance เพิ่มคอลัมน์/แถวไม่ได้) ⇒ คงแบบเดิม แล้วรายงาน
    OVERSIZE.push(cols.length + ' คอลัมน์ × ' + rows.length + ' แถว');
    const box = col('Table', [tblComposed(cols, rows)], 20); if (o.pagination) add(box, await pagination(o.pagination), 'h'); return box;
  }
  const t = inst('Table', { 'Alternating fills': 'True' }, { Scrollbar: false, Pagination: !!o.pagination });
  t.name = 'Table';
  const wrap = find(t, 'Content with scrollbar'), content = wrap && wrap.children.find(c => c.name === 'Content');
  try { if (wrap) wrap.layoutSizingHorizontal = 'FILL'; if (content) content.layoutSizingHorizontal = 'FILL'; } catch (e) { warn('ยืดตารางเต็มกว้าง', e); }
  const columns = content ? content.children.filter(c => c.name === 'Column') : [];
  if (cols.length > columns.length) warn('Table', 'มี ' + cols.length + ' คอลัมน์ เกิน ' + columns.length + ' ของไลบรารี');
  columns.forEach((c, ci) => {
    if (ci >= cols.length) { c.visible = false; return; }
    const [head, w, style, sort] = cols[ci];
    const [hc, ...cells] = c.children;
    setProps(hc, { Text: head || ' ', 'Sort icon': !!sort, 'Header text': !!head });
    if (sort) { const si = find(hc, 'Sort icon'); if (si) setProps(si, { Icon: sort }); }
    if (rows.length > cells.length) warn('Table', 'มี ' + rows.length + ' แถว เกิน ' + cells.length + ' ของไลบรารี');
    cells.forEach((cell, ri) => { if (ri >= rows.length) { cell.visible = false; return; } fillCell(cell, rows[ri][ci], style, ri % 2 ? 'True' : 'False'); });
    sizeCol(c, w);
  });
  if (o.pagination) { const pg = find(t, 'Table pagination'); if (pg) await fillPagination(pg, o.pagination); }
  return t;
}
async function listCheck(title, items, ticked) {   // List with checkbox (หัว + รายการ)
  const l = inst('List with checkbox');
  const hd = find(l, 'List header item');
  if (hd) { await text(hd, 'Text', title); const b = find(hd, 'Badge outline'); if (b) setProps(b, { Text: String(items.length) });
    const cb = find(hd, 'Checkbox'); if (cb) setProps(cb, { Type: ticked.length === 0 ? 'Unselected' : ticked.length === items.length ? 'Selected' : 'Indeterminate' }); }
  const rows = l.children.filter(c => c.name === 'List with checkbox item');
  rows.forEach((r, i) => {
    if (i >= items.length) { r.visible = false; return; }
    const on = ticked.indexOf(i) >= 0;
    setProps(r, { State: on ? 'Selected' : 'Default' });
    setProps(r, { Text: items[i][0], 'Supporting text': items[i][1] || '', 'Supporting 2': !!items[i][2], 'Supporting text 2': items[i][2] || '', Avatar: false, Supporting: !!items[i][1] });
  });
  const sc = find(l, 'Vertical scrollbar'); if (sc) sc.visible = false;
  return l;
}
function alertBox(color, title, sub) {
  return inst('Alert', { Color: color }, { Text: title, 'Supporting text': sub || '', Supporting: !!sub, 'Leading icon': true, 'Close icon': false });
}
function pill(t, color) { return inst('Pill outline', { Color: color }, { Text: t }); }

/* ---------- โครงหน้า: Sidebar + Header navigation + Page (ตาม Contract list) ---------- */
async function shell(name, o) {
  if (MOB) {   // mobile: ไม่มี Sidebar · Header navigation Mobile · หน้าเว้นขอบ 16
    const scr = frame(PLUGIN.prefix + ' / ' + name, 'VERTICAL', { fill: WHITE });
    if (PLACE) { scr.x = PLACE.x; scr.y = PLACE.y; }
    scr.counterAxisSizingMode = 'FIXED'; scr.resize(VW(), VH()); scr.primaryAxisSizingMode = 'AUTO'; scr.minHeight = VH(); scr.clipsContent = true;
    add(scr, inst('Header navigation', { Breakpoint: 'Mobile' }), 'h');
    const page = frame('Page', 'VERTICAL', { gap: 24, pad: [16, 16], fill: WHITE });
    add(scr, page, 'h');
    add(page, await pageHead(o), 'h');
    return { scr, page };
  }
  const scr = frame(PLUGIN.prefix + ' / ' + name, 'HORIZONTAL', { fill: WHITE });
  if (PLACE) { scr.x = PLACE.x; scr.y = PLACE.y; }
  scr.primaryAxisSizingMode = 'FIXED'; scr.resize(1440, 1024); scr.counterAxisSizingMode = 'AUTO'; scr.minHeight = 1024; scr.clipsContent = true;
  const sb = inst('Sidebar navigation', { State: 'Collapsed' });
  scr.appendChild(sb); try { sb.layoutSizingVertical = 'FILL'; } catch (e) { /* สูงตามตัวเองก็ได้ */ }
  const navs = sb.findAll(n => n.name === 'Nav button'); if (navs[0]) setProps(navs[0], { State: 'Active' });
  const ctn = frame('Container', 'VERTICAL', { fill: WHITE });
  scr.appendChild(ctn); ctn.layoutGrow = 1;
  add(ctn, inst('Header navigation', { Breakpoint: 'Tablet' }), 'h');   // รีวิว 19 ต.ค. 2569: จอ desktop ใช้ Header navigation แบบ Tablet
  const page = frame('Page', 'VERTICAL', { gap: 32, pad: 32, fill: WHITE });
  add(ctn, page, 'h');
  add(page, await pageHead(o), 'h');
  return { scr, page };
}
/* Page header: crumbs = ลิงก์ระดับกลาง · ปุ่มขวาตาม o.primary (Actions ของ Page header) หรือ o.actions (กรอบแยก — ปุ่มลบสีแดงไม่มีใน Page header) */
async function pageHead(o) {
  const ph = inst('Page header', { Breakpoint: BP() }, { Title: o.title, 'Supporting text': false, Badge: !!o.badge,
    'Back action': !!o.back, 'Copy action': false, 'More actions': false, Actions: !!o.primary });
  const crumbs = [o.root || PLUGIN.menu].concat(o.crumbs || []);   // o.root = เมนูอื่นของระบบ (เช่น ยานพาหนะ ของ Vehicle Management · S24 4 พ.ย. 2569)
  for (const [i, n] of ['Link 1', 'Link 2', 'Link 3'].entries()) {
    const l = find(ph, n); if (!l) continue;
    if (i < crumbs.length - 1) { const lk = find(l, 'Link'); if (lk) await text(l, lk, crumbs[i]); } else l.visible = false;
  }
  const tr = find(ph, 'Truncate link'); if (tr) tr.visible = false;
  const cur = find(ph, 'Current link'); if (cur) await text(cur, 'Link', crumbs[crumbs.length - 1]);
  if (crumbs.length === 1) { /* หน้าแรกของเมนู: ลิงก์ปัจจุบันคือชื่อเมนูเอง */ }
  if (o.badge) { const b = find(ph, 'Badge outline'); if (b) setProps(b, { Color: BADGE_OF[o.badge[1]] || 'Gray', Text: o.badge[0] }); }
  const acts = find(ph, 'Actions');
  if (acts && !o.primary) acts.visible = false;   // ตรงกับ property Actions=false (5 พ.ย. 2569 ตัวตรวจ R56 ดูการมองเห็นของชั้น)
  if (acts && o.primary) for (const b of acts.children) {
    if (b.name !== 'Primary button') { b.visible = false; continue; }
    setProps(b, { Text: o.primary, 'Leading icon': true, 'Trailing icon': false, 'Leading icon swap': icon('add-24-300-round') });
  }
  if (!o.actions) return ph;
  if (MOB) {   // mobile: ปุ่มของหน้าเรียงใต้หัวหน้า แบ่งครึ่ง
    const w = frame('Page header', 'VERTICAL', { gap: 16 });
    add(w, ph, 'h');
    const ab = frame('Actions', 'HORIZONTAL', { gap: 12 });
    o.actions.forEach(a => { const b = btn(a[0], a[1], { icon: a[2] }); ab.appendChild(b); b.layoutGrow = 1; });
    add(w, ab, 'h');
    return w;
  }
  const wrap = row('Page header', [], { gap: 12, hug: true, align: 'MAX' });
  wrap.appendChild(ph); ph.layoutGrow = 1;
  const ab = row('Actions', o.actions.map(a => btn(a[0], a[1], { icon: a[2] })), { gap: 12, hug: true });
  wrap.appendChild(ab);
  return wrap;
}
/* แถวปุ่มท้ายหน้า: 2 ปุ่มขึ้นไป = ปุ่มแรก (ย้อนกลับ/ยกเลิก) ชิดซ้าย ปุ่มสุดท้ายชิดขวา — เจ้าของงานแก้ในแบบจริง 19 ต.ค. 2569 */
const btnRow = (list) => {
  if (MOB) {   // mobile: ปุ่มเต็มแถว แบ่งเท่ากัน (แบบ Bottom sheet footer ของไลบรารี)
    const r = frame('Actions', 'HORIZONTAL', { gap: 16 });
    list.forEach(b => { const n = btn(b[0], b[1], Object.assign({}, b[2] || {}, { size: 'lg' })); r.appendChild(n); n.layoutGrow = 1; });
    return r;
  }
  const r = row('Actions', list.map(b => btn(b[0], b[1], b[2] || {})), { gap: 12, hug: true, keep: true });
  r.primaryAxisAlignItems = list.length > 1 ? 'SPACE_BETWEEN' : 'MAX';   // ปุ่มเดียวก็ชิดขวา
  return r;
};

/* ---------- ชั้นบน ---------- */
function overlay(scr, node, x, y) { scr.appendChild(node); node.layoutPositioning = 'ABSOLUTE'; node.x = x; node.y = y; return node; }
function notify(scr, title, err) {
  const n = inst('Notification', { Type: err ? 'Error' : 'Success', Breakpoint: BP() }, { Text: title, Actions: false });
  const sup = find(n, 'Supporting text'); if (sup) sup.visible = false;
  /* toast ขวาบนเสมอ ไม่อยู่ตรงกลาง (เจ้าของงาน 5 พ.ย. 2569 "toast จะขึ้นที่มุมขวาบน เสมอ ไม่อยู่ตรงกลาง" · รีวิวทีมออกแบบ S2 "แสดง Toast ด้านบนขวา")
     Desktop: variant ของ Notification จัดการ์ดบนขวาในตัว (justify MIN · pt 24 · pr 24) แบบที่ Flow การซ่อมวาง "อนุมัติรายการสำเร็จ" ⇒ วาง instance ชิดขอบบนขวา
     Mobile: variant จัดการ์ดล่างกลาง (justify MAX · align CENTER · pb 16) ⇒ override การจัดวาง auto layout ของ instance เป็นบนขวา ขอบ 16 แล้ววางชิดขอบบนขวา (การ์ดเป็นของไลบรารีเหมือนเดิม) */
  if (MOB) { try { n.primaryAxisAlignItems = 'MIN'; n.counterAxisAlignItems = 'MAX'; n.paddingTop = 16; n.paddingBottom = 0; } catch (e) { warn('toast มือถือขวาบน', e); } }
  overlay(scr, n, VW() - n.width, 0);
}
/* bottom sheet ประกอบจากชิ้นไลบรารี (Bottom sheet ของไลบรารีล็อกเนื้อหาตายตัว) — แบบเดียวกับที่ UI Release#2 ประกอบแผงตัวกรอง */
/* แผงตัวกรองด้านข้าง — ตาม Filter ของ Vehicle list (UI Release#2): Background overlay + Side panel header "ตัวกรอง" + dropdown + Side panel footer
   (ประกอบจากชิ้นไลบรารีแบบ filterPanelCF ของ Overhaul · component-rules §7) · มือถือ = bottom sheet */
async function filterPanel(scr, content, o) {
  o = o || {};
  if (MOB) { await sheet(scr, { title: 'ตัวกรอง', action: 'ล้างตัวกรอง', content, ok: 'ตกลง' }); return; }
  overlay(scr, inst('Background overlay'), 0, 0).resize(1440, Math.max(1024, scr.height));
  const panel = frame('Panel', 'VERTICAL', { gap: 24, fill: WHITE });
  overlay(scr, panel, 960, 0); panel.primaryAxisSizingMode = 'FIXED'; panel.counterAxisSizingMode = 'FIXED'; panel.resize(480, 1024);
  const hd = inst('Side panel header'); add(panel, hd, 'h'); hide(hd, 'Tabs');
  await text(hd, 'Text', 'ตัวกรอง'); await text(hd, 'Supporting text', 'กรองข้อมูลให้แสดงเฉพาะข้อมูลที่ต้องการ');
  const body = frame('Content', 'VERTICAL', { gap: 24, pad: [0, 24] }); add(panel, body, 'both');
  for (const n of content) add(body, n, 'h');
  const ft = inst('Side panel footer'); add(panel, ft, 'h');
  [['Tertiary brand button', 'ล้างตัวกรอง'], ['Secondary button', 'ยกเลิก'], ['Primary button', 'ตกลง']].forEach(([k, t]) => { const b = find(ft, k); if (b) setProps(b, { Text: t, 'Leading icon': false, 'Trailing icon': false }); });
  return panel;
}
async function sheet(scr, o) {
  overlay(scr, inst('Background overlay'), 0, 0).resize(VW(), VH());
  const sh = frame('Sheet', 'VERTICAL', { fill: WHITE });
  sh.topLeftRadius = sh.topRightRadius = 24;
  overlay(scr, sh, 0, 0); sh.counterAxisSizingMode = 'FIXED'; sh.resize(VW(), sh.height);
  const hd = inst('Bottom sheet header'); add(sh, hd, 'h');
  const ta = find(hd, 'Text and action');
  if (o.title && ta) {
    await text(ta, 'Text', o.title);
    const tb = find(ta, 'Tertiary button'); if (tb) tb.visible = false;
    const br = find(ta, 'Tertiary brand button'); if (br) { if (o.action) setProps(br, { Text: o.action, 'Leading icon': false, 'Trailing icon': false }); else br.visible = false; }
  } else { if (ta) ta.visible = false; const dv = find(hd, 'Divider'); if (dv) dv.visible = false; }
  const body = frame('Content', 'VERTICAL', { gap: 16, pad: [0, 16] });
  add(sh, body, 'h');
  for (const n of (o.content || [])) add(body, n, 'h');
  const ft = inst('Bottom sheet footer'); add(sh, ft, 'h');
  const sb = find(ft, 'Secondary button'); if (sb) setProps(sb, { Text: o.cancel || 'ยกเลิก', 'Leading icon': false, 'Trailing icon': false });
  let pb = find(ft, 'Primary button');
  if (pb && o.danger) { try { pb.swapComponent(main('Primary danger button', { State: 'Default', Size: 'lg' })); } catch (e) { warn('ปุ่มลบสีแดงใน bottom sheet', e); } }
  if (pb) setProps(pb, { Text: o.ok || 'ยืนยัน', 'Leading icon': false, 'Trailing icon': false });
  sh.y = VH() - sh.height;
  return { sh, body };
}
/* หัว popup ตั้งผ่าน property ของ Modal header (Title · Supporting · Supporting text) — 3 พ.ย. 2569 เจ้าของงานเจอ popup แก้ไขเบอร์/สถานที่ขึ้นหัวตั้งต้น "แก้ไขข้อมูลผู้ใช้ยานพาหนะ"
   เดิมใช้ text(hd, 'Text') ซึ่งเจอข้อความในปุ่มย้อนกลับ (Tertiary button ที่ซ่อนอยู่) ก่อนหัวเรื่องจริง */
function modalHead(hd, title, sub, extra) {
  if (!hd) return;
  setProps(hd, Object.assign({ Title: title || '', Supporting: !!sub }, sub ? { 'Supporting text': sub } : {}, extra || {}));
}
async function confirm(scr, o) {   // Modal กลาง — danger = Destructive · อื่น = Centered image (ซ่อนรูป) · mobile = bottom sheet
  if (MOB) {
    const mh = inst('Modal header', { Alignment: 'Center' });
    modalHead(mh, o.title, o.sub, { 'Back icon': false, 'Close icon': false, Divider: false });
    const r = await sheet(scr, { content: [mh], danger: o.danger, ok: o.ok, cancel: o.cancel });
    r.body.paddingLeft = r.body.paddingRight = 0;
    return;
  }
  const m = inst('Modal', { Type: o.danger ? 'Destructive centered image with input' : 'Centered image', Size: 'md' });
  overlay(scr, m, 0, 0);
  hide(m, 'Content'); if (o.danger) hide(m, 'Form');
  modalHead(find(m, 'Modal header'), o.title, o.sub);
  const sb = find(m, 'Secondary button'); if (sb) setProps(sb, { Text: o.cancel || 'ยกเลิก', 'Leading icon': false, 'Trailing icon': false });
  const pb = find(m, o.danger ? 'Primary danger button' : 'Primary button'); if (pb) setProps(pb, { Text: o.ok || 'ยืนยัน', 'Leading icon': false, 'Trailing icon': false });
}
async function formModal(scr, o) {   // Modal Type=Form · แถวที่ 2 สลับเป็น Text area ด้วย property "Input 1 swap" ของ Card form row · o.ok / o.cancel = ชื่อปุ่ม (ค่าเริ่ม บันทึก / ยกเลิก · 22 ต.ค. 2569 ใช้กับ "ส่งกลับ" "ปฏิเสธ")
  if (MOB) { await sheet(scr, { title: o.title, content: [].concat(...o.fields.map(f => f.pair || [f])).map(f => f.area ? area(f.label, f.value, { placeholder: f.placeholder, error: f.error }) : field(f.label, f.value, { optional: f.optional })), ok: o.ok || 'บันทึก', cancel: o.cancel, danger: o.danger }); return; }
  const m = inst('Modal', { Type: 'Form', Size: 'md' });
  overlay(scr, m, 0, 0);
  modalHead(find(m, 'Modal header'), o.title, o.sub, { 'Back icon': false, 'Featured icon': false });
  const rows = (find(m, 'Form') || m).children.filter(c => c.name === 'Card form row');
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (i >= o.fields.length) { r.visible = false; continue; }
    /* f.pair = [ช่องซ้าย, ช่องขวา] ใช้ Input 2 ของ Card form row (5 พ.ย. 2569 popup ระบุอะไหล่เพิ่มเติม 6 ช่อง: ชื่อ · ยี่ห้อ / รุ่น · รหัส / จำนวน · หน่วย) */
    if (o.fields[i].pair) {
      setProps(r, { 'Input 2': true });
      const ins = r.children.filter(c => c.type === 'INSTANCE');
      if (ins[1]) ins[1].visible = true;
      for (const [k, pf] of o.fields[i].pair.entries()) { const inp = ins[k]; if (!inp) continue;
        setProps(inp, { State: pf.value ? 'Filled' : 'Default' });
        setProps(inp, { 'Label text': pf.label, Text: pf.value || pf.placeholder || '', Optional: !!pf.optional, Helper: false, 'Info icon': false, 'Show Placeholder': !pf.value });
        syncLabel(inp, pf.label, pf.optional);
        const ct = find(inp, 'Container'), tv = ct && ct.findOne(n => n.type === 'TEXT' && n.visible !== false);
        if (tv && (pf.value || pf.placeholder) && tv.characters !== (pf.value || pf.placeholder)) await text(ct, tv, pf.value || pf.placeholder); }
      continue;
    }
    const f = o.fields[i];
    setProps(r, { 'Input 2': false });
    if (f.area) setProps(r, { 'Input 1 swap': main('Text area', { State: 'Filled', Size: 'md' }).id });
    const inp = r.children.find(c => c.type === 'INSTANCE' && c.visible !== false);
    if (inp) setProps(inp, { State: f.value ? 'Filled' : 'Default' });
    if (inp) setProps(inp, { 'Label text': f.label, Text: f.value || f.placeholder || '', Optional: !!f.optional, Helper: !!f.error, 'Info icon': false, 'Show Placeholder': !f.value });
    if (inp && f.error) setProps(inp, { State: 'Error', 'Helper text': f.error });   // 20 พ.ย. 2569 popup ส่งกลับแก้ไข (S2 S7) เหตุผลบังคับ · error แบบ area()
    if (inp) syncLabel(inp, f.label, f.optional);   // ป้ายที่เห็นคือ Input label ที่ซ้อน (ตาม Overhaul) — เดิมไม่ตั้ง ป้ายเลยค้าง "ผู้ใช้ยานพาหนะ" ของไลบรารี
    const ct = inp && !f.area && find(inp, 'Container'), tv = ct && ct.findOne(n => n.type === 'TEXT' && n.visible !== false);
    if (tv && f.value && tv.characters !== f.value) await text(ct, tv, f.value);   // 3 พ.ย. 2569 ไฟล์จริงช่องขึ้นว่าง — ค่าที่เห็นไม่ตรง property ก็ใส่ที่ข้อความโดยตรง
  }
  /* ปุ่มของ Modal Type=Form อยู่ใน Modal footer > Actions > "Primary and secondary actions" (ไม่ใช่ลูกของ Actions ตรงๆ) — เดิมกรองแค่ parent = Actions ปุ่มหลักเลยค้างคำของไลบรารี
     (ชีตลูกค้า 5 พ.ย. 2569: popup ตีกลับขึ้น "บันทึก" แทน "ตีกลับ" · popup ระบุอะไหล่เพิ่มเติมขึ้น "บันทึก" แทน "เพิ่ม") */
  const ft = m.findAll(n => n.type === 'INSTANCE' && /button/.test(n.name) && n.parent && (n.parent.name === 'Actions' || n.parent.name === 'Primary and secondary actions'));
  ft.forEach(b => {
    if (b.name === 'Primary button' && o.danger) { try { b.swapComponent(main('Primary danger button', { State: 'Default', Size: 'lg' })); b.name = 'Primary danger button'; } catch (e) { warn('ปุ่มหลักสีแดงของ popup ฟอร์ม', e); } }   // 20 พ.ย. 2569 o.danger = ปุ่มหลัก Primary danger (ส่งกลับแก้ไข แบบหน้าอนุมัติปิดงานของ Overhaul)
    if (b.name === 'Primary button' || b.name === 'Primary danger button') setProps(b, { Text: o.ok || 'บันทึก', 'Leading icon': false, 'Trailing icon': false });
    else if (b.name === 'Secondary button') setProps(b, { Text: o.cancel || 'ยกเลิก', 'Leading icon': false, 'Trailing icon': false });
    else b.visible = false;
  });
}
/* 4 พ.ย. 2569 เจ้าของงาน "จังหวะที่เป็น dropdown ต้องชิดกับจุดที่เลือก" — วางรายการตอนสร้างจอ แล้ว stripDividers/polish ทำให้ของเหนือช่องเตี้ยลง ช่องเลื่อนขึ้นแต่รายการค้างที่เดิม
   ⇒ จำวิธีวางไว้ (PINS) แล้ววางซ้ำอีกรอบหลังจอเสร็จ (repin ใน buildGrid) รายการจึงอยู่ใต้ช่อง 4 px / เมนูชิดปุ่ม "…" ตามตำแหน่งสุดท้ายของช่อง */
let PINS = [];
function pin(place) { place(); PINS.push(place); }
function repin() { const p = PINS; PINS = []; for (const f of p) { try { f(); } catch (e) { /* ช่องถูกลบไปแล้ว */ } } }
let MENU_SHEET = false;
/* ช่องของ Dropdown menu: 3 รายการ = 0 1 (เส้นคั่น) 4 แบบเดิม · 4 รายการ = 0 1 2 (เส้นคั่น) 4 — รายการสุดท้าย (ลบ) อยู่ใต้เส้นคั่นเสมอ (12 พ.ย. 2569 เมนูยานพาหนะของฟอร์มแผนเพิ่ม ย้ายไปไตรมาสอื่น) */
const slotsOf = (items) => items.length > 3 ? { 0: items[0], 1: items[1], 2: items[2], 3: 'divider', 4: items[3] } : { 0: items[0], 1: items[1], 3: 'divider', 4: items[2] };
function menuAt(scr, anchor, items) {   // Dropdown menu ใต้ปุ่ม "…" · mobile = ไม่เปิดเมนู เพราะการ์ดมือถือแสดงไอคอนดู แก้ไข ลบ ครบแล้ว (4 พ.ย. 2569) · ตั้ง MENU_SHEET = true ถ้าจะกลับไปใช้ bottom sheet
  if (MOB && !MENU_SHEET) return null;
  if (MOB) {
    overlay(scr, inst('Background overlay'), 0, 0).resize(VW(), VH());
    const sh = frame('Sheet', 'VERTICAL', { fill: WHITE, pad: [0, 0] }); sh.topLeftRadius = sh.topRightRadius = 24;
    overlay(scr, sh, 0, 0); sh.counterAxisSizingMode = 'FIXED'; sh.resize(VW(), sh.height);
    const hd = inst('Bottom sheet header'); add(sh, hd, 'h'); const ta = find(hd, 'Text and action'); if (ta) ta.visible = false; const dv = find(hd, 'Divider'); if (dv) dv.visible = false;
    const m = inst('Dropdown menu'); add(sh, m, 'h'); hide(m, '_Dropdown menu header');
    const list = (find(m, 'Menu items') || m).children; const want = slotsOf(items);
    list.forEach((it, i) => { const w = want[i]; if (!w) { it.visible = false; return; } if (w !== 'divider') setProps(it, { Text: w[0], Shortcut: false, Icon: true, 'Icon swap': icon(w[1]) }); });
    m.strokes = []; sh.y = VH() - sh.height;
    return m;
  }
  const m = inst('Dropdown menu');
  hide(m, '_Dropdown menu header');
  const list = (find(m, 'Menu items') || m).children;
  const want = slotsOf(items);
  list.forEach((it, i) => {
    const w = want[i];
    if (!w) { it.visible = false; return; }
    if (w !== 'divider') setProps(it, { Text: w[0], Shortcut: false, Icon: true, 'Icon swap': icon(w[1]) });
  });
  overlay(scr, m, 0, 0);
  if (anchor) pin(() => { const sb = scr.absoluteBoundingBox, ab = anchor.absoluteBoundingBox; m.x = ab.x - sb.x + ab.width - m.width - 16; m.y = ab.y - sb.y + ab.height - 8; });
  return m;
}
const MENU = [['ดูรายละเอียด', 'quick_reference_all-24-300-round'], ['แก้ไข', 'stylus-24-300-round'], ['ลบ', 'delete-24-300-round']];
function comboAt(scr, anchor, items) {   // Dropdown list ใต้ช่องพิมพ์ค้น
  const l = inst('Dropdown list');
  const rows = l.children.filter(n => n.name === 'Dropdown list item');
  rows.forEach((it, i) => {
    if (i >= items.length) { it.visible = false; return; }
    setProps(it, { State: items[i][2] ? 'Selected' : 'Default' });
    setProps(it, { Text: items[i][0], 'Supporting text': items[i][1] || '', Avatar: false, 'Supporting 2': false, Supporting: !!items[i][1] });   // ไม่ส่งบรรทัดรอง = แถวเดียว (เลือกรถ: ทะเบียนอย่างเดียว · ยกจาก Overhaul R24)
  });
  const sc = find(l, 'Vertical scrollbar'); if (sc) sc.visible = items.length > rows.length;   // รายการเกินแถวของไลบรารี (5) = คง scrollbar ไว้ (5 พ.ย. 2569 เขตของหลายภาค)
  overlay(scr, l, 0, 0);
  if (anchor) pin(() => { const sb = scr.absoluteBoundingBox, ab = anchor.absoluteBoundingBox; l.resize(ab.width, l.height); l.x = ab.x - sb.x; l.y = ab.y - sb.y + ab.height + 4; });
}

/* ---------- แถบค้นหา + แบ่งหน้า (ตาม Table header / Table pagination ของไลบรารี) ---------- */
/* o.title + o.badge = หัวตาราง "ชื่อ" + Badge outline (เช่น "ยานพาหนะ" "5 คัน" ของ Vehicle list ใน UI Release#2) · o.filterCount = Pill บนปุ่มตัวกรอง (ช่องแรกของ Actions มี Pill outline ในตัว)
   o.more = [{ text, disabled }] ปุ่ม Secondary ช่องถัดไป (เช่น "จัดลงไตรมาส" แบบปุ่ม "รายงาน" ของ Export reports - Select vehicles · ช่องนี้ใน Table header ของไฟล์ Component ไม่มี Pill ⇒ จำนวนต่อท้ายข้อความ) — 5 พ.ย. 2569 */
async function tableHeader(o) {
  const th = inst('Table header', { Breakpoint: BP() }, { 'Table title': !!o.title, Badge: o.badge != null, 'Supporting text': false, 'More actions': false, Filters: !!(o.chips && o.chips.length) });
  if (o.title) { setProps(th, { Title: o.title }); const tt = find(th, 'Front Section'); const tx = tt && tt.findOne(n => n.type === 'TEXT'); if (tx) await text(tt, tx, o.title); }
  if (o.badge != null) { const b = find(th, 'Badge outline'); if (b) setProps(b, { Text: String(o.badge) }); }
  const ti = find(th, 'Text input');
  if (ti) setProps(ti, { Label: false, Helper: false, 'Trailing icon': false, Text: o.query || o.placeholder || PLUGIN.searchHint, State: o.query ? 'Filled' : 'Default' });
  const acts = find(th, 'Actions'), more = (o.more || []).slice();
  if (o.addLast && o.add) more.push({ text: o.add, icon: 'add-24-300-round', disabled: !!o.addDisabled });   // 20 พ.ย. 2569 o.addLast = ปุ่มเพิ่มอยู่ท้ายปุ่มรอง (ลำดับแบบเว็บ PlanForm: กำหนดอะไหล่ → ย้าย/จัดเข้าไตรมาส → เพิ่มยานพาหนะ)
  const addFirst = o.addLast ? null : o.add;
  if (acts) { let first = true; for (const b of acts.children) {
    if (b.name === 'Secondary button' && first && o.addLast && !o.withFilter) { first = false; const m = more.shift(); const p = find(b, 'Pill outline'); if (p) p.visible = false;
      if (m) setProps(b, { Text: m.text, 'Leading icon': !!m.icon, 'Trailing icon': false, State: m.disabled ? 'Disabled' : 'Default' }), m.icon && setProps(b, { 'Leading icon swap': icon(m.icon) }); else b.visible = false; }
    else if (b.name === 'Secondary button' && first && addFirst) { first = false; setProps(b, { Text: o.add, 'Leading icon': true, 'Trailing icon': false, 'Leading icon swap': icon('add-24-300-round') }); const p = find(b, 'Pill outline'); if (p) p.visible = false; }   // o.add = ปุ่มเพิ่มแทนตัวกรอง (ฟอร์มแผนแท็บไตรมาส 12 พ.ย. 2569)
    else if (b.name === 'Secondary button' && first && o.noFilter) { first = false; b.visible = false; }
    else if (b.name === 'Secondary button' && first) { first = false; setProps(b, { Text: 'ตัวกรอง', 'Leading icon': true, 'Leading icon swap': icon('filter_list-24-400-round') }); const p = find(b, 'Pill outline'); if (p) { if (o.filterCount) setProps(p, { Text: String(o.filterCount) }); else p.visible = false; } }
    else if (b.name === 'Secondary button' && more.length) { const m = more.shift(); b.visible = true; setProps(b, { Text: m.text, 'Leading icon': !!m.icon, 'Trailing icon': false, State: m.disabled ? 'Disabled' : 'Default' }); if (m.icon) setProps(b, { 'Leading icon swap': icon(m.icon) }); }
    else if (o.primary && b.name === 'Primary button') setProps(b, { Text: o.primary, 'Leading icon': true, 'Trailing icon': false, 'Leading icon swap': icon('add-24-300-round') });
    else if (o.primary && MOB && b.name === 'Secondary button' && !acts.children.some(x => x.name === 'Primary button')) {   // Table header Mobile มีแค่ Secondary 2 ช่อง ⇒ สลับช่องที่ 2 เป็น Primary แบบ Request list ของ 5.10 Vehicle In Use (EV) · UI Release#2
      try { b.swapComponent(main('Primary button', { State: 'Default', Size: 'lg' })); b.name = 'Primary button'; setProps(b, { Text: o.primary, 'Leading icon': true, 'Trailing icon': false, 'Leading icon swap': icon('add-24-300-round') }); } catch (e) { warn('ปุ่มหลักใน Table header มือถือ', e); }
    }
    else b.visible = false; } }   // o.primary = ปุ่มหลักขวาของ "ตัวกรอง" (5 พ.ย. 2569 รีวิวทีมออกแบบ · ตาม Incident list ของ 5.5 Repair & Maintenance Job (Admin) ใน UI Release#2)
  th.findAll(n => n.name === 'Badge outline with remove icon').forEach((c, i) => { if (o.chips && i < o.chips.length) setProps(c, { Text: o.chips[i] }); else c.visible = false; });
  return th;
}
async function pagination(n) { return fillPagination(inst('Table pagination', { Breakpoint: BP() }), n); }
async function fillPagination(pg, n) {   // n = จำนวนแถว · { shown, total } = แถวมากกว่าที่ Table แสดงได้ (10 แถว) แสดงหน้าแรก (4 พ.ย. 2569)
  const shown = typeof n === 'object' ? n.shown : n, total = typeof n === 'object' ? n.total : n;
  const tx = find(pg, 'Text'); if (tx && tx.type === 'TEXT') await text(pg, tx, 'แสดง 1 ถึง ' + shown + ' จาก ' + total + ' รายการ');
  const items = pg.findAll(x => x.name === 'Button groups pagination item');
  const pages = Math.max(1, Math.ceil(total / Math.max(1, shown)));
  items.forEach((it, i) => { if (i === 0 || (i === items.length - 1 && pages === 1)) setProps(it, { State: 'Disabled' }); else if (i === items.length - 1) { /* ไปหน้าถัดไปได้ */ } else if (i >= 1 && i <= pages) setProps(it, { Number: String(i) }); else it.visible = false; });
  return pg;
}
const firstMenuCell = (scr) => scr.findAll(n => n.type === 'INSTANCE' && n.name === 'Table cell' && n.variantProperties && n.variantProperties.Style === 'Action icons')[0];

/* ปิดเส้นคั่นทุกจุดในจอ (เจ้าของงานสั่ง 19 ต.ค. 2569 "disable divider ออกให้หมด") — property Divider → false · layer Divider/Content divider → ซ่อน */
function stripDividers(root) {
  let n = 0;
  const all = [root].concat(root.findAll(() => true));
  for (const node of all) {
    if (node.type === 'INSTANCE') {
      const cp = node.componentProperties || {};
      const key = Object.keys(cp).find(k => k.split('#')[0] === 'Divider');
      if (key && cp[key].type === 'BOOLEAN' && cp[key].value !== false) { try { node.setProperties({ [key]: false }); n++; } catch (e) { warn('ปิด Divider ' + node.name, e); } }
      if (key && cp[key].type === 'VARIANT' && cp[key].value === 'True') { node.visible = false; n++; }
    }
    if ((node.name === 'Divider' || node.name === 'Content divider') && node.visible !== false && node !== root) { node.visible = false; n++; }
  }
  return n;
}

/* แต่งจอตามรีวิว 19 ต.ค. 2569: ปิด Info icon ของ Input label · กล่องแสดงข้อมูล (display) */
async function polish(root) {
  let info = 0, disp = 0;
  for (const l of root.findAll(n => n.type === 'INSTANCE' && n.name === 'Input label')) {
    const cp = l.componentProperties || {}, k = Object.keys(cp).find(x => x.split('#')[0] === 'Info icon');
    if (k && cp[k].value !== false) { setProps(l, { 'Info icon': false }); info++; }
  }
  for (const n of root.findAll(n => n.type === 'INSTANCE' && (n.name === 'Text input' || n.name === 'Input dropdown' || n.name === 'Text area'))) {
    const cp = n.componentProperties || {}, k = Object.keys(cp).find(x => x.split('#')[0] === 'Info icon');
    if (k && cp[k].value !== false) { setProps(n, { 'Info icon': false }); info++; }
  }
  // R5: Section label / Section header ที่ยืมมาจาก component ของ flow อื่น อาจเปิด Info icon / More actions ไว้ — ปิดให้ทุกตัว (20 ต.ค. 2569)
  for (const n of root.findAll(n => n.type === 'INSTANCE' && (n.name === 'Section label' || n.name === 'Section header'))) {
    const cp = n.componentProperties || {};
    const fix = {};
    for (const k of ['Info icon', 'More actions']) { const key = Object.keys(cp).find(x => x.split('#')[0] === k); if (key && cp[key].value !== false) fix[k] = false; }
    if (Object.keys(fix).length) { setProps(n, fix); info++; }
  }
  for (const b of root.findAll(n => n.type === 'FRAME' && n.name === 'Content item' && n.children.some(c => c.name === 'Content item row'))) { await displayBox(b); disp++; }
  return { info, disp };
}

/* รายงานตารางที่เกินขนาด component Table ของไลบรารี (ต้องประกอบเอง — รอเจ้าของงานเคาะ) */
function reportOversize() {
  if (!OVERSIZE.length) return;
  const by = {}; OVERSIZE.forEach(x => { by[x] = (by[x] || 0) + 1; });
  log('· ตารางที่ใหญ่กว่า component Table ของไลบรารี (' + TABLE_MAX.cols + ' คอลัมน์ × ' + TABLE_MAX.rows + ' แถว) คงแบบประกอบเองไว้ ' + OVERSIZE.length + ' ตาราง: ' + Object.keys(by).map(k => k + ' ×' + by[k]).join(' · ') + ' — รอเจ้าของงานเคาะ');
  OVERSIZE.length = 0;
}
function findInstanceAncestor(n) { let p = n.parent; while (p) { if (p.type === 'INSTANCE') return p; p = p.parent; } return null; }

/* ---------- จัดวางจอแบบตาราง flow ของทีมออกแบบ (เจ้าของงานสั่ง 20 ต.ค. 2569: "ต่อไปสร้างให้ทำแบบนี้ จนกว่าจะมีการเปลี่ยนแปลง") ----------
   แถบตัวอักษร (Header › State=Default ดำ) → แถบย่อย (State=Sub Flow เทา) → ป้าย state รายคอลัมน์ (State=Sub Flow 2 ฟ้า)
   → แถว Desktop (1440) → แถว Mobile (402) ใต้คอลัมน์เดียวกัน · ป้ายข้างซ้าย = component "Component 1" ของทีมออกแบบ (Type=Header "Device" · Desktop · Mobile)
   ตัวอย่างต้นแบบ: หน้า Flow การซ่อม ไฟล์ Maintain-D (B นัดหมายวันซ่อม › B1 เข้าซ่อมที่… › B1.1 Default …) · ป้ายทุกตัวชื่อ "<prefix> · …" ปลั๊กอินล้างตอนรันซ้ำ
   Header/State เป็น component จากอีกไลบรารี (หาได้จาก instance ในไฟล์) — เปิดไม่ได้ → วาดแถบธรรมดาสีเดียวกัน (อยู่นอกจอ ไม่กระทบกติกา "ทุกชิ้นในจอเป็น instance") */
/* ระยะในกริดบล็อก — เจ้าของงาน 10 พ.ย. 2569: "ปรับ spacing ของแต่ละหน้าจอและหัวข้อให้เป็น 200 เสมอ"
   gap = แถบหัวข้อ → จอ (และระยะเริ่มคอลัมน์จากคอลัมน์ป้าย Device) · colGap = จอ → จอ · rowGap = แถว desktop → แถว mobile
   ทั้งสามเป็น 200 เท่ากันหมด · groupGap คง 400 ไว้ให้บล็อก scenario ยังแยกจากกันชัด (เดิม gap 80 · rowGap 160) */
const GRID = { side: 300, gap: 200, colW: 1440, colGap: 200, rowGap: 200, groupGap: 400, barH: 120, stateW: 344, mobW: 402, deskH: 1024, mobH: 874 };
const BAR_FILL = { Default: '#101828', 'Sub Flow': '#667085', 'Sub Flow 2': '#9CACCC' };
let HEADER_BROKEN = false;   // แถบ Header ของทีมออกแบบใส่ข้อความไม่ได้ (ฟอนต์หาย) → ใช้แถบธรรมดาตลอดรอบ
const rgbOf = (hex) => ({ r: parseInt(hex.slice(1, 3), 16) / 255, g: parseInt(hex.slice(3, 5), 16) / 255, b: parseInt(hex.slice(5, 7), 16) / 255 });
let LABEL_FONT;
async function labelText(chars, size, hex) {
  if (!LABEL_FONT) LABEL_FONT = (await fallbackFont()) || { family: 'Inter', style: 'Regular' };
  const t = figma.createText(); CREATED.push(t);
  t.fontName = LABEL_FONT; t.fontSize = size; t.characters = chars; t.fills = [{ type: 'SOLID', color: rgbOf(hex) }];
  return t;
}
function fixed(f, w, h) { f.primaryAxisSizingMode = 'FIXED'; f.counterAxisSizingMode = 'FIXED'; f.resize(w, h); return f; }
async function flowBar(prefix, code, title, state, width, desc) {
  let bar = null;
  if (INDEX.has('Header') && !HEADER_BROKEN) {
    bar = inst('Header', { Type: 'Subheader' });
    const st = find(bar, 'State');
    if (st) setProps(st, { State: state });
    // Flow เป็น property ข้อความที่ผูกฟอนต์ของ component (LINE Seed Sans) — ตั้งตัวอักษรตรงๆ ผ่าน text() ที่สลับฟอนต์สำรองให้เมื่อเครื่องไม่มี
    const okCode = st ? await text(st, 'Text', code) : false;
    const det = find(bar, 'Detail'); const ts = det ? det.children.filter(c => c.type === 'TEXT') : [];
    const okTitle = ts[0] ? await text(det, ts[0], title) : false;
    /* บรรทัดที่ 2 = เงื่อนไขของ state (แบบตัวอย่าง "เงื่อนไขการแสดงผล …" ใน Design Annotations · 10 พ.ย. 2569) — ไม่มีก็ซ่อน */
    if (ts[1]) { if (desc && await text(det, ts[1], desc)) { try { ts[1].layoutSizingHorizontal = 'FILL'; ts[1].textAutoResize = 'HEIGHT'; } catch (e) { /* ปล่อยกว้างตาม component */ } } else ts[1].visible = false; }
    if (!(okCode && okTitle)) {   // ใส่ข้อความไม่ได้ (ฟอนต์/โครง) → ป้ายจะไม่ตรง scenario ⇒ ถอยไปแถบธรรมดาทั้งชุด
      try { bar.remove(); } catch (e) { /* ลบไม่ได้ ปล่อย */ }
      bar = null; HEADER_BROKEN = true;
      log('⚠ แถบ Header ของทีมออกแบบใส่ข้อความไม่ได้ (ฟอนต์ของ component ไม่มีในเครื่อง) — ใช้แถบธรรมดาสีเดียวกันแทนทั้งชุด');
    } else {
      try { bar.resize(width, bar.height); } catch (e) { warn('ปรับกว้างแถบ ' + code, e); }
      /* ชื่อยาวไม่ล้นไปทับคอลัมน์ข้าง (เจ้าของงาน 10 พ.ย. 2569 ส่งภาพ V.4.1 ทับ V.4.2 "ปรับกล่องให้เหมาะสมกับคำ"):
         ข้อความกว้างเต็ม Detail แล้วขึ้นบรรทัดใหม่ · แถบสูงตามข้อความ (กว้างคงเท่าจอ) · กล่องรหัสยืดสูงตาม */
      try { ts[0].layoutSizingHorizontal = 'FILL'; ts[0].textAutoResize = 'HEIGHT'; bar.counterAxisSizingMode = 'AUTO'; if (st) st.layoutSizingVertical = 'FILL'; } catch (e) { warn('ตัดบรรทัดแถบ ' + code, e); }
    }
  }
  if (!bar) {   // แถบธรรมดา: กว้างคงที่ สูงตามข้อความ (อย่างน้อย GRID.barH) · ชื่อยาวขึ้นบรรทัดใหม่ไม่ล้นคอลัมน์ (10 พ.ย. 2569)
    bar = fixed(frame('Header', 'HORIZONTAL'), width, GRID.barH);
    bar.counterAxisSizingMode = 'AUTO'; bar.minHeight = GRID.barH;
    const st = fixed(frame('State', 'HORIZONTAL', { fill: rgbOf(BAR_FILL[state] || BAR_FILL.Default), pad: [0, 40] }), GRID.stateW, GRID.barH);
    st.primaryAxisAlignItems = 'CENTER'; st.counterAxisAlignItems = 'CENTER'; st.appendChild(await labelText(code, 64, '#FFFFFF')); bar.appendChild(st); st.layoutSizingVertical = 'FILL';
    const det = frame('Detail', 'HORIZONTAL', { fill: WHITE, pad: [24, 40] }); det.counterAxisAlignItems = 'CENTER'; bar.appendChild(det); det.layoutGrow = 1;
    const tt = await labelText(title + (desc ? ' — ' + desc : ''), 48, '#101828'); det.appendChild(tt); tt.layoutSizingHorizontal = 'FILL'; tt.textAutoResize = 'HEIGHT';
  }
  bar.name = prefix + ' · ' + code + ' ' + title + (desc ? ' — ' + desc : '');
  return bar;
}
/* สีป้าย state ตามหน้าจริงของ UI Release#2 (10 พ.ย. 2569): ปกติ Sub Flow (เทา) · ผลสำเร็จ (A - S1 …) Success (เขียว) · ผิดพลาด (A3.1 - F …) Failed (แดง)
   ของเรา: ชื่อจอมี "สำเร็จ" = Success · "Validation" หรือ "ไม่สำเร็จ" = Failed · ที่เหลือ Sub Flow */
const stateTone = (label) => /ไม่สำเร็จ|Validation/.test(label) ? 'Failed' : /สำเร็จ/.test(label) ? 'Success' : 'Sub Flow';
/* หัวหน้า (10 พ.ย. 2569 เจ้าของงาน "ใช้ design จาก component กลาง" — หน้า Design Annotations ของ UI Release#2 · ไฟล์ Backup):
   Header Type=Header = ชื่อใหญ่ + บรรทัดอธิบาย + Header / Status · หน้าจริงของไฟล์ (5.1–5.17) ใช้ "1 ตัวต่อหน้า" เป็นชื่อขอบเขตงาน สถานะ Ready for Review / Work In Progress
   บรรทัดอธิบายซ่อน · บล็อกตัวอักษรไม่ใช้ตัวนี้ (ใช้ Subheader State=Default) · ใช้กับหัวหน้าของชุดจอ และแถบ Journey
   component ไม่มี variant Type=Header (ชุดเก่าในไฟล์) หรือใส่ข้อความไม่ได้ → แถบ Subheader แบบเดิม */
async function blockHeader(prefix, code, title, width, desc, status) {
  const set = INDEX.get('Header');
  const top = !HEADER_BROKEN && set && set.type === 'COMPONENT_SET' && set.children.some(c => c.variantProperties && c.variantProperties.Type === 'Header');
  if (!top) return flowBar(prefix, code, title, 'Default', width);
  const bar = inst('Header', { Type: 'Header' });
  const ts = bar.children.filter(c => c.type === 'TEXT');
  if (!(ts[0] && await text(bar, ts[0], code === 'Page' ? title : code + ' · ' + title))) {
    try { bar.remove(); } catch (e) { /* ลบไม่ได้ ปล่อย */ }
    log('⚠ แถบหัวบล็อก (Header Type=Header) ใส่ข้อความไม่ได้ — ใช้แถบ Subheader แทน');
    return flowBar(prefix, code, title, 'Default', width);
  }
  if (ts[1]) { if (desc && await text(bar, ts[1], desc)) { try { ts[1].textAutoResize = 'HEIGHT'; } catch (e) { /* ปล่อย */ } } else ts[1].visible = false; }
  const hs = find(bar, 'Header / Status');   // ค่าที่หน้าจริงใช้: Work In Progress (ค่าตั้งต้นของ component) · Ready for Review
  if (hs && !status) hs.visible = false;   // ไม่ส่งสถานะ = ซ่อนป้าย (เจ้าของงาน 10 พ.ย. 2569 "แถบ Journey เอาป้าย Work In Progress ออกด้วย")
  else if (hs && Object.keys(hs.componentProperties || {}).some(k => k.split('#')[0] === 'Property 1')) setProps(hs, { 'Property 1': status });
  else if (hs && status !== 'Work In Progress') warn('Header / Status', 'เปลี่ยนเป็น ' + status + ' ไม่ได้ (component ไม่เปิด property)');
  try { bar.resize(width, bar.height); } catch (e) { warn('ปรับกว้างแถบหัวบล็อก ' + code, e); }
  bar.name = prefix + ' · ' + code + ' ' + title;
  return bar;
}
/* ป้ายข้างจอ (Device · Desktop · Mobile) — เจ้าของงานสั่ง 20 ต.ค. 2569: อ่านจาก component set "Device Type" ของทีมออกแบบ (property Type · กว้าง 300 · พื้น #667085)
   ชื่อ variant จับแบบไม่สนตัวพิมพ์ตาม DEVICE_ALIAS · ไม่พบ set หรือไม่มี variant นั้น → ถอยไป "Component 1" (ชุดเก่า) → กรอบธรรมดา
   (ยกจาก overhaul2-plugin 22 ต.ค. 2569 — ปลั๊กอินบำรุงรักษาใช้ป้ายชุดเดียวกับ Overhaul) */
const DEVICE_ALIAS = { Header: ['device', 'header', 'label'], Desktop: ['desktop'], Mobile: ['mobile'], Tablet: ['tablet'] };
function deviceVariant(kind) {   // → { key, value } ของ variant ใน Device Type ที่ตรง kind · null = ไม่มี
  const set = INDEX.get('Device Type'); if (!set || set.type !== 'COMPONENT_SET') return null;
  const want = DEVICE_ALIAS[kind] || [String(kind).toLowerCase()];
  for (const c of set.children) {
    if (c.type !== 'COMPONENT') continue;
    const vp = c.variantProperties || {};
    for (const k of Object.keys(vp)) if (want.indexOf(String(vp[k]).trim().toLowerCase()) >= 0) return { key: k, value: vp[k] };
  }
  return null;
}
function deviceSetInfo() {   // ข้อความรายงานในหน้าต่างปลั๊กอิน (ปุ่มเช็ค + ตอนสร้าง)
  const set = INDEX.get('Device Type');
  if (!set) return 'ป้ายข้างจอ: ไม่พบ component "Device Type" ในไฟล์ — ' + (INDEX.has('Component 1') ? 'ใช้ "Component 1" (ชุดเก่า) แทน' : 'วาดป้ายธรรมดาแทน');
  const vals = set.type === 'COMPONENT_SET' ? set.children.filter(c => c.type === 'COMPONENT').map(c => Object.keys(c.variantProperties || {}).map(k => k + '=' + c.variantProperties[k]).join(',')).join(' · ') : '(component เดี่ยว ไม่มี variant)';
  const miss = ['Header', 'Desktop', 'Mobile'].filter(k => !deviceVariant(k));
  return 'ป้ายข้างจอ: component "Device Type" [' + vals + ']' + (miss.length ? ' ⚠ ไม่มี variant สำหรับ ' + miss.join(', ') + ' — ป้ายนั้นถอยไป Component 1/กรอบธรรมดา' : ' ✓ ใช้ Device/Desktop/Mobile ครบ');
}
async function deviceLabel(prefix, type, height) {
  let n; const dv = deviceVariant(type);
  if (dv) { n = inst('Device Type', { [dv.key]: dv.value }); try { n.resize(GRID.side, height); } catch (e) { warn('ปรับสูงป้าย ' + type, e); } }
  else if (INDEX.has('Component 1')) { n = inst('Component 1', { Type: type }); try { n.resize(GRID.side, height); } catch (e) { warn('ปรับสูงป้าย ' + type, e); } }
  else { n = fixed(frame('Device', 'VERTICAL', { fill: rgbOf('#667085') }), GRID.side, height); n.primaryAxisAlignItems = 'CENTER'; n.counterAxisAlignItems = 'CENTER'; n.appendChild(await labelText(type === 'Header' ? 'Device' : type, 48, '#FFFFFF')); }
  n.name = prefix + ' · ' + (type === 'Header' ? 'Device' : type);
  return n;
}
/* ตัวเลือกอุปกรณ์จากหน้าต่างปลั๊กอิน: 'desktop' → [false] · 'mobile' → [true] · อื่น ('both') → [false, true] (แถว mobile ใต้ desktop) */
const devOf = (o) => (o && o.devices === 'mobile') ? [true] : (o && o.devices === 'desktop') ? [false] : [false, true];

/* หน้าปลายทาง = หน้าใหม่ทุกครั้ง ไม่แตะชุดเดิม (เจ้าของงานสั่ง 20 ต.ค. 2569 "สร้างใหม่เลย ไม่รบกวนของเดิม"):
   ใช้หน้า <base>-N ที่ยังว่าง (ไม่มีเฟรม/ป้ายของปลั๊กอิน) · ไม่มีก็สร้าง <base>-(N+1) · สร้างหน้าไม่ได้ (แพลนจำกัด) → หน้าปัจจุบัน วางต่อใต้ของเดิม ไม่ลบอะไร */
async function targetPage(base, prefix) {
  const lower = (p) => p.name.trim().toLowerCase();
  const re = new RegExp('^' + base + '-(\\d+)$');
  const pages = figma.root.children.filter(p => re.test(lower(p)));
  const mine = (n) => n.name.indexOf(prefix + ' / ') === 0 || n.name.indexOf(prefix + ' · ') === 0;
  const empty = pages.find(p => !p.children.some(mine));
  if (empty) return { page: empty, fresh: true };
  const next = pages.reduce((m, p) => Math.max(m, +lower(p).match(re)[1]), 0) + 1;
  try { const p = figma.createPage(); p.name = base + '-' + next; return { page: p, fresh: true }; }
  catch (e) { return { page: figma.currentPage, fresh: false }; }
}
/* หน้าปลายทางตามชื่อ (เจ้าของงานสั่ง 22 ต.ค. 2569 "จะเอาลงในเพจ Maintainance ด้วยกันเลย"): หาหน้าที่ชื่อตรง (ไม่สนตัวพิมพ์ · มีอีโมจิ/ช่องว่างนำหน้าได้ · ไม่นับ <ชื่อ>-N)
   ไม่มี → สร้างหน้าชื่อนั้น · สร้างไม่ได้ → หน้าปัจจุบัน · ทุกกรณีวางต่อใต้ของเดิม ไม่ลบ/ไม่ย้ายของที่มีอยู่ */
async function namedPage(names) {
  const want = names.map(n => n.toLowerCase());
  const norm = (p) => p.name.trim().toLowerCase().replace(/^[^a-z0-9ก-๙]+/, '').replace(/[^a-z0-9ก-๙]+$/, '');
  const hit = figma.root.children.find(p => want.indexOf(norm(p)) >= 0);
  if (hit) return { page: hit, fresh: false, found: true };
  try { const p = figma.createPage(); p.name = names[0]; return { page: p, fresh: true, found: false }; }
  catch (e) { return { page: figma.currentPage, fresh: false, found: false, fallback: true }; }
}
/* พื้นที่วางงานของ Figma มีขอบราว ±65,500 เกินแล้วเลื่อนและซูมไปไม่ถึง (2 พ.ย. 2569 จอ S1 ไปอยู่ y=231434 แล้วเจ้าของงานมองไม่เห็น)
   เจ้าของงาน "อยากเพิ่มใน page Maintainance เดิม แทน 2" ⇒ ใต้ของเดิมไม่พอ ให้วางเหนือของเดิมบนหน้าเดียวกัน · เหนือของเดิมก็เต็มแล้วจึงต่อหน้า <ชื่อ>-2 <ชื่อ>-3 …
   ของเดิมไม่ถูกแตะ · ปลั๊กอิน dynamic-page ต้อง loadAsync ก่อนอ่านหน้าที่ยังไม่เปิด */
const CANVAS_MAX = 60000;
const pageBottom = (page) => page.children.reduce((y, n) => n.absoluteBoundingBox ? Math.max(y, n.absoluteBoundingBox.y + n.absoluteBoundingBox.height) : y, 0);
const pageTop = (page) => page.children.reduce((y, n) => n.absoluteBoundingBox ? Math.min(y, n.absoluteBoundingBox.y) : y, CANVAS_MAX);
function spotOn(page, need, gap, skip) {   // { y } = วางจาก y ลงล่าง · limit = ขอบบนของของที่อยู่ถัดลงไป (ห้ามล้น) · null = หน้านี้ไม่มีที่
  /* เจ้าของงาน 2 พ.ย. 2569 "อยากให้การเขียน เป็นเขียนต่อด้านล่าง" ⇒ ใต้ของเดิมไม่พอ ให้หาช่องว่างแรกจากขอบบน (-CANVAS_MAX) ลงมา
     ชุดแรกอยู่ขอบบน ชุดถัดไปต่อใต้ชุดก่อน เรียงลงมาตามลำดับ export · skip = ชิ้นที่ไม่นับ (ชิ้นที่กำลังวาง/ย้าย) */
  const kids = page.children.filter(n => n.absoluteBoundingBox && !(skip && skip.has(n)));
  if (!kids.length) return { y: 0 };
  const top = (n) => n.absoluteBoundingBox.y, bot = (n) => top(n) + n.absoluteBoundingBox.height;
  const b = kids.reduce((m, n) => Math.max(m, bot(n)), -Infinity);
  if (b + gap + need <= CANVAS_MAX) return { y: b + gap };
  let y = -CANVAS_MAX;
  for (let k = 0; k <= kids.length; k++) {
    const hit = kids.filter(n => top(n) < y + need + gap && bot(n) + gap > y);
    if (!hit.length) { const next = kids.filter(n => top(n) >= y).reduce((m, n) => Math.min(m, top(n)), CANVAS_MAX + gap); return { y, limit: next - gap }; }
    y = hit.reduce((m, n) => Math.max(m, bot(n)), -Infinity) + gap;
    if (y + need > CANVAS_MAX) return null;
  }
  return null;
}
async function roomyPage(names, need, gap) {
  gap = gap || 400;
  const tp = await namedPage(names);
  const on = async (p) => { if (p.loadAsync) await p.loadAsync(); return spotOn(p, need, gap); };
  const here = await on(tp.page);
  if (here) return Object.assign(tp, here);
  const lower = (p) => p.name.trim().toLowerCase(), re = new RegExp('^' + names[0].toLowerCase() + '-(\\d+)$');
  const pages = figma.root.children.filter(p => re.test(lower(p)));
  for (const p of pages) { const s = await on(p); if (s) return Object.assign({ page: p, fresh: false, found: true, next: true }, s); }
  const next = pages.reduce((m, p) => Math.max(m, +lower(p).match(re)[1]), 1) + 1;
  try { const p = figma.createPage(); p.name = names[0] + '-' + next; return { page: p, fresh: true, found: true, next: true, y: 0 }; }
  catch (e) { return Object.assign(tp, { full: true, y: pageBottom(tp.page) + gap }); }
}
function liftAbove(page, before, limit) {   // วางในช่องว่างด้านบน: สูงจริงเกินที่เผื่อไว้จนทับของที่อยู่ถัดลงไป ⇒ ขยับทั้งชุดขึ้นเท่าที่ล้น
  const fresh = page.children.filter(n => !before.has(n));
  const dy = Math.min(0, limit - fresh.reduce((y, n) => Math.max(y, n.y + n.height), -Infinity));
  if (dy) fresh.forEach(n => { n.y += dy; });
}
/* 4 พ.ย. 2569 เจ้าของงาน "เมื่อวาน export ไปที่ Maintainance2 … อยากให้ export ไปที่ Maintainance แทน"
   ประเมินก่อนสร้าง (BLOCK_H × จำนวนบล็อก) เกินขอบเสมอเมื่อสร้างทั้งชุด ทั้งที่ชุดจริงสูงราว 77,000 ⇒ สร้างบนหน้าเดิมก่อน วัดขนาดจริงแล้วค่อยย้ายลงช่อง
   ลำดับ: ใต้ของเดิม → ช่องว่างจากขอบบนลงมา (spotOn) → คอลัมน์ใหม่ทางขวาของของเดิม (บนเสมอของเดิม) · null = หน้านี้ไม่มีที่ทั้งแนวตั้งและแนวนอน */
function fitOn(page, nodes, gap) {
  gap = gap || 400;
  const moving = new Set(nodes);
  const top = Math.min(...nodes.map(n => n.y)), h = Math.max(...nodes.map(n => n.y + n.height)) - top;
  const left = Math.min(...nodes.map(n => n.x)), w = Math.max(...nodes.map(n => n.x + n.width)) - left;
  const s = spotOn(page, h, gap, moving);
  if (s) { const y = s.y + h > CANVAS_MAX ? Math.max(-CANVAS_MAX, CANVAS_MAX - h) : s.y; return { dx: 0, dy: y - top, y, side: false }; }   // หน้าว่าง spotOn ให้ y 0 ⇒ ชุดสูงต้องยกขึ้นให้อยู่ในขอบ
  const old = page.children.filter(n => !moving.has(n) && n.absoluteBoundingBox);
  const right = old.reduce((m, n) => Math.max(m, n.absoluteBoundingBox.x + n.absoluteBoundingBox.width), -Infinity) + gap * 5;
  const y = Math.max(-CANVAS_MAX, Math.min(pageTop({ children: old }), CANVAS_MAX - h));
  if (right + w > CANVAS_MAX || h > 2 * CANVAS_MAX) return null;
  return { dx: right - left, dy: y - top, x: right, y, side: true };
}
function shiftAll(nodes, f) { for (const n of nodes) { n.x += f.dx; n.y += f.dy; } }
/* ---------- ผัง userflow ข้างจอ (เจ้าของงานสั่ง 22 ต.ค. 2569: "userflow กับ wireframe เรียงต่อกัน … อยู่ข้างๆกัน ตอนที่ export") ----------
   ข้อมูลผังฝังตอน build (const USERFLOW · plugin-lib/userflow-layout.js อ่านไฟล์ userflow .md) — ปลั๊กอินแค่วาดตามตำแหน่ง
   1 บล็อก scenario = ผังซ้ายสุด (อ่านบน → ล่าง) + ป้าย Device + คอลัมน์จอ A.1 A.2 … · กล่องในผังที่มีจอติดป้ายรหัสจอ (A.2 · A.3)
   รูปทรง/สีชุดเดียวกับบอร์ด FigJam: วงกลมขาว start/End · วงกลมฟ้า Action · สี่เหลี่ยมเขียว Display · ข้าวหลามตัดม่วง Decision · sticky เหลือง = คำถามที่ยังค้าง
   ผังเป็นของวาดประกอบ (shape + vector) อยู่นอกเฟรมจอ เหมือนป้าย Header — ไม่กระทบกติกา "ทุกชิ้นในจอเป็น instance" · Figma design ไม่มี connector ⇒ ลากกล่องแล้วเส้นไม่ตาม */
const FLOW_GAP = 200;          // ช่องระหว่างผังกับป้าย Device
const STICKY_FILL = '#FFE299', BADGE_FILL = '#9CACCC', FLOW_LINE = '#EAECF0';
const scenNo = (tag) => { const m = String(tag || '').match(/^S(\d+)$/); return m ? +m[1] : null; };
function flowNode(kind) {
  let n;
  if (kind === 'decision') { n = figma.createPolygon(); n.pointCount = 4; }
  else if (kind === 'display') { n = figma.createRectangle(); n.cornerRadius = 8; }
  else n = figma.createEllipse();
  CREATED.push(n);
  return n;
}
async function flowText(chars, size, hex, w, h) {
  const t = await labelText(chars, size, hex);
  t.textAlignHorizontal = 'CENTER'; t.textAlignVertical = 'CENTER';
  if (w) { t.textAutoResize = 'NONE'; t.resize(w, h); }
  return t;
}
async function arrow(pts, hex, weight) {   // เส้นหักมุมตามจุด + หัวลูกศรที่ปลาย · พิกัดเทียบมุมซ้ายบนของเส้นเอง แล้วค่อยวาง x/y
  const minX = Math.min(...pts.map(p => p[0])), minY = Math.min(...pts.map(p => p[1]));
  const v = figma.createVector(); CREATED.push(v);
  const net = {
    vertices: pts.map(([x, y], i) => Object.assign({ x: x - minX, y: y - minY }, i === pts.length - 1 ? { strokeCap: 'ARROW_LINES' } : {})),
    segments: pts.slice(1).map((_, i) => ({ start: i, end: i + 1 }))
  };
  if (typeof v.setVectorNetworkAsync === 'function') await v.setVectorNetworkAsync(net); else v.vectorNetwork = net;
  v.strokes = [{ type: 'SOLID', color: rgbOf(hex) }]; v.strokeWeight = weight || 3; v.strokeJoin = 'ROUND';
  v.fills = [];
  return v;
}
/* codes: { nodeId: ['A.2', …] } · loose: ['A.5 ยืนยันการออก', …] = จอที่ยังไม่มีกล่องในผัง */
async function userflowFrame(prefix, code, n, codes, loose, o) {   // o.sc = ผังที่ใช้แทน (แนวนอนของ journey) · o.title = หัวผัง
  o = o || {};
  const sc = o.sc || (USERFLOW && USERFLOW.scenarios && USERFLOW.scenarios[n]);
  if (!sc) return null;
  const f = figma.createFrame(); CREATED.push(f);
  f.name = prefix + ' · ' + code + ' userflow S' + n;
  f.fills = [{ type: 'SOLID', color: WHITE }]; f.strokes = [{ type: 'SOLID', color: rgbOf(FLOW_LINE) }]; f.strokeWeight = 2; f.cornerRadius = 16;
  f.clipsContent = false;
  f.resize(sc.w, sc.h);
  const put = (node, x, y) => { f.appendChild(node); node.x = x; node.y = y; return node; };
  put(await labelText(o.title || ('userflow · S' + n + ' ' + sc.title), 32, '#101828'), 40, 36);
  put(await labelText(sc.horizontal ? 'อ่านซ้าย → ขวา · ทางแยก N ลงล่าง · เส้นที่วนใต้ผัง = ย้อนกลับ · ป้ายเทา = รหัสจอบนหน้านี้'
    : 'อ่านบน → ล่าง · ทางแยก N ไปขวา · เส้นที่วนข้างผัง = ย้อนกลับ · ป้ายเทา = รหัสจอทางขวา', 16, '#475467'), 40, 84);
  const pos = {}, slots = [];
  for (const e of sc.edges) {   // เส้นก่อน กล่องทับเส้น
    const from = sc.nodes.find(x => x.id === e.from);
    const hex = '#' + [from.stroke.r, from.stroke.g, from.stroke.b].map(c => Math.round(c * 255).toString(16).padStart(2, '0')).join('');
    const v = await arrow(e.pts, hex, 3);
    put(v, Math.min(...e.pts.map(p => p[0])), Math.min(...e.pts.map(p => p[1])));   // ตั้ง x/y หลังย้ายเข้ากรอบ (พิกัดในกรอบผัง)
    v.name = 'เส้น ' + e.from + ' → ' + e.to + (e.back ? ' (ย้อนกลับ)' : '');
    if (e.label) {
      const [a, b] = [e.pts[0], e.pts[1]], down = a[0] === b[0];
      const t = put(await labelText(e.label, 18, '#101828'), a[0] + (down ? 10 : 12), a[1] + (down ? 4 : -28)); t.name = 'ป้าย ' + e.label;
    }
  }
  for (const nd of sc.nodes) {
    const s = flowNode(nd.kind); f.appendChild(s);
    s.resize(nd.w, nd.h); s.x = nd.x; s.y = nd.y;
    s.fills = [{ type: 'SOLID', color: nd.fill }]; s.strokes = [{ type: 'SOLID', color: nd.stroke }]; s.strokeWeight = 4;
    s.name = nd.id + ' / ' + (nd.label.split('\n')[0] || nd.kind);
    if (nd.thumb) {   // กล่องหน้าจอ = ช่องภาพย่อจอจริงด้านบน + ชื่อหน้าใต้ภาพ (เจ้าของงานเลือก 22 ต.ค. 2569 "ภาพย่อจอในผัง")
      const th = figma.createRectangle(); CREATED.push(th); f.appendChild(th);
      th.resize(nd.thumb.w, nd.thumb.h); th.x = nd.x + nd.thumb.x; th.y = nd.y + nd.thumb.y; th.cornerRadius = 4;
      th.fills = [{ type: 'SOLID', color: WHITE }]; th.strokes = [{ type: 'SOLID', color: rgbOf('#D0D5DD') }]; th.strokeWeight = 1;
      th.name = 'ภาพย่อ ' + nd.id;
      slots.push({ id: nd.id, rect: th });
      if (!codes[nd.id]) { const ph = put(await flowText('ยังไม่มีจอในบล็อกนี้', 14, '#667085', nd.thumb.w, nd.thumb.h), th.x, th.y); ph.name = nd.id + ' ยังไม่มีจอ'; }
      const top = nd.thumb.y + nd.thumb.h + 4, ih = nd.h - top - 6, iw = nd.w - 16;
      const t = put(await flowText(nd.label.replace(/\n/g, ' '), 15, '#101828', iw, ih), nd.x + 8, nd.y + top);
      t.name = nd.id + ' ข้อความ';
    } else {
      const iw = nd.kind === 'decision' ? nd.w * 0.62 : nd.w * 0.86, ih = nd.kind === 'decision' ? nd.h * 0.62 : nd.h * 0.8;
      const t = put(await flowText(nd.label, nd.kind === 'end' ? 16 : 15, '#101828', iw, ih), nd.x + (nd.w - iw) / 2, nd.y + (nd.h - ih) / 2);
      t.name = nd.id + ' ข้อความ';
    }
    pos[nd.id] = nd;
  }
  for (const id of Object.keys(codes)) {   // ป้ายรหัสจอ มุมขวาบนของกล่อง
    const nd = pos[id]; if (!nd) { warn('ผัง S' + n, new Error('จอผูกกับกล่อง ' + id + ' ที่ไม่มีในผัง userflow')); continue; }
    const b = frame('ป้ายจอ ' + codes[id].join(' '), 'HORIZONTAL', { fill: rgbOf(BADGE_FILL), pad: [4, 10] }); b.cornerRadius = 6;
    b.primaryAxisSizingMode = 'AUTO'; b.counterAxisSizingMode = 'AUTO';
    b.appendChild(await labelText(codes[id].join(' · '), 16, '#101828'));
    put(b, nd.x + nd.w - 24, nd.y - 16);
  }
  let low = 0;   // sticky: ซ้อนลงถ้าชนกัน
  for (const st of sc.stickies) {
    const box = frame('คำถาม ' + st.node, 'VERTICAL', { fill: rgbOf(STICKY_FILL), pad: [16, 16] }); box.cornerRadius = 4;
    box.counterAxisSizingMode = 'FIXED'; box.primaryAxisSizingMode = 'AUTO'; box.resize(st.w, 100);
    const t = await labelText(st.text, 15, '#101828'); box.appendChild(t); t.layoutSizingHorizontal = 'FILL'; t.textAutoResize = 'HEIGHT';
    const y = Math.max(st.y, low);
    put(box, st.x, y); low = y + box.height + sc.gap;
  }
  let h = Math.max(sc.h, low + 40);
  if (loose && loose.length) {   // จอที่ผังยังไม่มีกล่องรองรับ — แจ้งให้เติม userflow (ไม่เดาเติมเอง)
    const t = put(await labelText('จอที่ยังไม่มีกล่องในผัง userflow: ' + loose.join(' · '), 16, '#B42318'), 40, h); t.name = 'จอที่ยังไม่มีกล่องในผัง';
    t.textAutoResize = 'HEIGHT'; t.resize(sc.w - 80, t.height || 24); h += (t.height || 24) + 40;
  }
  f.resize(sc.w, h);
  return { frame: f, slots };
}
/* ภาพประกอบ Empty state ที่ UI Release#2 เปลี่ยนจากภาพตั้งต้น (5 พ.ย. 2569 เจ้าของงาน "empty s1 ของรถ ใช้ ui นี้") —
   ใส่ IMAGE fill ทับสี่เหลี่ยมใน Graphic ของ instance แบบเดียวกับ Contract vehicle list - Empty (1-54) · ภาพฝังตอน build (build.json "images") */
async function emptyGraphic(es, key) {
  const png = typeof IMAGES !== 'undefined' && IMAGES && IMAGES[key];
  const g = find(es, 'Graphic'), r = g && g.findOne && g.findOne(n => n.type === 'RECTANGLE');
  if (!png || !r) { warn('ภาพ Empty state ' + key, new Error(png ? 'ไม่เจอสี่เหลี่ยมใน Graphic' : 'ไม่มีภาพใน build.json images')); return es; }
  r.fills = [{ type: 'IMAGE', imageHash: figma.createImage(figma.base64Decode(png)).hash, scaleMode: 'FILL' }];
  return es;
}
/* ภาพย่อจอจริง: export จอเป็น PNG แล้วใส่เป็นภาพในช่อง · จอสูงกว่าช่อง = ตัดเอาส่วนบนเต็มความกว้าง (เห็นหัวหน้า + ส่วนต้นของเนื้อหา) · ภาพเป็นภาพนิ่ง แก้จอแล้วต้องสร้างใหม่ */
async function fillThumb(rect, scr) {
  try {
    const scale = Math.max(0.05, Math.min(1, (rect.width / scr.width) * 2));
    const bytes = await scr.exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: scale } });
    const img = figma.createImage(bytes);
    const vis = (rect.height / rect.width) / (scr.height / scr.width);   // สัดส่วนความสูงของจอที่ช่องแสดงได้เมื่อเต็มความกว้าง
    rect.fills = [vis < 1 ? { type: 'IMAGE', imageHash: img.hash, scaleMode: 'CROP', imageTransform: [[1, 0, 0], [0, vis, 0]] } : { type: 'IMAGE', imageHash: img.hash, scaleMode: 'FIT' }];
    return true;
  } catch (e) { warn('ภาพย่อ ' + scr.name, e); return false; }
}

/* ---------- เอกสารเป็นกรอบบนหน้า Figma: user story mapping + use case (30 ต.ค. 2569 เจ้าของงาน "ทุกอย่างอยู่ใน Figma") ----------
   ข้อมูลฝังตอน build (const DOCS จาก build.json "docs") · กรอบอยู่นอกจอ ชื่อ "<prefix> · …" ปลั๊กอินล้างตอนรันซ้ำแบบป้ายอื่น · ไม่ใช่จอ UI จึงวาดด้วยกรอบ + ข้อความ */
const DOC_STATUS = { 'มีใน flow แล้ว': '#E3F4EA', 'มีบางส่วน': '#FDF0DC', 'ยังไม่มี': '#EFEDF0', 'ขัดกับที่เคาะ': '#FDE8E6' };
let DOC_FONT = null;
async function docText(chars, size, hex, w, regular) {
  const t = await labelText(chars || ' ', size, hex);   // หัว = ฟอนต์ป้าย (ตัวหนา)
  if (regular) {
    if (DOC_FONT === null) { DOC_FONT = false; for (const f of [{ family: 'IBM Plex Sans Thai', style: 'Regular' }, { family: 'Inter', style: 'Regular' }]) { try { await figma.loadFontAsync(f); DOC_FONT = f; break; } catch (e) { /* ลองตัวถัดไป */ } } }
    if (DOC_FONT) t.fontName = DOC_FONT;
  }
  if (w) { t.resize(w, t.height); t.textAutoResize = 'HEIGHT'; }
  return t;
}
function docBox(name, dir, o) {
  const f = frame(name, dir, Object.assign({ fill: WHITE }, o || {}));
  if (o && o.stroke) { f.strokes = [{ type: 'SOLID', color: rgbOf(o.stroke) }]; f.strokeWeight = 1; }
  if (o && o.radius) f.cornerRadius = o.radius;
  return f;
}
function putBelow(page, node, gap) {   // วางต่อใต้ของเดิมบนหน้า ชิดซ้ายที่ x = 0 · กรอบชื่อเดียวกันของรอบก่อนถูกแทนที่ (ไม่ซ้อนหลายชุด)
  page.children.filter(n => n !== node && n.name === node.name).forEach(n => { log('↻ แทนที่ "' + n.name + '" ของรอบก่อน'); n.remove(); });
  let y = 0; page.children.forEach(n => { if (n !== node && n.absoluteBoundingBox) y = Math.max(y, n.absoluteBoundingBox.y + n.absoluteBoundingBox.height + (gap || 400)); });
  const s = spotOn(page, node.height, gap || 400, new Set([node]));   // ใต้ของเดิมเกินขอบพื้นที่วางงาน ⇒ ช่องว่างแรกจากขอบบนลงมา
  page.insertChild(0, node); node.x = 0; node.y = s ? s.y : y; return node;
}
/* story map: แถวช่วงงานเรียงซ้าย → ขวา · การ์ดข้อกำหนดใต้แต่ละช่วง (☑ ทำแล้ว · สีตามสถานะ) */
async function storyMapBoard(prefix, sm) {
  CREATED = [];
  const W = 440;
  const outer = docBox(prefix + ' · user story mapping', 'VERTICAL', { pad: 64, gap: 32, stroke: '#D0D5DD', radius: 24 });
  outer.appendChild(await docText(sm.title, 56, '#101828'));
  outer.appendChild(await docText('ต้นฉบับ ' + sm.src + ' · สีการ์ด = flow ครอบแค่ไหน (เขียว มีแล้ว · ส้ม บางส่วน · เทา ยังไม่มี · แดง ขัดกับที่เคาะ) · ☑ = ทำแล้ว', 24, '#475467', null, true));
  const cols = docBox('Columns', 'HORIZONTAL', { gap: 24, fill: null }); cols.fills = []; outer.appendChild(cols);
  for (const sec of sm.sections) {
    const col = docBox('ช่วงงาน · ' + sec.h, 'VERTICAL', { gap: 12 }); col.fills = [];
    col.counterAxisSizingMode = 'FIXED'; col.resize(W, 100); col.primaryAxisSizingMode = 'AUTO';
    const head = docBox('หัว', 'VERTICAL', { pad: 20, gap: 6, fill: rgbOf('#A80689'), radius: 12 });
    head.appendChild(await docText(sec.h, 26, '#FFFFFF', W - 40));
    if (sec.note) head.appendChild(await docText(sec.note, 20, '#FFFFFF', W - 40, true));
    col.appendChild(head); head.layoutAlign = 'STRETCH';
    const hi = (k) => (sec.head || []).indexOf(k);
    for (const r of sec.rows) {
      const st = r[hi('สถานะ')] || '';
      const card = docBox('การ์ด', 'VERTICAL', { pad: 16, gap: 8, fill: rgbOf(DOC_STATUS[st] || '#FFFFFF'), radius: 10, stroke: '#D0D5DD' });
      card.appendChild(await docText((r[hi('ทำแล้ว')] || '☐') + ' ' + (r[hi('use case')] || ''), 22, '#101828', W - 32, true));
      card.appendChild(await docText(['JO ' + (r[hi('JO')] || '-'), st, r[hi('ใน flow ตอนนี้')] || ''].filter(Boolean).join(' · '), 18, '#475467', W - 32, true));
      col.appendChild(card); card.layoutAlign = 'STRETCH';
    }
    cols.appendChild(col);
  }
  CREATED = [];
  return outer;
}
/* ตาราง use case: แยกหัวข้อตามคอลัมน์ group · คอลัมน์กว้างตาม widths · แถวสลับสี · สถานะระบายสี */
async function tableBoard(prefix, name, title, src, data, group, cols) {
  CREATED = [];
  const W = cols.reduce((a, c) => a + c[1], 0);
  const outer = docBox(prefix + ' · ' + name, 'VERTICAL', { pad: 64, gap: 32, stroke: '#D0D5DD', radius: 24 });
  outer.appendChild(await docText(title, 56, '#101828'));
  outer.appendChild(await docText('ต้นฉบับ ' + src + ' · ' + data.rows.length + ' ข้อ', 24, '#475467', null, true));
  const gi = data.head.indexOf(group);
  for (const g of [...new Set(data.rows.map(r => r[gi]))]) {
    const rows = data.rows.filter(r => r[gi] === g);
    outer.appendChild(await docText(g + ' (' + rows.length + ' ข้อ)', 32, '#A80689'));
    const tbl = docBox('ตาราง · ' + g, 'VERTICAL', { stroke: '#D0D5DD', radius: 8 }); tbl.clipsContent = true;
    const line = async (vals, i, header) => {
      const rw = docBox(header ? 'หัวตาราง' : 'แถว', 'HORIZONTAL', { fill: rgbOf(header ? '#F2F4F7' : (i % 2 ? '#FCFCFD' : '#FFFFFF')) });
      for (const [k, [h, w]] of cols.entries()) {
        const v = vals[k] || '';
        const cell = docBox(h, 'VERTICAL', { pad: 12, fill: header ? null : (h === 'สถานะใน flow' && DOC_STATUS[v] ? rgbOf(DOC_STATUS[v]) : null) });
        if (header || !(h === 'สถานะใน flow' && DOC_STATUS[v])) cell.fills = [];
        cell.counterAxisSizingMode = 'FIXED'; cell.resize(w, 40); cell.primaryAxisSizingMode = 'AUTO';
        cell.appendChild(await docText(v, header ? 18 : 18, header ? '#344054' : '#101828', w - 24, !header));
        rw.appendChild(cell); cell.layoutAlign = 'STRETCH';
      }
      tbl.appendChild(rw);
    };
    await line(cols.map(c => c[0]), 0, true);
    for (const [i, r] of rows.entries()) await line(cols.map(c => r[data.head.indexOf(c[0])]), i, false);
    outer.appendChild(tbl);
  }
  CREATED = [];
  return outer;
}

/* ---------- user journey swimlane ตามผู้เกี่ยวข้อง (เจ้าของงานสั่ง 4 พ.ย. 2569 "อยากให้ทำ user journey ยาวๆ เป็น swimlane ที่มี stakeholder ด้วย") ----------
   ข้อมูลฝังตอน build (const SWIMLANE · plugin-lib/swimlane-layout.js อ่าน Diagram/…-swimlane.md) — ปลั๊กอินแค่วาดตามตำแหน่ง
   1 แถว = 1 ผู้เกี่ยวข้อง (ชื่อซ้ายสุด) · แถบช่วงงานด้านบน · "อยากได้เป็นสี่เหลี่ยม และทางแยกเป็นข้าวหลามตัด" ⇒ ขั้นงาน = สี่เหลี่ยมเขียว · ทางแยก = ข้าวหลามตัดม่วง (สีชุดผัง userflow)
   เส้นทึบ = ไปขั้นถัดไป · เส้นประเทา = ย้อนกลับไปทำซ้ำ · เป็นของวาดประกอบนอกเฟรมจอ (shape + vector) เหมือนผัง userflow */
async function swimlaneBoard(prefix, sw) {
  CREATED = [];
  const f = figma.createFrame(); CREATED.push(f);
  f.name = prefix + ' · user journey swimlane';
  f.resize(sw.w, sw.h); f.fills = [{ type: 'SOLID', color: WHITE }];
  f.strokes = [{ type: 'SOLID', color: rgbOf('#D0D5DD') }]; f.strokeWeight = 2; f.cornerRadius = 24; f.clipsContent = false;
  const put = (node, x, y) => { f.appendChild(node); node.x = x; node.y = y; return node; };
  const rect = (name, x, y, w, h, hex, stroke) => {
    const r = figma.createRectangle(); CREATED.push(r); r.name = name; r.resize(w, h);
    r.fills = hex ? [{ type: 'SOLID', color: rgbOf(hex) }] : [];
    if (stroke) { r.strokes = [{ type: 'SOLID', color: rgbOf(stroke) }]; r.strokeWeight = 1; }
    return put(r, x, y);
  };
  put(await docText(sw.title, 56, '#101828'), 64, 48);
  put(await docText('สี่เหลี่ยม = ขั้นงาน (วงเล็บ = scenario · ภาพ = จอจริงบนหน้านี้ · ป้ายเทา = รหัสจอ) · ข้าวหลามตัด = ทางแยก · เส้นประเทา = ย้อนกลับไปทำซ้ำ · ต้นฉบับ ' + sw.src, 24, '#475467', null, true), 64, 128);
  for (const l of sw.lanes) {   // แถวผู้เกี่ยวข้อง: พื้นสลับสี + ช่องชื่อซ้าย
    rect('lane · ' + l.label, 0, l.y, sw.w, l.h, l.i % 2 ? '#F9FAFB' : '#FFFFFF', '#EAECF0');
    rect('ชื่อ lane · ' + l.label, 0, l.y, sw.headW, l.h, '#F2F4F7', '#EAECF0');
    const t = put(await docText(l.label, 28, '#101828', sw.headW - 48), 24, 0); t.name = 'ชื่อ ' + l.label;
    t.y = l.y + (l.h - t.height) / 2;
  }
  for (const b of sw.bands) {   // แถบช่วงงาน (สีหัวการ์ด story map)
    const r = rect('ช่วงงาน · ' + b.name, b.x, b.y, b.w, b.h, '#A80689'); r.cornerRadius = 8;
    const t = put(await docText(b.name, 26, '#FFFFFF'), b.x + 20, 0); t.y = b.y + (b.h - t.height) / 2;
  }
  let links = 0;
  for (const e of sw.edges) {   // เส้นก่อน กล่องทับเส้น
    const v = await arrow(e.pts, e.back ? '#98A2B3' : '#475467', 3);
    if (e.back) { try { v.dashPattern = [16, 10]; } catch (err) { /* ไม่มี dash ก็เส้นทึบ */ } }
    put(v, Math.min(...e.pts.map(p => p[0])), Math.min(...e.pts.map(p => p[1])));
    v.name = 'เส้น ' + e.from + ' → ' + e.to + (e.back ? ' (ย้อนกลับ)' : '');
    if (e.lab) { const t = put(await labelText(e.label, 18, '#101828'), e.lab[0], e.lab[1]); t.name = 'ป้าย ' + e.label; }
    links++;
  }
  let steps = 0, forks = 0; const slots = [];
  for (const nd of sw.nodes) {
    const s = flowNode(nd.kind === 'decision' ? 'decision' : 'display'); f.appendChild(s);
    s.resize(nd.w, nd.h); s.x = nd.x; s.y = nd.y;
    s.fills = [{ type: 'SOLID', color: nd.fill }]; s.strokes = [{ type: 'SOLID', color: nd.stroke }]; s.strokeWeight = 4;
    s.name = (nd.kind === 'decision' ? 'ทางแยก ' : 'ขั้น ') + nd.id + ' / ' + nd.label;
    if (nd.thumb) {   // ภาพย่อจอจริง (เจ้าของงาน 4 พ.ย. 2569 "ภาพย่อจอจริง + รหัสจอ") — ช่องบน + ข้อความใต้ภาพ + ป้ายรหัสจอมุมขวาบน แบบกล่องหน้าจอของผัง userflow
      const th = rect('ภาพย่อ ' + nd.id, nd.x + nd.thumb.x, nd.y + nd.thumb.y, nd.thumb.w, nd.thumb.h, '#FFFFFF', '#D0D5DD'); th.cornerRadius = 4;
      slots.push({ id: nd.id, rect: th, codes: nd.screens });
      const top = nd.thumb.y + nd.thumb.h + 4, ih = nd.h - top - 6, iw = nd.w - 16;
      const t = put(await flowText(nd.label, 15, '#101828', iw, ih), nd.x + 8, nd.y + top); t.name = nd.id + ' ข้อความ';
      const b = frame('ป้ายจอ ' + nd.screens.join(' '), 'HORIZONTAL', { fill: rgbOf(BADGE_FILL), pad: [4, 10] }); b.cornerRadius = 6;
      b.primaryAxisSizingMode = 'AUTO'; b.counterAxisSizingMode = 'AUTO';
      b.appendChild(await labelText(nd.screens.join(' · '), 16, '#101828'));
      put(b, nd.x + nd.w - 24, nd.y - 16);
    } else {
      const iw = nd.kind === 'decision' ? nd.w * 0.62 : nd.w - 24, ih = nd.kind === 'decision' ? nd.h * 0.62 : nd.h - 16;
      const t = put(await flowText(nd.label, 17, '#101828', iw, ih), nd.x + (nd.w - iw) / 2, nd.y + (nd.h - ih) / 2); t.name = nd.id + ' ข้อความ';
    }
    if (nd.kind === 'decision') forks++; else steps++;
  }
  CREATED = [];
  return { frame: f, steps, forks, links, slots };
}

/* ---------- flowchart กิจกรรมราย scenario (เจ้าของงาน 6 พ.ย. 2569 "สร้าง แต่ละ scen ออกมา … ทำ script ให้ export ใน figma" + "อยากได้ flowchart") ----------
   ข้อมูลฝังตอน build (const ACTIVITY · plugin-lib/activity-layout.js อ่าน Diagram/…-flowchart-กิจกรรม.md) — ปลั๊กอินแค่วาดตามตำแหน่ง
   "เอาเป็นแค่กิจกรรม … ไม่ต้องเอาหน้าจอไปรวม" ⇒ ไม่มีภาพย่อจอ ไม่มีป้ายรหัสจอ
   "อยากให้แยก scen เลยนะ" ⇒ ประกอบในกรอบชั่วคราวเพื่อหาที่ว่างบนหน้า (putBelow) แล้วแยกออกเป็นกรอบบนหน้า 1 scenario = 1 กรอบ + กรอบคำอธิบาย 1 กรอบ
   รูปทรงแบบ swimlane ("สี่เหลี่ยม และทางแยกเป็นข้าวหลามตัด"): กิจกรรม = สี่เหลี่ยม · ทางเลือก = ข้าวหลามตัด · เริ่ม/จบ/ไปต่อ = วงกลม · เส้นประเทา = ย้อนกลับไปทำซ้ำ
   คำอธิบายบนกรอบใช้คำธรรมดา (เจ้าของงาน "ไม่ต้องใช้คำแปลกๆนะ ให้ใช้คำปกติเหมือนมนุษย์อ่าน") */
/* กรอบผัง 1 scenario — ใช้ทั้งปุ่ม "สร้าง flowchart กิจกรรม" (กรอบละ scenario) และวางซ้ายของแถวจอในบล็อก scenario แทนผัง userflow
   (เจ้าของงาน 6 พ.ย. 2569 "export รอบต่อไป … อยากให้ flowchart คู่กับ ui ไม่ใช่ user flow") · sc = 1 scenario จาก ACTIVITY.scenarios */
async function activityFrame(name, sc) {
  const g = figma.createFrame(); CREATED.push(g);
  g.name = name; g.resize(sc.w, sc.h); g.clipsContent = false;
  g.fills = [{ type: 'SOLID', color: WHITE }]; g.strokes = [{ type: 'SOLID', color: rgbOf('#D0D5DD') }]; g.strokeWeight = 2; g.cornerRadius = 16;
  const put = (node, x, y) => { g.appendChild(node); node.x = x; node.y = y; return node; };
  put(await docText('S' + sc.n + ' · ' + sc.title, 26, '#101828', sc.w - 80), 40, 32).name = 'ชื่อ scenario';
  let steps = 0, forks = 0, links = 0;
  for (const e of sc.edges) {   // เส้นก่อน กล่องทับเส้น
    const v = await arrow(e.pts, e.back ? '#98A2B3' : '#475467', 3);
    if (e.back) { try { v.dashPattern = [16, 10]; } catch (err) { /* ไม่มี dash ก็เส้นทึบ */ } }
    put(v, Math.min(...e.pts.map(p => p[0])), Math.min(...e.pts.map(p => p[1])));
    v.name = 'เส้น ' + e.from + ' → ' + e.to + (e.back ? ' (ย้อนกลับ)' : '');
    if (e.lab) put(await labelText(e.label, 18, '#101828'), e.lab[0], e.lab[1]).name = 'ป้าย ' + e.label;   // ตำแหน่งจาก activity-layout.js (กรอบขยายให้แล้ว)
    links++;
  }
  for (const nd of sc.nodes) {
    const s = flowNode(nd.kind === 'decision' ? 'decision' : nd.kind === 'end' ? 'end' : 'display'); g.appendChild(s);
    s.resize(nd.w, nd.h); s.x = nd.x; s.y = nd.y;
    s.fills = [{ type: 'SOLID', color: nd.fill }]; s.strokes = [{ type: 'SOLID', color: nd.stroke }]; s.strokeWeight = 4;
    s.name = (nd.kind === 'decision' ? 'ทางเลือก ' : nd.kind === 'end' ? 'เริ่ม/จบ ' : 'กิจกรรม ') + nd.id + ' / ' + nd.label.split('\n')[0];
    const iw = nd.kind === 'decision' ? nd.w * 0.62 : nd.w * 0.86, ih = nd.kind === 'decision' ? nd.h * 0.62 : nd.h * 0.8;
    put(await flowText(nd.label, nd.kind === 'end' ? 16 : 17, '#101828', iw, ih), nd.x + (nd.w - iw) / 2, nd.y + (nd.h - ih) / 2).name = nd.id + ' ข้อความ';
    if (nd.kind === 'decision') forks++; else if (nd.kind !== 'end') steps++;
  }
  return { frame: g, steps, forks, links };
}
async function activityBoard(prefix, ac) {
  CREATED = [];
  const f = figma.createFrame(); CREATED.push(f);
  f.name = prefix + ' · flowchart กิจกรรม';
  f.resize(ac.w, ac.h); f.fills = [{ type: 'SOLID', color: WHITE }];
  f.strokes = [{ type: 'SOLID', color: rgbOf('#D0D5DD') }]; f.strokeWeight = 2; f.cornerRadius = 24; f.clipsContent = false;
  const hd = figma.createFrame(); CREATED.push(hd);
  hd.name = prefix + ' · flowchart กิจกรรม · คำอธิบาย'; hd.resize(Math.min(ac.w, 4000), 200); hd.fills = []; hd.clipsContent = false;
  f.appendChild(hd); hd.x = 0; hd.y = 0;
  const head = await docText(ac.title + ' · ' + ac.scenarios.length + ' scenario', 56, '#101828'); hd.appendChild(head); head.x = 64; head.y = 48;
  const lg = await docText('อ่านจากบนลงล่าง กล่องสี่เหลี่ยมคือสิ่งที่ทำ รูปข้าวหลามตัดคือจุดที่ต้องเลือก คำบนเส้นบอกว่าเลือกแล้วไปทางไหน วงกลมคือจุดเริ่มและจุดจบ เส้นประสีเทาคือย้อนกลับไปทำอีกครั้ง ผังนี้ไม่มีหน้าจอ ดูหน้าจอได้ที่ userflow (ต้นฉบับ ' + ac.src + ')', 24, '#475467', null, true);
  hd.appendChild(lg); lg.x = 64; lg.y = 128;
  let steps = 0, forks = 0, links = 0;
  for (const sc of ac.scenarios) {
    const r = await activityFrame(prefix + ' · flowchart กิจกรรม · S' + sc.n + ' · ' + sc.title, sc);
    f.appendChild(r.frame); r.frame.x = sc.x; r.frame.y = sc.y;
    steps += r.steps; forks += r.forks; links += r.links;
  }
  CREATED = [];
  return { frame: f, scenarios: ac.scenarios.length, steps, forks, links };
}
/* แยกกรอบชั่วคราวของ activityBoard ออกเป็นกรอบบนหน้า (ตำแหน่งเดิมบนหน้า) แล้วลบกรอบชั่วคราว · คืนรายการกรอบที่แยกแล้ว */
function splitBoard(page, f) {
  const kids = f.children.slice();
  for (const k of kids) { const x = f.x + k.x, y = f.y + k.y; page.insertChild(0, k); k.x = x; k.y = y; }
  f.remove();
  return kids;
}

/* ---------- ส่งภาพจอบนหน้านี้ไป FigJam (เจ้าของงาน 30 ต.ค. 2569 "export … ไปที่ figjam ด้วย userflow และ design มาจาก figma ปรับใหม่ล่าสุด") ----------
   export เฟรมจอ "<prefix> / A.1 · S1 — ชื่อ" บนหน้าที่เปิดอยู่ (จอที่ทีมแก้มือแล้วก็ได้) เป็น PNG ส่งให้หน้าต่างปลั๊กอิน → POST เข้า serve.js ที่ out/figjam/<dir>/
   แล้ว 3-figjam-board.js วางภาพต่อจากผัง userflow ของ scenario เดียวกัน · desktop อย่างเดียว · ด้านยาวไม่เกิน 4000 px (FigJam รับไม่เกิน 4096) */
const SHOT_RE = /^(\S+) \/ ([A-Z])(\d*)\.([0-9.]+) · (S\d+)(?: ([^—]+?))? — (.+)$/;   // 24 พ.ย. 2569 คืนฉบับที่อ่านรหัสเรื่องย่อย A1.3 ได้ (ตอนรวมสาขาย้อนเป็นฉบับเก่า ⇒ จอ S1 แยก journey ถูกข้ามตอนส่ง FigJam)
/* ตรวจจอซ้ำบนหน้าปัจจุบัน — ไม่แก้ไม่ลบอะไรทั้งสิ้น (เจ้าของงาน 10 พ.ย. 2569 "ช่วยหาทางตรวจให้" · "ลบเองได้")
   ทุกปุ่มสร้างของปลั๊กอินวางชุดใหม่ "ต่อใต้ของเดิม" เสมอ ⇒ กดสร้างซ้ำบนหน้าเดิมจะมีหลายชุดซ้อนกัน (เช่น เคยกด "สร้างเฉพาะ Desktop" แล้วมากด "สร้างทั้งชุด" ทีหลัง = Desktop 2 แถว Mobile 1 แถว)
   จับคู่ด้วย รหัสจอ + อุปกรณ์ จากชื่อเฟรม (SHOT_RE) · ชุดล่าสุดดูจาก pluginData builtAt */
async function auditDuplicates() {
  errors.length = 0;
  const page = figma.currentPage;
  if (page.loadAsync) await page.loadAsync();
  const all = page.children.filter(n => n.type === 'FRAME' && n.name.indexOf(PLUGIN.prefix + ' / ') === 0);
  if (!all.length) { log('ไม่พบเฟรมจอ "' + PLUGIN.prefix + ' / …" บนหน้า "' + page.name.trim() + '" — เปิดหน้าที่มีจอแล้วกดใหม่'); return; }
  const by = new Map(); let skipped = 0;
  for (const f of all) {
    const mob = / · mobile$/.test(f.name), m = f.name.replace(/ · mobile$/, '').match(SHOT_RE);
    if (!m) { skipped++; continue; }
    const key = m[2] + m[3] + '.' + m[4] + ' · ' + (mob ? 'mobile' : 'desktop');
    if (!by.has(key)) by.set(key, []);
    by.get(key).push(f);
  }
  const builtAt = (f) => +((f.getPluginData && f.getPluginData('builtAt')) || 0);
  const dup = [...by.entries()].filter(([, v]) => v.length > 1);
  log('— ตรวจจอซ้ำบนหน้า "' + page.name.trim() + '" (ไม่แก้อะไร) —');
  log('เฟรมจอทั้งหมด ' + all.length + ' · รหัสจอไม่ซ้ำ ' + by.size + (skipped ? ' · ชื่อไม่เข้ารูปแบบ ' + skipped : ''));
  if (!dup.length) { log('✓ ไม่มีจอซ้ำ — หน้านี้มีชุดเดียว'); return; }
  const copies = Math.max(...dup.map(([, v]) => v.length));
  log('⚠ มีจอซ้ำ ' + dup.length + ' รหัส · ซ้ำมากสุด ' + copies + ' ชุด ⇒ หน้านี้น่าจะมี ' + copies + ' ชุดซ้อนกัน');
  const rows = {};   // แถว y ของแต่ละชุด เพื่อบอกว่าชุดไหนอยู่ตรงไหน
  for (const [, v] of dup) v.forEach((f, i) => { const k = Math.round(f.y / 500) * 500; rows[k] = (rows[k] || 0) + 1; });
  log('แถวที่พบจอซ้ำ (y โดยประมาณ → จำนวนจอ): ' + Object.keys(rows).sort((a, b) => a - b).map(k => k + ' → ' + rows[k]).join(' · '));
  for (const [k, v] of dup.slice(0, 20)) {
    const newest = v.reduce((a, b) => builtAt(b) > builtAt(a) ? b : a);
    log('  · ' + k + ' — ' + v.length + ' ชุด · y = ' + v.map(f => Math.round(f.y)).sort((a, b) => a - b).join(', ')
      + ' · ล่าสุด y=' + Math.round(newest.y) + (builtAt(newest) ? '' : ' (ชุดเก่าไม่มีเวลาสร้าง เดาจากลำดับไม่ได้)'));
  }
  if (dup.length > 20) log('  … และอีก ' + (dup.length - 20) + ' รหัส');
  log('วิธีเก็บกวาด: เก็บชุดที่ y ของ "ล่าสุด" ไว้ แล้วลบชุดอื่นเองใน Figma (ปลั๊กอินไม่ลบให้ — ตั้งใจไม่แตะของบนหน้า)');
}

async function exportShots(dir, scen, titles) {   // scen = ['S1', 'S2'] ส่งเฉพาะ scenario ที่ติ๊ก (ว่าง = ทุกจอ · 9 พ.ย. 2569 เจ้าของงาน "อยากแยกการ export figjam ออกเป็น S เหมือนกันได้หรือไม่")
  errors.length = 0;
  const page = figma.currentPage;
  /* 5 พ.ย. 2569 เจ้าของงาน "export figjam อยากให้ออกมาเป็นแบบนี้ มี mobile มาด้วย … บอกว่าส่วนใหน desktop , mobile" ⇒ ส่งจอ mobile ด้วย (ชื่อเฟรมลงท้าย " · mobile") · device ใน manifest */
  const all = page.children.filter(n => n.type === 'FRAME' && n.name.indexOf(PLUGIN.prefix + ' / ') === 0 && n.name.indexOf(' · ตัดแล้ว') < 0);
  const shots = [], skipped = [];
  for (const f of all) {
    const mob = / · mobile$/.test(f.name), m = f.name.replace(/ · mobile$/, '').match(SHOT_RE);
    if (m) shots.push({ f, code: m[2] + m[3] + '.' + m[4], letter: m[2], sub: m[3], no: m[4], scenario: m[5], group: m[2] + m[3], groupName: m[6] || '', name: m[7], device: mob ? 'mobile' : 'desktop' }); else skipped.push(f.name);
  }
  /* หน้าเดียวกันมีหลายชุด ⇒ จอรหัสเดียวกันเก็บตัวที่สร้างล่าสุด
     9 พ.ย. 2569 เดิมเลือกตามตำแหน่งล่างสุด แต่หน้าเต็มแล้วปลั๊กอินวางชุดใหม่ที่ช่องว่างด้านบนหรือคอลัมน์ขวา ⇒ ส่งชุดเก่าไป FigJam (เจ้าของงาน "ของฝั่ง figma มาแล้ว แต่ figjam ยังไม่มา")
     9 พ.ย. 2569 (รอบ 2 · เจ้าของงาน "ทำไมหน้า figjam ไม่เท่า figma ทำให้เท่าหน่อย"): buildGrid วางทุกชิ้นด้วย page.insertChild(0) ⇒ ชุดใหม่อยู่ลำดับต้นของ page.children (ล่างสุดของแผง Layers)
     ไม่ใช่ลำดับท้าย — รอบแรกเลือกลำดับท้ายจึงได้ชุดเก่าสุด (A.20 ฉบับก่อน 6 พ.ย.) ⇒ จอที่มีเวลาสร้าง (pluginData builtAt) เลือกตามเวลา · จอที่สร้างก่อนมีเวลา ลำดับต้นของหน้า = ล่าสุด */
  const order = new Map(page.children.map((n, i) => [n.id, i]));
  const builtAt = (f) => +((f.getPluginData && f.getPluginData('builtAt')) || 0);
  const seen = new Set();
  const total = shots.length;
  shots.sort((p, q) => (builtAt(q.f) - builtAt(p.f)) || (order.get(p.f.id) - order.get(q.f.id)));
  shots.splice(0, shots.length, ...shots.filter(x => !seen.has(x.code + x.device) && seen.add(x.code + x.device)));
  if (total > shots.length) log('หน้านี้มีจอหลายชุด — ส่งเฉพาะชุดที่สร้างล่าสุดของแต่ละจอ · ข้ามชุดเก่า ' + (total - shots.length) + ' จอ');
  if (scen && scen.length) { shots.splice(0, shots.length, ...shots.filter(x => scen.indexOf(x.scenario) >= 0)); log('ส่งเฉพาะ ' + scen.join(' ')); }
  const key = (s) => s.letter + (s.sub || '').padStart(3, '0') + '.' + s.no.split('.').map(x => x.padStart(3, '0')).join('.');
  shots.sort((a, b) => key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);
  if (!shots.length) { log('ไม่พบเฟรมจอ "' + PLUGIN.prefix + ' / …" บนหน้า "' + page.name + '" — เปิดหน้าที่มีจอแล้วกดใหม่'); return; }
  log('ส่งภาพจอ ' + shots.length + ' จอ จากหน้า "' + page.name + '" ไปที่ out/figjam/' + dir + '/ …');
  const manifest = { source: 'figma', page: page.name, exportedAt: new Date().toISOString(), scen: scen && scen.length ? scen : undefined, titles: titles || undefined, shots: [] };
  for (const s of shots) {
    try {
      const scale = Math.min(1, 4000 / Math.max(s.f.width, s.f.height));
      const bytes = await s.f.exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: scale } });
      const file = s.code + '-' + s.scenario + (s.device === 'mobile' ? '-mobile' : '') + '.png';
      figma.ui.postMessage({ type: 'shot', dir, file, bytes });
      manifest.shots.push({ code: s.code, scenario: s.scenario, group: s.group, groupName: s.groupName || undefined, name: s.name, device: s.device, file, w: Math.round(s.f.width * scale), h: Math.round(s.f.height * scale) });
    } catch (e) { warn('export ' + s.f.name, e); }
  }
  figma.ui.postMessage({ type: 'shots-done', dir, manifest });
  log('export แล้ว ' + manifest.shots.length + '/' + shots.length + ' จอ' + (skipped.length ? ' · ข้าม ' + skipped.length + ' เฟรมที่ชื่อไม่ตรงรูปแบบ (เช่น ' + skipped[0] + ')' : '') + (errors.length ? ' · ⚠ เตือน ' + errors.length + ' จุด' : ''));
  if (dir === 'flow-maintainance') log('ขั้นต่อไป: serve.js สร้างบอร์ดราย scenario ให้เอง (ดูหน้าต่าง serve.js) → ใน FigJam เปิด "Maintain-D → FigJam board" → โหลดรายการใหม่ → ติ๊ก S ในกลุ่ม "บำรุงรักษาตามวาระ · ราย scenario" → สร้างส่วนที่ติ๊ก (แทนที่ของเดิมตรงตำแหน่งเดิม)');
}

/* ---------- journey แนวขวาง (เจ้าของงานสั่ง 22 ต.ค. 2569: "ทำ scen มาต่อกันเป็นแนวขวาง สำหรับ export" + "ลงในเพจ maintainance แต่มีปุ่มแยก") ----------
   USERFLOW.journey (ฝังตอน build จาก build.json) = { title, phases: [[ชื่อช่วง, [n…]]], cols: [[n…]], row: { n: 1 }, links: [[จาก, ไป, ป้าย, 'back'?]], scenarios: ผังแนวนอน }
   วาง: แถบ Journey → แถบช่วงงาน → กรอบผัง scenario เรียงซ้าย → ขวาตาม cols (ทางแยกลงแถว 2 ตาม row) → ลูกศรระหว่าง scenario (เข้าที่ start ของปลายทาง)
   เส้นย้อนกลับ (back) วิ่งเหนือแถว 1 / ใต้แถว 2 แบบเส้นประ · info.codes(n) = { codes, loose } ป้ายรหัสจอ · info.frameFor(code) = เฟรมจอบนหน้า (ภาพย่อ) หรือ null */
const JGAP = { col: 240, row: 240, bar: 80, lane: 48 };
async function buildJourney(page, prefix, y0, info) {
  const J = USERFLOW && USERFLOW.journey;
  if (!J) throw new Error('ไม่มีข้อมูล journey ฝังมา — ใส่ "journey" ใน build.json แล้วรัน node figma-export/build-plugin.js ใหม่');
  const put = (nd, x, y) => { page.insertChild(0, nd); nd.x = x; nd.y = y; return nd; };
  const F = {}, thumbs = []; let made = 0;
  for (const col of J.cols) for (const n of col) {
    CREATED = [];
    const sc = J.scenarios[n]; if (!sc) { warn('journey', new Error('ไม่มีผัง S' + n + ' ในไฟล์ userflow')); continue; }
    const c = info.codes(n) || { codes: {}, loose: [] };
    try {
      /* J.kind 'activity' (บำรุงรักษา 6 พ.ย. 2569): ต่อผัง flowchart กิจกรรมแนวนอนแทนผัง userflow · ไม่มีภาพย่อจอ */
      const uf = J.kind === 'activity' ? Object.assign(await activityFrame(prefix + ' · journey flowchart S' + n, sc), { slots: [] })
        : await userflowFrame(prefix, 'journey', n, c.codes, [], { sc, title: 'Scenario ' + n + ' · ' + sc.title });
      F[n] = uf.frame; page.insertChild(0, uf.frame); made++;
      for (const sl of uf.slots) { const cd = (c.codes[sl.id] || [])[0]; if (cd) thumbs.push([sl.rect, cd]); }
    } catch (e) { warn('journey S' + n, e); dropCreated(page); }
    CREATED = [];
  }
  /* ตำแหน่ง: คอลัมน์กว้างเท่ากรอบที่กว้างสุดในคอลัมน์ · แถว 2 อยู่ใต้กรอบแถว 1 ที่สูงสุด */
  const rowOf = (n) => (J.row && J.row[n]) || 0;
  const backTop = J.links.filter(l => l[3] === 'back' && !rowOf(l[0]) && !rowOf(l[1])).length;
  /* แถบ Journey = Header Type=Header (สูงกว่าแถบเดิม) ⇒ สร้างก่อนเพื่อวัดความสูง แล้วค่อยยืดกว้างเท่าผังด้านล่าง (10 พ.ย. 2569) */
  CREATED = []; const jb = put(await blockHeader(prefix, 'Journey', J.title, 1000), 0, y0); const jh = Math.max(GRID.barH, jb.height);
  const top = y0 + jh + JGAP.bar + GRID.barH + JGAP.bar + backTop * JGAP.lane;
  const colX = []; let x = 0;
  J.cols.forEach((col, i) => { colX[i] = x; x += Math.max(...col.map(n => F[n] ? F[n].width : 0)) + JGAP.col; });
  const totalW = x - JGAP.col;
  const h0 = Math.max(...Object.keys(F).filter(n => !rowOf(n)).map(n => F[n].height));
  const rowY = [top, top + h0 + JGAP.row];
  const colOf = {}; J.cols.forEach((col, i) => col.forEach(n => { colOf[n] = i; }));
  for (const n of Object.keys(F)) { F[n].x = colX[colOf[n]]; F[n].y = rowY[rowOf(n)]; }
  /* แถบ Journey + ช่วงงาน (component Header ของทีมออกแบบ · ไม่มี = แถบธรรมดา) */
  CREATED = [];
  try { jb.resize(totalW, jb.height); } catch (e) { warn('ปรับกว้างแถบ Journey', e); }
  for (const [i, [title, ns]] of (J.phases || []).entries()) {
    const xs = ns.filter(n => F[n]).map(n => F[n].x), xe = ns.filter(n => F[n]).map(n => F[n].x + F[n].width);
    if (!xs.length) continue;
    put(await flowBar(prefix, 'ช่วง ' + (i + 1), title, 'Sub Flow', Math.max(...xe) - Math.min(...xs)), Math.min(...xs), y0 + jh + JGAP.bar);
  }
  /* ภาพย่อจอจริง (จอที่สร้างไว้บนหน้านี้แล้ว) */
  let tk = 0;
  for (const [rect, cd] of thumbs) { const scr = info.frameFor(cd); if (scr && await fillThumb(rect, scr)) tk++; }
  /* ลูกศรระหว่าง scenario: ออกขอบขวาของต้นทาง (ระดับ start ของต้นทาง) → เข้าซ้ายของ start ปลายทาง · back = เส้นประวิ่งเหนือแถว 1 / ใต้แถว 2 */
  const startOf = (n) => { const s = J.scenarios[n].nodes[0]; return { x: F[n].x + s.x, y: F[n].y + s.y + s.h / 2 }; };
  let lanesTop = 0, lanesBot = 0, links = 0;
  const bottom2 = Math.max(...Object.keys(F).map(n => F[n].y + F[n].height));
  for (const [a, b, label, kind] of J.links) {
    if (!F[a] || !F[b]) continue;
    CREATED = [];
    let pts, hex = '#475467';
    if (kind === 'back') {
      hex = '#98A2B3';
      if (rowOf(a) || rowOf(b)) { const yl = bottom2 + JGAP.lane * (++lanesBot); pts = [[F[a].x + F[a].width / 2, F[a].y + F[a].height], [F[a].x + F[a].width / 2, yl], [F[b].x + F[b].width / 2, yl], [F[b].x + F[b].width / 2, F[b].y + F[b].height]]; }
      else { const yl = top - JGAP.lane * (++lanesTop); pts = [[F[a].x + F[a].width / 2, F[a].y], [F[a].x + F[a].width / 2, yl], [F[b].x + F[b].width / 2, yl], [F[b].x + F[b].width / 2, F[b].y]]; }
    } else {
      const sa = startOf(a), sb = startOf(b), ax = F[a].x + F[a].width, ay = rowOf(a) === rowOf(b) ? sb.y : sa.y;
      const mx = ax + JGAP.col / 2;
      pts = ay === sb.y ? [[ax, ay], [sb.x, sb.y]] : [[ax, ay], [mx, ay], [mx, sb.y], [sb.x, sb.y]];
    }
    try {
      const v = await arrow(pts, hex, 6); put(v, Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])));
      if (kind === 'back') { try { v.dashPattern = [24, 16]; } catch (e) { /* ไม่มี dash ก็เส้นทึบ */ } }
      v.name = prefix + ' · journey S' + a + ' → S' + b + (kind === 'back' ? ' (ย้อนกลับ)' : '');
      if (label) { const p0 = pts[kind === 'back' ? 1 : 0], p1 = pts[kind === 'back' ? 2 : 1]; const t = await labelText(label, 24, '#101828'); put(t, Math.min(p0[0], p1[0]) + 16, Math.min(p0[1], p1[1]) - 36); t.name = prefix + ' · ป้าย ' + label; }
      links++;
    } catch (e) { warn('ลูกศร S' + a + ' → S' + b, e); }
    CREATED = [];
  }
  return { made, links, thumbs: tk, slots: thumbs.length, w: totalW };
}

/* เส้นทางย่อยในบล็อก — แพตเทิร์นที่เจ้าของงานเคาะ 10 พ.ย. 2569 จากบล็อก S20 (S.3 ลบจากหน้า Detail → S.3.1 S.3.2)
   screens[i] เป็น { path: 'ชื่อเส้นทาง', screens: [[label, fn, ids], …] } แทน [label, fn, ids] ได้
   ⇒ ตำแหน่งนั้นมีแถบชื่อเส้นทาง (Sub Flow) คร่อมคอลัมน์ของตัวเอง และจอข้างใต้ได้รหัสซ้อน <code>.<i+1>.<j+1>
   ลำดับตำแหน่งระดับบนยังนับ 1..n ตามเดิม ⇒ เส้นหลักอ่านเป็นแถวเดียวจบ ส่วนทางแยกไม่กินเลขของเส้นหลัก
   entry แบบ array เดิมทำงานเหมือนเดิมทุกอย่าง (ปลั๊กอิน login · contractor-eval ไม่ต้องแก้) */
const isPath = (e) => !!e && !Array.isArray(e) && Array.isArray(e.screens);
const countScreens = (list) => list.reduce((a, e) => a + (isPath(e) ? e.screens.length : 1), 0);
function flatScreens(list, code) {   // → [{ code, label, fn, ids, path?, pathCode?, first, span }] เรียงตามคอลัมน์จริง
  const out = [];
  list.forEach((e, i) => {
    const c = code + '.' + (i + 1);
    if (isPath(e)) e.screens.forEach(([label, fn, ids], j) =>
      out.push({ code: c + '.' + (j + 1), label: label, fn: fn, ids: ids, path: e.path, pathCode: c, first: j === 0, span: e.screens.length }));
    else out.push({ code: c, label: e[0], fn: e[1], ids: e[2], first: true, span: 1 });
  });
  return out;
}

/* GROUPS = [{ code: 'A', title: '…', subs: [{ code: 'A', title: '…', tag: 'S1', screens: [[label, fn, 'D1 D2'?] | { path, screens }, …] }] }]
   screens[i][2] = id กล่องในผัง userflow ที่จอนี้แสดง (คั่นด้วยช่องว่าง · ไม่ใส่ = ผังยังไม่มีกล่องของจอนี้)
   fn() สร้างจอตามตัวแปร MOB · จอชื่อ "<prefix> / A.2 · S1 — <label>[ · mobile]" · คืน { made, y, flows }
   opts.devices = [false] desktop · [true] mobile · ไม่ส่ง = ทั้งคู่ · opts.rowMin = ความสูงแถวขั้นต่ำ · opts.flow = false ไม่วางผัง userflow */
async function buildGrid(page, prefix, GROUPS, y0, total, opts) {
  opts = opts || {};
  const made = []; let y = y0; const x0 = GRID.side + GRID.gap; const pitch = GRID.colW + GRID.colGap; let flows = 0;
  const put = (n, x, yy) => { page.insertChild(0, n); n.x = x; n.y = yy; return n; };
  if (opts.page) {   // หัวหน้าของชุดจอ 1 ตัว (Header Type=Header) กว้างเท่าบล็อกที่กว้างสุด — แบบหน้า 5.x ของ UI Release#2
    const nMax = Math.max(...GROUPS.map(g => Math.max(...g.subs.map(s => s.screens.length))));
    CREATED = []; const ph = put(await blockHeader(prefix, 'Page', opts.page.title, nMax * GRID.colW + (nMax - 1) * GRID.colGap, '', opts.page.status), x0, y);
    y += ph.height + GRID.groupGap;
  }
  for (const g of GROUPS) {
    const nCols = Math.max(...g.subs.map(s => countScreens(s.screens)));
    const top = y;
    CREATED = []; put(await flowBar(prefix, g.code, g.title, 'Default', nCols * GRID.colW + (nCols - 1) * GRID.colGap), x0, y);   // บล็อกตัวอักษร = Subheader State=Default (หน้าจริง: "A แก้ไขตารางบำรุงรักษา…")
    y += GRID.barH + GRID.gap;
    let flowBottom = top;
    const flowDone = new Set();   // บล็อกที่แบ่งเรื่องย่อย (A1 A2 …) ใช้ scenario เดียวกัน ⇒ ผังข้างจอวางครั้งเดียวต่อบล็อก (12 พ.ย. 2569)
    for (const sub of g.subs) {
      const flat = flatScreens(sub.screens, sub.code), n = flat.length, w = n * GRID.colW + (n - 1) * GRID.colGap;
      if (sub.code !== g.code) {   // แถบย่อย (B1 B2) เฉพาะเมื่อกลุ่มมีหลาย scenario · เจ้าของงานเคาะ 20 ต.ค. 2569: 1 scenario = 1 บล็อก ⇒ ไม่มีแถบย่อย ป้าย state = A.1 A.2 …
        put(await flowBar(prefix, sub.code, sub.title, 'Sub Flow', w), x0, y);
        y += GRID.barH + GRID.gap;
      }
      const sn = flowDone.has(sub.tag) ? null : scenNo(sub.tag); flowDone.add(sub.tag);
      let flowSlots = null; const byCode = {};   // รหัสจอ → เฟรมจอ (desktop ก่อน) สำหรับภาพย่อในผัง
      /* ปลั๊กอินที่ฝัง ACTIVITY (บำรุงรักษา) วาง flowchart กิจกรรมซ้ายของบล็อกแทนผัง userflow (เจ้าของงาน 6 พ.ย. 2569 "อยากให้ flowchart คู่กับ ui ไม่ใช่ user flow")
         ไม่มีภาพย่อจอ ไม่มีป้ายรหัสจอ (flowchart ไม่มีหน้าจอ) · ปลั๊กอินอื่นที่ไม่มี ACTIVITY ใช้ผัง userflow ตามเดิม */
      const act = (typeof ACTIVITY !== 'undefined' && ACTIVITY && sn != null) ? ACTIVITY.scenarios.find(x => x.n === sn) : null;
      if (opts.flow !== false && act) {
        CREATED = [];
        try {
          const fr = (await activityFrame(prefix + ' · ' + g.code + ' flowchart S' + sn, act)).frame;
          put(fr, -(fr.width + FLOW_GAP), top); flowBottom = Math.max(flowBottom, top + fr.height); flows++;
          log('  · flowchart กิจกรรม S' + sn + ' (' + act.nodes.length + ' กล่อง)');
        } catch (e) { warn('flowchart กิจกรรม S' + sn, e); const k = dropCreated(page); if (k) log('    ลบชิ้นที่ค้างจากผังที่พัง ' + k + ' ชิ้น'); }
        CREATED = [];
      } else if (opts.flow !== false && USERFLOW && sn != null && USERFLOW.scenarios[sn]) {   // ผัง userflow ซ้ายของบล็อก (ขอบขวาห่างป้าย Device FLOW_GAP)
        const codes = {}, loose = [];
        flat.forEach(({ code: c, label, ids }) => {
          const list = String(ids || '').split(/\s+/).filter(Boolean);
          if (!list.length) loose.push(c + ' ' + label);
          list.forEach(id => { (codes[id] = codes[id] || []).push(c); });
        });
        CREATED = [];
        try {
          const uf = await userflowFrame(prefix, g.code, sn, codes, loose);
          const fr = uf && uf.frame;
          if (uf) flowSlots = { slots: uf.slots, codes };
          if (fr) { put(fr, -(fr.width + FLOW_GAP), top); flowBottom = Math.max(flowBottom, top + fr.height); flows++;
            log('  · ผัง userflow S' + sn + ' (' + USERFLOW.scenarios[sn].nodes.length + ' กล่อง' + (loose.length ? ' · จอที่ยังไม่มีกล่องในผัง ' + loose.length : '') + ')'); }
        } catch (e) { warn('ผัง userflow S' + sn, e); const k = dropCreated(page); if (k) log('    ลบชิ้นที่ค้างจากผังที่พัง ' + k + ' ชิ้น'); }
        CREATED = [];
      }
      /* แถวบน: จอเดี่ยว = ป้ายจอ · เส้นทางย่อย = ป้ายชื่อเส้นทางคร่อมคอลัมน์ของตัวเอง (Sub Flow)
         แถวล่าง: ป้ายจอของเส้นทางย่อย มีเฉพาะบล็อกที่มีเส้นทางย่อย (แพตเทิร์น S20 · 10 พ.ย. 2569) */
      const hasPath = flat.some(s => s.path);
      put(await deviceLabel(prefix, 'Header', GRID.barH), 0, y);
      for (const [i, sc] of flat.entries()) {
        if (!sc.path) put(await flowBar(prefix, sc.code, sc.label, 'Sub Flow 2', GRID.colW), x0 + i * pitch, y);
        else if (sc.first) put(await flowBar(prefix, sc.pathCode, sc.path, 'Sub Flow', sc.span * GRID.colW + (sc.span - 1) * GRID.colGap), x0 + i * pitch, y);
      }
      if (hasPath) {
        y += GRID.barH + GRID.gap;
        put(await deviceLabel(prefix, 'Header', GRID.barH), 0, y);
        for (const [i, sc] of flat.entries()) if (sc.path) put(await flowBar(prefix, sc.code, sc.label, 'Sub Flow 2', GRID.colW), x0 + i * pitch, y);
      }
      y += GRID.barH + GRID.gap;
      for (const mob of (opts.devices || [false, true])) {   // devices: [false]=desktop อย่างเดียว · [true]=mobile อย่างเดียว · ไม่ส่ง=ทั้งคู่ (แถว mobile ใต้ desktop)
        MOB = mob; let h = 0; const rowY = y;
        for (const [i, { code: cd, label, fn }] of flat.entries()) {
          const x = x0 + i * pitch;
          CREATED = []; PLACE = { x, y: rowY };   // เฟรมจอไปอยู่ตำแหน่งจริงทันทีที่สร้าง · ชิ้นที่สร้างระหว่างทางถูกติดตามไว้
          try {
            PINS = []; const s = await fn(); stripDividers(s); await polish(s); repin(); await bindTones(); if (typeof AFTER_SCREEN === 'function') await AFTER_SCREEN(s);   // AFTER_SCREEN = ตัวเรียกเฉพาะปลั๊กอิน (บำรุงรักษา: ลิงก์เลขทะเบียน 6 พ.ย. 2569)
            s.name = prefix + ' / ' + cd + ' · ' + sub.tag + ' — ' + label + (mob ? ' · mobile' : '');
            if (s.setPluginData) s.setPluginData('builtAt', String(Date.now()));   // ส่งภาพไป FigJam เลือกจอที่สร้างล่าสุดตามเวลานี้ (exportShots · 9 พ.ย. 2569)
            put(s, x, rowY); h = Math.max(h, s.height); made.push(s);
            if (!byCode[cd]) byCode[cd] = s;
            log('  · ' + made.length + '/' + total + ' ' + s.name);
          } catch (e) {
            warn(cd + ' ' + label + (mob ? ' (mobile)' : ''), e);
            const k = dropCreated(page); if (k) log('    ลบชิ้นที่ค้างจากจอที่พัง ' + k + ' ชิ้น');
          }
          CREATED = []; PLACE = null;
        }
        MOB = false;
        const rowH = Math.max(h, opts.rowMin != null ? opts.rowMin : (mob ? GRID.mobH : GRID.deskH));
        CREATED = []; put(await deviceLabel(prefix, mob ? 'Mobile' : 'Desktop', rowH), 0, rowY);
        y = rowY + rowH + GRID.rowGap;
      }
      if (flowSlots) {   // ภาพย่อจอจริงในกล่องหน้าจอของผัง (จอแรกที่ผูกกับกล่องนั้น)
        let k = 0;
        for (const sl of flowSlots.slots) { const cd = (flowSlots.codes[sl.id] || [])[0]; if (cd && byCode[cd] && await fillThumb(sl.rect, byCode[cd])) k++; }
        if (flowSlots.slots.length) log('  · ภาพย่อจอในผัง ' + k + '/' + flowSlots.slots.length + ' กล่อง');
      }
      log('✓ ' + sub.code + ' ' + sub.title + ' (' + n + ' state)');
    }
    y = Math.max(y, flowBottom + GRID.rowGap);   // ผังสูงกว่าแถวจอ ⇒ บล็อกถัดไปเริ่มใต้ผัง
    y += GRID.groupGap - GRID.rowGap;
  }
  CREATED = [];
  return { made, y, flows };
}

let USERFLOW = null;
const AC = null;
const DOCS = null;
const SWIMLANE = null;
let ACTIVITY = null;
const IMAGES = null;
const INCLUDE = {};

/* ======================== ผังของทุกงาน (ฝังตอน build จาก flowchart-plugin/build.json) ======================== */
const WORKS = [{"key":"MT","name":"บำรุงรักษาตามวาระ","page":"Flowchart บำรุงรักษาตามวาระ","activity":{"src":"Diagram/01-บำรุงรักษาตามวาระ/27-บำรุงรักษา-flowchart-กิจกรรม.md","title":"บำรุงรักษาตามวาระ — flowchart กิจกรรมราย scenario","w":8904,"h":12272,"scenarios":[{"n":1,"title":"ผู้สร้างแผน สร้างแผนบำรุงรักษาประจำปี และเพิ่มยานพาหนะเข้าไตรมาส","w":1408,"h":4196,"nodes":[{"id":"S","kind":"end","label":"ผู้สร้างแผน\nเริ่มสร้างแผน\nของกองใน\nสำนักงานใหญ่","x":100,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A1","kind":"step","label":"ตั้งชื่อแผน\nและเลือก\nปีงบประมาณ","x":100,"y":380,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A2","kind":"step","label":"เปิดหน้าต่าง\nเพิ่มยานพาหนะ\nเข้าแผน","x":100,"y":620,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"ต้องค้นหา\nหรือกรอง\nไหม","x":100,"y":860,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A3","kind":"step","label":"ค้นหา หรือกรองตาม\nภาค หรือ สนง. เขต\nและประเภทยานพาหนะ","x":100,"y":1100,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A4","kind":"step","label":"เลือกยานพาหนะ\nที่ยังไม่อยู่ในแผน\nเข้าแผน\nยังไม่จัดไตรมาส","x":420,"y":1340,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A5","kind":"step","label":"เปิดไตรมาส\nแล้วเลือกยานพาหนะ\nในแผนที่ยังไม่จัด\nเข้าไตรมาสนั้น","x":420,"y":1580,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q2","kind":"decision","label":"ต้องย้าย เอาออก\nหรือลบ\nยานพาหนะไหม","x":420,"y":1820,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A6","kind":"step","label":"ย้ายไปไตรมาสอื่น\nเอาออกจากไตรมาส\nหรือลบออกจากแผน\nทีละคัน","x":420,"y":2060,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q3","kind":"decision","label":"ยานพาหนะทุกคัน\nในแผนจัดเข้า\nไตรมาสแล้วไหม","x":740,"y":2300,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"Q4","kind":"decision","label":"จะเพิ่มยานพาหนะ\nเข้าแผนอีก\nไหม","x":740,"y":2540,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A7","kind":"step","label":"กำหนดอะไหล่\nทีละคัน หรือหลายคัน\nรุ่นเดียวกันครั้งเดียว\nเบิกหรือไม่เบิก\n(S21)","x":740,"y":2780,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q5","kind":"decision","label":"ยานพาหนะทุกคัน\nในแผนกำหนดอะไหล่\nแล้วไหม","x":740,"y":3020,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"Q6","kind":"decision","label":"กรอกช่อง\nที่ต้องกรอก\nครบไหม","x":740,"y":3260,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A8","kind":"step","label":"กรอกให้ครบ","x":740,"y":3500,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A9","kind":"step","label":"บันทึกและ\nส่งอนุมัติ","x":1060,"y":3500,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A10","kind":"step","label":"แผนรออนุมัติ","x":1060,"y":3740,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E","kind":"end","label":"ผู้อนุมัติ\nตรวจแผนต่อ\n(S2)","x":1060,"y":3980,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"A1","label":"","back":false,"pts":[[188,316],[188,380]]},{"from":"A1","to":"A2","label":"","back":false,"pts":[[188,556],[188,620]]},{"from":"A2","to":"Q1","label":"","back":false,"pts":[[188,796],[188,860]]},{"from":"Q1","to":"A3","label":"ใช่","back":false,"pts":[[188,1036],[188,1100]],"lab":[198,1040]},{"from":"A3","to":"A4","label":"","back":false,"pts":[[276,1188],[508,1188],[508,1340]]},{"from":"Q1","to":"A4","label":"ไม่ใช่","back":false,"pts":[[276,948],[508,948],[508,1340]],"lab":[288,920]},{"from":"A4","to":"A5","label":"","back":false,"pts":[[508,1516],[508,1580]]},{"from":"A5","to":"Q2","label":"","back":false,"pts":[[508,1756],[508,1820]]},{"from":"Q2","to":"A6","label":"ใช่","back":false,"pts":[[508,1996],[508,2060]],"lab":[518,2000]},{"from":"A6","to":"Q3","label":"","back":false,"pts":[[596,2148],[828,2148],[828,2300]]},{"from":"Q2","to":"Q3","label":"ไม่ใช่","back":false,"pts":[[596,1908],[828,1908],[828,2300]],"lab":[608,1880]},{"from":"Q3","to":"A5","label":"ยังไม่ครบ","back":true,"pts":[[916,2388],[1260,2388],[1260,1668],[596,1668]],"lab":[928,2360]},{"from":"Q3","to":"Q4","label":"ครบ","back":false,"pts":[[828,2476],[828,2540]],"lab":[838,2480]},{"from":"Q4","to":"A2","label":"ใช่","back":true,"pts":[[916,2628],[1296,2628],[1296,708],[276,708]],"lab":[928,2600]},{"from":"Q4","to":"A7","label":"ไม่ใช่","back":false,"pts":[[828,2716],[828,2780]],"lab":[838,2720]},{"from":"A7","to":"Q5","label":"","back":false,"pts":[[828,2956],[828,3020]]},{"from":"Q5","to":"A7","label":"ยังไม่ครบ","back":true,"pts":[[916,3108],[1332,3108],[1332,2868],[916,2868]],"lab":[928,3080]},{"from":"Q5","to":"Q6","label":"ครบ","back":false,"pts":[[828,3196],[828,3260]],"lab":[838,3200]},{"from":"Q6","to":"A8","label":"ยังไม่ครบ","back":false,"pts":[[828,3436],[828,3500]],"lab":[838,3440]},{"from":"A8","to":"Q6","label":"","back":true,"pts":[[740,3588],[76,3588],[76,3348],[740,3348]]},{"from":"Q6","to":"A9","label":"ครบ","back":false,"pts":[[916,3348],[1148,3348],[1148,3500]],"lab":[928,3320]},{"from":"A9","to":"A10","label":"","back":false,"pts":[[1148,3676],[1148,3740]]},{"from":"A10","to":"E","label":"","back":false,"pts":[[1148,3916],[1148,3980]]}],"stickies":[],"gap":16,"x":64,"y":260},{"n":2,"title":"ผู้อนุมัติ ตรวจสอบและอนุมัติแผนบำรุงรักษา","w":720,"h":2036,"nodes":[{"id":"S","kind":"end","label":"ผู้อนุมัติ\nได้รับแผน\nรออนุมัติ","x":130,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A1","kind":"step","label":"เปิดแผน\nดูยานพาหนะ\nแต่ละไตรมาส","x":130,"y":380,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"อนุมัติ\nหรือส่งกลับ\nไปแก้","x":130,"y":620,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A2","kind":"step","label":"เขียนเหตุผล\nที่ส่งกลับ","x":130,"y":860,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q2","kind":"decision","label":"เขียนเหตุผล\nแล้วไหม","x":130,"y":1100,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A3","kind":"step","label":"ยืนยัน\nส่งกลับ","x":130,"y":1340,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A4","kind":"step","label":"แผนถูก\nส่งกลับไปแก้","x":130,"y":1580,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E1","kind":"end","label":"ผู้สร้างแผน\nแก้แผน\n(S19)","x":130,"y":1820,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A5","kind":"step","label":"ยืนยัน\nอนุมัติ","x":450,"y":860,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A6","kind":"step","label":"แผนอนุมัติแล้ว","x":450,"y":1100,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A7","kind":"step","label":"ระบบแจ้งจำนวน\nอะไหล่ทั้งปีให้\nSmart Inventory\nยังไม่ตัดของ","x":450,"y":1340,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E2","kind":"end","label":"ผู้ดำเนินการ\nเริ่มงาน\nรายไตรมาส\n(S6 หรือ S9)","x":450,"y":1580,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"A1","label":"","back":false,"pts":[[218,316],[218,380]]},{"from":"A1","to":"Q1","label":"","back":false,"pts":[[218,556],[218,620]]},{"from":"Q1","to":"A2","label":"ส่งกลับไปแก้","back":false,"pts":[[218,796],[218,860]],"lab":[228,800]},{"from":"A2","to":"Q2","label":"","back":false,"pts":[[218,1036],[218,1100]]},{"from":"Q2","to":"A2","label":"ยัง","back":true,"pts":[[130,1188],[106,1188],[106,948],[130,948]],"lab":[142,1160]},{"from":"Q2","to":"A3","label":"แล้ว","back":false,"pts":[[218,1276],[218,1340]],"lab":[228,1280]},{"from":"A3","to":"A4","label":"","back":false,"pts":[[218,1516],[218,1580]]},{"from":"A4","to":"E1","label":"","back":false,"pts":[[218,1756],[218,1820]]},{"from":"Q1","to":"A5","label":"อนุมัติ","back":false,"pts":[[306,708],[538,708],[538,860]],"lab":[318,680]},{"from":"A5","to":"A6","label":"","back":false,"pts":[[538,1036],[538,1100]]},{"from":"A6","to":"A7","label":"","back":false,"pts":[[538,1276],[538,1340]]},{"from":"A7","to":"E2","label":"","back":false,"pts":[[538,1516],[538,1580]]}],"stickies":[],"gap":16,"x":1632,"y":260},{"n":19,"title":"ผู้สร้างแผน แก้ไขแผนบำรุงรักษา แล้วส่งอนุมัติใหม่","w":720,"h":2036,"nodes":[{"id":"S","kind":"end","label":"ผู้สร้างแผน\nเริ่มแก้แผน","x":130,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"Q1","kind":"decision","label":"แผนนี้\nยังแก้ได้ไหม","x":130,"y":380,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"E1","kind":"end","label":"ดูได้อย่างเดียว","x":450,"y":620,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A2","kind":"step","label":"แก้ชื่อแผน\nเพิ่มยานพาหนะเข้าแผน\nจัด ย้าย เอาออก\nหรือลบ ยานพาหนะ\n(แบบ S1)","x":130,"y":620,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q3","kind":"decision","label":"บันทึก\nหรือออก\nไม่บันทึก","x":130,"y":860,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A4","kind":"step","label":"ยืนยันออก\nไม่เก็บที่แก้","x":130,"y":1100,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E2","kind":"end","label":"แผนเหมือนเดิม","x":130,"y":1340,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A5","kind":"step","label":"ยืนยันการแก้\nและส่ง\nอนุมัติใหม่","x":450,"y":1100,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q4","kind":"decision","label":"บันทึก\nสำเร็จไหม","x":450,"y":1340,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A6","kind":"step","label":"แผนรออนุมัติ","x":450,"y":1580,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E3","kind":"end","label":"ผู้อนุมัติ\nตรวจแผนต่อ\n(S2)","x":450,"y":1820,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"Q1","label":"","back":false,"pts":[[218,316],[218,380]]},{"from":"Q1","to":"E1","label":"ไม่ได้","back":false,"pts":[[306,468],[538,468],[538,620]],"lab":[318,440]},{"from":"Q1","to":"A2","label":"ได้","back":false,"pts":[[218,556],[218,620]],"lab":[228,560]},{"from":"A2","to":"Q3","label":"","back":false,"pts":[[218,796],[218,860]]},{"from":"Q3","to":"A4","label":"ออก","back":false,"pts":[[218,1036],[218,1100]],"lab":[228,1040]},{"from":"A4","to":"E2","label":"","back":false,"pts":[[218,1276],[218,1340]]},{"from":"Q3","to":"A5","label":"บันทึก","back":false,"pts":[[306,948],[538,948],[538,1100]],"lab":[318,920]},{"from":"A5","to":"Q4","label":"","back":false,"pts":[[538,1276],[538,1340]]},{"from":"Q4","to":"A2","label":"ไม่สำเร็จ","back":true,"pts":[[538,1516],[538,1548],[106,1548],[106,708],[130,708]],"lab":[548,1520]},{"from":"Q4","to":"A6","label":"สำเร็จ","back":false,"pts":[[538,1516],[538,1580]],"lab":[548,1520]},{"from":"A6","to":"E3","label":"","back":false,"pts":[[538,1756],[538,1820]]}],"stickies":[],"gap":16,"x":2512,"y":260},{"n":20,"title":"ผู้สร้างแผน ลบแผนบำรุงรักษา","w":920,"h":1316,"nodes":[{"id":"S","kind":"end","label":"ผู้สร้างแผน\nเริ่มลบแผน","x":40,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"Q1","kind":"decision","label":"แผนยัง\nไม่ได้อนุมัติ\nใช่ไหม","x":40,"y":380,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"E1","kind":"end","label":"ลบไม่ได้\nแก้แผนแทน\n(S19)","x":40,"y":620,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"Q2","kind":"decision","label":"ยืนยัน\nลบไหม","x":360,"y":620,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"E2","kind":"end","label":"แผนยังอยู่","x":680,"y":860,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A2","kind":"step","label":"แผนถูกลบ\nออกจากรายการ","x":360,"y":860,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E3","kind":"end","label":"จบ","x":360,"y":1100,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"Q1","label":"","back":false,"pts":[[128,316],[128,380]]},{"from":"Q1","to":"E1","label":"อนุมัติแล้ว","back":false,"pts":[[128,556],[128,620]],"lab":[138,560]},{"from":"Q1","to":"Q2","label":"ยังไม่อนุมัติ","back":false,"pts":[[216,468],[448,468],[448,620]],"lab":[228,440]},{"from":"Q2","to":"E2","label":"ไม่ลบ","back":false,"pts":[[536,708],[768,708],[768,860]],"lab":[548,680]},{"from":"Q2","to":"A2","label":"ลบ","back":false,"pts":[[448,796],[448,860]],"lab":[458,800]},{"from":"A2","to":"E3","label":"","back":false,"pts":[[448,1036],[448,1100]]}],"stickies":[],"gap":16,"x":3392,"y":260},{"n":21,"title":"ผู้สร้างแผน จัดการอะไหล่ของยานพาหนะแต่ละคันในแผน","w":1372,"h":3476,"nodes":[{"id":"S","kind":"end","label":"ผู้สร้างแผน\nเริ่มจากยานพาหนะ\nในแผน\n(S1 หรือ S19)","x":100,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A1","kind":"step","label":"เลือกยานพาหนะ\nทีละคัน หรือติ๊ก\nหลายคันที่จะ\nกำหนดอะไหล่","x":100,"y":380,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q0","kind":"decision","label":"ติ๊กหลายคัน\nที่ต่างรุ่นกัน\nไหม","x":100,"y":620,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A0","kind":"step","label":"ตรวจว่าอะไหล่\nใช้ได้กับทุกรุ่น\nตามที่ระบบเตือน","x":100,"y":860,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A2","kind":"step","label":"เลือกว่าน้ำมัน\nไฮดรอลิก\nจะเก็บตัวอย่าง\nเปลี่ยน\nหรือทั้งสองอย่าง","x":420,"y":1100,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"เปลี่ยนน้ำมัน\nไหม","x":420,"y":1340,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A3","kind":"step","label":"ใส่เบอร์น้ำมัน\nรหัส\nและจำนวนลิตร","x":420,"y":1580,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"QD","kind":"decision","label":"เบิกอะไหล่\nให้ยานพาหนะ\nที่เลือกไหม","x":740,"y":1820,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A7","kind":"step","label":"บันทึกว่า\nไม่เบิกอะไหล่\nไม่รวมเข้ายอด\nของไตรมาส","x":1060,"y":2060,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q4","kind":"decision","label":"มียานพาหนะคันอื่น\nที่ต้องกำหนด\nไหม","x":740,"y":3020,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"Q2","kind":"decision","label":"อะไหล่\nมีในคลังไหม","x":740,"y":2060,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A4","kind":"step","label":"เลือกไส้กรอง\nหรืออะไหล่\nจากคลัง","x":740,"y":2300,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A5","kind":"step","label":"เพิ่มอะไหล่เอง\nชื่อ ยี่ห้อ รุ่น\nรหัส จำนวน\nหน่วย","x":1060,"y":2300,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q3","kind":"decision","label":"อะไหล่ครบ\nและจำนวน\nถูกไหม","x":740,"y":2540,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A6","kind":"step","label":"บันทึกอะไหล่\nลงทุกคันที่เลือก\nรวมเข้ายอด\nของไตรมาส","x":740,"y":2780,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E","kind":"end","label":"กลับไปจัดยานพาหนะต่อ\n(S1 หรือ S19)","x":740,"y":3260,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"A1","label":"","back":false,"pts":[[188,316],[188,380]]},{"from":"A1","to":"Q0","label":"","back":false,"pts":[[188,556],[188,620]]},{"from":"Q0","to":"A0","label":"ใช่","back":false,"pts":[[188,796],[188,860]],"lab":[198,800]},{"from":"A0","to":"A2","label":"","back":false,"pts":[[276,948],[508,948],[508,1100]]},{"from":"Q0","to":"A2","label":"ไม่ใช่","back":false,"pts":[[276,708],[508,708],[508,1100]],"lab":[288,680]},{"from":"A2","to":"Q1","label":"","back":false,"pts":[[508,1276],[508,1340]]},{"from":"Q1","to":"A3","label":"เปลี่ยน","back":false,"pts":[[508,1516],[508,1580]],"lab":[518,1520]},{"from":"A3","to":"QD","label":"","back":false,"pts":[[596,1668],[828,1668],[828,1820]]},{"from":"Q1","to":"QD","label":"ไม่เปลี่ยน","back":false,"pts":[[596,1428],[828,1428],[828,1820]],"lab":[608,1400]},{"from":"QD","to":"A7","label":"ไม่เบิก","back":false,"pts":[[916,1908],[1148,1908],[1148,2060]],"lab":[928,1880]},{"from":"A7","to":"Q4","label":"","back":false,"pts":[[1236,2148],[1260,2148],[1260,3108],[916,3108]]},{"from":"QD","to":"Q2","label":"เบิก","back":false,"pts":[[828,1996],[828,2060]],"lab":[838,2000]},{"from":"Q2","to":"A4","label":"มี","back":false,"pts":[[828,2236],[828,2300]],"lab":[838,2240]},{"from":"Q2","to":"A5","label":"ไม่มี","back":false,"pts":[[828,2236],[828,2268],[1148,2268],[1148,2300]],"lab":[838,2240]},{"from":"A4","to":"Q3","label":"","back":false,"pts":[[828,2476],[828,2540]]},{"from":"A5","to":"Q3","label":"","back":false,"pts":[[1148,2476],[1148,2508],[828,2508],[828,2540]]},{"from":"Q3","to":"Q2","label":"ยังไม่ครบ","back":true,"pts":[[740,2628],[76,2628],[76,2148],[740,2148]],"lab":[752,2600]},{"from":"Q3","to":"A6","label":"ครบ","back":false,"pts":[[828,2716],[828,2780]],"lab":[838,2720]},{"from":"A6","to":"Q4","label":"","back":false,"pts":[[828,2956],[828,3020]]},{"from":"Q4","to":"A1","label":"มี","back":true,"pts":[[916,3108],[1296,3108],[1296,468],[276,468]],"lab":[928,3080]},{"from":"Q4","to":"E","label":"ไม่มี","back":false,"pts":[[828,3196],[828,3260]],"lab":[838,3200]}],"stickies":[],"gap":16,"x":4472,"y":260},{"n":4,"title":"ผู้ดำเนินการ ดูอะไหล่และความคืบหน้าของแผนที่อนุมัติแล้ว (แดชบอร์ด)","w":920,"h":2276,"nodes":[{"id":"S","kind":"end","label":"ผู้ดำเนินการเปิด\nแดชบอร์ด\nแผนที่\nอนุมัติแล้ว","x":40,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"Q1","kind":"decision","label":"อยากดู\nแบบไหน","x":40,"y":380,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A1","kind":"step","label":"ดูอะไหล่\nรวมทุกแผน\nตามรายการ","x":40,"y":620,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A2","kind":"step","label":"ดูอะไหล่\nของยานพาหนะ\nทีละคัน","x":360,"y":620,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A3","kind":"step","label":"ดูแต่ละแผน\nรายไตรมาส\nแผนเดินทาง\nและคันที่เสร็จแล้ว","x":680,"y":620,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q4","kind":"decision","label":"ต้องดู\nไตรมาสนั้น\nต่อไหม","x":680,"y":860,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"E1","kind":"end","label":"เปิดหน้าไตรมาส\nของแผน\n(S6)","x":680,"y":1100,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"Q2","kind":"decision","label":"ต้องค้นหา\nหรือกรองไหม","x":40,"y":1100,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A4","kind":"step","label":"ค้นหาชื่อ\nหรือรหัสอะไหล่\nกรองปี หน่วยงาน\nเขต และแผน","x":40,"y":1340,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q3","kind":"decision","label":"ต้องส่งออก\nไหม","x":360,"y":1580,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A5","kind":"step","label":"เลือก PDF\nหรือ Excel\nตามตัวกรอง\nหรือทั้งหมด","x":360,"y":1820,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E2","kind":"end","label":"ได้ไฟล์รายงาน","x":360,"y":2060,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"E3","kind":"end","label":"ดูจบแล้ว","x":680,"y":1820,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"Q1","label":"","back":false,"pts":[[128,316],[128,380]]},{"from":"Q1","to":"A1","label":"รวมตามรายการ","back":false,"pts":[[128,556],[128,620]],"lab":[138,560]},{"from":"Q1","to":"A2","label":"แยกรายคัน","back":false,"pts":[[216,468],[448,468],[448,620]],"lab":[228,440]},{"from":"Q1","to":"A3","label":"ความคืบหน้า","back":false,"pts":[[216,468],[768,468],[768,620]],"lab":[228,440]},{"from":"A3","to":"Q4","label":"","back":false,"pts":[[768,796],[768,860]]},{"from":"Q4","to":"E1","label":"ใช่","back":false,"pts":[[768,1036],[768,1100]],"lab":[778,1040]},{"from":"Q4","to":"Q2","label":"ไม่ใช่","back":false,"pts":[[680,948],[128,948],[128,1100]],"lab":[692,920]},{"from":"A1","to":"Q2","label":"","back":false,"pts":[[128,796],[128,1100]]},{"from":"A2","to":"Q2","label":"","back":false,"pts":[[448,796],[448,1068],[128,1068],[128,1100]]},{"from":"Q2","to":"A4","label":"ใช่","back":false,"pts":[[128,1276],[128,1340]],"lab":[138,1280]},{"from":"A4","to":"Q3","label":"","back":false,"pts":[[216,1428],[448,1428],[448,1580]]},{"from":"Q2","to":"Q3","label":"ไม่ใช่","back":false,"pts":[[216,1188],[448,1188],[448,1580]],"lab":[228,1160]},{"from":"Q3","to":"A5","label":"ใช่","back":false,"pts":[[448,1756],[448,1820]],"lab":[458,1760]},{"from":"A5","to":"E2","label":"","back":false,"pts":[[448,1996],[448,2060]]},{"from":"Q3","to":"E3","label":"ไม่ใช่","back":false,"pts":[[536,1668],[768,1668],[768,1820]],"lab":[548,1640]}],"stickies":[],"gap":16,"x":6004,"y":260},{"n":6,"title":"ผู้ดำเนินการ ทำแผนเดินทาง (ดำเนินการเอง)","w":1052,"h":3476,"nodes":[{"id":"S","kind":"end","label":"ผู้ดำเนินการเริ่ม\nเปิดไตรมาส\nของแผน","x":100,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"Q1","kind":"decision","label":"ต้องปรับยานพาหนะ\nในไตรมาสไหม","x":100,"y":380,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"Q5","kind":"decision","label":"ยานพาหนะทุกคัน\nในไตรมาส\nปิดงานแล้วไหม","x":100,"y":620,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A1","kind":"step","label":"เพิ่มยานพาหนะรายคัน แก้\nหรือเอายานพาหนะออก\nจากไตรมาส","x":100,"y":860,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A9","kind":"step","label":"เพิ่มยานพาหนะ\nเข้าไตรมาสไม่ได้","x":420,"y":860,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q2","kind":"decision","label":"ยังมียานพาหนะ\nที่ไม่อยู่ใน\nแผนเดินทางไหม","x":420,"y":1100,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"E1","kind":"end","label":"สร้างแผนเดินทาง\nเพิ่มไม่ได้","x":740,"y":1340,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A2","kind":"step","label":"สร้าง\nแผนเดินทาง","x":420,"y":1340,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A3","kind":"step","label":"เลือกยานพาหนะ\nของไตรมาส\nยานพาหนะที่อยู่แผนอื่น\nเลือกไม่ได้","x":420,"y":1580,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q3","kind":"decision","label":"ต้องเอายานพาหนะ\nออกไหม","x":420,"y":1820,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A4","kind":"step","label":"เอายานพาหนะออก\nยานพาหนะกลับไป\nให้เลือกได้","x":420,"y":2060,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A5","kind":"step","label":"แก้ผู้ดูแล สถานที่\nและวันดำเนินการ\nในช่วงวันเดินทาง\nถ้าต้องการ","x":740,"y":2060,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A6","kind":"step","label":"ตั้งชื่อ\nแผนเดินทาง\nช่วงวัน\nและพนักงาน","x":740,"y":2300,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q4","kind":"decision","label":"กรอกช่อง\nที่ต้องกรอก\nครบไหม","x":740,"y":2540,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A7","kind":"step","label":"ยืนยันสร้าง\nแผนเดินทาง","x":740,"y":2780,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A8","kind":"step","label":"แผนเดินทาง\nรออนุมัติ","x":740,"y":3020,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E2","kind":"end","label":"ผู้อนุมัติ\nตรวจแผนเดินทาง\n(S7)","x":740,"y":3260,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"Q1","label":"","back":false,"pts":[[188,316],[188,380]]},{"from":"Q1","to":"Q5","label":"ใช่","back":false,"pts":[[188,556],[188,620]],"lab":[198,560]},{"from":"Q5","to":"A1","label":"ยังไม่ครบ","back":false,"pts":[[188,796],[188,860]],"lab":[198,800]},{"from":"Q5","to":"A9","label":"ครบแล้ว รวม<br/>บำรุงรักษาไม่ได้","back":false,"pts":[[276,708],[508,708],[508,860]],"lab":[288,680]},{"from":"A1","to":"Q2","label":"","back":false,"pts":[[188,1036],[188,1068],[508,1068],[508,1100]]},{"from":"A9","to":"Q2","label":"","back":false,"pts":[[508,1036],[508,1100]]},{"from":"Q1","to":"Q2","label":"ไม่ใช่","back":false,"pts":[[276,468],[940,468],[940,1188],[596,1188]],"lab":[288,440]},{"from":"Q2","to":"E1","label":"ไม่มี","back":false,"pts":[[596,1188],[828,1188],[828,1340]],"lab":[608,1160]},{"from":"Q2","to":"A2","label":"มี","back":false,"pts":[[508,1276],[508,1340]],"lab":[518,1280]},{"from":"A2","to":"A3","label":"","back":false,"pts":[[508,1516],[508,1580]]},{"from":"A3","to":"Q3","label":"","back":false,"pts":[[508,1756],[508,1820]]},{"from":"Q3","to":"A4","label":"ใช่","back":false,"pts":[[508,1996],[508,2060]],"lab":[518,2000]},{"from":"A4","to":"A3","label":"","back":true,"pts":[[420,2148],[76,2148],[76,1668],[420,1668]]},{"from":"Q3","to":"A5","label":"ไม่ใช่","back":false,"pts":[[596,1908],[828,1908],[828,2060]],"lab":[608,1880]},{"from":"A5","to":"A6","label":"","back":false,"pts":[[828,2236],[828,2300]]},{"from":"A6","to":"Q4","label":"","back":false,"pts":[[828,2476],[828,2540]]},{"from":"Q4","to":"A6","label":"ยังไม่ครบ","back":true,"pts":[[916,2628],[976,2628],[976,2388],[916,2388]],"lab":[928,2600]},{"from":"Q4","to":"A7","label":"ครบ","back":false,"pts":[[828,2716],[828,2780]],"lab":[838,2720]},{"from":"A7","to":"A8","label":"","back":false,"pts":[[828,2956],[828,3020]]},{"from":"A8","to":"E2","label":"","back":false,"pts":[[828,3196],[828,3260]]}],"stickies":[],"gap":16,"x":7084,"y":260},{"n":9,"title":"ผู้ดำเนินการ สร้างแผนเดินทางจ้างดำเนินการ (vendor)","w":720,"h":2036,"nodes":[{"id":"S","kind":"end","label":"ผู้ดำเนินการเริ่ม\nสร้างแผนเดินทาง\nแบบจ้าง","x":242,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A1","kind":"step","label":"เลือกผู้รับจ้าง\nและใส่\nเลขที่สัญญา","x":242,"y":380,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A2","kind":"step","label":"เลือกยานพาหนะ\nของไตรมาส\nยานพาหนะที่อยู่แผนอื่น\nเลือกไม่ได้","x":242,"y":620,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A3","kind":"step","label":"เลือกช่วงวันทำงาน\nแก้ผู้ดูแล สถานที่\nและวันดำเนินการ\nของยานพาหนะ","x":242,"y":860,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"กรอกช่อง\nที่ต้องกรอก\nครบไหม","x":242,"y":1100,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A4","kind":"step","label":"ยืนยันสร้าง\nแผนเดินทาง","x":242,"y":1340,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A5","kind":"step","label":"แผนเดินทาง\nรออนุมัติ","x":242,"y":1580,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E","kind":"end","label":"ผู้อนุมัติ\nตรวจแผนเดินทาง\n(S7)","x":242,"y":1820,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"A1","label":"","back":false,"pts":[[330,316],[330,380]]},{"from":"A1","to":"A2","label":"","back":false,"pts":[[330,556],[330,620]]},{"from":"A2","to":"A3","label":"","back":false,"pts":[[330,796],[330,860]]},{"from":"A3","to":"Q1","label":"","back":false,"pts":[[330,1036],[330,1100]]},{"from":"Q1","to":"A1","label":"ยังไม่ครบ","back":true,"pts":[[418,1188],[442,1188],[442,468],[418,468]],"lab":[430,1160]},{"from":"Q1","to":"A4","label":"ครบ","back":false,"pts":[[330,1276],[330,1340]],"lab":[340,1280]},{"from":"A4","to":"A5","label":"","back":false,"pts":[[330,1516],[330,1580]]},{"from":"A5","to":"E","label":"","back":false,"pts":[[330,1756],[330,1820]]}],"stickies":[],"gap":16,"x":64,"y":4616},{"n":7,"title":"ผู้อนุมัติ ตรวจสอบและอนุมัติแผนเดินทาง","w":720,"h":2036,"nodes":[{"id":"S","kind":"end","label":"ผู้อนุมัติ\nได้รับแผนเดินทาง\nรออนุมัติ","x":130,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A1","kind":"step","label":"เปิดแผนเดินทาง\nตรวจดู","x":130,"y":380,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"อนุมัติ\nหรือส่งกลับ\nไปแก้","x":130,"y":620,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A2","kind":"step","label":"เขียนเหตุผล\nที่ส่งกลับ","x":130,"y":860,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q2","kind":"decision","label":"เขียนเหตุผล\nแล้วไหม","x":130,"y":1100,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A3","kind":"step","label":"ยืนยัน\nส่งกลับ","x":130,"y":1340,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A4","kind":"step","label":"แผนเดินทาง\nถูกส่งกลับไปแก้","x":130,"y":1580,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E1","kind":"end","label":"ผู้ดำเนินการแก้\nแผนเดินทาง\n(S6)","x":130,"y":1820,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A5","kind":"step","label":"ยืนยัน\nอนุมัติ","x":450,"y":860,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A6","kind":"step","label":"แผนเดินทาง\nอนุมัติแล้ว","x":450,"y":1100,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A7","kind":"step","label":"ระบบแจ้ง กรย.\nและผู้ดูแล\nยานพาหนะ","x":450,"y":1340,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E2","kind":"end","label":"กรย. และ\nผู้ดูแลยานพาหนะ\nได้รับแจ้ง (S8)","x":450,"y":1580,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"A1","label":"","back":false,"pts":[[218,316],[218,380]]},{"from":"A1","to":"Q1","label":"","back":false,"pts":[[218,556],[218,620]]},{"from":"Q1","to":"A2","label":"ส่งกลับไปแก้","back":false,"pts":[[218,796],[218,860]],"lab":[228,800]},{"from":"A2","to":"Q2","label":"","back":false,"pts":[[218,1036],[218,1100]]},{"from":"Q2","to":"A2","label":"ยัง","back":true,"pts":[[130,1188],[106,1188],[106,948],[130,948]],"lab":[142,1160]},{"from":"Q2","to":"A3","label":"แล้ว","back":false,"pts":[[218,1276],[218,1340]],"lab":[228,1280]},{"from":"A3","to":"A4","label":"","back":false,"pts":[[218,1516],[218,1580]]},{"from":"A4","to":"E1","label":"","back":false,"pts":[[218,1756],[218,1820]]},{"from":"Q1","to":"A5","label":"อนุมัติ","back":false,"pts":[[306,708],[538,708],[538,860]],"lab":[318,680]},{"from":"A5","to":"A6","label":"","back":false,"pts":[[538,1036],[538,1100]]},{"from":"A6","to":"A7","label":"","back":false,"pts":[[538,1276],[538,1340]]},{"from":"A7","to":"E2","label":"","back":false,"pts":[[538,1516],[538,1580]]}],"stickies":[],"gap":16,"x":944,"y":4616},{"n":8,"title":"กรย. และผู้ดูแลยานพาหนะ ได้รับแจ้งเตือนแผนเดินทาง","w":720,"h":1316,"nodes":[{"id":"S","kind":"end","label":"แผนเดินทาง\nอนุมัติแล้ว","x":100,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A1","kind":"step","label":"ระบบแจ้ง กรย.\nและผู้ดูแลยานพาหนะ\nของแต่ละคัน","x":100,"y":380,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"ใครเป็น\nคนเปิดดู","x":100,"y":620,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A2","kind":"step","label":"ดูแผนเดินทาง\nเห็นยานพาหนะ\nทุกคันในใบ","x":100,"y":860,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A3","kind":"step","label":"ดูแผนเดินทาง\nเห็นเฉพาะยานพาหนะ\nที่ตนดูแล","x":420,"y":860,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E","kind":"end","label":"รู้วันและที่\nที่หน่วยงานผู้ดำเนินการ\nหรือผู้รับจ้างจะมา\n(ต่อ S10 หรือ S23)","x":100,"y":1100,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"A1","label":"","back":false,"pts":[[188,316],[188,380]]},{"from":"A1","to":"Q1","label":"","back":false,"pts":[[188,556],[188,620]]},{"from":"Q1","to":"A2","label":"กรย.","back":false,"pts":[[188,796],[188,860]],"lab":[198,800]},{"from":"Q1","to":"A3","label":"ผู้ดูแลยานพาหนะ","back":false,"pts":[[276,708],[508,708],[508,860]],"lab":[288,680]},{"from":"A2","to":"E","label":"","back":false,"pts":[[188,1036],[188,1100]]},{"from":"A3","to":"E","label":"","back":false,"pts":[[508,1036],[508,1068],[188,1068],[188,1100]]}],"stickies":[],"gap":16,"x":1824,"y":4616},{"n":10,"title":"ผู้ดำเนินการ บันทึกงานบำรุงรักษารายคัน","w":1408,"h":4916,"nodes":[{"id":"S","kind":"end","label":"ผู้ดำเนินการเริ่ม\nแผนเดินทาง\nอนุมัติแล้ว","x":100,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A0","kind":"step","label":"ไปจุดนัด\nรับอะไหล่\n(ทำนอกระบบ)","x":100,"y":380,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q7","kind":"decision","label":"ต้องส่งออก\nแผนเดินทาง\nไหม","x":100,"y":620,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A11","kind":"step","label":"เลือก PDF\nหรือ Excel\nได้ไฟล์ยานพาหนะ\nและอะไหล่","x":100,"y":860,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q0","kind":"decision","label":"ต้องแก้\nยานพาหนะในแผน\nเดินทางไหม","x":420,"y":1100,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A1","kind":"step","label":"แก้ผู้ดูแล สถานที่\nและวันดำเนินการ\nของยานพาหนะ","x":420,"y":1340,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A2","kind":"step","label":"เอายานพาหนะออก\nจาก\nแผนเดินทาง","x":740,"y":1340,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A3","kind":"step","label":"เลือกยานพาหนะ\nที่ยังทำ\nไม่เสร็จ","x":740,"y":1580,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"บำรุงรักษา\nคันนี้ได้ไหม","x":740,"y":1820,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A4","kind":"step","label":"เริ่มงาน\nยานพาหนะอยู่ระหว่าง\nบำรุงรักษา","x":740,"y":2060,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A5","kind":"step","label":"ขั้นที่ 1\nตรวจสภาพยานพาหนะ\nก่อนบำรุงรักษา\nและลงชื่อ","x":740,"y":2300,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q2","kind":"decision","label":"ลงชื่อ\nครบไหม","x":740,"y":2540,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"Q3","kind":"decision","label":"ทำต่อได้ไหม","x":740,"y":2780,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A6","kind":"step","label":"ตรวจ บำรุง\nและเก็บตัวอย่าง\nน้ำมัน\n(ทำนอกระบบ)","x":740,"y":3020,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A7","kind":"step","label":"ขั้นที่ 2\nสรุปงาน\nอะไหล่ที่ใช้จริง\nศูนย์ต้นทุน\nและน้ำมัน","x":740,"y":3260,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q4","kind":"decision","label":"ทำต่อได้ไหม","x":740,"y":3500,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"Q5","kind":"decision","label":"กรอกครบไหม","x":740,"y":3740,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A8","kind":"step","label":"ปิดงาน\nยานพาหนะคันนี้เสร็จ\nถ้าเก็บน้ำมัน\nจะรอผลตรวจ","x":740,"y":3980,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A10","kind":"step","label":"ระบบแจ้ง\nผู้ดูแลยานพาหนะ\nให้รับทราบผล\n(S13)","x":740,"y":4220,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A9","kind":"step","label":"ใส่สาเหตุ\nและยืนยัน\nอะไหล่ที่ส่งคืน\nยานพาหนะคันนี้ทำ\nไม่ได้","x":1060,"y":3740,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q6","kind":"decision","label":"ยังมียานพาหนะคันอื่น\nในแผนไหม","x":740,"y":4460,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"E","kind":"end","label":"ทำครบทุกคัน\nคันที่ทำไม่ได้\nย้ายไตรมาส\n(S25)","x":740,"y":4700,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"A0","label":"","back":false,"pts":[[188,316],[188,380]]},{"from":"A0","to":"Q7","label":"","back":false,"pts":[[188,556],[188,620]]},{"from":"Q7","to":"A11","label":"ใช่","back":false,"pts":[[188,796],[188,860]],"lab":[198,800]},{"from":"A11","to":"Q0","label":"","back":false,"pts":[[276,948],[508,948],[508,1100]]},{"from":"Q7","to":"Q0","label":"ไม่ใช่","back":false,"pts":[[276,708],[508,708],[508,1100]],"lab":[288,680]},{"from":"Q0","to":"A1","label":"แก้ข้อมูล","back":false,"pts":[[508,1276],[508,1340]],"lab":[518,1280]},{"from":"Q0","to":"A2","label":"เอายานพาหนะออก","back":false,"pts":[[596,1188],[828,1188],[828,1340]],"lab":[608,1160]},{"from":"A1","to":"A3","label":"","back":false,"pts":[[508,1516],[508,1548],[828,1548],[828,1580]]},{"from":"A2","to":"A3","label":"","back":false,"pts":[[828,1516],[828,1580]]},{"from":"Q0","to":"A3","label":"ไม่ต้อง","back":false,"pts":[[596,1188],[1260,1188],[1260,1668],[916,1668]],"lab":[608,1160]},{"from":"A3","to":"Q1","label":"","back":false,"pts":[[828,1756],[828,1820]]},{"from":"Q1","to":"A4","label":"ได้","back":false,"pts":[[828,1996],[828,2060]],"lab":[838,2000]},{"from":"A4","to":"A5","label":"","back":false,"pts":[[828,2236],[828,2300]]},{"from":"A5","to":"Q2","label":"","back":false,"pts":[[828,2476],[828,2540]]},{"from":"Q2","to":"A5","label":"ยังไม่ครบ","back":true,"pts":[[916,2628],[1296,2628],[1296,2388],[916,2388]],"lab":[928,2600]},{"from":"Q2","to":"Q3","label":"ครบ","back":false,"pts":[[828,2716],[828,2780]],"lab":[838,2720]},{"from":"Q3","to":"A6","label":"ได้","back":false,"pts":[[828,2956],[828,3020]],"lab":[838,2960]},{"from":"A6","to":"A7","label":"","back":false,"pts":[[828,3196],[828,3260]]},{"from":"A7","to":"Q4","label":"","back":false,"pts":[[828,3436],[828,3500]]},{"from":"Q4","to":"Q5","label":"ได้","back":false,"pts":[[828,3676],[828,3740]],"lab":[838,3680]},{"from":"Q5","to":"A7","label":"ยังไม่ครบ","back":true,"pts":[[740,3828],[76,3828],[76,3348],[740,3348]],"lab":[752,3800]},{"from":"Q5","to":"A8","label":"ครบ","back":false,"pts":[[828,3916],[828,3980]],"lab":[838,3920]},{"from":"A8","to":"A10","label":"","back":false,"pts":[[828,4156],[828,4220]]},{"from":"Q1","to":"A9","label":"ไม่ได้","back":false,"pts":[[916,1908],[1148,1908],[1148,3740]],"lab":[928,1880]},{"from":"Q3","to":"A9","label":"ไม่ได้","back":false,"pts":[[916,2868],[1148,2868],[1148,3740]],"lab":[928,2840]},{"from":"Q4","to":"A9","label":"ไม่ได้","back":false,"pts":[[916,3588],[1148,3588],[1148,3740]],"lab":[928,3560]},{"from":"A9","to":"A10","label":"","back":false,"pts":[[1148,3916],[1148,4188],[828,4188],[828,4220]]},{"from":"A10","to":"Q6","label":"","back":false,"pts":[[828,4396],[828,4460]]},{"from":"Q6","to":"A3","label":"มี","back":true,"pts":[[916,4548],[1332,4548],[1332,1668],[916,1668]],"lab":[928,4520]},{"from":"Q6","to":"E","label":"ไม่มี","back":false,"pts":[[828,4636],[828,4700]],"lab":[838,4640]}],"stickies":[],"gap":16,"x":2704,"y":4616},{"n":23,"title":"ผู้รับจ้าง บันทึกงานรายคันและส่งตรวจงาน","w":1444,"h":4916,"nodes":[{"id":"S","kind":"end","label":"ผู้รับจ้างเริ่ม\nแผนเดินทางจ้าง\nอนุมัติแล้ว","x":136,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"Q7","kind":"decision","label":"ต้องส่งออก\nแผนเดินทาง\nไหม","x":136,"y":380,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A11","kind":"step","label":"เลือก PDF\nหรือ Excel\nได้ไฟล์ยานพาหนะ\nและอะไหล่","x":136,"y":620,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A1","kind":"step","label":"เลือกยานพาหนะ\nที่ยังทำไม่เสร็จ\nดูข้อมูลได้\nแก้ไม่ได้","x":456,"y":860,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"บำรุงรักษา\nคันนี้ได้ไหม","x":456,"y":1100,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A2","kind":"step","label":"เริ่มงาน\nยานพาหนะอยู่ระหว่าง\nบำรุงรักษา","x":456,"y":1340,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A3","kind":"step","label":"ขั้นที่ 1\nตรวจสภาพยานพาหนะ\nก่อนบำรุงรักษา\nและลงชื่อ","x":456,"y":1580,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q2","kind":"decision","label":"ลงชื่อ\nครบไหม","x":456,"y":1820,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"Q3","kind":"decision","label":"ทำต่อได้ไหม","x":456,"y":2060,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A4","kind":"step","label":"ตรวจ บำรุง\nและเก็บตัวอย่าง\nน้ำมัน\n(ทำนอกระบบ)","x":456,"y":2300,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A5","kind":"step","label":"ขั้นที่ 2\nสรุปงาน\nอะไหล่ที่ใช้จริง\nและน้ำมัน\nไม่มีค่าใช้จ่าย","x":456,"y":2540,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q4","kind":"decision","label":"ทำต่อได้ไหม","x":456,"y":2780,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"Q5","kind":"decision","label":"กรอกครบไหม","x":456,"y":3020,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A6","kind":"step","label":"ปิดงาน\nยานพาหนะคันนี้\nดำเนินการ\nบำรุงรักษาแล้ว","x":456,"y":3260,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A7","kind":"step","label":"ใส่สาเหตุ\nและยืนยัน\nอะไหล่ที่ส่งคืน\nแจ้งบำรุงรักษา\nไม่ได้","x":776,"y":3020,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q6","kind":"decision","label":"ต้องแก้อะไหล่\nหรือภาพไหม","x":456,"y":3500,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A8","kind":"step","label":"แก้ เพิ่ม\nหรือเอาอะไหล่ออก\nและเปลี่ยนภาพ","x":456,"y":3740,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A9","kind":"step","label":"ส่งตรวจงาน\nยานพาหนะคันนี้\nรอตรวจรับ","x":776,"y":3980,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q8","kind":"decision","label":"ผ่าน\nการตรวจรับไหม","x":776,"y":4220,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"Q9","kind":"decision","label":"งานที่ส่งไป\nปิดงานไว้ไหม","x":1096,"y":4460,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"Q10","kind":"decision","label":"ยังมียานพาหนะคันอื่น\nในแผนไหม","x":776,"y":4460,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"E","kind":"end","label":"ส่งตรวจงาน\nครบทุกคัน\nผู้ดำเนินการบันทึก\nผลน้ำมันต่อ\n(S12)","x":776,"y":4700,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"Q7","label":"","back":false,"pts":[[224,316],[224,380]]},{"from":"Q7","to":"A11","label":"ใช่","back":false,"pts":[[224,556],[224,620]],"lab":[234,560]},{"from":"A11","to":"A1","label":"","back":false,"pts":[[312,708],[544,708],[544,860]]},{"from":"Q7","to":"A1","label":"ไม่ใช่","back":false,"pts":[[312,468],[544,468],[544,860]],"lab":[324,440]},{"from":"A1","to":"Q1","label":"","back":false,"pts":[[544,1036],[544,1100]]},{"from":"Q1","to":"A2","label":"ได้","back":false,"pts":[[544,1276],[544,1340]],"lab":[554,1280]},{"from":"A2","to":"A3","label":"","back":false,"pts":[[544,1516],[544,1580]]},{"from":"A3","to":"Q2","label":"","back":false,"pts":[[544,1756],[544,1820]]},{"from":"Q2","to":"A3","label":"ยังไม่ครบ","back":true,"pts":[[632,1908],[1296,1908],[1296,1668],[632,1668]],"lab":[644,1880]},{"from":"Q2","to":"Q3","label":"ครบ","back":false,"pts":[[544,1996],[544,2060]],"lab":[554,2000]},{"from":"Q3","to":"A4","label":"ได้","back":false,"pts":[[544,2236],[544,2300]],"lab":[554,2240]},{"from":"A4","to":"A5","label":"","back":false,"pts":[[544,2476],[544,2540]]},{"from":"A5","to":"Q4","label":"","back":false,"pts":[[544,2716],[544,2780]]},{"from":"Q4","to":"Q5","label":"ได้","back":false,"pts":[[544,2956],[544,3020]],"lab":[554,2960]},{"from":"Q5","to":"A5","label":"ยังไม่ครบ","back":true,"pts":[[456,3108],[112,3108],[112,2628],[456,2628]],"lab":[468,3080]},{"from":"Q5","to":"A6","label":"ครบ","back":false,"pts":[[544,3196],[544,3260]],"lab":[554,3200]},{"from":"Q1","to":"A7","label":"ไม่ได้","back":false,"pts":[[632,1188],[864,1188],[864,3020]],"lab":[644,1160]},{"from":"Q3","to":"A7","label":"ไม่ได้","back":false,"pts":[[632,2148],[864,2148],[864,3020]],"lab":[644,2120]},{"from":"Q4","to":"A7","label":"ไม่ได้","back":false,"pts":[[632,2868],[864,2868],[864,3020]],"lab":[644,2840]},{"from":"A6","to":"Q6","label":"","back":false,"pts":[[544,3436],[544,3500]]},{"from":"Q6","to":"A8","label":"ใช่","back":false,"pts":[[544,3676],[544,3740]],"lab":[554,3680]},{"from":"A8","to":"A9","label":"","back":false,"pts":[[632,3828],[864,3828],[864,3980]]},{"from":"Q6","to":"A9","label":"ไม่ใช่","back":false,"pts":[[632,3588],[864,3588],[864,3980]],"lab":[644,3560]},{"from":"A7","to":"A9","label":"","back":false,"pts":[[864,3196],[864,3980]]},{"from":"A9","to":"Q8","label":"","back":false,"pts":[[864,4156],[864,4220]]},{"from":"Q8","to":"Q9","label":"ไม่ผ่าน","back":false,"pts":[[952,4308],[1184,4308],[1184,4460]],"lab":[964,4280]},{"from":"Q9","to":"A8","label":"ใช่","back":true,"pts":[[1272,4548],[1332,4548],[1332,3828],[632,3828]],"lab":[1284,4520]},{"from":"Q9","to":"Q1","label":"ไม่ใช่","back":true,"pts":[[1272,4548],[1368,4548],[1368,1188],[632,1188]],"lab":[1284,4520]},{"from":"Q8","to":"Q10","label":"ผ่าน","back":false,"pts":[[864,4396],[864,4460]],"lab":[874,4400]},{"from":"Q10","to":"A1","label":"มี","back":true,"pts":[[776,4548],[76,4548],[76,948],[456,948]],"lab":[788,4520]},{"from":"Q10","to":"E","label":"ไม่มี","back":false,"pts":[[864,4636],[864,4700]],"lab":[874,4640]}],"stickies":[],"gap":16,"x":4272,"y":4616},{"n":25,"title":"ผู้ดำเนินการ ย้ายยานพาหนะที่บำรุงรักษาไม่ได้ไปไตรมาสอื่น","w":992,"h":2276,"nodes":[{"id":"S","kind":"end","label":"ผู้ดำเนินการเริ่ม\nยานพาหนะที่บำรุงรักษา\nไม่ได้ (S10)","x":40,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"Q0","kind":"decision","label":"จะทำอะไร\nกับยานพาหนะ\nคันนี้","x":40,"y":380,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"B1","kind":"step","label":"ยืนยัน\nดำเนินการ\nบำรุงรักษา","x":40,"y":620,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"B2","kind":"step","label":"ยานพาหนะกลับเป็น\nยังไม่มีแผนเดินทาง\nในไตรมาสเดิม","x":40,"y":860,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E3","kind":"end","label":"เพิ่มเข้าแผนเดินทาง\nแล้วบำรุงรักษา\n(S6 S10)","x":40,"y":1100,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A1","kind":"step","label":"เลือกย้ายยานพาหนะ\nไปไตรมาสอื่น","x":360,"y":620,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"เป็นไตรมาส\nสุดท้ายของแผน\nไหม","x":360,"y":860,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"E1","kind":"end","label":"ย้ายไม่ได้","x":360,"y":1100,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A2","kind":"step","label":"เลือกไตรมาส\nถัดไป อะไหล่\nย้ายไปด้วย","x":680,"y":1100,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q2","kind":"decision","label":"ยืนยัน\nย้ายยานพาหนะไหม","x":680,"y":1340,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A3","kind":"step","label":"ยานพาหนะอยู่\nไตรมาสใหม่\nยังไม่มี\nแผนเดินทาง","x":680,"y":1580,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A4","kind":"step","label":"อะไหล่ของ\nยานพาหนะที่ย้ายมา\nรวมเข้าอะไหล่\nของไตรมาสใหม่","x":680,"y":1820,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E2","kind":"end","label":"ทำแผนเดินทาง\nของไตรมาสใหม่\n(S6)","x":680,"y":2060,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"Q0","label":"","back":false,"pts":[[128,316],[128,380]]},{"from":"Q0","to":"B1","label":"ดำเนินการบำรุงรักษา","back":false,"pts":[[128,556],[128,620]],"lab":[138,560]},{"from":"B1","to":"B2","label":"","back":false,"pts":[[128,796],[128,860]]},{"from":"B2","to":"E3","label":"","back":false,"pts":[[128,1036],[128,1100]]},{"from":"Q0","to":"A1","label":"ย้ายไปไตรมาสอื่น","back":false,"pts":[[216,468],[448,468],[448,620]],"lab":[228,440]},{"from":"A1","to":"Q1","label":"","back":false,"pts":[[448,796],[448,860]]},{"from":"Q1","to":"E1","label":"ใช่","back":false,"pts":[[448,1036],[448,1100]],"lab":[458,1040]},{"from":"Q1","to":"A2","label":"ไม่ใช่","back":false,"pts":[[536,948],[768,948],[768,1100]],"lab":[548,920]},{"from":"A2","to":"Q2","label":"","back":false,"pts":[[768,1276],[768,1340]]},{"from":"Q2","to":"A2","label":"ยังไม่ยืนยัน","back":true,"pts":[[856,1428],[880,1428],[880,1188],[856,1188]],"lab":[868,1400]},{"from":"Q2","to":"A3","label":"ยืนยัน","back":false,"pts":[[768,1516],[768,1580]],"lab":[778,1520]},{"from":"A3","to":"A4","label":"","back":false,"pts":[[768,1756],[768,1820]]},{"from":"A4","to":"E2","label":"","back":false,"pts":[[768,1996],[768,2060]]}],"stickies":[],"gap":16,"x":5876,"y":4616},{"n":12,"title":"ผู้ดำเนินการ บันทึกผลตรวจน้ำมันไฮดรอลิก","w":732,"h":2516,"nodes":[{"id":"S","kind":"end","label":"ผู้ดำเนินการ\nปิดงานยานพาหนะ\nที่เก็บตัวอย่าง\nน้ำมัน","x":136,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"Q1","kind":"decision","label":"มีผลตรวจ\nตอนปิดงาน\nไหม","x":136,"y":380,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A1","kind":"step","label":"ใส่ผลตรวจ\nและแนบไฟล์\nตอนปิดงาน","x":136,"y":620,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A2","kind":"step","label":"ยานพาหนะขึ้นว่า\nรอผลตรวจ\nน้ำมัน","x":456,"y":620,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A3","kind":"step","label":"ส่งน้ำมันไป\nห้องทดสอบ\n(ทำนอกระบบ)","x":456,"y":860,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A4","kind":"step","label":"เลือกผ่าน\nหรือไม่ผ่าน\nแนบไฟล์\nแล้วบันทึก","x":136,"y":2060,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q2","kind":"decision","label":"เลือกผล\nแล้วไหม","x":136,"y":2300,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A5","kind":"step","label":"เก็บผลไว้\nกับข้อมูล\nยานพาหนะคันนั้น","x":136,"y":860,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q3","kind":"decision","label":"ผลตรวจ\nเป็นอย่างไร","x":136,"y":1100,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A6","kind":"step","label":"ไม่ขึ้น\nรอผลตรวจ\nน้ำมันแล้ว","x":136,"y":1340,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A7","kind":"step","label":"ยานพาหนะขึ้นว่า\nน้ำมันไม่ผ่าน","x":456,"y":1340,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q4","kind":"decision","label":"ต้องแก้ผล\nทีหลังไหม","x":136,"y":1820,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A8","kind":"step","label":"ระบบแจ้ง\nผู้ดูแลยานพาหนะ\nของคันนั้น\nทางกระดิ่ง","x":456,"y":1580,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E","kind":"end","label":"จบ","x":456,"y":2060,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"Q1","label":"","back":false,"pts":[[224,316],[224,380]]},{"from":"Q1","to":"A1","label":"มี","back":false,"pts":[[224,556],[224,620]],"lab":[234,560]},{"from":"Q1","to":"A2","label":"ยังไม่มี","back":false,"pts":[[312,468],[544,468],[544,620]],"lab":[324,440]},{"from":"A2","to":"A3","label":"","back":false,"pts":[[544,796],[544,860]]},{"from":"A3","to":"A4","label":"","back":false,"pts":[[632,948],[656,948],[656,2148],[312,2148]]},{"from":"A4","to":"Q2","label":"","back":false,"pts":[[224,2236],[224,2300]]},{"from":"Q2","to":"A4","label":"ยัง","back":true,"pts":[[136,2388],[112,2388],[112,2148],[136,2148]],"lab":[148,2360]},{"from":"Q2","to":"A5","label":"แล้ว","back":true,"pts":[[136,2388],[76,2388],[76,948],[136,948]],"lab":[148,2360]},{"from":"A1","to":"A5","label":"","back":false,"pts":[[224,796],[224,860]]},{"from":"A5","to":"Q3","label":"","back":false,"pts":[[224,1036],[224,1100]]},{"from":"Q3","to":"A6","label":"ผ่าน","back":false,"pts":[[224,1276],[224,1340]],"lab":[234,1280]},{"from":"Q3","to":"A7","label":"ไม่ผ่าน","back":false,"pts":[[312,1188],[544,1188],[544,1340]],"lab":[324,1160]},{"from":"A6","to":"Q4","label":"","back":false,"pts":[[224,1516],[224,1820]]},{"from":"A7","to":"A8","label":"","back":false,"pts":[[544,1516],[544,1580]]},{"from":"A8","to":"Q4","label":"","back":false,"pts":[[456,1668],[224,1668],[224,1820]]},{"from":"Q4","to":"A4","label":"ใช่","back":false,"pts":[[224,1996],[224,2060]],"lab":[234,2000]},{"from":"Q4","to":"E","label":"ไม่ใช่","back":false,"pts":[[312,1908],[544,1908],[544,2060]],"lab":[324,1880]}],"stickies":[],"gap":16,"x":7028,"y":4616},{"n":13,"title":"ผู้ดูแลยานพาหนะ รับทราบผลการบำรุงรักษารายคัน","w":920,"h":2036,"nodes":[{"id":"S","kind":"end","label":"ปิดงานหรือแจ้ง\nบำรุงรักษาไม่ได้\nทีละคัน\n(S10 หรือ S23)","x":40,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A1","kind":"step","label":"ระบบแจ้ง\nผู้ดูแลยานพาหนะ\nของคันนั้น","x":40,"y":380,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A2","kind":"step","label":"ผู้ดูแลยานพาหนะ\nเปิดผลการ\nบำรุงรักษา\nของคันนั้น","x":40,"y":620,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"บำรุงรักษา\nคันนี้ได้ไหม","x":40,"y":860,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A3","kind":"step","label":"ดูผลตรวจสภาพ\nงาน อะไหล่\nและผลน้ำมัน","x":40,"y":1100,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A6","kind":"step","label":"กดรับทราบ\nยานพาหนะคันนั้น\nรับทราบแล้ว","x":40,"y":1340,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A5","kind":"step","label":"ดูสาเหตุที่\nบำรุงรักษาไม่ได้\nในฟอร์มเดียวกัน","x":360,"y":1100,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q3","kind":"decision","label":"รับทราบครบ\nทุกคันในแผน\nแล้วไหม","x":40,"y":1580,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"E1","kind":"end","label":"รอแจ้ง\nคันถัดไป","x":40,"y":1820,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"E2","kind":"end","label":"ระบบปิดงานแผนเอง\nสถานะ\nปิดงานแล้ว","x":360,"y":1820,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"E3","kind":"end","label":"กดประเมิน\nความพึงพอใจ\nประเมินงานนั้นต่อ\n(เรื่องแยก)","x":360,"y":1580,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"E4","kind":"end","label":"ใบสั่งจ้างไป\nแบบประเมินผู้รับจ้าง\n(เรื่องแยก)","x":680,"y":1580,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"A1","label":"","back":false,"pts":[[128,316],[128,380]]},{"from":"A1","to":"A2","label":"","back":false,"pts":[[128,556],[128,620]]},{"from":"A2","to":"Q1","label":"","back":false,"pts":[[128,796],[128,860]]},{"from":"Q1","to":"A3","label":"ได้","back":false,"pts":[[128,1036],[128,1100]],"lab":[138,1040]},{"from":"A3","to":"A6","label":"","back":false,"pts":[[128,1276],[128,1340]]},{"from":"Q1","to":"A5","label":"ไม่ได้","back":false,"pts":[[216,948],[448,948],[448,1100]],"lab":[228,920]},{"from":"A5","to":"A6","label":"","back":false,"pts":[[448,1276],[448,1308],[128,1308],[128,1340]]},{"from":"A6","to":"Q3","label":"","back":false,"pts":[[128,1516],[128,1580]]},{"from":"Q3","to":"E1","label":"ยังไม่ครบ","back":false,"pts":[[128,1756],[128,1820]],"lab":[138,1760]},{"from":"Q3","to":"E2","label":"ครบ","back":false,"pts":[[128,1756],[128,1788],[448,1788],[448,1820]],"lab":[138,1760]},{"from":"A6","to":"E3","label":"บำรุงรักษาเสร็จ<br/>ดำเนินการเอง","back":false,"pts":[[216,1428],[448,1428],[448,1580]],"lab":[228,1400]},{"from":"A6","to":"E4","label":"บำรุงรักษาเสร็จ<br/>จ้างดำเนินการ","back":false,"pts":[[216,1428],[768,1428],[768,1580]],"lab":[228,1400]}],"stickies":[],"gap":16,"x":7920,"y":4616},{"n":18,"title":"ผู้ดำเนินการ คำนวณต้นทุนการบำรุงรักษา","w":720,"h":1556,"nodes":[{"id":"S","kind":"end","label":"ผู้ดำเนินการเริ่ม\nเปิดรายละเอียดแผน","x":100,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A1","kind":"step","label":"เปิดแท็บ\nต้นทุนการบำรุงรักษา","x":100,"y":380,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"D1","kind":"decision","label":"มียานพาหนะ\nปิดงานแล้วไหม","x":100,"y":620,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A0","kind":"step","label":"เห็นว่ายังไม่มีต้นทุน","x":100,"y":860,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E","kind":"end","label":"จบ","x":100,"y":1340,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A2","kind":"step","label":"ดูสรุปต้นทุนของแผน\nรายไตรมาสและรายคัน","x":420,"y":860,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A3","kind":"step","label":"ดาวน์โหลด\nเป็น Excel","x":420,"y":1100,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}}],"edges":[{"from":"S","to":"A1","label":"","back":false,"pts":[[188,316],[188,380]]},{"from":"A1","to":"D1","label":"","back":false,"pts":[[188,556],[188,620]]},{"from":"D1","to":"A0","label":"\"ยังไม่มี\"","back":false,"pts":[[188,796],[188,860]],"lab":[198,800]},{"from":"A0","to":"E","label":"","back":false,"pts":[[188,1036],[188,1340]]},{"from":"D1","to":"A2","label":"\"มี\"","back":false,"pts":[[276,708],[508,708],[508,860]],"lab":[288,680]},{"from":"A2","to":"A3","label":"","back":false,"pts":[[508,1036],[508,1100]]},{"from":"A3","to":"E","label":"","back":false,"pts":[[420,1188],[188,1188],[188,1340]]}],"stickies":[],"gap":16,"x":64,"y":9692},{"n":24,"title":"ผู้ดำเนินการ ติดตามข้อมูลการบำรุงรักษารายคันและกำหนดครั้งถัดไป","w":956,"h":2516,"nodes":[{"id":"S","kind":"end","label":"ปิดงานยานพาหนะแล้ว\nระบบเก็บข้อมูล\nและคิดวัน\nครั้งถัดไป","x":40,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A1","kind":"step","label":"ผู้ดำเนินการดูข้อมูล\nการบำรุงรักษา\nของยานพาหนะทุกคัน","x":40,"y":380,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A2","kind":"step","label":"ค้นหาจาก\nทะเบียน\nยี่ห้อ หรือรุ่น","x":40,"y":620,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"เจอยานพาหนะไหม","x":40,"y":860,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A3","kind":"step","label":"ล้างตัวกรอง\nแล้วค้นใหม่","x":360,"y":1100,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q2","kind":"decision","label":"ต้องกรอง\nเพิ่มไหม","x":40,"y":1100,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A4","kind":"step","label":"กรองตาม\nบำรุงรักษาล่าสุด\nครบกำหนดภายใน\nต้องเก็บตัวอย่างน้ำมัน","x":40,"y":1340,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A5","kind":"step","label":"ดูรายละเอียดยานพาหนะ\nครั้งถัดไป ประวัติ\nการรับประกัน\nและ Overhaul","x":360,"y":1580,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q3","kind":"decision","label":"ต้องดูงาน\nครั้งก่อนไหม","x":360,"y":1820,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A6","kind":"step","label":"เปิดงาน\nครั้งก่อน\nที่ทำเสร็จแล้ว","x":360,"y":2060,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E","kind":"end","label":"รู้ว่ายานพาหนะคันไหน\nถึงกำหนด\nใส่แผนรอบหน้า\n(S1)","x":680,"y":2300,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"A1","label":"","back":false,"pts":[[128,316],[128,380]]},{"from":"A1","to":"A2","label":"","back":false,"pts":[[128,556],[128,620]]},{"from":"A2","to":"Q1","label":"","back":false,"pts":[[128,796],[128,860]]},{"from":"Q1","to":"A3","label":"ไม่เจอ","back":false,"pts":[[216,948],[448,948],[448,1100]],"lab":[228,920]},{"from":"A3","to":"A2","label":"","back":true,"pts":[[536,1188],[880,1188],[880,708],[216,708]]},{"from":"Q1","to":"Q2","label":"เจอ","back":false,"pts":[[128,1036],[128,1100]],"lab":[138,1040]},{"from":"Q2","to":"A4","label":"ใช่","back":false,"pts":[[128,1276],[128,1340]],"lab":[138,1280]},{"from":"A4","to":"A5","label":"","back":false,"pts":[[216,1428],[448,1428],[448,1580]]},{"from":"Q2","to":"A5","label":"ไม่ใช่","back":false,"pts":[[128,1276],[128,1308],[448,1308],[448,1580]],"lab":[138,1280]},{"from":"A5","to":"Q3","label":"","back":false,"pts":[[448,1756],[448,1820]]},{"from":"Q3","to":"A6","label":"ใช่","back":false,"pts":[[448,1996],[448,2060]],"lab":[458,2000]},{"from":"A6","to":"E","label":"","back":false,"pts":[[536,2148],[768,2148],[768,2300]]},{"from":"Q3","to":"E","label":"ไม่ใช่","back":false,"pts":[[536,1908],[768,1908],[768,2300]],"lab":[548,1880]}],"stickies":[],"gap":16,"x":944,"y":9692},{"n":28,"title":"ผู้สร้างแผน ดูปฏิทินแผนงาน","w":1052,"h":2276,"nodes":[{"id":"S","kind":"end","label":"ผู้สร้างแผน\nกดเมนู\nปฏิทินแผนงาน","x":100,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A1","kind":"step","label":"ปฏิทินเดือนปัจจุบัน\nแถบละ 1 แผนเดินทาง\nสีตามสถานะ","x":100,"y":380,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"ต้องเลื่อนเดือน\nหรือกรองแผน\nไหม","x":100,"y":620,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A2","kind":"step","label":"เลื่อนเดือน\nหรือเลือกแผน\nในช่องแผน","x":100,"y":860,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q2","kind":"decision","label":"ดูเป็นรายการ\nไหม","x":420,"y":860,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A3","kind":"step","label":"แท็บรายการ\nตารางแผนเดินทาง\nของเดือน","x":420,"y":1100,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A4","kind":"step","label":"กดแถบ\nหรือลูกศร\nของแผนเดินทาง","x":740,"y":1340,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A5","kind":"step","label":"หน้าต่างแผนเดินทาง\nยานพาหนะรายคัน\nวันดำเนินการ\nสถานะงาน","x":740,"y":1580,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q3","kind":"decision","label":"เปิดแผนเดินทาง\nไหม","x":740,"y":1820,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"E","kind":"end","label":"หน้ารายละเอียด\nแผนเดินทาง\nหรือหน้าไตรมาส","x":740,"y":2060,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"A1","label":"","back":false,"pts":[[188,316],[188,380]]},{"from":"A1","to":"Q1","label":"","back":false,"pts":[[188,556],[188,620]]},{"from":"Q1","to":"A2","label":"ใช่","back":false,"pts":[[188,796],[188,860]],"lab":[198,800]},{"from":"A2","to":"A1","label":"","back":true,"pts":[[100,948],[76,948],[76,468],[100,468]]},{"from":"Q1","to":"Q2","label":"ไม่ใช่","back":false,"pts":[[276,708],[508,708],[508,860]],"lab":[288,680]},{"from":"Q2","to":"A3","label":"ใช่","back":false,"pts":[[508,1036],[508,1100]],"lab":[518,1040]},{"from":"A3","to":"A4","label":"","back":false,"pts":[[596,1188],[828,1188],[828,1340]]},{"from":"Q2","to":"A4","label":"ไม่ใช่","back":false,"pts":[[596,948],[828,948],[828,1340]],"lab":[608,920]},{"from":"A4","to":"A5","label":"","back":false,"pts":[[828,1516],[828,1580]]},{"from":"A5","to":"Q3","label":"","back":false,"pts":[[828,1756],[828,1820]]},{"from":"Q3","to":"A1","label":"ไม่ใช่","back":true,"pts":[[916,1908],[940,1908],[940,468],[276,468]],"lab":[928,1880]},{"from":"Q3","to":"E","label":"ใช่","back":false,"pts":[[828,1996],[828,2060]],"lab":[838,2000]}],"stickies":[],"gap":16,"x":2060,"y":9692}],"problems":[]},"journey":{"src":"Diagram/01-บำรุงรักษาตามวาระ/27-บำรุงรักษา-flowchart-กิจกรรม.md","kind":"activity","title":"flowchart ทั้งเส้น บำรุงรักษาตามวาระ ตั้งแต่ผู้สร้างแผนสร้างแผนประจำปี อนุมัติแผน ดูอะไหล่ ทำแผนเดินทาง บำรุงรักษาทีละคัน ผู้ดูแลยานพาหนะรับทราบทีละคัน แผนปิดงานเอง จนถึงต้นทุน","cols":[[1,20],[21],[2,19],[4],[6,9],[7],[8],[10,23],[25],[12],[13],[18],[24]],"row":{"9":1,"19":1,"20":1,"23":1,"25":1},"links":[[1,2,""],[1,21,"เพิ่มอะไหล่"],[21,1,"กลับฟอร์ม","back"],[2,19,"ส่งกลับแก้ไข / แก้ไขแผน"],[19,2,"ส่งอนุมัติใหม่","back"],[1,20,"ลบแผน"],[2,4,"อนุมัติ"],[4,6,"ดำเนินการเอง"],[4,9,"จ้างดำเนินการ"],[6,7,"ส่งอนุมัติ"],[9,7,"ส่งอนุมัติ"],[7,6,"ส่งกลับแก้ไข","back"],[7,8,"อนุมัติ"],[8,10,""],[8,23,"จ้างดำเนินการ"],[10,12,""],[23,12,"ส่งตรวจงาน"],[12,13,""],[13,10,"ยังไม่ครบทุกคัน","back"],[13,18,"รับทราบครบทุกคัน แผนปิดงาน"],[10,24,"ปิดงาน บันทึกข้อมูล"],[10,25,"บำรุงรักษาไม่ได้"],[25,6,"ทำแผนเดินทางไตรมาสใหม่","back"]],"phases":[["เตรียมดำเนินการ (แผนปี)",[1,2,19,20]],["เบิก จัดหาอะไหล่ (รายไตรมาส)",[4]],["จ้างดำเนินการ",[6,9,7,8]],["ดำเนินการบำรุงรักษา",[10,23,25]],["ตรวจรับ",[12,13,27]],["คำนวณต้นทุน",[18]],["ติดตามรอบถัดไป",[24]]],"scenarios":{"1":{"n":1,"title":"ผู้สร้างแผน สร้างแผนบำรุงรักษาประจำปี และเพิ่มยานพาหนะเข้าไตรมาส","w":4096,"h":1472,"nodes":[{"id":"S","kind":"end","label":"ผู้สร้างแผน\nเริ่มสร้างแผน\nของกองใน\nสำนักงานใหญ่","x":40,"y":200,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A1","kind":"step","label":"ตั้งชื่อแผน\nและเลือก\nปีงบประมาณ","x":280,"y":200,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A2","kind":"step","label":"เปิดหน้าต่าง\nเพิ่มยานพาหนะ\nเข้าแผน","x":520,"y":200,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"ต้องค้นหา\nหรือกรอง\nไหม","x":760,"y":200,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A3","kind":"step","label":"ค้นหา หรือกรองตาม\nภาค หรือ สนง. เขต\nและประเภทยานพาหนะ","x":1000,"y":200,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A4","kind":"step","label":"เลือกยานพาหนะ\nที่ยังไม่อยู่ในแผน\nเข้าแผน\nยังไม่จัดไตรมาส","x":1240,"y":520,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A5","kind":"step","label":"เปิดไตรมาส\nแล้วเลือกยานพาหนะ\nในแผนที่ยังไม่จัด\nเข้าไตรมาสนั้น","x":1480,"y":520,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q2","kind":"decision","label":"ต้องย้าย เอาออก\nหรือลบ\nยานพาหนะไหม","x":1720,"y":520,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A6","kind":"step","label":"ย้ายไปไตรมาสอื่น\nเอาออกจากไตรมาส\nหรือลบออกจากแผน\nทีละคัน","x":1960,"y":520,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q3","kind":"decision","label":"ยานพาหนะทุกคัน\nในแผนจัดเข้า\nไตรมาสแล้วไหม","x":2200,"y":840,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"Q4","kind":"decision","label":"จะเพิ่มยานพาหนะ\nเข้าแผนอีก\nไหม","x":2440,"y":840,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A7","kind":"step","label":"กำหนดอะไหล่\nทีละคัน หรือหลายคัน\nรุ่นเดียวกันครั้งเดียว\nเบิกหรือไม่เบิก\n(S21)","x":2680,"y":840,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q5","kind":"decision","label":"ยานพาหนะทุกคัน\nในแผนกำหนดอะไหล่\nแล้วไหม","x":2920,"y":840,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"Q6","kind":"decision","label":"กรอกช่อง\nที่ต้องกรอก\nครบไหม","x":3160,"y":840,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A8","kind":"step","label":"กรอกให้ครบ","x":3400,"y":840,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A9","kind":"step","label":"บันทึกและ\nส่งอนุมัติ","x":3400,"y":1160,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A10","kind":"step","label":"แผนรออนุมัติ","x":3640,"y":1160,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E","kind":"end","label":"ผู้อนุมัติ\nตรวจแผนต่อ\n(S2)","x":3880,"y":1160,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"A1","label":"","back":false,"pts":[[216,288],[280,288]]},{"from":"A1","to":"A2","label":"","back":false,"pts":[[456,288],[520,288]]},{"from":"A2","to":"Q1","label":"","back":false,"pts":[[696,288],[760,288]]},{"from":"Q1","to":"A3","label":"ใช่","back":false,"pts":[[936,288],[1000,288]],"lab":[948,260]},{"from":"A3","to":"A4","label":"","back":false,"pts":[[1088,376],[1088,608],[1240,608]]},{"from":"Q1","to":"A4","label":"ไม่ใช่","back":false,"pts":[[848,376],[848,608],[1240,608]],"lab":[858,380]},{"from":"A4","to":"A5","label":"","back":false,"pts":[[1416,608],[1480,608]]},{"from":"A5","to":"Q2","label":"","back":false,"pts":[[1656,608],[1720,608]]},{"from":"Q2","to":"A6","label":"ใช่","back":false,"pts":[[1896,608],[1960,608]],"lab":[1908,580]},{"from":"A6","to":"Q3","label":"","back":false,"pts":[[2048,696],[2048,928],[2200,928]]},{"from":"Q2","to":"Q3","label":"ไม่ใช่","back":false,"pts":[[1808,696],[1808,928],[2200,928]],"lab":[1818,700]},{"from":"Q3","to":"A5","label":"ยังไม่ครบ","back":true,"pts":[[2288,1016],[2288,1360],[1568,1360],[1568,696]],"lab":[2298,1020]},{"from":"Q3","to":"Q4","label":"ครบ","back":false,"pts":[[2376,928],[2440,928]],"lab":[2388,900]},{"from":"Q4","to":"A2","label":"ใช่","back":true,"pts":[[2528,1016],[2528,1396],[608,1396],[608,376]],"lab":[2538,1020]},{"from":"Q4","to":"A7","label":"ไม่ใช่","back":false,"pts":[[2616,928],[2680,928]],"lab":[2628,900]},{"from":"A7","to":"Q5","label":"","back":false,"pts":[[2856,928],[2920,928]]},{"from":"Q5","to":"A7","label":"ยังไม่ครบ","back":true,"pts":[[3008,1016],[3008,1432],[2768,1432],[2768,1016]],"lab":[3018,1020]},{"from":"Q5","to":"Q6","label":"ครบ","back":false,"pts":[[3096,928],[3160,928]],"lab":[3108,900]},{"from":"Q6","to":"A8","label":"ยังไม่ครบ","back":false,"pts":[[3336,928],[3400,928]],"lab":[3348,900]},{"from":"A8","to":"Q6","label":"","back":true,"pts":[[3488,840],[3488,176],[3248,176],[3248,840]]},{"from":"Q6","to":"A9","label":"ครบ","back":false,"pts":[[3248,1016],[3248,1248],[3400,1248]],"lab":[3258,1020]},{"from":"A9","to":"A10","label":"","back":false,"pts":[[3576,1248],[3640,1248]]},{"from":"A10","to":"E","label":"","back":false,"pts":[[3816,1248],[3880,1248]]}],"stickies":[],"gap":16,"horizontal":true,"x":64,"y":260},"2":{"n":2,"title":"ผู้อนุมัติ ตรวจสอบและอนุมัติแผนบำรุงรักษา","w":1936,"h":736,"nodes":[{"id":"S","kind":"end","label":"ผู้อนุมัติ\nได้รับแผน\nรออนุมัติ","x":40,"y":200,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A1","kind":"step","label":"เปิดแผน\nดูยานพาหนะ\nแต่ละไตรมาส","x":280,"y":200,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"อนุมัติ\nหรือส่งกลับ\nไปแก้","x":520,"y":200,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A2","kind":"step","label":"เขียนเหตุผล\nที่ส่งกลับ","x":760,"y":200,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q2","kind":"decision","label":"เขียนเหตุผล\nแล้วไหม","x":1000,"y":200,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A3","kind":"step","label":"ยืนยัน\nส่งกลับ","x":1240,"y":200,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A4","kind":"step","label":"แผนถูก\nส่งกลับไปแก้","x":1480,"y":200,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E1","kind":"end","label":"ผู้สร้างแผน\nแก้แผน\n(S19)","x":1720,"y":200,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A5","kind":"step","label":"ยืนยัน\nอนุมัติ","x":760,"y":520,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A6","kind":"step","label":"แผนอนุมัติแล้ว","x":1000,"y":520,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A7","kind":"step","label":"ระบบแจ้งจำนวน\nอะไหล่ทั้งปีให้\nSmart Inventory\nยังไม่ตัดของ","x":1240,"y":520,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E2","kind":"end","label":"ผู้ดำเนินการ\nเริ่มงาน\nรายไตรมาส\n(S6 หรือ S9)","x":1480,"y":520,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"A1","label":"","back":false,"pts":[[216,288],[280,288]]},{"from":"A1","to":"Q1","label":"","back":false,"pts":[[456,288],[520,288]]},{"from":"Q1","to":"A2","label":"ส่งกลับไปแก้","back":false,"pts":[[696,288],[760,288]],"lab":[708,260]},{"from":"A2","to":"Q2","label":"","back":false,"pts":[[936,288],[1000,288]]},{"from":"Q2","to":"A2","label":"ยัง","back":true,"pts":[[1088,200],[1088,176],[848,176],[848,200]],"lab":[1098,204]},{"from":"Q2","to":"A3","label":"แล้ว","back":false,"pts":[[1176,288],[1240,288]],"lab":[1188,260]},{"from":"A3","to":"A4","label":"","back":false,"pts":[[1416,288],[1480,288]]},{"from":"A4","to":"E1","label":"","back":false,"pts":[[1656,288],[1720,288]]},{"from":"Q1","to":"A5","label":"อนุมัติ","back":false,"pts":[[608,376],[608,608],[760,608]],"lab":[618,380]},{"from":"A5","to":"A6","label":"","back":false,"pts":[[936,608],[1000,608]]},{"from":"A6","to":"A7","label":"","back":false,"pts":[[1176,608],[1240,608]]},{"from":"A7","to":"E2","label":"","back":false,"pts":[[1416,608],[1480,608]]}],"stickies":[],"gap":16,"horizontal":true,"x":4320,"y":260},"4":{"n":4,"title":"ผู้ดำเนินการ ดูอะไหล่และความคืบหน้าของแผนที่อนุมัติแล้ว (แดชบอร์ด)","w":2176,"h":996,"nodes":[{"id":"S","kind":"end","label":"ผู้ดำเนินการเปิด\nแดชบอร์ด\nแผนที่\nอนุมัติแล้ว","x":40,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"Q1","kind":"decision","label":"อยากดู\nแบบไหน","x":280,"y":140,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A1","kind":"step","label":"ดูอะไหล่\nรวมทุกแผน\nตามรายการ","x":520,"y":140,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A2","kind":"step","label":"ดูอะไหล่\nของยานพาหนะ\nทีละคัน","x":520,"y":460,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A3","kind":"step","label":"ดูแต่ละแผน\nรายไตรมาส\nแผนเดินทาง\nและคันที่เสร็จแล้ว","x":520,"y":780,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q4","kind":"decision","label":"ต้องดู\nไตรมาสนั้น\nต่อไหม","x":760,"y":780,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"E1","kind":"end","label":"เปิดหน้าไตรมาส\nของแผน\n(S6)","x":1000,"y":780,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"Q2","kind":"decision","label":"ต้องค้นหา\nหรือกรองไหม","x":1000,"y":140,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A4","kind":"step","label":"ค้นหาชื่อ\nหรือรหัสอะไหล่\nกรองปี หน่วยงาน\nเขต และแผน","x":1240,"y":140,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q3","kind":"decision","label":"ต้องส่งออก\nไหม","x":1480,"y":460,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A5","kind":"step","label":"เลือก PDF\nหรือ Excel\nตามตัวกรอง\nหรือทั้งหมด","x":1720,"y":460,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E2","kind":"end","label":"ได้ไฟล์รายงาน","x":1960,"y":460,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"E3","kind":"end","label":"ดูจบแล้ว","x":1720,"y":780,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"Q1","label":"","back":false,"pts":[[216,228],[280,228]]},{"from":"Q1","to":"A1","label":"รวมตามรายการ","back":false,"pts":[[456,228],[520,228]],"lab":[468,200]},{"from":"Q1","to":"A2","label":"แยกรายคัน","back":false,"pts":[[368,316],[368,548],[520,548]],"lab":[378,320]},{"from":"Q1","to":"A3","label":"ความคืบหน้า","back":false,"pts":[[368,316],[368,868],[520,868]],"lab":[378,320]},{"from":"A3","to":"Q4","label":"","back":false,"pts":[[696,868],[760,868]]},{"from":"Q4","to":"E1","label":"ใช่","back":false,"pts":[[936,868],[1000,868]],"lab":[948,840]},{"from":"Q4","to":"Q2","label":"ไม่ใช่","back":false,"pts":[[848,780],[848,228],[1000,228]],"lab":[858,784]},{"from":"A1","to":"Q2","label":"","back":false,"pts":[[696,228],[1000,228]]},{"from":"A2","to":"Q2","label":"","back":false,"pts":[[696,548],[968,548],[968,228],[1000,228]]},{"from":"Q2","to":"A4","label":"ใช่","back":false,"pts":[[1176,228],[1240,228]],"lab":[1188,200]},{"from":"A4","to":"Q3","label":"","back":false,"pts":[[1328,316],[1328,548],[1480,548]]},{"from":"Q2","to":"Q3","label":"ไม่ใช่","back":false,"pts":[[1088,316],[1088,548],[1480,548]],"lab":[1098,320]},{"from":"Q3","to":"A5","label":"ใช่","back":false,"pts":[[1656,548],[1720,548]],"lab":[1668,520]},{"from":"A5","to":"E2","label":"","back":false,"pts":[[1896,548],[1960,548]]},{"from":"Q3","to":"E3","label":"ไม่ใช่","back":false,"pts":[[1568,636],[1568,868],[1720,868]],"lab":[1578,640]}],"stickies":[],"gap":16,"horizontal":true,"x":4976,"y":1892},"6":{"n":6,"title":"ผู้ดำเนินการ ทำแผนเดินทาง (ดำเนินการเอง)","w":3376,"h":1116,"nodes":[{"id":"S","kind":"end","label":"ผู้ดำเนินการเริ่ม\nเปิดไตรมาส\nของแผน","x":40,"y":200,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"Q1","kind":"decision","label":"ต้องปรับยานพาหนะ\nในไตรมาสไหม","x":280,"y":200,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"Q5","kind":"decision","label":"ยานพาหนะทุกคัน\nในไตรมาส\nปิดงานแล้วไหม","x":520,"y":200,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A1","kind":"step","label":"เพิ่มยานพาหนะรายคัน แก้\nหรือเอายานพาหนะออก\nจากไตรมาส","x":760,"y":200,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A9","kind":"step","label":"เพิ่มยานพาหนะ\nเข้าไตรมาสไม่ได้","x":760,"y":520,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q2","kind":"decision","label":"ยังมียานพาหนะ\nที่ไม่อยู่ใน\nแผนเดินทางไหม","x":1000,"y":520,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"E1","kind":"end","label":"สร้างแผนเดินทาง\nเพิ่มไม่ได้","x":1240,"y":840,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A2","kind":"step","label":"สร้าง\nแผนเดินทาง","x":1240,"y":520,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A3","kind":"step","label":"เลือกยานพาหนะ\nของไตรมาส\nยานพาหนะที่อยู่แผนอื่น\nเลือกไม่ได้","x":1480,"y":520,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q3","kind":"decision","label":"ต้องเอายานพาหนะ\nออกไหม","x":1720,"y":520,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A4","kind":"step","label":"เอายานพาหนะออก\nยานพาหนะกลับไป\nให้เลือกได้","x":1960,"y":520,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A5","kind":"step","label":"แก้ผู้ดูแล สถานที่\nและวันดำเนินการ\nในช่วงวันเดินทาง\nถ้าต้องการ","x":1960,"y":840,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A6","kind":"step","label":"ตั้งชื่อ\nแผนเดินทาง\nช่วงวัน\nและพนักงาน","x":2200,"y":840,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q4","kind":"decision","label":"กรอกช่อง\nที่ต้องกรอก\nครบไหม","x":2440,"y":840,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A7","kind":"step","label":"ยืนยันสร้าง\nแผนเดินทาง","x":2680,"y":840,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A8","kind":"step","label":"แผนเดินทาง\nรออนุมัติ","x":2920,"y":840,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E2","kind":"end","label":"ผู้อนุมัติ\nตรวจแผนเดินทาง\n(S7)","x":3160,"y":840,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"Q1","label":"","back":false,"pts":[[216,288],[280,288]]},{"from":"Q1","to":"Q5","label":"ใช่","back":false,"pts":[[456,288],[520,288]],"lab":[468,260]},{"from":"Q5","to":"A1","label":"ยังไม่ครบ","back":false,"pts":[[696,288],[760,288]],"lab":[708,260]},{"from":"Q5","to":"A9","label":"ครบแล้ว รวม<br/>บำรุงรักษาไม่ได้","back":false,"pts":[[608,376],[608,608],[760,608]],"lab":[618,380]},{"from":"A1","to":"Q2","label":"","back":false,"pts":[[936,288],[968,288],[968,608],[1000,608]]},{"from":"A9","to":"Q2","label":"","back":false,"pts":[[936,608],[1000,608]]},{"from":"Q1","to":"Q2","label":"ไม่ใช่","back":false,"pts":[[368,376],[368,1040],[1088,1040],[1088,696]],"lab":[378,380]},{"from":"Q2","to":"E1","label":"ไม่มี","back":false,"pts":[[1088,696],[1088,928],[1240,928]],"lab":[1098,700]},{"from":"Q2","to":"A2","label":"มี","back":false,"pts":[[1176,608],[1240,608]],"lab":[1188,580]},{"from":"A2","to":"A3","label":"","back":false,"pts":[[1416,608],[1480,608]]},{"from":"A3","to":"Q3","label":"","back":false,"pts":[[1656,608],[1720,608]]},{"from":"Q3","to":"A4","label":"ใช่","back":false,"pts":[[1896,608],[1960,608]],"lab":[1908,580]},{"from":"A4","to":"A3","label":"","back":true,"pts":[[2048,520],[2048,176],[1568,176],[1568,520]]},{"from":"Q3","to":"A5","label":"ไม่ใช่","back":false,"pts":[[1808,696],[1808,928],[1960,928]],"lab":[1818,700]},{"from":"A5","to":"A6","label":"","back":false,"pts":[[2136,928],[2200,928]]},{"from":"A6","to":"Q4","label":"","back":false,"pts":[[2376,928],[2440,928]]},{"from":"Q4","to":"A6","label":"ยังไม่ครบ","back":true,"pts":[[2528,1016],[2528,1076],[2288,1076],[2288,1016]],"lab":[2538,1020]},{"from":"Q4","to":"A7","label":"ครบ","back":false,"pts":[[2616,928],[2680,928]],"lab":[2628,900]},{"from":"A7","to":"A8","label":"","back":false,"pts":[[2856,928],[2920,928]]},{"from":"A8","to":"E2","label":"","back":false,"pts":[[3096,928],[3160,928]]}],"stickies":[],"gap":16,"horizontal":true,"x":64,"y":3488},"7":{"n":7,"title":"ผู้อนุมัติ ตรวจสอบและอนุมัติแผนเดินทาง","w":1936,"h":736,"nodes":[{"id":"S","kind":"end","label":"ผู้อนุมัติ\nได้รับแผนเดินทาง\nรออนุมัติ","x":40,"y":200,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A1","kind":"step","label":"เปิดแผนเดินทาง\nตรวจดู","x":280,"y":200,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"อนุมัติ\nหรือส่งกลับ\nไปแก้","x":520,"y":200,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A2","kind":"step","label":"เขียนเหตุผล\nที่ส่งกลับ","x":760,"y":200,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q2","kind":"decision","label":"เขียนเหตุผล\nแล้วไหม","x":1000,"y":200,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A3","kind":"step","label":"ยืนยัน\nส่งกลับ","x":1240,"y":200,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A4","kind":"step","label":"แผนเดินทาง\nถูกส่งกลับไปแก้","x":1480,"y":200,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E1","kind":"end","label":"ผู้ดำเนินการแก้\nแผนเดินทาง\n(S6)","x":1720,"y":200,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A5","kind":"step","label":"ยืนยัน\nอนุมัติ","x":760,"y":520,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A6","kind":"step","label":"แผนเดินทาง\nอนุมัติแล้ว","x":1000,"y":520,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A7","kind":"step","label":"ระบบแจ้ง กรย.\nและผู้ดูแล\nยานพาหนะ","x":1240,"y":520,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E2","kind":"end","label":"กรย. และ\nผู้ดูแลยานพาหนะ\nได้รับแจ้ง (S8)","x":1480,"y":520,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"A1","label":"","back":false,"pts":[[216,288],[280,288]]},{"from":"A1","to":"Q1","label":"","back":false,"pts":[[456,288],[520,288]]},{"from":"Q1","to":"A2","label":"ส่งกลับไปแก้","back":false,"pts":[[696,288],[760,288]],"lab":[708,260]},{"from":"A2","to":"Q2","label":"","back":false,"pts":[[936,288],[1000,288]]},{"from":"Q2","to":"A2","label":"ยัง","back":true,"pts":[[1088,200],[1088,176],[848,176],[848,200]],"lab":[1098,204]},{"from":"Q2","to":"A3","label":"แล้ว","back":false,"pts":[[1176,288],[1240,288]],"lab":[1188,260]},{"from":"A3","to":"A4","label":"","back":false,"pts":[[1416,288],[1480,288]]},{"from":"A4","to":"E1","label":"","back":false,"pts":[[1656,288],[1720,288]]},{"from":"Q1","to":"A5","label":"อนุมัติ","back":false,"pts":[[608,376],[608,608],[760,608]],"lab":[618,380]},{"from":"A5","to":"A6","label":"","back":false,"pts":[[936,608],[1000,608]]},{"from":"A6","to":"A7","label":"","back":false,"pts":[[1176,608],[1240,608]]},{"from":"A7","to":"E2","label":"","back":false,"pts":[[1416,608],[1480,608]]}],"stickies":[],"gap":16,"horizontal":true,"x":5696,"y":3488},"8":{"n":8,"title":"กรย. และผู้ดูแลยานพาหนะ ได้รับแจ้งเตือนแผนเดินทาง","w":1216,"h":676,"nodes":[{"id":"S","kind":"end","label":"แผนเดินทาง\nอนุมัติแล้ว","x":40,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A1","kind":"step","label":"ระบบแจ้ง กรย.\nและผู้ดูแลยานพาหนะ\nของแต่ละคัน","x":280,"y":140,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"ใครเป็น\nคนเปิดดู","x":520,"y":140,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A2","kind":"step","label":"ดูแผนเดินทาง\nเห็นยานพาหนะ\nทุกคันในใบ","x":760,"y":140,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A3","kind":"step","label":"ดูแผนเดินทาง\nเห็นเฉพาะยานพาหนะ\nที่ตนดูแล","x":760,"y":460,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E","kind":"end","label":"รู้วันและที่\nที่หน่วยงานผู้ดำเนินการ\nหรือผู้รับจ้างจะมา\n(ต่อ S10 หรือ S23)","x":1000,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"A1","label":"","back":false,"pts":[[216,228],[280,228]]},{"from":"A1","to":"Q1","label":"","back":false,"pts":[[456,228],[520,228]]},{"from":"Q1","to":"A2","label":"กรย.","back":false,"pts":[[696,228],[760,228]],"lab":[708,200]},{"from":"Q1","to":"A3","label":"ผู้ดูแลยานพาหนะ","back":false,"pts":[[608,316],[608,548],[760,548]],"lab":[618,320]},{"from":"A2","to":"E","label":"","back":false,"pts":[[936,228],[1000,228]]},{"from":"A3","to":"E","label":"","back":false,"pts":[[936,548],[968,548],[968,228],[1000,228]]}],"stickies":[],"gap":16,"horizontal":true,"x":64,"y":4764},"9":{"n":9,"title":"ผู้ดำเนินการ สร้างแผนเดินทางจ้างดำเนินการ (vendor)","w":1936,"h":380,"nodes":[{"id":"S","kind":"end","label":"ผู้ดำเนินการเริ่ม\nสร้างแผนเดินทาง\nแบบจ้าง","x":40,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A1","kind":"step","label":"เลือกผู้รับจ้าง\nและใส่\nเลขที่สัญญา","x":280,"y":140,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A2","kind":"step","label":"เลือกยานพาหนะ\nของไตรมาส\nยานพาหนะที่อยู่แผนอื่น\nเลือกไม่ได้","x":520,"y":140,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A3","kind":"step","label":"เลือกช่วงวันทำงาน\nแก้ผู้ดูแล สถานที่\nและวันดำเนินการ\nของยานพาหนะ","x":760,"y":140,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"กรอกช่อง\nที่ต้องกรอก\nครบไหม","x":1000,"y":140,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A4","kind":"step","label":"ยืนยันสร้าง\nแผนเดินทาง","x":1240,"y":140,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A5","kind":"step","label":"แผนเดินทาง\nรออนุมัติ","x":1480,"y":140,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E","kind":"end","label":"ผู้อนุมัติ\nตรวจแผนเดินทาง\n(S7)","x":1720,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"A1","label":"","back":false,"pts":[[216,228],[280,228]]},{"from":"A1","to":"A2","label":"","back":false,"pts":[[456,228],[520,228]]},{"from":"A2","to":"A3","label":"","back":false,"pts":[[696,228],[760,228]]},{"from":"A3","to":"Q1","label":"","back":false,"pts":[[936,228],[1000,228]]},{"from":"Q1","to":"A1","label":"ยังไม่ครบ","back":true,"pts":[[1088,316],[1088,340],[368,340],[368,316]],"lab":[1098,320]},{"from":"Q1","to":"A4","label":"ครบ","back":false,"pts":[[1176,228],[1240,228]],"lab":[1188,200]},{"from":"A4","to":"A5","label":"","back":false,"pts":[[1416,228],[1480,228]]},{"from":"A5","to":"E","label":"","back":false,"pts":[[1656,228],[1720,228]]}],"stickies":[],"gap":16,"horizontal":true,"x":3600,"y":3488},"10":{"n":10,"title":"ผู้ดำเนินการ บันทึกงานบำรุงรักษารายคัน","w":4816,"h":1472,"nodes":[{"id":"S","kind":"end","label":"ผู้ดำเนินการเริ่ม\nแผนเดินทาง\nอนุมัติแล้ว","x":40,"y":200,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A0","kind":"step","label":"ไปจุดนัด\nรับอะไหล่\n(ทำนอกระบบ)","x":280,"y":200,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q7","kind":"decision","label":"ต้องส่งออก\nแผนเดินทาง\nไหม","x":520,"y":200,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A11","kind":"step","label":"เลือก PDF\nหรือ Excel\nได้ไฟล์ยานพาหนะ\nและอะไหล่","x":760,"y":200,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q0","kind":"decision","label":"ต้องแก้\nยานพาหนะในแผน\nเดินทางไหม","x":1000,"y":520,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A1","kind":"step","label":"แก้ผู้ดูแล สถานที่\nและวันดำเนินการ\nของยานพาหนะ","x":1240,"y":520,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A2","kind":"step","label":"เอายานพาหนะออก\nจาก\nแผนเดินทาง","x":1240,"y":840,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A3","kind":"step","label":"เลือกยานพาหนะ\nที่ยังทำ\nไม่เสร็จ","x":1480,"y":840,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"บำรุงรักษา\nคันนี้ได้ไหม","x":1720,"y":840,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A4","kind":"step","label":"เริ่มงาน\nยานพาหนะอยู่ระหว่าง\nบำรุงรักษา","x":1960,"y":840,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A5","kind":"step","label":"ขั้นที่ 1\nตรวจสภาพยานพาหนะ\nก่อนบำรุงรักษา\nและลงชื่อ","x":2200,"y":840,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q2","kind":"decision","label":"ลงชื่อ\nครบไหม","x":2440,"y":840,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"Q3","kind":"decision","label":"ทำต่อได้ไหม","x":2680,"y":840,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A6","kind":"step","label":"ตรวจ บำรุง\nและเก็บตัวอย่าง\nน้ำมัน\n(ทำนอกระบบ)","x":2920,"y":840,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A7","kind":"step","label":"ขั้นที่ 2\nสรุปงาน\nอะไหล่ที่ใช้จริง\nศูนย์ต้นทุน\nและน้ำมัน","x":3160,"y":840,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q4","kind":"decision","label":"ทำต่อได้ไหม","x":3400,"y":840,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"Q5","kind":"decision","label":"กรอกครบไหม","x":3640,"y":840,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A8","kind":"step","label":"ปิดงาน\nยานพาหนะคันนี้เสร็จ\nถ้าเก็บน้ำมัน\nจะรอผลตรวจ","x":3880,"y":840,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A10","kind":"step","label":"ระบบแจ้ง\nผู้ดูแลยานพาหนะ\nให้รับทราบผล\n(S13)","x":4120,"y":840,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A9","kind":"step","label":"ใส่สาเหตุ\nและยืนยัน\nอะไหล่ที่ส่งคืน\nยานพาหนะคันนี้ทำ\nไม่ได้","x":3640,"y":1160,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q6","kind":"decision","label":"ยังมียานพาหนะคันอื่น\nในแผนไหม","x":4360,"y":840,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"E","kind":"end","label":"ทำครบทุกคัน\nคันที่ทำไม่ได้\nย้ายไตรมาส\n(S25)","x":4600,"y":840,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"A0","label":"","back":false,"pts":[[216,288],[280,288]]},{"from":"A0","to":"Q7","label":"","back":false,"pts":[[456,288],[520,288]]},{"from":"Q7","to":"A11","label":"ใช่","back":false,"pts":[[696,288],[760,288]],"lab":[708,260]},{"from":"A11","to":"Q0","label":"","back":false,"pts":[[848,376],[848,608],[1000,608]]},{"from":"Q7","to":"Q0","label":"ไม่ใช่","back":false,"pts":[[608,376],[608,608],[1000,608]],"lab":[618,380]},{"from":"Q0","to":"A1","label":"แก้ข้อมูล","back":false,"pts":[[1176,608],[1240,608]],"lab":[1188,580]},{"from":"Q0","to":"A2","label":"เอายานพาหนะออก","back":false,"pts":[[1088,696],[1088,928],[1240,928]],"lab":[1098,700]},{"from":"A1","to":"A3","label":"","back":false,"pts":[[1416,608],[1448,608],[1448,928],[1480,928]]},{"from":"A2","to":"A3","label":"","back":false,"pts":[[1416,928],[1480,928]]},{"from":"Q0","to":"A3","label":"ไม่ต้อง","back":false,"pts":[[1088,696],[1088,1360],[1568,1360],[1568,1016]],"lab":[1098,700]},{"from":"A3","to":"Q1","label":"","back":false,"pts":[[1656,928],[1720,928]]},{"from":"Q1","to":"A4","label":"ได้","back":false,"pts":[[1896,928],[1960,928]],"lab":[1908,900]},{"from":"A4","to":"A5","label":"","back":false,"pts":[[2136,928],[2200,928]]},{"from":"A5","to":"Q2","label":"","back":false,"pts":[[2376,928],[2440,928]]},{"from":"Q2","to":"A5","label":"ยังไม่ครบ","back":true,"pts":[[2528,1016],[2528,1396],[2288,1396],[2288,1016]],"lab":[2538,1020]},{"from":"Q2","to":"Q3","label":"ครบ","back":false,"pts":[[2616,928],[2680,928]],"lab":[2628,900]},{"from":"Q3","to":"A6","label":"ได้","back":false,"pts":[[2856,928],[2920,928]],"lab":[2868,900]},{"from":"A6","to":"A7","label":"","back":false,"pts":[[3096,928],[3160,928]]},{"from":"A7","to":"Q4","label":"","back":false,"pts":[[3336,928],[3400,928]]},{"from":"Q4","to":"Q5","label":"ได้","back":false,"pts":[[3576,928],[3640,928]],"lab":[3588,900]},{"from":"Q5","to":"A7","label":"ยังไม่ครบ","back":true,"pts":[[3728,840],[3728,176],[3248,176],[3248,840]],"lab":[3738,844]},{"from":"Q5","to":"A8","label":"ครบ","back":false,"pts":[[3816,928],[3880,928]],"lab":[3828,900]},{"from":"A8","to":"A10","label":"","back":false,"pts":[[4056,928],[4120,928]]},{"from":"Q1","to":"A9","label":"ไม่ได้","back":false,"pts":[[1808,1016],[1808,1248],[3640,1248]],"lab":[1818,1020]},{"from":"Q3","to":"A9","label":"ไม่ได้","back":false,"pts":[[2768,1016],[2768,1248],[3640,1248]],"lab":[2778,1020]},{"from":"Q4","to":"A9","label":"ไม่ได้","back":false,"pts":[[3488,1016],[3488,1248],[3640,1248]],"lab":[3498,1020]},{"from":"A9","to":"A10","label":"","back":false,"pts":[[3816,1248],[4088,1248],[4088,928],[4120,928]]},{"from":"A10","to":"Q6","label":"","back":false,"pts":[[4296,928],[4360,928]]},{"from":"Q6","to":"A3","label":"มี","back":true,"pts":[[4448,1016],[4448,1432],[1568,1432],[1568,1016]],"lab":[4458,1020]},{"from":"Q6","to":"E","label":"ไม่มี","back":false,"pts":[[4536,928],[4600,928]],"lab":[4548,900]}],"stickies":[],"gap":16,"horizontal":true,"x":1440,"y":4764},"12":{"n":12,"title":"ผู้ดำเนินการ บันทึกผลตรวจน้ำมันไฮดรอลิก","w":2422,"h":796,"nodes":[{"id":"S","kind":"end","label":"ผู้ดำเนินการ\nปิดงานยานพาหนะ\nที่เก็บตัวอย่าง\nน้ำมัน","x":40,"y":236,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"Q1","kind":"decision","label":"มีผลตรวจ\nตอนปิดงาน\nไหม","x":280,"y":236,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A1","kind":"step","label":"ใส่ผลตรวจ\nและแนบไฟล์\nตอนปิดงาน","x":520,"y":236,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A2","kind":"step","label":"ยานพาหนะขึ้นว่า\nรอผลตรวจ\nน้ำมัน","x":520,"y":556,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A3","kind":"step","label":"ส่งน้ำมันไป\nห้องทดสอบ\n(ทำนอกระบบ)","x":760,"y":556,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A4","kind":"step","label":"เลือกผ่าน\nหรือไม่ผ่าน\nแนบไฟล์\nแล้วบันทึก","x":1960,"y":236,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q2","kind":"decision","label":"เลือกผล\nแล้วไหม","x":2200,"y":236,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A5","kind":"step","label":"เก็บผลไว้\nกับข้อมูล\nยานพาหนะคันนั้น","x":760,"y":236,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q3","kind":"decision","label":"ผลตรวจ\nเป็นอย่างไร","x":1000,"y":236,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A6","kind":"step","label":"ไม่ขึ้น\nรอผลตรวจ\nน้ำมันแล้ว","x":1240,"y":236,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A7","kind":"step","label":"ยานพาหนะขึ้นว่า\nน้ำมันไม่ผ่าน","x":1240,"y":556,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q4","kind":"decision","label":"ต้องแก้ผล\nทีหลังไหม","x":1720,"y":236,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A8","kind":"step","label":"ระบบแจ้ง\nผู้ดูแลยานพาหนะ\nของคันนั้น\nทางกระดิ่ง","x":1480,"y":556,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E","kind":"end","label":"จบ","x":1960,"y":556,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"Q1","label":"","back":false,"pts":[[216,324],[280,324]]},{"from":"Q1","to":"A1","label":"มี","back":false,"pts":[[456,324],[520,324]],"lab":[468,296]},{"from":"Q1","to":"A2","label":"ยังไม่มี","back":false,"pts":[[368,412],[368,644],[520,644]],"lab":[378,416]},{"from":"A2","to":"A3","label":"","back":false,"pts":[[696,644],[760,644]]},{"from":"A3","to":"A4","label":"","back":false,"pts":[[848,732],[848,756],[2048,756],[2048,412]]},{"from":"A4","to":"Q2","label":"","back":false,"pts":[[2136,324],[2200,324]]},{"from":"Q2","to":"A4","label":"ยัง","back":true,"pts":[[2288,236],[2288,212],[2048,212],[2048,236]],"lab":[2298,240]},{"from":"Q2","to":"A5","label":"แล้ว","back":true,"pts":[[2288,236],[2288,176],[848,176],[848,236]],"lab":[2298,240]},{"from":"A1","to":"A5","label":"","back":false,"pts":[[696,324],[760,324]]},{"from":"A5","to":"Q3","label":"","back":false,"pts":[[936,324],[1000,324]]},{"from":"Q3","to":"A6","label":"ผ่าน","back":false,"pts":[[1176,324],[1240,324]],"lab":[1188,296]},{"from":"Q3","to":"A7","label":"ไม่ผ่าน","back":false,"pts":[[1088,412],[1088,644],[1240,644]],"lab":[1098,416]},{"from":"A6","to":"Q4","label":"","back":false,"pts":[[1416,324],[1720,324]]},{"from":"A7","to":"A8","label":"","back":false,"pts":[[1416,644],[1480,644]]},{"from":"A8","to":"Q4","label":"","back":false,"pts":[[1568,556],[1568,324],[1720,324]]},{"from":"Q4","to":"A4","label":"ใช่","back":false,"pts":[[1896,324],[1960,324]],"lab":[1908,296]},{"from":"Q4","to":"E","label":"ไม่ใช่","back":false,"pts":[[1808,412],[1808,644],[1960,644]],"lab":[1818,416]}],"stickies":[],"gap":16,"horizontal":true,"x":64,"y":8064},"13":{"n":13,"title":"ผู้ดูแลยานพาหนะ รับทราบผลการบำรุงรักษารายคัน","w":1936,"h":996,"nodes":[{"id":"S","kind":"end","label":"ปิดงานหรือแจ้ง\nบำรุงรักษาไม่ได้\nทีละคัน\n(S10 หรือ S23)","x":40,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A1","kind":"step","label":"ระบบแจ้ง\nผู้ดูแลยานพาหนะ\nของคันนั้น","x":280,"y":140,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A2","kind":"step","label":"ผู้ดูแลยานพาหนะ\nเปิดผลการ\nบำรุงรักษา\nของคันนั้น","x":520,"y":140,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"บำรุงรักษา\nคันนี้ได้ไหม","x":760,"y":140,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A3","kind":"step","label":"ดูผลตรวจสภาพ\nงาน อะไหล่\nและผลน้ำมัน","x":1000,"y":140,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A6","kind":"step","label":"กดรับทราบ\nยานพาหนะคันนั้น\nรับทราบแล้ว","x":1240,"y":140,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A5","kind":"step","label":"ดูสาเหตุที่\nบำรุงรักษาไม่ได้\nในฟอร์มเดียวกัน","x":1000,"y":460,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q3","kind":"decision","label":"รับทราบครบ\nทุกคันในแผน\nแล้วไหม","x":1480,"y":140,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"E1","kind":"end","label":"รอแจ้ง\nคันถัดไป","x":1720,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"E2","kind":"end","label":"ระบบปิดงานแผนเอง\nสถานะ\nปิดงานแล้ว","x":1720,"y":460,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"E3","kind":"end","label":"กดประเมิน\nความพึงพอใจ\nประเมินงานนั้นต่อ\n(เรื่องแยก)","x":1480,"y":460,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"E4","kind":"end","label":"ใบสั่งจ้างไป\nแบบประเมินผู้รับจ้าง\n(เรื่องแยก)","x":1480,"y":780,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"A1","label":"","back":false,"pts":[[216,228],[280,228]]},{"from":"A1","to":"A2","label":"","back":false,"pts":[[456,228],[520,228]]},{"from":"A2","to":"Q1","label":"","back":false,"pts":[[696,228],[760,228]]},{"from":"Q1","to":"A3","label":"ได้","back":false,"pts":[[936,228],[1000,228]],"lab":[948,200]},{"from":"A3","to":"A6","label":"","back":false,"pts":[[1176,228],[1240,228]]},{"from":"Q1","to":"A5","label":"ไม่ได้","back":false,"pts":[[848,316],[848,548],[1000,548]],"lab":[858,320]},{"from":"A5","to":"A6","label":"","back":false,"pts":[[1176,548],[1208,548],[1208,228],[1240,228]]},{"from":"A6","to":"Q3","label":"","back":false,"pts":[[1416,228],[1480,228]]},{"from":"Q3","to":"E1","label":"ยังไม่ครบ","back":false,"pts":[[1656,228],[1720,228]],"lab":[1668,200]},{"from":"Q3","to":"E2","label":"ครบ","back":false,"pts":[[1656,228],[1688,228],[1688,548],[1720,548]],"lab":[1668,200]},{"from":"A6","to":"E3","label":"บำรุงรักษาเสร็จ<br/>ดำเนินการเอง","back":false,"pts":[[1328,316],[1328,548],[1480,548]],"lab":[1338,320]},{"from":"A6","to":"E4","label":"บำรุงรักษาเสร็จ<br/>จ้างดำเนินการ","back":false,"pts":[[1328,316],[1328,868],[1480,868]],"lab":[1338,320]}],"stickies":[],"gap":16,"horizontal":true,"x":2646,"y":8064},"18":{"n":18,"title":"ผู้ดำเนินการ คำนวณต้นทุนการบำรุงรักษา","w":1456,"h":676,"nodes":[{"id":"S","kind":"end","label":"ผู้ดำเนินการเริ่ม\nเปิดรายละเอียดแผน","x":40,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A1","kind":"step","label":"เปิดแท็บ\nต้นทุนการบำรุงรักษา","x":280,"y":140,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"D1","kind":"decision","label":"มียานพาหนะ\nปิดงานแล้วไหม","x":520,"y":140,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A0","kind":"step","label":"เห็นว่ายังไม่มีต้นทุน","x":760,"y":140,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E","kind":"end","label":"จบ","x":1240,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A2","kind":"step","label":"ดูสรุปต้นทุนของแผน\nรายไตรมาสและรายคัน","x":760,"y":460,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A3","kind":"step","label":"ดาวน์โหลด\nเป็น Excel","x":1000,"y":460,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}}],"edges":[{"from":"S","to":"A1","label":"","back":false,"pts":[[216,228],[280,228]]},{"from":"A1","to":"D1","label":"","back":false,"pts":[[456,228],[520,228]]},{"from":"D1","to":"A0","label":"\"ยังไม่มี\"","back":false,"pts":[[696,228],[760,228]],"lab":[708,200]},{"from":"A0","to":"E","label":"","back":false,"pts":[[936,228],[1240,228]]},{"from":"D1","to":"A2","label":"\"มี\"","back":false,"pts":[[608,316],[608,548],[760,548]],"lab":[618,320]},{"from":"A2","to":"A3","label":"","back":false,"pts":[[936,548],[1000,548]]},{"from":"A3","to":"E","label":"","back":false,"pts":[[1088,460],[1088,228],[1240,228]]}],"stickies":[],"gap":16,"horizontal":true,"x":4742,"y":8064},"19":{"n":19,"title":"ผู้สร้างแผน แก้ไขแผนบำรุงรักษา แล้วส่งอนุมัติใหม่","w":1936,"h":736,"nodes":[{"id":"S","kind":"end","label":"ผู้สร้างแผน\nเริ่มแก้แผน","x":40,"y":200,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"Q1","kind":"decision","label":"แผนนี้\nยังแก้ได้ไหม","x":280,"y":200,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"E1","kind":"end","label":"ดูได้อย่างเดียว","x":520,"y":520,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A2","kind":"step","label":"แก้ชื่อแผน\nเพิ่มยานพาหนะเข้าแผน\nจัด ย้าย เอาออก\nหรือลบ ยานพาหนะ\n(แบบ S1)","x":520,"y":200,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q3","kind":"decision","label":"บันทึก\nหรือออก\nไม่บันทึก","x":760,"y":200,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A4","kind":"step","label":"ยืนยันออก\nไม่เก็บที่แก้","x":1000,"y":200,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E2","kind":"end","label":"แผนเหมือนเดิม","x":1240,"y":200,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A5","kind":"step","label":"ยืนยันการแก้\nและส่ง\nอนุมัติใหม่","x":1000,"y":520,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q4","kind":"decision","label":"บันทึก\nสำเร็จไหม","x":1240,"y":520,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A6","kind":"step","label":"แผนรออนุมัติ","x":1480,"y":520,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E3","kind":"end","label":"ผู้อนุมัติ\nตรวจแผนต่อ\n(S2)","x":1720,"y":520,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"Q1","label":"","back":false,"pts":[[216,288],[280,288]]},{"from":"Q1","to":"E1","label":"ไม่ได้","back":false,"pts":[[368,376],[368,608],[520,608]],"lab":[378,380]},{"from":"Q1","to":"A2","label":"ได้","back":false,"pts":[[456,288],[520,288]],"lab":[468,260]},{"from":"A2","to":"Q3","label":"","back":false,"pts":[[696,288],[760,288]]},{"from":"Q3","to":"A4","label":"ออก","back":false,"pts":[[936,288],[1000,288]],"lab":[948,260]},{"from":"A4","to":"E2","label":"","back":false,"pts":[[1176,288],[1240,288]]},{"from":"Q3","to":"A5","label":"บันทึก","back":false,"pts":[[848,376],[848,608],[1000,608]],"lab":[858,380]},{"from":"A5","to":"Q4","label":"","back":false,"pts":[[1176,608],[1240,608]]},{"from":"Q4","to":"A2","label":"ไม่สำเร็จ","back":true,"pts":[[1416,608],[1448,608],[1448,176],[608,176],[608,200]],"lab":[1428,580]},{"from":"Q4","to":"A6","label":"สำเร็จ","back":false,"pts":[[1416,608],[1480,608]],"lab":[1428,580]},{"from":"A6","to":"E3","label":"","back":false,"pts":[[1656,608],[1720,608]]}],"stickies":[],"gap":16,"horizontal":true,"x":6416,"y":260},"20":{"n":20,"title":"ผู้สร้างแผน ลบแผนบำรุงรักษา","w":1216,"h":996,"nodes":[{"id":"S","kind":"end","label":"ผู้สร้างแผน\nเริ่มลบแผน","x":40,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"Q1","kind":"decision","label":"แผนยัง\nไม่ได้อนุมัติ\nใช่ไหม","x":280,"y":140,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"E1","kind":"end","label":"ลบไม่ได้\nแก้แผนแทน\n(S19)","x":520,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"Q2","kind":"decision","label":"ยืนยัน\nลบไหม","x":520,"y":460,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"E2","kind":"end","label":"แผนยังอยู่","x":760,"y":780,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A2","kind":"step","label":"แผนถูกลบ\nออกจากรายการ","x":760,"y":460,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E3","kind":"end","label":"จบ","x":1000,"y":460,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"Q1","label":"","back":false,"pts":[[216,228],[280,228]]},{"from":"Q1","to":"E1","label":"อนุมัติแล้ว","back":false,"pts":[[456,228],[520,228]],"lab":[468,200]},{"from":"Q1","to":"Q2","label":"ยังไม่อนุมัติ","back":false,"pts":[[368,316],[368,548],[520,548]],"lab":[378,320]},{"from":"Q2","to":"E2","label":"ไม่ลบ","back":false,"pts":[[608,636],[608,868],[760,868]],"lab":[618,640]},{"from":"Q2","to":"A2","label":"ลบ","back":false,"pts":[[696,548],[760,548]],"lab":[708,520]},{"from":"A2","to":"E3","label":"","back":false,"pts":[[936,548],[1000,548]]}],"stickies":[],"gap":16,"horizontal":true,"x":64,"y":1892},"21":{"n":21,"title":"ผู้สร้างแผน จัดการอะไหล่ของยานพาหนะแต่ละคันในแผน","w":3376,"h":1436,"nodes":[{"id":"S","kind":"end","label":"ผู้สร้างแผน\nเริ่มจากยานพาหนะ\nในแผน\n(S1 หรือ S19)","x":40,"y":200,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A1","kind":"step","label":"เลือกยานพาหนะ\nทีละคัน หรือติ๊ก\nหลายคันที่จะ\nกำหนดอะไหล่","x":280,"y":200,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q0","kind":"decision","label":"ติ๊กหลายคัน\nที่ต่างรุ่นกัน\nไหม","x":520,"y":200,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A0","kind":"step","label":"ตรวจว่าอะไหล่\nใช้ได้กับทุกรุ่น\nตามที่ระบบเตือน","x":760,"y":200,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A2","kind":"step","label":"เลือกว่าน้ำมัน\nไฮดรอลิก\nจะเก็บตัวอย่าง\nเปลี่ยน\nหรือทั้งสองอย่าง","x":1000,"y":520,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"เปลี่ยนน้ำมัน\nไหม","x":1240,"y":520,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A3","kind":"step","label":"ใส่เบอร์น้ำมัน\nรหัส\nและจำนวนลิตร","x":1480,"y":520,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"QD","kind":"decision","label":"เบิกอะไหล่\nให้ยานพาหนะ\nที่เลือกไหม","x":1720,"y":840,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A7","kind":"step","label":"บันทึกว่า\nไม่เบิกอะไหล่\nไม่รวมเข้ายอด\nของไตรมาส","x":1960,"y":1160,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q4","kind":"decision","label":"มียานพาหนะคันอื่น\nที่ต้องกำหนด\nไหม","x":2920,"y":840,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"Q2","kind":"decision","label":"อะไหล่\nมีในคลังไหม","x":1960,"y":840,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A4","kind":"step","label":"เลือกไส้กรอง\nหรืออะไหล่\nจากคลัง","x":2200,"y":840,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A5","kind":"step","label":"เพิ่มอะไหล่เอง\nชื่อ ยี่ห้อ รุ่น\nรหัส จำนวน\nหน่วย","x":2200,"y":1160,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q3","kind":"decision","label":"อะไหล่ครบ\nและจำนวน\nถูกไหม","x":2440,"y":840,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A6","kind":"step","label":"บันทึกอะไหล่\nลงทุกคันที่เลือก\nรวมเข้ายอด\nของไตรมาส","x":2680,"y":840,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E","kind":"end","label":"กลับไปจัดยานพาหนะต่อ\n(S1 หรือ S19)","x":3160,"y":840,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"A1","label":"","back":false,"pts":[[216,288],[280,288]]},{"from":"A1","to":"Q0","label":"","back":false,"pts":[[456,288],[520,288]]},{"from":"Q0","to":"A0","label":"ใช่","back":false,"pts":[[696,288],[760,288]],"lab":[708,260]},{"from":"A0","to":"A2","label":"","back":false,"pts":[[848,376],[848,608],[1000,608]]},{"from":"Q0","to":"A2","label":"ไม่ใช่","back":false,"pts":[[608,376],[608,608],[1000,608]],"lab":[618,380]},{"from":"A2","to":"Q1","label":"","back":false,"pts":[[1176,608],[1240,608]]},{"from":"Q1","to":"A3","label":"เปลี่ยน","back":false,"pts":[[1416,608],[1480,608]],"lab":[1428,580]},{"from":"A3","to":"QD","label":"","back":false,"pts":[[1568,696],[1568,928],[1720,928]]},{"from":"Q1","to":"QD","label":"ไม่เปลี่ยน","back":false,"pts":[[1328,696],[1328,928],[1720,928]],"lab":[1338,700]},{"from":"QD","to":"A7","label":"ไม่เบิก","back":false,"pts":[[1808,1016],[1808,1248],[1960,1248]],"lab":[1818,1020]},{"from":"A7","to":"Q4","label":"","back":false,"pts":[[2048,1336],[2048,1360],[3008,1360],[3008,1016]]},{"from":"QD","to":"Q2","label":"เบิก","back":false,"pts":[[1896,928],[1960,928]],"lab":[1908,900]},{"from":"Q2","to":"A4","label":"มี","back":false,"pts":[[2136,928],[2200,928]],"lab":[2148,900]},{"from":"Q2","to":"A5","label":"ไม่มี","back":false,"pts":[[2136,928],[2168,928],[2168,1248],[2200,1248]],"lab":[2148,900]},{"from":"A4","to":"Q3","label":"","back":false,"pts":[[2376,928],[2440,928]]},{"from":"A5","to":"Q3","label":"","back":false,"pts":[[2376,1248],[2408,1248],[2408,928],[2440,928]]},{"from":"Q3","to":"Q2","label":"ยังไม่ครบ","back":true,"pts":[[2528,840],[2528,176],[2048,176],[2048,840]],"lab":[2538,844]},{"from":"Q3","to":"A6","label":"ครบ","back":false,"pts":[[2616,928],[2680,928]],"lab":[2628,900]},{"from":"A6","to":"Q4","label":"","back":false,"pts":[[2856,928],[2920,928]]},{"from":"Q4","to":"A1","label":"มี","back":true,"pts":[[3008,1016],[3008,1396],[368,1396],[368,376]],"lab":[3018,1020]},{"from":"Q4","to":"E","label":"ไม่มี","back":false,"pts":[[3096,928],[3160,928]],"lab":[3108,900]}],"stickies":[],"gap":16,"horizontal":true,"x":1440,"y":1892},"23":{"n":23,"title":"ผู้รับจ้าง บันทึกงานรายคันและส่งตรวจงาน","w":4816,"h":1508,"nodes":[{"id":"S","kind":"end","label":"ผู้รับจ้างเริ่ม\nแผนเดินทางจ้าง\nอนุมัติแล้ว","x":40,"y":236,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"Q7","kind":"decision","label":"ต้องส่งออก\nแผนเดินทาง\nไหม","x":280,"y":236,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A11","kind":"step","label":"เลือก PDF\nหรือ Excel\nได้ไฟล์ยานพาหนะ\nและอะไหล่","x":520,"y":236,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A1","kind":"step","label":"เลือกยานพาหนะ\nที่ยังทำไม่เสร็จ\nดูข้อมูลได้\nแก้ไม่ได้","x":760,"y":556,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"บำรุงรักษา\nคันนี้ได้ไหม","x":1000,"y":556,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A2","kind":"step","label":"เริ่มงาน\nยานพาหนะอยู่ระหว่าง\nบำรุงรักษา","x":1240,"y":556,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A3","kind":"step","label":"ขั้นที่ 1\nตรวจสภาพยานพาหนะ\nก่อนบำรุงรักษา\nและลงชื่อ","x":1480,"y":556,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q2","kind":"decision","label":"ลงชื่อ\nครบไหม","x":1720,"y":556,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"Q3","kind":"decision","label":"ทำต่อได้ไหม","x":1960,"y":556,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A4","kind":"step","label":"ตรวจ บำรุง\nและเก็บตัวอย่าง\nน้ำมัน\n(ทำนอกระบบ)","x":2200,"y":556,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A5","kind":"step","label":"ขั้นที่ 2\nสรุปงาน\nอะไหล่ที่ใช้จริง\nและน้ำมัน\nไม่มีค่าใช้จ่าย","x":2440,"y":556,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q4","kind":"decision","label":"ทำต่อได้ไหม","x":2680,"y":556,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"Q5","kind":"decision","label":"กรอกครบไหม","x":2920,"y":556,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A6","kind":"step","label":"ปิดงาน\nยานพาหนะคันนี้\nดำเนินการ\nบำรุงรักษาแล้ว","x":3160,"y":556,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A7","kind":"step","label":"ใส่สาเหตุ\nและยืนยัน\nอะไหล่ที่ส่งคืน\nแจ้งบำรุงรักษา\nไม่ได้","x":2920,"y":876,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q6","kind":"decision","label":"ต้องแก้อะไหล่\nหรือภาพไหม","x":3400,"y":556,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A8","kind":"step","label":"แก้ เพิ่ม\nหรือเอาอะไหล่ออก\nและเปลี่ยนภาพ","x":3640,"y":556,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A9","kind":"step","label":"ส่งตรวจงาน\nยานพาหนะคันนี้\nรอตรวจรับ","x":3880,"y":876,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q8","kind":"decision","label":"ผ่าน\nการตรวจรับไหม","x":4120,"y":876,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"Q9","kind":"decision","label":"งานที่ส่งไป\nปิดงานไว้ไหม","x":4360,"y":1196,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"Q10","kind":"decision","label":"ยังมียานพาหนะคันอื่น\nในแผนไหม","x":4360,"y":876,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"E","kind":"end","label":"ส่งตรวจงาน\nครบทุกคัน\nผู้ดำเนินการบันทึก\nผลน้ำมันต่อ\n(S12)","x":4600,"y":876,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"Q7","label":"","back":false,"pts":[[216,324],[280,324]]},{"from":"Q7","to":"A11","label":"ใช่","back":false,"pts":[[456,324],[520,324]],"lab":[468,296]},{"from":"A11","to":"A1","label":"","back":false,"pts":[[608,412],[608,644],[760,644]]},{"from":"Q7","to":"A1","label":"ไม่ใช่","back":false,"pts":[[368,412],[368,644],[760,644]],"lab":[378,416]},{"from":"A1","to":"Q1","label":"","back":false,"pts":[[936,644],[1000,644]]},{"from":"Q1","to":"A2","label":"ได้","back":false,"pts":[[1176,644],[1240,644]],"lab":[1188,616]},{"from":"A2","to":"A3","label":"","back":false,"pts":[[1416,644],[1480,644]]},{"from":"A3","to":"Q2","label":"","back":false,"pts":[[1656,644],[1720,644]]},{"from":"Q2","to":"A3","label":"ยังไม่ครบ","back":true,"pts":[[1808,732],[1808,1396],[1568,1396],[1568,732]],"lab":[1818,736]},{"from":"Q2","to":"Q3","label":"ครบ","back":false,"pts":[[1896,644],[1960,644]],"lab":[1908,616]},{"from":"Q3","to":"A4","label":"ได้","back":false,"pts":[[2136,644],[2200,644]],"lab":[2148,616]},{"from":"A4","to":"A5","label":"","back":false,"pts":[[2376,644],[2440,644]]},{"from":"A5","to":"Q4","label":"","back":false,"pts":[[2616,644],[2680,644]]},{"from":"Q4","to":"Q5","label":"ได้","back":false,"pts":[[2856,644],[2920,644]],"lab":[2868,616]},{"from":"Q5","to":"A5","label":"ยังไม่ครบ","back":true,"pts":[[3008,556],[3008,212],[2528,212],[2528,556]],"lab":[3018,560]},{"from":"Q5","to":"A6","label":"ครบ","back":false,"pts":[[3096,644],[3160,644]],"lab":[3108,616]},{"from":"Q1","to":"A7","label":"ไม่ได้","back":false,"pts":[[1088,732],[1088,964],[2920,964]],"lab":[1098,736]},{"from":"Q3","to":"A7","label":"ไม่ได้","back":false,"pts":[[2048,732],[2048,964],[2920,964]],"lab":[2058,736]},{"from":"Q4","to":"A7","label":"ไม่ได้","back":false,"pts":[[2768,732],[2768,964],[2920,964]],"lab":[2778,736]},{"from":"A6","to":"Q6","label":"","back":false,"pts":[[3336,644],[3400,644]]},{"from":"Q6","to":"A8","label":"ใช่","back":false,"pts":[[3576,644],[3640,644]],"lab":[3588,616]},{"from":"A8","to":"A9","label":"","back":false,"pts":[[3728,732],[3728,964],[3880,964]]},{"from":"Q6","to":"A9","label":"ไม่ใช่","back":false,"pts":[[3488,732],[3488,964],[3880,964]],"lab":[3498,736]},{"from":"A7","to":"A9","label":"","back":false,"pts":[[3096,964],[3880,964]]},{"from":"A9","to":"Q8","label":"","back":false,"pts":[[4056,964],[4120,964]]},{"from":"Q8","to":"Q9","label":"ไม่ผ่าน","back":false,"pts":[[4208,1052],[4208,1284],[4360,1284]],"lab":[4218,1056]},{"from":"Q9","to":"A8","label":"ใช่","back":true,"pts":[[4448,1372],[4448,1432],[3728,1432],[3728,732]],"lab":[4458,1376]},{"from":"Q9","to":"Q1","label":"ไม่ใช่","back":true,"pts":[[4448,1372],[4448,1468],[1088,1468],[1088,732]],"lab":[4458,1376]},{"from":"Q8","to":"Q10","label":"ผ่าน","back":false,"pts":[[4296,964],[4360,964]],"lab":[4308,936]},{"from":"Q10","to":"A1","label":"มี","back":true,"pts":[[4448,876],[4448,176],[848,176],[848,556]],"lab":[4458,880]},{"from":"Q10","to":"E","label":"ไม่มี","back":false,"pts":[[4536,964],[4600,964]],"lab":[4548,936]}],"stickies":[],"gap":16,"horizontal":true,"x":64,"y":6396},"24":{"n":24,"title":"ผู้ดำเนินการ ติดตามข้อมูลการบำรุงรักษารายคันและกำหนดครั้งถัดไป","w":2416,"h":1020,"nodes":[{"id":"S","kind":"end","label":"ปิดงานยานพาหนะแล้ว\nระบบเก็บข้อมูล\nและคิดวัน\nครั้งถัดไป","x":40,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A1","kind":"step","label":"ผู้ดำเนินการดูข้อมูล\nการบำรุงรักษา\nของยานพาหนะทุกคัน","x":280,"y":140,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A2","kind":"step","label":"ค้นหาจาก\nทะเบียน\nยี่ห้อ หรือรุ่น","x":520,"y":140,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"เจอยานพาหนะไหม","x":760,"y":140,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A3","kind":"step","label":"ล้างตัวกรอง\nแล้วค้นใหม่","x":1000,"y":460,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q2","kind":"decision","label":"ต้องกรอง\nเพิ่มไหม","x":1000,"y":140,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A4","kind":"step","label":"กรองตาม\nบำรุงรักษาล่าสุด\nครบกำหนดภายใน\nต้องเก็บตัวอย่างน้ำมัน","x":1240,"y":140,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A5","kind":"step","label":"ดูรายละเอียดยานพาหนะ\nครั้งถัดไป ประวัติ\nการรับประกัน\nและ Overhaul","x":1480,"y":460,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q3","kind":"decision","label":"ต้องดูงาน\nครั้งก่อนไหม","x":1720,"y":460,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A6","kind":"step","label":"เปิดงาน\nครั้งก่อน\nที่ทำเสร็จแล้ว","x":1960,"y":460,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E","kind":"end","label":"รู้ว่ายานพาหนะคันไหน\nถึงกำหนด\nใส่แผนรอบหน้า\n(S1)","x":2200,"y":780,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"A1","label":"","back":false,"pts":[[216,228],[280,228]]},{"from":"A1","to":"A2","label":"","back":false,"pts":[[456,228],[520,228]]},{"from":"A2","to":"Q1","label":"","back":false,"pts":[[696,228],[760,228]]},{"from":"Q1","to":"A3","label":"ไม่เจอ","back":false,"pts":[[848,316],[848,548],[1000,548]],"lab":[858,320]},{"from":"A3","to":"A2","label":"","back":true,"pts":[[1088,636],[1088,980],[608,980],[608,316]]},{"from":"Q1","to":"Q2","label":"เจอ","back":false,"pts":[[936,228],[1000,228]],"lab":[948,200]},{"from":"Q2","to":"A4","label":"ใช่","back":false,"pts":[[1176,228],[1240,228]],"lab":[1188,200]},{"from":"A4","to":"A5","label":"","back":false,"pts":[[1328,316],[1328,548],[1480,548]]},{"from":"Q2","to":"A5","label":"ไม่ใช่","back":false,"pts":[[1176,228],[1208,228],[1208,548],[1480,548]],"lab":[1188,200]},{"from":"A5","to":"Q3","label":"","back":false,"pts":[[1656,548],[1720,548]]},{"from":"Q3","to":"A6","label":"ใช่","back":false,"pts":[[1896,548],[1960,548]],"lab":[1908,520]},{"from":"A6","to":"E","label":"","back":false,"pts":[[2048,636],[2048,868],[2200,868]]},{"from":"Q3","to":"E","label":"ไม่ใช่","back":false,"pts":[[1808,636],[1808,868],[2200,868]],"lab":[1818,640]}],"stickies":[],"gap":16,"horizontal":true,"x":6358,"y":8064},"25":{"n":25,"title":"ผู้ดำเนินการ ย้ายยานพาหนะที่บำรุงรักษาไม่ได้ไปไตรมาสอื่น","w":2176,"h":1020,"nodes":[{"id":"S","kind":"end","label":"ผู้ดำเนินการเริ่ม\nยานพาหนะที่บำรุงรักษา\nไม่ได้ (S10)","x":40,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"Q0","kind":"decision","label":"จะทำอะไร\nกับยานพาหนะ\nคันนี้","x":280,"y":140,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"B1","kind":"step","label":"ยืนยัน\nดำเนินการ\nบำรุงรักษา","x":520,"y":140,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"B2","kind":"step","label":"ยานพาหนะกลับเป็น\nยังไม่มีแผนเดินทาง\nในไตรมาสเดิม","x":760,"y":140,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E3","kind":"end","label":"เพิ่มเข้าแผนเดินทาง\nแล้วบำรุงรักษา\n(S6 S10)","x":1000,"y":140,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A1","kind":"step","label":"เลือกย้ายยานพาหนะ\nไปไตรมาสอื่น","x":520,"y":460,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q1","kind":"decision","label":"เป็นไตรมาส\nสุดท้ายของแผน\nไหม","x":760,"y":460,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"E1","kind":"end","label":"ย้ายไม่ได้","x":1000,"y":460,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}},{"id":"A2","kind":"step","label":"เลือกไตรมาส\nถัดไป อะไหล่\nย้ายไปด้วย","x":1000,"y":780,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"Q2","kind":"decision","label":"ยืนยัน\nย้ายยานพาหนะไหม","x":1240,"y":780,"w":176,"h":176,"fill":{"r":0.8627451062202454,"g":0.800000011920929,"b":1},"stroke":{"r":0.529411792755127,"g":0.30980393290519714,"b":1}},{"id":"A3","kind":"step","label":"ยานพาหนะอยู่\nไตรมาสใหม่\nยังไม่มี\nแผนเดินทาง","x":1480,"y":780,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"A4","kind":"step","label":"อะไหล่ของ\nยานพาหนะที่ย้ายมา\nรวมเข้าอะไหล่\nของไตรมาสใหม่","x":1720,"y":780,"w":176,"h":176,"fill":{"r":0.7607843279838562,"g":0.8980392217636108,"b":1},"stroke":{"r":0.239215686917305,"g":0.6784313917160034,"b":1}},{"id":"E2","kind":"end","label":"ทำแผนเดินทาง\nของไตรมาสใหม่\n(S6)","x":1960,"y":780,"w":176,"h":176,"fill":{"r":1,"g":1,"b":1},"stroke":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736}}],"edges":[{"from":"S","to":"Q0","label":"","back":false,"pts":[[216,228],[280,228]]},{"from":"Q0","to":"B1","label":"ดำเนินการบำรุงรักษา","back":false,"pts":[[456,228],[520,228]],"lab":[468,200]},{"from":"B1","to":"B2","label":"","back":false,"pts":[[696,228],[760,228]]},{"from":"B2","to":"E3","label":"","back":false,"pts":[[936,228],[1000,228]]},{"from":"Q0","to":"A1","label":"ย้ายไปไตรมาสอื่น","back":false,"pts":[[368,316],[368,548],[520,548]],"lab":[378,320]},{"from":"A1","to":"Q1","label":"","back":false,"pts":[[696,548],[760,548]]},{"from":"Q1","to":"E1","label":"ใช่","back":false,"pts":[[936,548],[1000,548]],"lab":[948,520]},{"from":"Q1","to":"A2","label":"ไม่ใช่","back":false,"pts":[[848,636],[848,868],[1000,868]],"lab":[858,640]},{"from":"A2","to":"Q2","label":"","back":false,"pts":[[1176,868],[1240,868]]},{"from":"Q2","to":"A2","label":"ยังไม่ยืนยัน","back":true,"pts":[[1328,956],[1328,980],[1088,980],[1088,956]],"lab":[1338,960]},{"from":"Q2","to":"A3","label":"ยืนยัน","back":false,"pts":[[1416,868],[1480,868]],"lab":[1428,840]},{"from":"A3","to":"A4","label":"","back":false,"pts":[[1656,868],[1720,868]]},{"from":"A4","to":"E2","label":"","back":false,"pts":[[1896,868],[1960,868]]}],"stickies":[],"gap":16,"horizontal":true,"x":5040,"y":6396}}}}];

/* ======================== flowchart-plugin/main.js ======================== */
/* ปลั๊กอิน flowchart รวมทุกงาน (4 ธ.ค. 2569) — WORKS ฝังตอน build จาก flowchart-plugin/build.json (build-flowchart-plugin.js)
   ใช้ตัววาดชุดเดียวกับปลั๊กอินสร้างจอ (core.js: activityBoard · splitBoard · buildJourney) ⇒ หน้าตากล่อง เส้น ป้าย เหมือนปุ่ม flowchart ของปลั๊กอินบำรุงรักษา
   ผังของแต่ละงานวางบนหน้าของงานนั้น (WORKS[i].page) ไม่ปนกับหน้าจอ · กดซ้ำ = แทนชุดเดิมบนหน้านั้น */
const PLUGIN = { prefix: 'FC', page: 'Flowchart', menu: '', searchHint: '' };
const DIRECT = [];
const NESTED = [];
const LOCAL_OPTIONAL = ['Header'];
const NEEDED = DIRECT.concat(NESTED, LOCAL_OPTIONAL);
const NESTED_ONLY = new Set(NESTED);
const SCENARIOS = [];

const workOf = (key) => WORKS.find(w => w.key === key);
async function workPage(w) {
  const tp = await roomyPage([w.page], 20000);
  await figma.setCurrentPageAsync(tp.page);
  return tp;
}
function dropOld(page, tag) {
  const old = page.children.filter(n => n.name === tag || n.name.indexOf(tag + ' · ') === 0 || n.name.indexOf(tag + ' S') === 0);
  old.forEach(n => n.remove());
  return old.length;
}
/* buildJourney วางแถบหัว กรอบ scenario ลูกศร ป้าย ลงหน้าตรงๆ ⇒ รวมเป็นกรอบเดียวชื่อ "<key> · flowchart ยาวทั้งเส้น" ให้ย้ายทั้งชุดได้ และกดซ้ำแทนชุดเดิมได้ */
function wrap(page, nodes, name) {
  if (!nodes.length) return null;
  const x0 = Math.min(...nodes.map(c => c.x)), y0 = Math.min(...nodes.map(c => c.y));
  const x1 = Math.max(...nodes.map(c => c.x + c.width)), y1 = Math.max(...nodes.map(c => c.y + c.height));
  const f = figma.createFrame(); f.name = name; f.fills = []; f.clipsContent = false;
  page.insertChild(0, f); f.x = x0; f.y = y0; f.resize(Math.max(1, x1 - x0), Math.max(1, y1 - y0));
  nodes.slice().reverse().forEach(c => { const cx = c.x - x0, cy = c.y - y0; f.appendChild(c); c.x = cx; c.y = cy; });
  return f;
}
async function buildActivityOf(w) {
  if (!w.activity) { log('✗ งาน ' + w.name + ' ไม่มีผัง flowchart กิจกรรม'); return; }
  const tp = await workPage(w), page = tp.page;
  const n = dropOld(page, w.key + ' · flowchart กิจกรรม');
  if (n) log('↻ แทนที่ flowchart กิจกรรมของรอบก่อน ' + n + ' กรอบ');
  try {
    const r = await activityBoard(w.key, w.activity);
    putBelow(page, r.frame);
    const made = splitBoard(page, r.frame);
    log('✓ ' + w.name + ' · flowchart กิจกรรม ' + r.scenarios + ' scenario · กิจกรรม ' + r.steps + ' · ทางเลือก ' + r.forks + ' · เส้น ' + r.links + ' (จาก ' + w.activity.src + ') · หน้า "' + page.name.trim() + '"');
    page.selection = made;
    figma.viewport.scrollAndZoomIntoView(made);
  } catch (e) { warn('flowchart กิจกรรม ' + w.name, e); dropCreated(page); }
}
async function buildJourneyOf(w) {
  if (!w.journey) { log('✗ งาน ' + w.name + ' ไม่มีลำดับ scenario ของ flowchart ยาวทั้งเส้น'); return; }
  log('เตรียม component แถบหัว (Header)…');
  await resolveAll();
  const tp = await workPage(w), page = tp.page;
  const tag = w.key + ' · flowchart ยาวทั้งเส้น';
  const n = dropOld(page, tag);
  if (n) log('↻ แทนที่ flowchart ยาวทั้งเส้นของรอบก่อน');
  const y = page.children.length ? pageBottom(page) + 400 : 0, before = new Set(page.children);
  USERFLOW = { src: w.journey.src, scenarios: {}, journey: w.journey };
  try {
    const r = await buildJourney(page, w.key, y, { codes: () => null, frameFor: () => null });
    log('✓ ' + w.name + ' · flowchart ยาวทั้งเส้น ' + r.made + ' scenario · ลูกศรเชื่อม ' + r.links + ' เส้น · กว้าง ' + Math.round(r.w) + ' px (จาก ' + w.journey.src + ') · หน้า "' + page.name.trim() + '"');
    const box = wrap(page, page.children.filter(c => !before.has(c)), tag);
    if (box) { page.selection = [box]; figma.viewport.scrollAndZoomIntoView([box]); }
  } catch (e) { warn('flowchart ยาวทั้งเส้น ' + w.name, e); dropCreated(page); }
  USERFLOW = null;
}

figma.ui.onmessage = async (msg) => {
  errors.length = 0;
  const t0 = Date.now();
  try {
    const keys = msg.works && msg.works.length ? msg.works : WORKS.map(w => w.key);
    for (const key of keys) {
      const w = workOf(key); if (!w) { log('✗ ไม่รู้จักงาน ' + key); continue; }
      if (msg.type === 'activity' || msg.type === 'all') await buildActivityOf(w);
      if (msg.type === 'journey' || msg.type === 'all') await buildJourneyOf(w);
    }
    log(errors.length ? '⚠ เตือน ' + errors.length + ' จุด (รายการด้านบน) — ส่งข้อความนี้กลับมาให้ตรวจ' : 'ไม่มีคำเตือน ✓');
    if (FONT_SWAPPED) log('· สลับเป็นฟอนต์สำรอง ' + FONT_SWAPPED + ' จุด');
    log('ใช้เวลา ' + Math.round((Date.now() - t0) / 1000) + ' วินาที');
  } catch (e) { log('✗ หยุด — ' + (e && e.message ? e.message : e)); }
};
figma.ui.postMessage({ type: 'works', items: WORKS.map(w => ({ key: w.key, name: w.name, page: w.page, activity: w.activity ? w.activity.scenarios.length : 0, journey: w.journey ? Object.keys(w.journey.scenarios).length : 0 })) });

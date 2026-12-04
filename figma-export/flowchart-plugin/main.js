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

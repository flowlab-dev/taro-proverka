// Chrome на Android (эмулятор): за сколько буква появляется на экране в поле вопроса. Только чтение: запросы к серверу закрыты, кнопки страницы заглушены.
// Адрес берётся из секрета, в вывод не попадает. «--logika» прогоняет сам замер без телефона.
import { execFileSync } from 'node:child_process';
import http from 'node:http';
import { pathToFileURL } from 'node:url';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BUKV = 24, PAUZA = 1.2, ZAD = 300, PORT = 8099, CH = 'com.android.chrome';

// ——— этот код уходит в страницу до её собственных скриптов ———
export function vStranitsu(o) {
  if (window.top !== window) return;
  const W = window.__w = { z: [], et: [], rab: [], kasanie: null, lishnee: 0, oshibok: 0 }; let t0 = 0, nach = 0;
  try { localStorage.removeItem('kt-q'); } catch (e) { }
  try { navigator.sendBeacon = () => true; } catch (e) { }
  addEventListener('error', () => W.oshibok++);
  addEventListener('touchstart', (e) => { const t = e.touches[0]; W.kasanie = { x: t.clientX, y: t.clientY }; }, { capture: true, passive: true });
  addEventListener('click', (e) => { if (e.target && e.target.id !== 'q') { W.lishnee++; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('keydown', (e) => { t0 = e.timeStamp; }, true);
  addEventListener('beforeinput', (e) => { if (!t0) t0 = e.timeStamp; }, true);
  addEventListener('input', (e) => {
    nach = performance.now(); const a = t0 || e.timeStamp, i = e.timeStamp; t0 = 0;
    requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = () => { W.z.push({ a, i, d: performance.now() - a }); c.port1.close(); }; c.port2.postMessage(0); });
  }, true);
  if (o.zaderzhka) addEventListener('input', () => { const k = performance.now() + o.zaderzhka; while (performance.now() < k); }, true);
  // последний слушатель на странице: сколько мс код страницы работал над одной буквой. От рисования не зависит.
  addEventListener('load', () => addEventListener('input', () => W.rab.push(performance.now() - nach)));
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (/^(keydown|beforeinput|input)$/.test(e.name)) W.et.push([e.startTime, e.duration]); }).observe({ type: 'event', durationThreshold: 16, buffered: true }); } catch (e) { }
  if (o.stil) addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = o.stil; document.head.appendChild(s); });
}

// ——— счёт ———
export const med = (a, q = .5) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : NaN; };
export function svod({ z, et, rab }) {
  const js = z.map((x) => x.d);
  // Event Timing: от нажатия до показа кадра. Нет записи = быстрее 16 мс, пишем 16.
  const ek = z.map((x) => Math.max(16, ...et.filter((e) => e[0] >= x.a - 2 && e[0] <= x.i + 2).map((e) => e[1])));
  const f = (a) => ({ med: med(a), p90: med(a, .9), max: a.length ? Math.max(...a) : NaN });
  return { n: z.length, rab: f(rab), rn: rab.length, js: f(js), ek: f(ek), zapisey: et.length };
}
export function vyvod(f) {
  const s = (k, p) => (f[k + '1'][p].med + f[k + '2'][p].med) / 2, r = {};
  for (const p of ['rab', 'js', 'ek']) r[p] = { sayt: s('сайт', p), pusto: s('пусто', p), raznitsa: s('сайт', p) - s('пусто', p), razmytie: s('сайт', p) - f['без размытия'][p].med, fon: s('сайт', p) - f['без фона'][p].med, kontrol: f['контроль'][p].med - s('сайт', p), razbros: Math.max(Math.abs(f['сайт1'][p].med - f['сайт2'][p].med), Math.abs(f['пусто1'][p].med - f['пусто2'][p].med)) };
  r.poyman = r.rab.kontrol >= ZAD * .7 && r.js.kontrol >= ZAD * .5; r.medlennee = r.rab.raznitsa > 16;
  return r;
}

// ——— прогон замера без телефона: тот же код страницы, поддельное окно ———
async function logika() {
  const odin = async (kod, zaderzhka = 0) => {
    const sl = {}, g = { localStorage: { removeItem() { } }, navigator: {}, document: { head: { appendChild() { } }, createElement: () => ({}) } }; let nab;
    const w = { MessageChannel, performance, addEventListener: (t, f) => { (sl[t] ||= []).push(f); }, requestAnimationFrame: (f) => setTimeout(f, 16), PerformanceObserver: class { constructor(f) { nab = f; } observe() { } } }; w.top = w; w.window = w; Object.assign(w, g);
    new Function(...Object.keys(w), `(${vStranitsu})(${JSON.stringify({ zaderzhka })})`)(...Object.values(w));
    w.addEventListener('input', () => { const k = performance.now() + kod; while (performance.now() < k); }); // код страницы
    const kin = (t) => { const e = { timeStamp: performance.now(), target: { id: 'q' } }; (sl[t] || []).forEach((f) => f(e)); return e.timeStamp; };
    kin('load');
    for (let i = 0; i < 12; i++) { const a = kin('keydown'); kin('beforeinput'); kin('input'); await sleep(40); const d = Math.round((kod + zaderzhka + 16) / 8) * 8; if (d >= 16) nab({ getEntries: () => [{ name: 'keydown', startTime: a, duration: d }, { name: 'click', startTime: a, duration: 999 }] }); }
    return svod(w.__w);
  };
  const f = { пусто1: await odin(0), сайт1: await odin(3), 'без размытия': await odin(3), 'без фона': await odin(3), контроль: await odin(3, ZAD), сайт2: await odin(3), пусто2: await odin(0) };
  const a = vyvod(f), b = vyvod({ ...f, контроль: f['сайт1'] }), m = await odin(40), c = vyvod({ ...f, сайт1: m, сайт2: m });
  const p = { 'букв посчитано 12': Object.values(f).every((x) => x.n === 12 && x.rn === 12), 'задержка 300 мс поймана': a.poyman, 'без задержки контроль не проходит': !b.poyman, 'быстрое поле не названо медленным': !a.medlennee, 'медленное поле найдено': c.medlennee };
  for (const [k, v] of Object.entries(p)) console.log(v ? 'ok ' : 'НЕТ', k);
  console.log(`контроль прибавил: работа кода ${a.rab.kontrol.toFixed(0)}, до кадра ${a.js.kontrol.toFixed(0)} мс`);
  process.exit(Object.values(p).every(Boolean) ? 0 : 1);
}

// ——— телефон ———
const sh = (c, t = 60000) => execFileSync('adb', ['shell', c], { encoding: 'utf8', timeout: t }).replace(/\r/g, '').trim();
const shm = (c) => { try { return sh(c); } catch (e) { return ''; } };
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', timeout: 60000 });
const stop = (t) => { throw new Error('СТОП: ' + t); };

async function cdp() {
  let c; for (let i = 0; i < 45 && !c; i++) { try { c = (await (await fetch('http://127.0.0.1:9222/json/list', { signal: AbortSignal.timeout(4000) })).json()).find((x) => x.type === 'page' && x.webSocketDebuggerUrl); } catch (e) { } if (!c) await sleep(2000); }
  if (!c) stop('Chrome не открыл отладку');
  const ws = new WebSocket(c.webSocketDebuggerUrl), zh = new Map(); let n = 0, zagr = null;
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('СТОП: нет связи с Chrome')); });
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Page.loadEventFired' && zagr) zagr(); const p = zh.get(d.id); if (p) { zh.delete(d.id); clearTimeout(p.t); d.error ? p.j(new Error('CDP ' + d.error.message)) : p.r(d.result); } };
  const kom = (method, params = {}) => new Promise((r, j) => { const id = ++n; zh.set(id, { r, j, t: setTimeout(() => { zh.delete(id); j(new Error('CDP молчит: ' + method)); }, 45000) }); ws.send(JSON.stringify({ id, method, params })); });
  const js = async (e) => { const o = await kom('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (o.exceptionDetails) throw new Error('страница не ответила'); return o.result.value; };
  const zagruzka = async (url) => { const p = new Promise((r, j) => { const t = setTimeout(() => j(new Error('СТОП: страница не загрузилась за 60 с')), 60000); zagr = () => { clearTimeout(t); zagr = null; r(); }; }); p.catch(() => { }); const o = await kom('Page.navigate', { url }); if (o.errorText) stop('страница не открылась: ' + o.errorText); await p; };
  return { kom, js, zagruzka, zakryt: () => ws.close() };
}

async function telefon() {
  const SITE = process.env.SITE || ''; if (!SITE) stop('нет адреса');
  const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end('<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>0</title><body style="margin:20px"><textarea id=q style="width:100%;height:156px;font-size:16px;box-sizing:border-box"></textarea>'); }).listen(PORT, '127.0.0.1');
  if (!shm('pm path ' + CH)) stop('в образе нет Chrome');
  const ver = (shm(`dumpsys package ${CH}`).match(/versionName=(\S+)/) || [])[1];
  for (const c of ['wm size 720x1600', 'wm density 280', 'settings put global window_animation_scale 0', 'settings put global transition_animation_scale 0', 'settings put global animator_duration_scale 0', 'settings put global hide_error_dialogs 1', 'settings put secure show_ime_with_hard_keyboard 1', `pm grant ${CH} android.permission.POST_NOTIFICATIONS`, `am set-debug-app --persistent ${CH}`, "echo 'chrome --disable-fre --no-first-run --no-default-browser-check --disable-translate --disable-features=Translate --remote-allow-origins=*' > /data/local/tmp/chrome-command-line", 'chmod 644 /data/local/tmp/chrome-command-line', 'input keyevent 82', `am force-stop ${CH}`]) shm(c);
  adb('reverse', `tcp:${PORT}`, `tcp:${PORT}`); adb('forward', 'tcp:9222', 'localabstract:chrome_devtools_remote');
  await sleep(4000); sh(`am start -a android.intent.action.VIEW -n ${CH}/com.google.android.apps.chrome.Main -d http://127.0.0.1:${PORT}/`);
  const b = await cdp(); await b.kom('Page.enable'); await b.kom('Runtime.enable'); await b.kom('Network.enable'); await b.kom('Network.setBlockedURLs', { urls: ['*/api/*'] });
  const dpr = await b.js('devicePixelRatio'), klav = (shm('settings get secure default_input_method') || '?').split('/')[0];
  console.log(`Android ${shm('getprop ro.build.version.release')}, Chrome ${ver}, клавиатура ${klav}, плотность ${dpr}`);
  console.log('Эмулятор рисует процессором, без видеокарты: размытие тут медленнее, чем на телефоне. Время идёт от прихода буквы в Chrome до кадра с ней; работа самой клавиатуры не входит. «Код страницы» от рисования не зависит, по нему и вывод.');
  let id = null, sdvig = null, klavishi = null;
  const tap = (x, y) => sh(`input tap ${Math.round(x)} ${Math.round(y)}`);
  const pole = () => b.js(`(()=>{const e=document.getElementById('q');if(!e||!e.offsetWidth)return null;e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect(),v=visualViewport;return{x:r.left+r.width/2,y:r.top+Math.min(60,r.height/2),vh:v.height}})()`);
  const otkryt = async (url, o) => {
    if (id) await b.kom('Page.removeScriptToEvaluateOnNewDocument', { identifier: id });
    id = (await b.kom('Page.addScriptToEvaluateOnNewDocument', { source: `(${vStranitsu})(${JSON.stringify(o)})` })).identifier;
    await b.zagruzka('about:blank'); await b.zagruzka(url); await sleep(4000);
    let p = await pole(); if (!p) stop('поле вопроса не видно'); const vh0 = p.vh;
    // верх страницы на экране: касаемся поля и смотрим, куда попали
    for (let i = 0; i < 3; i++) {
      await b.js('__w.kasanie=null'); const y = p.y * dpr + (sdvig ?? 130 * dpr); tap(p.x * dpr, y); await sleep(1800);
      const k = await b.js('({k:__w.kasanie,f:!!document.activeElement&&document.activeElement.id==="q",vh:visualViewport.height})');
      if (k.k) sdvig = y - k.k.y * dpr;
      if (k.f && vh0 - k.vh > 150) return { klav: true, verh: sdvig + k.vh * dpr };
      if (k.f && i === 2) return { klav: false };
      if (k.f) await b.js('document.activeElement.blur()'); await sleep(500); p = await pole();
    }
    stop('не удалось поставить курсор в поле');
  };
  // подбор высоты рядов клавиатуры, один раз на пустой странице
  const podbor = async (verh) => {
    const ryad = [], prob = [];
    for (let y = 1600 - 60 * dpr; y > verh + 40 * dpr; y -= 18 * dpr) {
      await b.js("document.getElementById('q').value=''"); tap(720 * .38, y); await sleep(450); const v = await b.js("document.getElementById('q').value");
      if (/^[a-z]$/i.test(v)) ryad.push(y); else if (v === ' ') prob.push(y);
    }
    return ryad.length >= 2 ? { y: ryad[Math.floor(ryad.length / 2)], probel: prob.length ? prob[Math.floor(prob.length / 2)] : null } : null;
  };
  const faza = async (imya, url, o = {}) => {
    const f = await otkryt(url, o);
    if (imya === 'разогрев') { klavishi = f.klav ? await podbor(f.verh) : null; console.log(klavishi ? 'Печать: касания экранной клавиатуры' : 'Печать: клавиши через adb (экранная клавиатура не поддалась)'); await b.js("document.getElementById('q').value=''"); }
    if (klavishi && (!f.klav || klavishi.y < f.verh + 20)) stop('клавиатура не там, где на пустой странице: ' + imya);
    await sleep(1000); await b.js('__w.z.length=0;__w.et.length=0;__w.rab.length=0');
    const kadr = `new Promise(r=>{const a=[];let p=0;const k=t=>{if(p)a.push(t-p);p=t;a.length<40?requestAnimationFrame(k):r(a.sort((x,y)=>x-y)[20])};requestAnimationFrame(k)})`;
    const pokoy = await b.js(kadr), kom = []; let zhdem = 0;
    for (let i = 0; i < BUKV; i++) {
      const x = 720 * (.16 + .68 * ((i * 5) % 9) / 8);
      kom.push(klavishi ? `input tap ${Math.round(x)} ${Math.round(klavishi.y)}` : `input keyevent ${29 + (i * 7) % 26}`); zhdem++;
      if (i % 6 === 5) { kom.push(klavishi && klavishi.probel ? `input tap 380 ${Math.round(klavishi.probel)}` : 'input keyevent 62'); zhdem++; }
    }
    sh(kom.join(`; sleep ${PAUZA}; `), 120000); await sleep(1500);
    const w = await b.js("({z:__w.z,et:__w.et,rab:__w.rab,l:__w.lishnee,o:__w.oshibok,n:document.getElementById('q').value.length,r:getComputedStyle(document.getElementById('q')).backdropFilter||'none'})"), s = svod(w);
    const t = (a, k = 0) => `${a.med.toFixed(k)} / ${a.p90.toFixed(k)} / ${a.max.toFixed(k)}`;
    console.log(`${imya} · букв ${s.n} из ${zhdem}, в поле ${w.n} · код страницы: ${t(s.rab, 1)} мс · до кадра: ${t(s.js)} мс · Event Timing: ${t(s.ek)} мс (записей ${s.zapisey}) · кадр в покое ${pokoy.toFixed(0)} мс · размытие ${w.r} · ошибок ${w.o}, лишних нажатий ${w.l}`);
    return { ...s, dolya: s.n / zhdem, razm: w.r };
  };
  const u = new URL(SITE); u.hash = 'seans'; const S = u.href, P = `http://127.0.0.1:${PORT}/`, f = {};
  console.log('Числа: середина / 90 из 100 быстрее / худшее');
  await faza('разогрев', P); f['пусто1'] = await faza('пусто1', P); f['сайт1'] = await faza('сайт1', S); f['без размытия'] = await faza('без размытия', S, { stil: '#q{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}' });
  f['без фона'] = await faza('без фона', S, { stil: '#fk{display:none!important}' });
  f['контроль'] = await faza('контроль', S, { zaderzhka: ZAD }); f['сайт2'] = await faza('сайт2', S); f['пусто2'] = await faza('пусто2', P);
  const r = vyvod(f), malo = Object.entries(f).filter((x) => !(x[1].dolya >= .9)).map((x) => x[0]);
  for (const [k, n] of [['rab', 'код страницы'], ['js', 'до кадра'], ['ek', 'Event Timing']]) { const a = r[k]; console.log(`${n}: сайт ${a.sayt.toFixed(0)}, пустая ${a.pusto.toFixed(0)}, разница ${a.raznitsa.toFixed(0)}; размытие добавляет ${a.razmytie.toFixed(0)}; живой фон добавляет ${a.fon.toFixed(0)}; контроль +${ZAD} дал ${a.kontrol.toFixed(0)}; разброс повторов ${a.razbros.toFixed(0)} мс`); }
  if (f['без размытия'].razm !== 'none') malo.push('размытие не снялось');
  console.log(r.poyman ? 'контроль пойман' : 'КОНТРОЛЬ НЕ ПОЙМАН, числам не верить'); if (malo.length) console.log('букв дошло мало или сбой:', malo.join(', '));
  console.log(r.medlennee ? 'НАХОДКА: код страницы тратит на букву больше чем на 16 мс сверх пустой' : 'код страницы не тормозит буквы: сверх пустой не больше 16 мс');
  b.zakryt(); srv.close(); return r.poyman && !malo.length ? 0 : 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  if (process.argv.includes('--logika')) await logika();
  else process.exit(await telefon().catch((e) => { console.log(String(e.message).split('\n')[0].replace(/https?:\S+/g, '…').slice(0, 200)); return 1; }));
}

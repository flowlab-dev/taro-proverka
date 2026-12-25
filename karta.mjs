// Появление карточки над кнопкой: сдвинулся ли фон. Адрес берётся из секрета, в вывод не попадает. На сервер ничего не отправляется: ответы подставные.
import { webkit } from 'playwright';
const SITE = process.env.SITE || ''; if (!SITE) { console.log('нет адреса'); process.exit(2); }
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ';
const VIDY = { safari: 'Version/26.0 Mobile/15E148 Safari/604.1', chrome: 'CriOS/143.0.7499.92 Mobile/15E148 Safari/604.1', google: 'GSA/396.0.833910942 Mobile/15E148 Safari/604.1' };
console.log('Движок WebKit с подменённым именем, без шапки и клавиатуры iPhone: настоящий Chrome на телефоне это не заменяет.');
let ploho = 0;
for (const [imya, hvost] of Object.entries(VIDY)) for (const mesto of ['верх', 'середина', 'низ']) {
  let br;
  try {
    br = await webkit.launch();
    const cx = await br.newContext({ userAgent: IOS + hvost, viewport: { width: 390, height: 664 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await cx.addInitScript(() => {
      navigator.sendBeacon = () => true;
      const D = window.DeviceMotionEvent || function () { }; D.requestPermission = async () => 'granted'; window.DeviceMotionEvent = D;
      window.__otkryt = new Promise((r) => { window.__pusk = r; }); const f = window.fetch;
      window.fetch = function (a, b) { const u = new URL(typeof a === 'string' ? a : a.url || String(a), location.href); if (!u.pathname.startsWith('/api/')) return f.call(this, a, b); if (/free\/check/.test(u.pathname)) return window.__otkryt.then(() => new Response('{"ok":true}', { status: 200, headers: { 'content-type': 'application/json' } })); return Promise.reject(new TypeError('stop')); };
    });
    await cx.route('**/api/**', (r) => r.abort());
    const pg = await cx.newPage(); let osh = 0; pg.on('pageerror', () => osh++);
    await pg.goto(SITE, { waitUntil: 'load', timeout: 60000 }); await pg.waitForTimeout(3000);
    if (!await pg.locator('#q').isVisible()) { ploho++; console.log(imya, mesto, 'экран вопроса не открылся'); continue; }
    const r = await pg.evaluate(async (mesto) => {
      const zhdi = (ms) => new Promise((r) => setTimeout(r, ms)), $ = (i) => document.getElementById(i), H = () => document.documentElement.scrollHeight - innerHeight;
      scrollTo(0, mesto === 'верх' ? 0 : mesto === 'низ' ? H() : H() / 2); await zhdi(900);
      let z = []; const zam = () => { const b = $('bgx').getBoundingClientRect(); z.push([b.top, b.left, b.width, b.height, scrollY]); }, kadr = () => { zam(); requestAnimationFrame(kadr); }; kadr();
      const razmah = (i) => { const a = z.map((x) => x[i]); return +(Math.max(...a) - Math.min(...a)).toFixed(3); }, itog = () => { zam(); const o = { kadrov: z.length, verh: razmah(0), levo: razmah(1), shir: razmah(2), vys: razmah(3), prokrutka: razmah(4) }; z = []; zam(); return o; };
      await zhdi(1000); const do_ = itog(), bylo = $('dvN').hidden, n0 = $('qnext').getBoundingClientRect().top, h0 = H();
      window.__pusk(); await zhdi(1500); const kart = itog(), stalo = $('dvN').hidden, n1 = $('qnext').getBoundingClientRect().top, h1 = H();
      const t = $('fk'), s = t.style.cssText; t.style.cssText = s + ';position:relative;top:6px;margin-top:6px'; const b = $('bgx').style.cssText; $('bgx').style.cssText = b + ';margin-top:6px'; await zhdi(300); const kontrol = itog(); t.style.cssText = s; $('bgx').style.cssText = b;
      return { do_, kart, kontrol, bylo, stalo, knopka: Math.round(n1 - n0), hod: Math.round(h1) - Math.round(h0), klass: ['shp', 'cri', 'tel'].filter((c) => document.documentElement.classList.contains(c)).join('+') || 'нет' };
    }, mesto);
    const vet = r.klass === { safari: 'нет', chrome: 'shp+cri+tel', google: 'shp+tel' }[imya]; if (!vet) { ploho++; console.log(imya, mesto, 'ветка не та, не считать:', r.klass); continue; }
    const poyav = r.bylo && !r.stalo, lovit = r.kontrol.verh >= 4, stoit = r.kart.verh < .5 && r.kart.levo < .5 && r.kart.shir < .5; if (!poyav || !lovit || !stoit) ploho++;
    console.log(`${poyav && lovit && stoit ? 'ok ' : 'НЕТ'} ${imya} · ${mesto} · ветка ${r.klass} · карточка появилась: ${poyav ? 'да' : 'НЕТ'} · фон сдвинулся на ${r.kart.verh} (до карточки ${r.do_.verh}), высота фона ${r.kart.vys}, прокрутка ${r.kart.prokrutka} · «Дальше» ниже на ${r.knopka}, страница длиннее на ${r.hod} · проверка ловит сдвиг: ${lovit ? 'да' : 'НЕТ'} (${r.kontrol.verh}) · кадров ${r.kart.kadrov} · ошибок ${osh}`);
  } catch (e) { ploho++; console.log(imya, mesto, 'нет: сбой', String(e.message).split('\n')[0].replace(/https?:\S+/g, '…').slice(0, 160)); }
  finally { if (br) await br.close().catch(() => { }); }
}
process.exit(ploho ? 1 : 0);

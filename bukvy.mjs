// Поле вопроса, варианты 1–3. Правка ничего не ломает: слушатели документа, рост поля, сохранение текста, кнопка, слой фона. Адрес берётся из секрета, в вывод не попадает.
import { webkit } from 'playwright';
const SITE = process.env.PROBA || ''; if (!SITE) { console.log('нет адреса'); process.exit(2); }
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ';
const VIDY = { chrome: 'CriOS/143.0.7499.92 Mobile/15E148 Safari/604.1', google: 'GSA/396.0.833910942 Mobile/15E148 Safari/604.1', safari: 'Version/26.0 Mobile/15E148 Safari/604.1' };
const VETKA = { safari: 'нет', google: 'shp+tel', chrome: 'shp+cri+tel' };
const TEXT = 'Сегодня с утра шёл мелкий дождь, а к обеду выглянуло солнце, и мы пошли гулять в парк. Там было много людей, играла музыка. Потом вернулись домой, выпили чаю и долго говорили о лете, о море и о том, куда поедем.';
console.log('Движок WebKit под Linux с подменённым именем. Настоящий Chrome на телефоне это не заменяет: задержку букв проверка НЕ измеряет.');
let ploho = 0;
const odin = async (imya, v) => {
  let br;
  try {
    br = await webkit.launch();
    const cx = await br.newContext({ userAgent: IOS + VIDY[imya], viewport: { width: 390, height: 664 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await cx.addInitScript(() => {
      window.__shag = 1; const n = window.__n = { input: 0, keyup: 0, focus: 0, imya: 0 };
      document.addEventListener('input', (e) => { if (e.target.id === 'q') n.input++; if (e.target.id === 'nm') n.imya++; }, true);
      document.addEventListener('keyup', (e) => { if (e.target.id === 'q') n.keyup++; }, false);
      document.addEventListener('focus', (e) => { if (e.target.id === 'q') n.focus++; }, true);
      const D = window.DeviceMotionEvent || function () { }; D.requestPermission = async () => 'granted'; window.DeviceMotionEvent = D;
    });
    const pg = await cx.newPage(); let osh = 0, api = 0; pg.on('pageerror', () => osh++); pg.on('request', (r) => { if (new URL(r.url()).pathname.startsWith('/api/')) api++; });
    const u = new URL(SITE); u.searchParams.set('v', v); u.hash = 'seans';
    await pg.goto(u.href, { waitUntil: 'load', timeout: 60000 }); await pg.waitForTimeout(3000);
    const q = pg.locator('#q'); if (!await q.isVisible()) { ploho++; return console.log(`НЕТ ${imya} · вариант ${v} · экран вопроса не открылся`); }
    const pusto = await q.inputValue() === '';
    const klass = await pg.evaluate(() => ['shp', 'cri', 'tel'].filter((c) => document.documentElement.classList.contains(c)).join('+') || 'нет');
    await q.tap(); await pg.waitForTimeout(900);
    const h0 = await q.evaluate((e) => e.offsetHeight);
    await pg.evaluate(() => { const b = document.getElementById('bgx'), z = window.__z = []; window.__nx = 1; const zam = window.__zam = () => { const r = b.getBoundingClientRect(); z.push([r.top, r.left, r.width]); }, k = () => { zam(); if (window.__nx) requestAnimationFrame(k); }; k(); });
    await pg.keyboard.type(TEXT, { delay: 25 }); await pg.waitForTimeout(400);
    const razmah = () => pg.evaluate(() => { window.__zam(); const z = window.__z.splice(0); window.__zam(); return { d: Math.max(...[0, 1, 2].map((i) => { const a = z.map((x) => x[i]); return Math.max(...a) - Math.min(...a); })), n: z.length }; });
    const fon = await razmah(), n = await pg.evaluate(() => ({ ...window.__n })), h1 = await q.evaluate((e) => e.offsetHeight);
    await pg.evaluate(() => { document.getElementById('bgx').style.marginTop = '6px'; }); await pg.waitForTimeout(250); const kontrol = await razmah(); await pg.evaluate(() => { document.getElementById('bgx').style.marginTop = ''; window.__nx = 0; });
    const razm = await q.evaluate((e) => { const s = getComputedStyle(e); return s.webkitBackdropFilter || s.backdropFilter || 'none'; });
    await pg.reload({ waitUntil: 'load' }); await pg.waitForTimeout(2500); const sohr = await q.inputValue() === TEXT;
    await pg.locator('#nm').fill('Мария'); await pg.locator('#bd').fill('1990-05-15'); const imyaSl = await pg.evaluate(() => window.__n.imya);
    let dalshe = false; for (let i = 0; i < 2 && !dalshe; i++) { await pg.locator('#qnext').click(); await pg.waitForTimeout(2500); dalshe = await pg.evaluate(() => document.getElementById('sX').classList.contains('on')); }
    const glushit = imya === 'chrome' && v > 1, L = TEXT.length;
    const p = { ветка: klass === VETKA[imya], 'поле сначала пустое': pusto, 'слушатели документа': glushit ? n.input === 0 && n.keyup === 0 : n.input === L && n.keyup > 0, 'фокус виден': n.focus > 0, 'поле имени не задето': imyaSl > 0, 'поле растёт': h1 > h0, 'текст сохранился': sohr, 'кнопка проходит': dalshe, 'слой фона стоит': fon.d < .5, 'замер ловит сдвиг': kontrol.d >= 4, 'размытие': (razm === 'none') === (imya === 'chrome' && v === 3), 'ошибок и запросов к серверу 0': !osh && !api };
    const net = Object.entries(p).filter((x) => !x[1]).map((x) => x[0]); if (net.length) ploho++;
    console.log(`${net.length ? 'НЕТ' : 'ok '} ${imya} · вариант ${v} · ветка ${klass} · букв ${L}: input ${n.input}, keyup ${n.keyup} · поле ${h0}→${h1} · слой фона ${fon.d.toFixed(2)} px за ${fon.n} кадров (контроль ${kontrol.d.toFixed(2)}) · размытие ${razm} · ошибок ${osh}, запросов ${api}${net.length ? ' · НЕ прошло: ' + net.join(', ') : ''}`);
  } catch (e) { ploho++; console.log(`НЕТ ${imya} · вариант ${v} · сбой`, String(e.message).split('\n')[0].replace(/https?:\S+/g, '…').slice(0, 160)); }
  finally { if (br) await br.close().catch(() => { }); }
};
for (const imya of Object.keys(VIDY)) await Promise.all([1, 2, 3].map((v) => odin(imya, v)));
console.log('не прошло:', ploho); process.exit(ploho ? 1 : 0);

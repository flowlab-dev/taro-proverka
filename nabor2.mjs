// Набор вопроса: сколько работы страница делает на каждую букву. Клавиатура iPhone ИМИТИРОВАНА (подменена видимая высота). Адрес из секрета, в вывод не попадает, на сервер ничего не уходит.
import { webkit } from 'playwright';
const SITE = process.env.SITE || ''; if (!SITE) { console.log('нет адреса'); process.exit(2); }
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ';
const VIDY = { safari: 'Version/26.0 Mobile/15E148 Safari/604.1', google: 'GSA/396.0.833910942 Mobile/15E148 Safari/604.1', chrome: 'CriOS/143.0.7499.92 Mobile/15E148 Safari/604.1' };
const VETKA = { safari: 'нет', google: 'shp+tel', chrome: 'shp+cri+tel' };
const TEXT = 'Сегодня с утра шёл мелкий дождь, а к обеду выглянуло солнце, и мы пошли гулять в парк.';
const q = (a, p) => a.length ? a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))] : 0;
console.log('Движок у всех трёх один (WebKit), разница только в имени браузера. Клавиатура имитирована. Настоящий Chrome на телефоне это не заменяет.');
let ploho = 0;
for (let k = 1; k <= 3; k++) for (const [imya, hvost] of Object.entries(VIDY)) {
  let br;
  try {
    br = await webkit.launch();
    const cx = await br.newContext({ userAgent: IOS + hvost, viewport: { width: 390, height: 664 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await cx.addInitScript(() => {
      navigator.sendBeacon = () => true; const f = window.fetch;
      window.fetch = function (a, b) { const u = new URL(typeof a === 'string' ? a : a.url || String(a), location.href); return u.pathname.startsWith('/api/') ? Promise.reject(new TypeError('stop')) : f.call(this, a, b); };
    });
    await cx.route('**/api/**', (r) => r.abort());
    const pg = await cx.newPage(); let osh = 0; pg.on('pageerror', () => osh++);
    await pg.goto(SITE, { waitUntil: 'load', timeout: 60000 }); await pg.waitForTimeout(3500);
    if (!await pg.locator('#q').isVisible()) { ploho++; console.log(k, imya, 'экран вопроса не открылся'); continue; }
    await pg.locator('#q').tap(); await pg.waitForTimeout(500);
    const klass = await pg.evaluate(() => ['shp', 'cri', 'tel'].filter((c) => document.documentElement.classList.contains(c)).join('+') || 'нет');
    await pg.evaluate(() => {
      const v = window.visualViewport, H = v.height; window.__klav = (da) => { Object.defineProperty(v, 'height', { configurable: true, get: () => da ? H - 336 : H }); v.dispatchEvent(new Event('resize')); };
      window.__dop = 0; const z = window.__z = { rabota: [], kadr: [] }; let t0 = 0;
      document.addEventListener('beforeinput', () => { t0 = performance.now(); }, true);
      document.getElementById('q').addEventListener('input', () => { if (window.__dop) { const e = performance.now() + window.__dop; while (performance.now() < e); } });
      const mera = () => { if (window.__sob) { window.dispatchEvent(new Event('scroll')); v.dispatchEvent(new Event('resize')); } void document.body.offsetHeight; z.rabota.push(performance.now() - t0); const s = t0; requestAnimationFrame(() => setTimeout(() => z.kadr.push(performance.now() - s), 0)); };
      window.addEventListener('input', (e) => { if (window.__bezPolya) { e.stopImmediatePropagation(); mera(); } }, true); window.addEventListener('input', mera);
    });
    const rezhim = async (klav, sob, dop, bezPolya = false, bezFona = false) => { await pg.evaluate(([a, b, c, d, e]) => { window.__bezPolya = d; document.getElementById('bgx').style.display = e ? 'none' : ''; window.__klav(a); window.__sob = b; window.__dop = c; document.getElementById('q').value = ''; window.__z.rabota.length = window.__z.kadr.length = 0; }, [klav, sob, dop, bezPolya, bezFona]); await pg.waitForTimeout(400); await pg.keyboard.type(TEXT, { delay: 90 }); await pg.waitForTimeout(200); return pg.evaluate(() => ({ r: window.__z.rabota.slice(), f: window.__z.kadr.slice() })); };
    const A = await rezhim(false, false, 0), B = await rezhim(true, true, 0), K = await rezhim(true, true, 30), P = await rezhim(true, true, 0, true), F = await rezhim(true, true, 0, false, true);
    const s = (n, x) => `  ${n}: работа на букву среднее ${(x.r.reduce((a, b) => a + b, 0) / (x.r.length || 1)).toFixed(2)} мс, медиана ${q(x.r, .5).toFixed(1)}, p95 ${q(x.r, .95).toFixed(1)}, первые 5 букв до ${Math.max(0, ...x.r.slice(0, 5)).toFixed(1)} · до кадра медиана ${q(x.f, .5).toFixed(0)}, p95 ${q(x.f, .95).toFixed(0)} · букв ${x.r.length}`;
    const lovit = q(K.r, .5) - q(B.r, .5) > 20, vet = klass === VETKA[imya]; if (!lovit || !vet) ploho++;
    console.log(`круг ${k} · ${imya} · ветка ${klass}${vet ? '' : ' (НЕ ТА, не считать)'} · замер ловит задержку: ${lovit ? 'да' : 'НЕТ'} · ошибок ${osh}\n${s('без клавиатуры', A)}\n${s('клавиатура имитирована', B)}\n${s('то же, обработчики поля и сохранение текста выключены, только для поиска', P)}\n${s('то же, фон скрыт, только для поиска', F)}\n${s('контроль +30 мс', K)}`);
  } catch (e) { ploho++; console.log(k, imya, 'нет: сбой', String(e.message).split('\n')[0].replace(/https?:\S+/g, '…').slice(0, 160)); }
  finally { if (br) await br.close().catch(() => { }); }
}
process.exit(ploho ? 1 : 0);

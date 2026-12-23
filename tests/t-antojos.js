// Antojos: cargar lista con código, lo seguro por quincena, comprar (va a movimientos), deshacer, elegir alternativa, adelantado/atrasado, Jarvis
const { run, base } = require('./lib');
const path = require('path'), fs = require('fs');
// Lista de prueba (la misma forma que el código ANTOJOS: real)
const LIST = [
  { n: 'Perfume A', cat: 'Perfumes', precio: 1200, q: '2027-01-01' }, { n: 'Tenis B', cat: 'Tenis', precio: 2500, q: '2027-01-01', imp: true },
  { n: 'Traje C', cat: 'Ropa', precio: 9000, q: '2027-01-16' }, { n: 'Reloj D', cat: 'Relojes', precio: 45000, q: '2027-03-16' },
  { n: 'Anillo', cat: 'Joyería', precio: 147000, q: '2027-06-01', alt: [{ n: 'Anillo Vitanni', precio: 147000 }, { n: 'Anillo Pierre', precio: 125200 }], elegido: 'Anillo Vitanni' }];
const CODE = 'ANTOJOS:' + Buffer.from(JSON.stringify(LIST), 'utf8').toString('base64');
run(async ({ p, ok, load, unlock, D }) => {
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await load(base({ q1: '20000', q2: '20000', saldoDebito: '15000', balanceDate: '2026-12-20', balanceAt: new Date('2026-12-20T08:00:00').getTime(),
    paydays: [{ quincena: '2026-12-Q1', amount: 20000, addedAt: '2026-12-15', ts: 1 }], exps: [{ id: 'r', name: 'Renta', amount: 8000, day: 5, catId: 1 }],
    varExps: [{ id: 'v', catId: 'comida', amount: 6000 }] }));
  await p.click('.b-tab:has-text("Metas")'); await p.waitForTimeout(300); await p.click('.b-metsub button:has-text("Lo que viene")'); await p.waitForTimeout(300);
  const sec = () => p.textContent('[data-tour="antojos"]').then(t => t.replace(/\s+/g, ' '));
  ok('vacía para todos', /Planea qué comprar y cuándo/.test(await sec()), true);
  await p.click('[data-tour="antojos"] summary:has-text("Cargar una lista")');
  await p.fill('[data-tour="antojos"] textarea', CODE); await p.click('[data-tour="antojos"] button:has-text("Cargar lista")'); await p.waitForTimeout(1300);
  ok('lista cargada', (await D()).antojos.length, 5); ok('mensaje', /5 antojos agregados/.test(await sec()), true);
  await p.fill('[data-tour="antojos"] textarea', CODE); await p.click('[data-tour="antojos"] button:has-text("Cargar lista")'); await p.waitForTimeout(800);
  ok('no duplica', (await D()).antojos.length, 5);
  // Un código corregido arregla la categoría de los que ya tenías, sin tocar precio ni quincena
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mipres-data-v6')); d.antojos.find(a => a.n === 'Traje C').precio = 9500; localStorage.setItem('mipres-data-v6', JSON.stringify(d)); });
  await p.reload(); await unlock(); await p.click('.b-tab:has-text("Metas")'); await p.waitForTimeout(300); await p.click('[data-tour="antojos"] summary:has-text("Cargar una lista")');
  const FIX = 'ANTOJOS:' + Buffer.from(JSON.stringify(LIST.map(a => a.n === 'Traje C' ? { ...a, cat: 'Trajes', precio: 1 } : a)), 'utf8').toString('base64');
  await p.fill('[data-tour="antojos"] textarea', FIX); await p.click('[data-tour="antojos"] button:has-text("Cargar lista")'); await p.waitForTimeout(1300);
  const tc = (await D()).antojos.find(a => a.n === 'Traje C');
  ok('corrige categoría', tc.cat, 'Trajes'); ok('respeta tu precio', tc.precio, 9500); ok('no duplica al corregir', (await D()).antojos.length, 5);
  ok('mensaje de corrección', /0 antojos agregados y 1 con categoría corregida \(4 ya estaban igual\)/.test(await sec()), true);
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mipres-data-v6')); const t = d.antojos.find(a => a.n === 'Traje C'); t.cat = 'Ropa'; t.precio = 9000; localStorage.setItem('mipres-data-v6', JSON.stringify(d)); });
  await p.reload(); await unlock(); await p.click('.b-tab:has-text("Metas")'); await p.waitForTimeout(300);
  // Lo seguro por quincena = misma lógica que Jarvis, comparado contra lo planeado acumulado
  const P = await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mipres-data-v6')); const a = antojosPlan(d); const s = simulateQuincenas(d, a.rows.length - 1).quincenas;
    const col = Math.max(...s.slice(1).map(q => q.variable)); const ends = s.map(q => q.end);
    return { total: a.total, pend: a.pendiente, col: Math.round(a.colchon), colEsp: Math.round(col), rows: a.rows.map(r => [r.key, Math.round(r.seguro), r.plan, Math.round(r.falta)]), seg1: Math.round(Math.max(0, Math.min(...ends.slice(1)) - col)) }; });
  console.log('   ', JSON.stringify(P.rows));
  ok('total (con Vitanni)', P.total, 1200 + 2500 + 9000 + 45000 + 147000); ok('colchón como Jarvis', P.col, P.colEsp);
  ok('seguro 1 ene = mínimo de lo que queda − colchón', P.rows[1][1], P.seg1);
  ok('planeado acumulado al 16 ene', P.rows.find(r => r[0] === '2027-01-16')[2], 12700);
  ok('planeado acumulado al 1 jun incluye el anillo', P.rows.find(r => r[0] === '2027-06-01')[2], 204700);
  await p.reload(); await unlock(); await p.click('.b-tab:has-text("Metas")'); await p.waitForTimeout(300);
  const el = await p.$('[data-tour="antojos"]'); await el.scrollIntoViewIfNeeded(); await el.screenshot({ path: path.join(__dirname, 'out', 'antojos.png') });
  // Elegir la alternativa del anillo cambia el precio
  await p.click('[data-tour="antojos"] .b-rows button:has-text("Anillo")'); await p.waitForTimeout(300);
  await p.click('.b-sheet .b-chip:has-text("Anillo Pierre")'); await p.waitForTimeout(1000);
  ok('anillo: elegido Pierre', await p.evaluate(() => antojoPrice(JSON.parse(localStorage.getItem('mipres-data-v6')).antojos.find(a => a.n === 'Anillo'))), 125200);
  await p.click('.b-sheet button:has-text("Cerrar")'); await p.waitForTimeout(200);
  // Comprar el perfume: queda en movimientos (categoría Antojos) y baja tu cuenta
  const deb0 = await p.evaluate(() => Math.round(calcDP(JSON.parse(localStorage.getItem('mipres-data-v6'))).currentDebit));
  await p.click('[data-tour="antojos"] .b-rows button:has-text("Perfume A")'); await p.waitForTimeout(300);
  await p.fill('.b-sheet .b-field:has-text("¿Cuánto pagaste?") input', '1100'); await p.click('.b-sheet .b-primary:has-text("Lo compré")'); await p.waitForTimeout(1300);
  let d = await D(); const tx = d.cashTransactions.find(t => t.desc === 'Perfume A'), cat = d.customCats.find(c => c.n === 'Antojos');
  ok('compra: en movimientos', tx && tx.amount, 1100); ok('compra: categoría Antojos', tx && cat && tx.cat === cat.id, true);
  ok('compra: baja tu cuenta', deb0 - await p.evaluate(() => Math.round(calcDP(JSON.parse(localStorage.getItem('mipres-data-v6'))).currentDebit)), 1100);
  ok('compra: marcada', d.antojos.find(a => a.n === 'Perfume A').comprado.precio, 1100);
  ok('vas adelantado', /Vas adelantado: compraste \$1,100 antes de su quincena/.test(await sec()), true);
  // Deshacer
  await p.click('[data-tour="antojos"] .b-rows button:has-text("Perfume A")'); await p.waitForTimeout(300);
  await p.click('.b-sheet button:has-text("Deshacer la compra")'); await p.waitForTimeout(1300);
  d = await D(); ok('deshacer: sale de movimientos', d.cashTransactions.some(t => t.desc === 'Perfume A'), false); ok('deshacer: vuelve a pendiente', !d.antojos.find(a => a.n === 'Perfume A').comprado, true);
  // Comprar con tarjeta
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mipres-data-v6')); d.debts = [{ id: 'nu', type: 'tarjeta', name: 'Nu', balance: 0, minPayment: 0, dueDay: '5', cutDay: '20', creditLimit: 30000, monthlyPayments: [] }]; localStorage.setItem('mipres-data-v6', JSON.stringify(d)); });
  await p.reload(); await unlock(); await p.click('.b-tab:has-text("Metas")'); await p.waitForTimeout(300);
  await p.click('[data-tour="antojos"] .b-rows button:has-text("Tenis B")'); await p.waitForTimeout(300);
  await p.click('.b-sheet .b-paywith button:has-text("Tarjeta")'); await p.click('.b-sheet .b-primary:has-text("Lo compré")'); await p.waitForTimeout(1300);
  d = await D(); ok('tarjeta: compra en Nu', (d.cardTransactions.find(t => t.desc === 'Tenis B') || {}).cardId, 'nu');
  // Jarvis lleva cuánto llevas (solo totales)
  const j = await p.evaluate(() => jarvisBudget(JSON.parse(localStorage.getItem('mipres-data-v6'))).antojos);
  ok('jarvis: antojos', JSON.stringify(j), JSON.stringify({ total: 1200 + 2500 + 9000 + 45000 + 125200, comprado: 2500, pendiente: 1200 + 9000 + 45000 + 125200, articulos: 5, comprados: 1 }));
  // Repartir en el año: nunca pasa del % elegido de lo seguro en ninguna quincena
  const S = await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mipres-data-v6')); const r = antojosSpread(d, 0.5);
    const sim = simulateQuincenas(d, 24).quincenas, keys = sim.map(q => `${q.y}-${String(q.mo + 1).padStart(2, '0')}-${q.half === 1 ? '01' : '16'}`);
    const col = Math.max(...sim.slice(1).map(q => q.variable)), cap = sim.map((q, i) => Math.max(0, Math.min(...sim.slice(i).map(x => x.end)) - col) * 0.5);
    const pend = d.antojos.filter(a => !a.comprado), cum = keys.map(k => pend.filter(a => r.plan[a.id] && r.plan[a.id] <= k).reduce((s, a) => s + antojoPrice(a), 0));
    return { ok: cum.every((c, i) => c <= cap[i] + 0.5), colocados: Object.keys(r.plan).length, sin: r.sinLugar.length, pend: pend.length }; });
  ok('repartir: respeta el 50% en todas las quincenas', S.ok, true); ok('repartir: todos colocados o avisados', S.colocados + S.sin, S.pend);
  await p.click('[data-tour="antojos"] button:has-text("Acomodar en el año")'); await p.click('[data-tour="antojos"] .b-chip:has-text("50%")'); await p.waitForTimeout(300);
  await p.click('[data-tour="antojos"] button:has-text("Usar este calendario")'); await p.waitForTimeout(1300);
  ok('repartir: aplica las nuevas quincenas', await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mipres-data-v6')); const r = antojosSpread(d, 0.5); return Object.keys(r.plan).length > 0; }), true);
  // Agregar: eliges quincena y ves si te alcanza antes de guardar
  await p.click('[data-tour="antojos"] button:has-text("Agregar antojo")'); await p.waitForTimeout(200);
  await p.fill('[data-tour="antojos"] .b-field:has-text("¿Qué quieres comprar?") input', 'Lentes');
  await p.fill('[data-tour="antojos"] .b-field:has-text("Precio") input', '3000');
  ok('agregar: cada quincena dice si cabe o cuánto falta', /cabe · quedan|faltan/.test(await p.textContent('[data-tour="antojos"] .b-qpick')), true);
  ok('agregar: cada mes dice si cabe', await p.$$eval('[data-tour="antojos"] .b-mc i', x => x.some(i => i.textContent === '✓')), true);
  ok('agregar: 12 meses o más a la vista', (await p.$$('[data-tour="antojos"] .b-mc')).length >= 12, true);
  await p.click('[data-tour="antojos"] .b-mc:has-text("feb")'); await p.waitForTimeout(200);
  await p.click('[data-tour="antojos"] .b-qc:has-text("16 feb")'); await p.waitForTimeout(200);
  ok('agregar: quincena elegida', await p.getAttribute('[data-tour="antojos"] .b-qc.on', 'aria-selected'), 'true');
  await p.fill('[data-tour="antojos"] .b-field:has-text("Precio") input', '900000'); await p.waitForTimeout(200);
  ok('agregar: o cuánto faltaría', /faltan \$/.test(await p.textContent('[data-tour="antojos"] .b-qc.on')), true);
  await p.fill('[data-tour="antojos"] .b-field:has-text("Precio") input', '3000'); await p.waitForTimeout(200);
  ok('agregar: ¿cuándo me alcanza?', /¿Cuándo me alcanza\? Desde el /.test(await sec()), true);
  await p.click('[data-tour="antojos"] .b-qc:has-text("16 feb")');
  await p.click('[data-tour="antojos"] .b-form button:has-text("Agregar")'); await p.waitForTimeout(1300);
  d = await D(); const len = d.antojos.find(a => a.n === 'Lentes'); ok('agregar: en su quincena', len && len.q, '2027-02-16');
  const pend0 = await p.evaluate(() => antojosPlan(JSON.parse(localStorage.getItem('mipres-data-v6'))).pendiente);
  // Borrar te libera
  await p.click('[data-tour="antojos"] .b-rows button:has-text("Lentes")'); await p.waitForTimeout(300);
  await p.click('.b-sheet summary:has-text("Cambiar precio o borrar")'); await p.click('.b-sheet button:has-text("Borrar de mi lista")'); await p.waitForTimeout(200);
  await p.click('.b-sheet button:has-text("Sí, borrar"), .b-sheet button:has-text("Borrar")'); await p.waitForTimeout(1300);
  ok('borrar: te dice lo liberado', /Borraste Lentes: liberaste \$3,000 en la quincena del 16 feb 2027/.test(await sec()), true);
  ok('borrar: baja lo pendiente', pend0 - await p.evaluate(() => antojosPlan(JSON.parse(localStorage.getItem('mipres-data-v6'))).pendiente), 3000);
  // Mover de quincena desde la ficha: un toque
  await p.click('[data-tour="antojos"] .b-rows button:has-text("Traje C")'); await p.waitForTimeout(300);
  await p.click('.b-sheet .b-mc:has-text("mar")'); await p.waitForTimeout(300);
  await p.click('.b-sheet .b-qc:has-text("1 mar")'); await p.waitForTimeout(1300);
  ok('aviso: dice qué quincena no alcanza y por qué', /Ojo: la quincena del 1 jun 2027 ya no alcanza \(te faltan \$[\d,]+: Anillo Pierre\)/.test(await p.textContent('.b-sheet')), true);
  // Por mes: comprarlo en octubre es un toque en "oct" (y elige la quincena de octubre donde cabe)
  await p.click('.b-sheet .b-mc:has-text("oct")'); await p.waitForTimeout(1300);
  ok('mes: octubre', (await D()).antojos.find(a => a.n === 'Traje C').q.slice(0, 7), '2027-10');
  ok('mes: muestra sus dos quincenas', await p.$$eval('.b-sheet .b-qc', x => x.map(b => b.querySelector('b').textContent).join(' | ')), 'Quincena del 1 oct | Quincena del 16 oct');
  await p.screenshot({ path: path.join(__dirname, 'out', 'antojo-mes.png') });
  await p.click('.b-sheet .b-mc:has-text("mar")'); await p.waitForTimeout(300);
  await p.click('.b-sheet .b-qc:has-text("1 mar")'); await p.waitForTimeout(1300);
  ok('mover: un toque', (await D()).antojos.find(a => a.n === 'Traje C').q, '2027-03-01'); ok('mover: confirma', /Listo: la quincena del 1 mar 2027/.test(await p.textContent('.b-sheet')), true);
  await p.screenshot({ path: path.join(__dirname, 'out', 'antojo-ficha.png') });
  await p.click('.b-sheet button:has-text("Cerrar")'); await p.waitForTimeout(200);
  const H = await sec();
  ok('quincena: dice si alcanza en esa quincena', /Quincena del 16 dic\$1,200Te alcanza/.test(H), true);
  ok('quincena: el faltante solo donde falta', (H.match(/No alcanza/g) || []).length <= 1, true);
  // Fecha fija: repartir no la mueve
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mipres-data-v6')); d.antojos.find(a => a.n === 'Anillo').fija = true; d.antojos.find(a => a.n === 'Anillo').q = '2027-06-01'; localStorage.setItem('mipres-data-v6', JSON.stringify(d)); });
  ok('fecha fija: se queda en su quincena', await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mipres-data-v6')); return antojosSpread(d, 0.3).plan[d.antojos.find(a => a.n === 'Anillo').id]; }), '2027-06-01');
  // Atrasado: pasa la quincena sin comprar el traje
  await p.clock.setFixedTime(new Date('2027-02-03T10:00:00')); await p.reload(); await unlock(); await p.click('.b-tab:has-text("Metas")'); await p.waitForTimeout(300);
  ok('vas atrasado', /Vas atrasado: \$[\d,]+ que tocaban antes de hoy siguen pendientes/.test(await sec()), true);
});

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
  await p.click('.b-tab:has-text("Metas")'); await p.waitForTimeout(300);
  const sec = () => p.textContent('[data-tour="antojos"]').then(t => t.replace(/\s+/g, ' '));
  ok('vacía para todos', /Planea lo que quieres comprar/.test(await sec()), true);
  await p.click('[data-tour="antojos"] summary:has-text("Cargar una lista")');
  await p.fill('[data-tour="antojos"] textarea', CODE); await p.click('[data-tour="antojos"] button:has-text("Cargar lista")'); await p.waitForTimeout(1300);
  ok('lista cargada', (await D()).antojos.length, 5); ok('mensaje', /5 antojos agregados/.test(await sec()), true);
  await p.fill('[data-tour="antojos"] textarea', CODE); await p.click('[data-tour="antojos"] button:has-text("Cargar lista")'); await p.waitForTimeout(800);
  ok('no duplica', (await D()).antojos.length, 5);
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
  // Atrasado: pasa la quincena sin comprar el traje
  await p.clock.setFixedTime(new Date('2027-02-03T10:00:00')); await p.reload(); await unlock(); await p.click('.b-tab:has-text("Metas")'); await p.waitForTimeout(300);
  ok('vas atrasado', /Vas atrasado: \$10,200 que tocaban antes de hoy siguen pendientes/.test(await sec()), true);
});

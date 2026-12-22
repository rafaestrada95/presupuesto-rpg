// ¿A dónde se va tu dinero?: fijos por categoría, anotados, deudas, ahorro, lo que salió sin anotar y el detalle de cada una
const { run, base } = require('./lib');
const path = require('path');
run(async ({ p, ok, load, D }) => {
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  const B0 = new Date('2026-12-01T08:00:00').getTime();
  const t = (id, amount, desc, cat, date, method) => ({ id, amount, desc, cat, date, method: method || 'debit', ts: B0 + 864e5 });
  await load(base({ q1: '20000', q2: '20000', saldoDebito: '40000', balanceDate: '2026-12-01', balanceAt: B0,
    paydays: [{ quincena: '2026-11-Q2', amount: 20000, addedAt: '2026-11-30', ts: 1 }, { quincena: '2026-12-Q1', amount: 20000, addedAt: '2026-12-15', ts: B0 + 14 * 864e5 }],
    paidExps: { 'r_2026-12': true, 'l_2026-12': true, 'i_2026-12': true, 's_2026-12': true },
    exps: [{ id: 'r', name: 'Renta', amount: 12000, day: 5, catId: 1 }, { id: 'l', name: 'Luz', amount: 800, day: 10, catId: 6 }, { id: 'i', name: 'Internet', amount: 600, day: 12, catId: 6 },
      { id: 's', name: 'Seguro ahorro', amount: 4600, day: 15, catId: 6, saving: true }, { id: 'g', name: 'Gimnasio', amount: 700, day: 28, catId: 4 }],
    debts: [{ id: 'm', type: 'informal', informalMode: 'fixed', name: 'Mamá', person: 'Mamá', balance: 8000, paymentAmount: 2000, dueDay: '10', monthlyPayments: [{ month: '2026-12', paidAt: '2026-12-10', amount: 2000, ts: B0 + 9 * 864e5 }] },
      { id: 'nu', type: 'tarjeta', name: 'Nu', balance: 0, minPayment: 300, dueDay: '5', cutDay: '20', creditLimit: 30000, monthlyPayments: [{ month: '2026-12', paidAt: '2026-12-05', amount: 5000, ts: B0 + 4 * 864e5 }] }],
    cashTransactions: [t('a', 150, 'Oxxo', 'comida', '2026-12-03'), t('b', 150, 'oxxo', 'comida', '2026-12-08'), t('c', 150, 'Oxxo', 'comida', '2026-12-12'), t('d', 120, 'Uber', 'v2', '2026-12-04'), t('e', 120, 'Uber', 'v2', '2026-12-09'),
      t('f', 800, 'Gasolina', 'gas', '2026-12-06'), t('h', 60, 'Café', 'cafe', '2026-12-07'), t('j', 60, 'Café', 'cafe', '2026-12-14')],
    cardTransactions: [{ id: 'k', amount: 1500, desc: 'Súper Costco', cat: 'v1', date: '2026-12-13', cardId: 'nu', ts: B0 + 12 * 864e5 }] }));
  // Corregir el saldo con el del banco: 3,000 menos de lo que Budgy calculaba
  const before = await p.evaluate(() => { const x = calcDP(JSON.parse(localStorage.getItem('mipres-data-v6'))); return Math.round(x.currentDebit); });
  await p.click('.b-linkbtn:has-text("No cuadra"), button:has-text("¿No cuadra con tu banco?")'); await p.waitForTimeout(300);
  await p.fill('.b-sheet .b-field:has-text("En tu cuenta") input', String(before - 3000)); await p.click('.b-sheet .b-primary'); await p.waitForTimeout(1300);
  ok('corregir saldo: guarda lo que salió sin anotar', JSON.stringify(((await D()).untracked || []).map(u => u.amount)), '[3000]');
  const W = await p.evaluate(() => { const w = whereMoney(JSON.parse(localStorage.getItem('mipres-data-v6')), 'mes'); return { list: w.list.map(r => [r.n, Math.round(r.v)]), total: Math.round(w.total), serv: Object.values(w.list.find(r => r.n === 'Servicios').det).map(i => i.n + ':' + i.v).join() }; });
  console.log('   ', JSON.stringify(W.list));
  // Renta 12,000 · Servicios 1,400 · Ahorro 4,600 · Comida 450 · Uber 240 · Gasolina 800 · Café 120 · Súper 1,500 · Mamá 2,000 · Sin anotar 3,000 (el pago a Nu no cuenta)
  ok('total del mes', W.total, 12000 + 1400 + 4600 + 450 + 240 + 800 + 120 + 1500 + 2000 + 3000);
  ok('vivienda primero', JSON.stringify(W.list[0]), '["Vivienda",12000]');
  ok('servicios: luz + internet', W.serv, 'Luz:800,Internet:600');
  ok('sin anotar', JSON.stringify(W.list.find(r => r[0] === 'Salió sin anotar')), '["Salió sin anotar",3000]');
  ok('pagos a la tarjeta no cuentan', W.list.some(r => /Nu/.test(r[0])), false);
  ok('gimnasio sin pagar no cuenta', W.list.some(r => r[0] === 'Salud'), false);
  // En la app
  await p.click('.b-tab:has-text("Presupuesto")'); await p.waitForTimeout(400);
  const sec = await p.$('[data-tour="categorias"]'); await sec.scrollIntoViewIfNeeded();
  ok('top: en lo que más gastas', /En lo que más gastas\s*1\. Renta/.test(await p.textContent('.b-wm-top')), true);
  ok('top: los 5 más grandes', (await p.$$eval('.b-wm-top .b-kv', r => r.map(x => x.querySelector('span').childNodes[0].textContent))).join(), '1. Renta,2. Seguro ahorro,3. Mamá,4. Súper Costco,5. Luz');
  await p.click('.b-bar-row:has-text("Comida")'); await p.waitForTimeout(200);
  ok('abrir comida', /Oxxo\s*3 veces\s*\$450/.test(await p.textContent('.b-wm-det')), true);
  await p.click('.b-bar-row:has-text("Servicios")'); await p.waitForTimeout(200);
  ok('abrir servicios', (await p.textContent('.b-wm-det')).replace(/\s+/g, ''), 'Luz$800Internet$600');
  await sec.screenshot({ path: path.join(__dirname, 'out', 'where-mes.png') });
  await p.click('[data-tour="categorias"] .b-seg button:has-text("Un mes normal")'); await p.waitForTimeout(300);
  const n = await p.textContent('[data-tour="categorias"]');
  ok('mes normal: lo que te entra', /Te entran \$40,000 al mes/.test(n), true); ok('mes normal: te sobra', /Te sobra/.test(n), true);
  ok('mes normal: gimnasio en salud', /Salud\W*\$700/.test(n), true);
  await sec.screenshot({ path: path.join(__dirname, 'out', 'where-normal.png') });
  // Jarvis recibe las mismas categorías (solo nombres de categoría)
  const j = await p.evaluate(() => jarvisBudget(JSON.parse(localStorage.getItem('mipres-data-v6'))));
  ok('jarvis: categorías del mes', j.categorias[0].n + ':' + j.categorias[0].gasto, 'Vivienda:12000'); ok('jarvis: gasto del mes', j.gasto_mes, 26110);
  ok('jarvis: sin nombres de conceptos', /Renta|Oxxo|Mamá|Costco/.test(JSON.stringify(j)), false);
});

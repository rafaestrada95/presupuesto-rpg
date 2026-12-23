// Compras a meses "pro": anotarlas, verlas dentro de su tarjeta y cargarlas del estado de cuenta
const { run, base } = require('./lib');
run(async ({ p, ok, load, D, keypad }) => {
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  const card = { id: 'c1', type: 'tarjeta', name: 'Santander Gold', balance: '3000', creditLimit: '80000', cutDay: '5', dueDay: '25', cardTier: 'O' };
  await load(base({ q1: '52500', q2: '52500', saldoDebito: '40000', balanceDate: '2026-12-22', balanceAt: new Date('2026-12-22T09:00:00').getTime(), debts: [card] }));
  // Anotar con tarjeta a 6 meses
  await p.click('.b-fab'); await p.waitForTimeout(300); await keypad(12000);
  await p.click('.b-sheet .b-paywith button:has-text("Tarjeta")'); await p.waitForTimeout(150);
  ok('opciones de contado o a meses', !!(await p.$('.b-sheet .b-msipick button:has-text("6 meses")')), true);
  await p.click('.b-sheet .b-msipick button:has-text("6 meses")');
  await p.click('.b-sheet .b-cat >> nth=0');
  await p.waitForTimeout(1300);
  let d = await D();
  const msi = d.debts.find(x => x.type === 'plan');
  ok('crea la compra a meses', msi && [msi.cardId, msi.totalPayments, msi.paymentAmount, msi.msiFrom].join('|'), 'c1|6|2000|2027-01');
  ok('no la suma como compra de contado', (d.cardTransactions || []).length, 0);
  ok('aviso', /a 6 meses \(\$2,000 al mes/.test(await p.innerText('body')), true);
  // Deshacer
  await p.click('button:has-text("Deshacer")'); await p.waitForTimeout(1300);
  ok('deshacer la quita', (await D()).debts.some(x => x.type === 'plan'), false);
  // Deudas: la compra a meses va dentro de su tarjeta
  await load(base({ q1: '52500', q2: '52500', debts: [card, { id: 'm1', type: 'plan', name: 'Pantalla', cardId: 'c1', msiFrom: '2027-01', msiPaidAtFrom: 0, totalPayments: 6, paymentAmount: 2000, paidPayments: 0, dueDay: '' }] }));
  await p.click('.b-tab:has-text("Metas")'); await p.waitForTimeout(400);
  const deudas = (await p.innerText('[data-tour="deudas"]')).replace(/\s+/g, ' ');
  ok('tarjeta incluye lo de meses', /Santander Gold.*Incluye \$12,000 a meses \(1 compra\).*\$15,000/.test(deudas), true);
  ok('la compra no sale suelta', (await p.$$('[data-tour="deudas"] .b-debts > button')).length, 1);
  await p.click('[data-tour="deudas"] .b-debts button:has-text("Santander Gold")'); await p.waitForTimeout(400);
  const sh = (await p.innerText('.b-sheet')).replace(/\s+/g, ' ');
  ok('ficha: compras a meses', /Compras a meses \$12,000/.test(sh) && /Pantalla \$2,000 al mes · faltan 6 de 6 · empieza en ene/.test(sh), true);
  await p.click('.b-sheet .b-msirow'); await p.waitForTimeout(400);
  ok('abre la compra', /Pantalla/.test(await p.innerText('.b-sheet')), true);
});
// Estado de cuenta con compras a meses; deshacer un pago a meses de evento regresa solo lo que sigue apartado
run(async ({ p, ok, load, D }) => {
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await load(base({ q1: '52500', q2: '52500', saldoDebito: '25000', balanceDate: '2026-11-20', balanceAt: new Date('2026-11-20T08:00:00').getTime(), freshStartAt: '2026-11-02',
    debts: [{ id: 'c1', type: 'tarjeta', name: 'Santander Gold', balance: '5000', creditLimit: '80000', cutDay: '5', dueDay: '25' }] }));
  if (await p.$('[data-nudge="saldo"]')) { await p.click('[data-nudge="saldo"] button:has-text("Este mes no")'); await p.waitForTimeout(400); }
  await p.click('[data-nudge="estado"] button:has-text("Cargar")'); await p.waitForTimeout(400);
  await p.fill('.b-sheet .b-msiadd .b-field:has-text("Compra") input', 'Laptop');
  await p.fill('.b-sheet .b-msiadd .b-field:has-text("Mensualidad") input', '1500');
  await p.fill('.b-sheet .b-msiadd .b-field:has-text("Faltan") input', '4');
  await p.click('.b-sheet .b-msiadd button:has-text("Agregar")'); await p.waitForTimeout(150);
  await p.click('.b-sheet button:has-text("Guardar 1 compra a meses")'); await p.waitForTimeout(1300);
  const pl = (await D()).debts.find(x => x.type === 'plan');
  ok('estado de cuenta: compra a meses', pl && [pl.name, pl.paymentAmount, pl.totalPayments, pl.msiFrom].join('|'), 'Laptop|1500|4|2026-12');
  // Evento: pagado a meses, 2 meses después se deshace
  const ev = { id: 'e1', name: 'Boda', date: '2027-03-20', con: '', paga: 'todo', saved: 6000, moves: [], items: [{ id: 'i1', n: 'Ropa', monto: 6000, pp: false, when: 'ya', cat: 'v5', pay: 'msi', months: 6 }] };
  await load(base({ q1: '52500', q2: '52500', debts: [{ id: 'c1', type: 'tarjeta', name: 'Santander Gold', balance: '0', creditLimit: '80000', cutDay: '5', dueDay: '25' }], eventos: [ev] }));
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mipres-data-v6')), e0 = d.eventos[0]; localStorage.setItem('mipres-data-v6', JSON.stringify({ ...d, ...evPayUpdate(d, e0, e0.items[0], { amount: 6000, method: 'msi', cardId: 'c1', months: 6 }) })); });
  await p.clock.setFixedTime(new Date('2027-02-26T10:00:00'));
  const back = await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mipres-data-v6')), e0 = d.eventos[0]; return evUnpayUpdate(d, e0, e0.items[0]).eventos[0].saved; });
  ok('deshacer: regresa solo lo que sigue apartado', back, 4000);
});

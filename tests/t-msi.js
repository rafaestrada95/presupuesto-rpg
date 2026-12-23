// Compras a meses: las mensualidades se cuentan una por mes (eventos y toda la app)
const { run, base } = require('./lib');
run(async ({ p, ok, load }) => {
  await p.clock.setFixedTime(new Date('2026-12-23T19:00:00'));
  const card = { id: 'c1', type: 'tarjeta', name: 'Santander Gold', balance: '0', creditLimit: '80000', cutDay: '5', dueDay: '25', cardTier: 'O' };
  const ev = { id: 'e1', name: 'Boda', date: '2027-03-20', con: '', paga: 'todo', saved: 6000, moves: [], items: [{ id: 'i1', n: 'Ropa', monto: 6000, pp: false, when: 'ya', cat: 'v5', pay: 'msi', months: 6 }] };
  const B = { q1: '52500', q2: '52500', saldoDebito: '60000', balanceDate: '2026-12-23', balanceAt: new Date('2026-12-23T09:00:00').getTime() };
  await load(base({ ...B, debts: [card], eventos: [ev] }));
  const r = await p.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('mipres-data-v6')), e0 = d.eventos[0];
    const ch = evPayUpdate(d, e0, e0.items[0], { amount: 6000, method: 'msi', cardId: 'c1', months: 6 });
    const d2 = { ...d, ...ch }, plan = d2.debts.find(x => x.type === 'plan');
    return { libre0: Math.round(calcDP(d).available), libre1: Math.round(calcDP(d2).available), held: evHeldTotal(d2), from: plan.msiFrom,
      due: ['2027-01', '2027-02'].map(m => msiDueIn(d2, plan, m)), sim: JSON.stringify(simulateQuincenas(d, 6).quincenas.map(q => Math.round(q.end))) === JSON.stringify(simulateQuincenas(d2, 6).quincenas.map(q => Math.round(q.end))) };
  });
  ok('evento a meses: el libre no salta', r.libre1 - r.libre0, 0);
  ok('evento a meses: se queda apartado', r.held, 6000);
  ok('evento a meses: primera mensualidad el mes que entra', r.from, '2027-01');
  ok('evento a meses: lo apartado cubre las mensualidades (no se cuentan dos veces)', r.due.join('|'), '0|0');
  ok('evento a meses: pronóstico igual', r.sim, true);
  // Pasan dos fechas de pago (25 ene, 25 feb): se sueltan dos mensualidades
  const plan2 = await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mipres-data-v6')), e0 = d.eventos[0]; const ch = evPayUpdate(d, e0, e0.items[0], { amount: 6000, method: 'msi', cardId: 'c1', months: 6 }); localStorage.setItem('mipres-data-v6', JSON.stringify({ ...d, ...ch })); return true; });
  await p.clock.setFixedTime(new Date('2027-02-26T10:00:00')); await p.reload(); await p.waitForTimeout(600);
  ok('después de 2 pagos quedan 4 mensualidades apartadas', await p.evaluate(() => evHeldTotal(JSON.parse(localStorage.getItem('mipres-data-v6')))), 4000);
  // Compra a meses fuera de eventos: se descuenta en las quincenas del día de pago de la tarjeta
  await p.clock.setFixedTime(new Date('2026-12-23T19:00:00'));
  const msi = { id: 'm1', type: 'plan', name: 'Pantalla', cardId: 'c1', msiFrom: '2027-01', msiPaidAtFrom: 0, totalPayments: 3, paymentAmount: 2000, paidPayments: 0, dueDay: '' };
  await load(base({ ...B, debts: [card] }));
  const a = await p.evaluate(() => simulateQuincenas(JSON.parse(localStorage.getItem('mipres-data-v6')), 8).quincenas.map(q => Math.round(q.debts)));
  await load(base({ ...B, debts: [card, msi] }));
  const b = await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mipres-data-v6')); return { q: simulateQuincenas(d, 8).quincenas.map(q => Math.round(q.debts)), mm: monthlyModel(d).debts }; });
  ok('a meses: 2,000 en la 2a quincena de ene, feb y mar', b.q.map((v, i) => v - a[i]).join('|'), '0|0|2000|0|2000|0|2000|0|0');
  ok('a meses: cuenta en tu mes', b.mm, 0); // en diciembre aún no se cobra
  // Si ya pusiste los montos del estado de cuenta, no se cuenta dos veces
  await load(base({ ...B, debts: [{ ...card, pngi: '5000', minPayment: '1500' }, msi] }));
  ok('con estado de cuenta: no se duplica', await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mipres-data-v6')); return msiDueIn(d, d.debts[1], '2027-01'); }), 0);
  // En enero (antes del 25) la mensualidad se aparta de tu libre
  await p.clock.setFixedTime(new Date('2027-01-20T10:00:00'));
  await load(base({ ...B, balanceDate: '2027-01-20', balanceAt: new Date('2027-01-20T09:00:00').getTime(), debts: [card, msi] }));
  ok('a meses: se aparta en la quincena', await p.evaluate(() => calcDP(JSON.parse(localStorage.getItem('mipres-data-v6'))).pendingItems.some(x => x.name === 'Pantalla' && x.amount === 2000)), true);
});
// Con el estimado de Budgy (no del banco), la mensualidad sí cuenta
run(async ({ p, ok, load }) => {
  await p.clock.setFixedTime(new Date('2026-12-23T19:00:00'));
  const card = { id: 'c1', type: 'tarjeta', name: 'Santander Gold', balance: '3000', creditLimit: '80000', cutDay: '5', dueDay: '25', pngi: '3000', minPayment: '1000', payEst: true };
  const msi = { id: 'm1', type: 'plan', name: 'Pantalla', cardId: 'c1', msiFrom: '2027-01', msiPaidAtFrom: 0, totalPayments: 3, paymentAmount: 2000, paidPayments: 0, dueDay: '' };
  await load(base({ q1: '52500', q2: '52500', debts: [card, msi] }));
  ok('estimado: la mensualidad cuenta', await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mipres-data-v6')); return msiDueIn(d, d.debts[1], '2027-01'); }), 2000);
});

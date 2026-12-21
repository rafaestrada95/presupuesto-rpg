// Deudas con fecha (a una persona o cobranza): pagarlas las liquida, por cualquier camino
const { run, base } = require('./lib');
run(async ({ p, ok, load, D }) => {
  await p.clock.setFixedTime(new Date('2026-10-28T10:00:00'));
  const B0 = new Date('2026-10-20T08:00:00').getTime();
  const mama = { id: 'mama', type: 'informal', informalMode: 'deadline', name: 'Mama', person: 'Mama', balance: 7289, deadlineDate: '2026-10-31', monthlyPayments: [] };
  const amex = { id: 'amex', type: 'deadline', name: 'AMEX COMISION', balance: 6000, deadlineDate: '2026-10-31', status: 'cobranza', monthlyPayments: [] };
  const data = extra => base(Object.assign({ saldoDebito: '30000', balanceDate: '2026-10-20', balanceAt: B0, debts: [mama, amex] }, extra));
  const bal = id => D().then(d => +d.debts.find(x => x.id === id).balance);
  const debit = () => p.evaluate(() => Math.round(calcDP(JSON.parse(localStorage.getItem('mipres-data-v6'))).currentDebit));
  // 1) Desde la ficha de la deuda en Metas
  await load(data());
  await p.click('.b-tab:has-text("Metas")'); await p.waitForTimeout(300);
  await p.click('.b-debts > button:has-text("Mama")'); await p.waitForTimeout(300);
  ok('ficha: propone pagar todo', await p.inputValue('.b-sheet .b-payrow input'), '7289');
  await p.click('.b-sheet .b-payrow .b-primary'); await p.waitForTimeout(1300);
  ok('ficha: mamá liquidada', await bal('mama'), 0); ok('ficha: sale de tu cuenta', await debit(), 30000 - 7289);
  // 2) Un pago parcial deja el resto
  await p.click('.b-debts > button:has-text("AMEX")'); await p.waitForTimeout(300);
  await p.fill('.b-sheet .b-payrow input', '2000'); await p.click('.b-sheet .b-payrow .b-primary'); await p.waitForTimeout(1300);
  ok('ficha: pago parcial', await bal('amex'), 4000);
  // 3) Desde un vencido ("Aún no" → luego "Ya pagué")
  await load(data({ overdue: { 'amex|2026-10': true } }));
  ok('vencido: dice fecha y monto', /Pagar \$6,000 a AMEX COMISION\s*Venció el 31 de oct/.test(await p.textContent('.b-rows')), true);
  await p.click('.b-rows > div:has-text("AMEX") button:has-text("Ya pagué")'); await p.waitForTimeout(1300);
  ok('vencido: AMEX liquidada', await bal('amex'), 0);
  // 4) Arreglo de datos: deudas con fecha "pagadas" por $0 antes de esta corrección quedan liquidadas, sin mover tu cuenta
  await load(data({ debts: [{ ...mama, monthlyPayments: [{ month: '2026-10', paidAt: '2026-10-25', amount: 0, ts: B0 + 5e8, extra: false }] }, amex] }));
  ok('arreglo: mamá pagada por $0 queda en 0', await bal('mama'), 0); ok('arreglo: AMEX sin pago sigue', await bal('amex'), 6000);
  ok('arreglo: no toca tu cuenta', await debit(), 30000);
  ok('arreglo: total que debes', await p.evaluate(() => getTotalDebt(JSON.parse(localStorage.getItem('mipres-data-v6')))), 6000);
});

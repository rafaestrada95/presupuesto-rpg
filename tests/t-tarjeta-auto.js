// Tarjeta: aviso con los campos reales y pagos estimados antes del estado de cuenta
const { run, base } = require('./lib');
run(async ({ p, ok, load, unlock, D }) => {
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  const card = { id: 'st', name: 'Santander Gold', type: 'tarjeta', balance: 20000, creditLimit: 40000, cutDay: 28, dueDay: 18 };
  await load(base({ q1: '52500', q2: '52500', saldoDebito: '25000', balanceDate: '2026-12-22', balanceAt: new Date('2026-12-22T08:00:00').getTime(),
    statements: [{ card: 'st', month: '2026-12' }],
    debts: [card, { id: 'am', name: 'AMEX', type: 'tarjeta', balance: 5000, cutDay: 10 }] }));
  const home = (await p.innerText('body')).replace(/\s+/g, ' ');
  ok('completa: no pide la tarjeta completa', /Completa tu Santander Gold/.test(home), false);
  ok('completa: dice qué falta de la otra', /Completa tu AMEX Falta su límite de crédito y su fecha límite de pago/.test(home), true);
  await p.click('.b-tab:has-text("Metas")'); await p.waitForTimeout(400);
  await p.click('[data-tour="deudas"] .b-rows button:has-text("Santander Gold")'); await p.waitForTimeout(400);
  const sh = (await p.innerText('.b-sheet')).replace(/\s+/g, ' ');
  ok('estimado: no generar intereses', /Para no generar intereses \$20,000/.test(sh), true);
  ok('estimado: mínimo (máx 1.5% saldo, 1.25% límite)', /Pago mínimo aprox\. \$500/.test(sh), true);
  await p.click('.b-sheet button:has-text("Usar estos montos")'); await p.waitForTimeout(1000);
  const c = (await D()).debts.find(x => x.id === 'st');
  ok('usar: guarda montos estimados', [c.pngi, c.minPayment, c.payEst, c.payEstCut].join('|'), '20000|500|true|2026-11-28');
  // Pasa el corte: pide confirmar con el estado de cuenta
  await p.clock.setFixedTime(new Date('2026-12-29T10:00:00')); await p.reload(); await p.waitForTimeout(500);
  await unlock(); await p.waitForTimeout(800);
  ok('después del corte: confirma montos', /Ya cerró el corte de tu Santander Gold/.test(await p.innerText('body')), true);
});

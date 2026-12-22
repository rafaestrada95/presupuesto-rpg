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
// Costo de la tarjeta (tasa promedio Banxico por tipo, mínimo y meses)
run(async ({ p, ok, load, D }) => {
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await load(base({ q1: '52500', q2: '52500', saldoDebito: '25000', balanceDate: '2026-12-22', balanceAt: new Date('2026-12-22T08:00:00').getTime(),
    debts: [{ id: 'st', name: 'Santander Gold', type: 'tarjeta', balance: 20000, creditLimit: 40000, cutDay: 28, dueDay: 18 }] }));
  const r = await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('mipres-data-v6')).debts[0]; return [cardRate(c).rate, Math.round(cardMinOnly(c, 20000).first.pay), cardMinOnly(c, 20000).months]; });
  ok('tasa Oro 39%', r[0], 39);
  // interés mes 1: 20000*0.39/12*1.16 = 754; mínimo = max(300+754, 500) = 1054
  ok('mínimo con intereses', r[1], 1054);
  await p.click('.b-tab:has-text("Metas")'); await p.waitForTimeout(400);
  await p.click('[data-tour="deudas"] .b-rows button:has-text("Santander Gold")'); await p.waitForTimeout(400);
  const sh = (await p.innerText('.b-sheet')).replace(/\s+/g, ' ');
  ok('ficha: tasa aprox', /Tasa de interés al año 39% aprox\./.test(sh), true);
  ok('ficha: si no pagas nada', /Si no pagas nada \+\$754/.test(sh), true);
  ok('ficha: solo mínimo tarda años', /tardas [\d.]+ años y pagas \$[\d,]+ de intereses/.test(sh), true);
  await p.screenshot({ path: require('path').join(__dirname, 'out', 'cardpro.png'), fullPage: false });
});
// Catálogo: elegir la tarjeta de la lista
run(async ({ p, ok, load, D }) => {
  await load(base({ q1: '52500', q2: '52500' }));
  await p.click('.b-tab:has-text("Metas")'); await p.waitForTimeout(300);
  await p.click('button:has-text("Agregar una deuda")'); await p.waitForTimeout(300);
  await p.click('.b-sheet button:has-text("Tarjeta de crédito")'); await p.waitForTimeout(200);
  ok('pregunta qué tarjeta', (await p.textContent('.b-wiz-q')).trim(), '¿Qué tarjeta es?');
  await p.fill('#dq-name', 'bbva pla'); await p.waitForTimeout(200);
  ok('filtra la lista', (await p.$$eval('.b-cardcat-i', b => b.map(x => x.textContent))).join('|'), 'BBVA PlatinumPlatino');
  await p.click('.b-cardcat-i:has-text("BBVA Platinum")'); await p.waitForTimeout(200);
  ok('elige y llena el nombre', await p.inputValue('#dq-name'), 'BBVA Platinum');
  await p.click('.b-sheet .b-primary'); await p.waitForTimeout(250);
  await p.fill('#dq-balance', '5000'); await p.waitForTimeout(100);
  for (let i = 0; i < 8 && await p.$('.b-sheet .b-wiz-q'); i++) { const b = await p.$('.b-sheet .b-primary:not([disabled])'); if (!b) break; await b.click(); await p.waitForTimeout(250); }
  await p.waitForTimeout(1300);
  const c = (await D()).debts.find(x => x.name === 'BBVA Platinum');
  ok('guarda el tipo', c && c.cardTier, 'P');
  ok('tasa Platino 28%', await p.evaluate(() => cardRate(JSON.parse(localStorage.getItem('mipres-data-v6')).debts.find(x => x.name === 'BBVA Platinum')).rate), 28);
});

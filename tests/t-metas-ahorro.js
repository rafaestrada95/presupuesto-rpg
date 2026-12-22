// Metas de ahorro: crear, plan del mes, recordatorio de un toque
const { run, base } = require('./lib');
run(async ({ p, ok, load, D }) => {
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await load(base({ q1: '52500', q2: '52500', saldoDebito: '40000', balanceDate: '2026-12-22', balanceAt: Date.now() }));
  await p.click('.b-tab:has-text("Metas")'); await p.waitForTimeout(400);
  ok('se llama Metas de ahorro', /Metas de ahorro/.test(await p.innerText('[data-tour="apartados"]')), true);
  await p.click('button:has-text("Crear una meta de ahorro")'); await p.waitForTimeout(300);
  await p.click('.b-sheet .b-chip:has-text("Viaje")');
  await p.fill('.b-sheet .b-field:has-text("2. ¿Cuánto necesitas?") input', '30000');
  await p.fill('.b-sheet .b-field:has-text("¿Cuánto puedes apartar cada quincena?") input', '5000'); await p.waitForTimeout(200);
  ok('dice cuándo llegas', /Apartando \$5,000 cada quincena llegas a \$30,000 en 6 quincenas/.test(await p.innerText('.b-sheet')), true);
  await p.click('.b-sheet .b-primary'); await p.waitForTimeout(1300);
  const a = (await D()).apartados[0];
  ok('guardada', [a.name, a.goal, a.perQ, a.saved].join('|'), 'Viaje|30000|5000|0');
  // Plan del mes: enero lleva 2 quincenas (10,000)
  const g = await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mipres-data-v6')); return [goalsForMonth(d, '2026-12')[0]?.amt, goalsForMonth(d, '2027-01')[0]?.amt, goalsForMonth(d, '2027-03')[0]?.amt, goalsForMonth(d, '2027-04').length]; });
  ok('calendario: dic 5k, ene 10k, mar 5k (llega), abr nada', g.join('|'), '5000|10000|5000|0');
  // Inicio: recordatorio y un toque
  await p.click('.b-tab:has-text("Inicio")'); await p.waitForTimeout(400);
  ok('recordatorio', /Aparta \$5,000 para tus metas/.test(await p.innerText('body')), true);
  const libre0 = await p.evaluate(() => calcDP(JSON.parse(localStorage.getItem('mipres-data-v6'))).available);
  await p.click('[data-nudge="metas"] button:has-text("Apartar ahora")'); await p.waitForTimeout(1300);
  const d2 = await D();
  ok('apartado', d2.apartados[0].saved, 5000);
  ok('baja el libre', Math.round(libre0 - await p.evaluate(() => calcDP(JSON.parse(localStorage.getItem('mipres-data-v6'))).available)), 5000);
  ok('ya no recuerda esta quincena', !!(await p.$('[data-nudge="metas"]')), false);
  // Presupuesto: fila
  await p.click('.b-tab:has-text("Presupuesto")'); await p.waitForTimeout(400);
  await p.click('[data-tour="plan-mes"] .b-chip:has-text("ene")'); await p.waitForTimeout(300);
  ok('plan del mes: fila metas', /Metas de ahorro.*?\$10,000/.test((await p.innerText('[data-tour="plan-mes"]')).replace(/\s+/g, ' ')), true);
});

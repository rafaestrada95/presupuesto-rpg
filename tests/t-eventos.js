// Eventos que vienen: estimar, apartar, pagar (débito, tarjeta, a meses) y reflejarlo en el plan
const { run, base } = require('./lib');
run(async ({ p, ok, load, D }) => {
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await load(base({ q1: '52500', q2: '52500', saldoDebito: '40000', balanceDate: '2026-12-22', balanceAt: new Date('2026-12-22T09:00:00').getTime(),
    debts: [{ id: 'c1', type: 'tarjeta', name: 'Santander Gold', balance: '0', creditLimit: '60000', cutDay: '5', dueDay: '25' }] }));
  await p.click('.b-tab:has-text("Metas")'); await p.waitForTimeout(400); await p.click('.b-metsub button:has-text("Lo que viene")'); await p.waitForTimeout(300);
  await p.click('button:has-text("Agregar un evento")'); await p.waitForTimeout(300);
  await p.click('.b-sheet .b-chip:has-text("Boda fuera")'); await p.waitForTimeout(200);
  ok('sugiere 6 gastos', await p.$$eval('.b-sheet .b-evitem', x => x.length), 6);
  await p.fill('.b-sheet .b-field:has-text("Nombre") input', 'Boda de Ana');
  await p.fill('.b-sheet .b-field:has-text("¿Cuándo es?") input', '2027-03-14');
  await p.fill('.b-sheet .b-field:has-text("¿Vas con alguien?") input', 'Martha'); await p.waitForTimeout(200);
  await p.click('.b-sheet .b-chip:has-text("A mitades")'); await p.waitForTimeout(200);
  // Boda fuera, a mitades: pp (vuelo 4500, ropa 2500, comidas 1500) ×1.5 = 12,750; total (hotel 5000, regalo 2500, transporte 1500) ×0.5 = 4,500
  ok('te toca (a mitades)', /Te toca: \$17,250/.test(await p.innerText('.b-sheet')), true);
  await p.click('.b-sheet .b-chip:has-text("Yo todo")'); await p.waitForTimeout(200);
  // Por defecto el vuelo y la ropa se pagan un mes antes; aquí los compra ya
  ok('por defecto: un mes antes', await p.$eval('.b-sheet .b-evitem >> nth=0', x => x.innerText.includes('Un mes antes')), true);
  for (const k of [0, 3]) await p.click(`.b-sheet .b-evitem >> nth=${k} >> .b-chip:has-text("Ya")`);
  await p.waitForTimeout(200);
  ok('te toca (pago todo)', /Te toca: \$26,000/.test(await p.innerText('.b-sheet')), true);
  await p.click('.b-sheet .b-primary:has-text("Guardar")'); await p.waitForTimeout(1300);
  let ev = (await D()).eventos[0];
  ok('guardado', [ev.name, ev.date, ev.con, ev.paga, ev.items.length].join('|'), 'Boda de Ana|2027-03-14|Martha|todo|6');
  const g = await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mipres-data-v6')); const e0 = d.eventos[0]; return { pq: evPerQ(e0), total: evTotal(e0), ene: goalsForMonth(d, '2027-01', evGoals(d)).reduce((s, x) => s + x.amt, 0) }; });
  // Ya: vuelo 9000 + ropa 5000 = 14,000 hoy (1 quincena) → 14,000 por quincena
  ok('aparta por quincena (lo de ya, en esta quincena)', g.pq, 14000);
  ok('total', g.total, 26000);
  ok('plan de enero reserva', g.ene > 0, true);
  // Inicio: aviso para apartar y un toque
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.click('.b-tab:has-text("Inicio")'); await p.waitForTimeout(400);
  ok('aviso eventos', /Aparta \$14,000 para tus eventos/.test(await p.innerText('body')), true);
  const libre0 = await p.evaluate(() => calcDP(JSON.parse(localStorage.getItem('mipres-data-v6'))).available);
  await p.click('[data-nudge="metas"] button:has-text("Apartar ahora")'); await p.waitForTimeout(1300);
  ev = (await D()).eventos[0];
  ok('apartado', ev.saved, 14000);
  ok('baja el libre', Math.round(libre0 - await p.evaluate(() => calcDP(JSON.parse(localStorage.getItem('mipres-data-v6'))).available)), 14000);
  // Pagar el vuelo con débito: sale de lo apartado, el libre no cambia
  await p.click('.b-tab:has-text("Metas")'); await p.waitForTimeout(400); await p.click('.b-metsub button:has-text("Lo que viene")'); await p.waitForTimeout(300);
  await p.click('[data-tour="eventos"] .b-rows button:has-text("Boda de Ana")'); await p.waitForTimeout(300);
  await p.click('.b-sheet .b-evrow:has-text("Vuelo redondo") button:has-text("Ya lo pagué")'); await p.waitForTimeout(200);
  await p.fill('.b-sheet .b-evpay .b-field input', '8800');
  await p.click('.b-sheet .b-evpay .b-chip:has-text("Débito")');
  const libre1 = await p.evaluate(() => calcDP(JSON.parse(localStorage.getItem('mipres-data-v6'))).available);
  await p.click('.b-sheet button:has-text("Guardar pago")'); await p.waitForTimeout(1300);
  let d = await D(); ev = d.eventos[0];
  ok('pago registrado', ev.items.find(i => i.n === 'Vuelo redondo').paid.amount, 8800);
  ok('movimiento', (d.cashTransactions || []).some(t => t.amount === 8800 && t.evRef === ev.id), true);
  ok('sale de lo apartado', ev.saved, 5200);
  ok('libre igual', Math.round(await p.evaluate(() => calcDP(JSON.parse(localStorage.getItem('mipres-data-v6'))).available) - libre1), 0);
  ok('no infla el día a día', await p.evaluate(() => { const p0 = spendingPace(JSON.parse(localStorage.getItem('mipres-data-v6'))); return p0 ? p0.total : 0; }), 0);
  // Ropa a 6 meses con la tarjeta
  await p.click('.b-sheet .b-evrow:has-text("Ropa y arreglo") button:has-text("Ya lo pagué")'); await p.waitForTimeout(200);
  await p.click('.b-sheet .b-evpay .b-chip:has-text("A meses")'); await p.waitForTimeout(100);
  await p.click('.b-sheet .b-evpay .b-chip:has-text("6 meses")');
  await p.click('.b-sheet button:has-text("Guardar pago")'); await p.waitForTimeout(1300);
  d = await D();
  const msi = d.debts.find(x => x.type === 'plan');
  ok('a meses en la tarjeta', [msi.cardId, msi.totalPayments, msi.paymentAmount].join('|'), 'c1|6|833');
  // Deshacer
  await p.click('.b-sheet .b-evrow:has-text("Ropa y arreglo") button:has-text("Deshacer")'); await p.waitForTimeout(1300);
  d = await D();
  ok('deshacer quita el plan', d.debts.some(x => x.type === 'plan'), false);
  ok('deshacer regresa lo apartado', d.eventos[0].saved, 5200);
  // Presupuesto: fila Eventos
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.click('.b-tab:has-text("Presupuesto")'); await p.waitForTimeout(400);
  ok('plan del mes: fila eventos', /Eventos/.test(await p.innerText('[data-tour="plan-mes"]')), true);
  // Antojos ven lo de eventos
  const r = await p.evaluate(() => { const d0 = JSON.parse(localStorage.getItem('mipres-data-v6')); const sin = { ...d0, eventos: [] }; return antojoRoom(sin).find(x => x.key === '2027-03-01').room - antojoRoom(d0).find(x => x.key === '2027-03-01').room; });
  ok('antojos descuentan eventos', r > 0, true);
});

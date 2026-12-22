// P1: números confiables
const { run, base } = require('./lib');
run(async ({ p, ok, load, unlock, D }) => {
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await load(base({ q1: '52500', q2: '52500', saldoDebito: '25000', balanceDate: '2026-11-20', balanceAt: new Date('2026-11-20T08:00:00').getTime(), freshStartAt: '2026-11-02',
    untracked: [{ date: '2026-11-20', amount: 30000, ts: 1 }],
    exps: [{ id: 'r', name: 'Renta', amount: 14500, day: 1, catId: 1 }, { id: 'n', name: 'Netflix', amount: 300, day: 10, catId: 6 }, { id: 'a', name: 'Seguro', amount: 13570, day: 15, catId: 6, saving: true }],
    varExps: [{ id: 'c', catId: 'comida', amount: 9000 }],
    debts: [{ id: 'amex', name: 'AMEX', type: 'tarjeta', balance: 31091 }],
    antojos: [{ id: 'x3', n: 'Anillo', cat: 'Joyería', precio: 147000, q: '2027-06-01' }] }));
  const m = await p.evaluate(() => monthlyModel(JSON.parse(localStorage.getItem('mipres-data-v6'))));
  ok('sin anotar al mes (30k en 50 días)', Math.round(m.untracked), Math.round(30000 / 50 * 30.4));
  // Inicio: avisos
  const home = (await p.innerText('body')).replace(/\s+/g, ' ');
  ok('aviso revisar saldo', /Revisa tu saldo del banco/.test(home), true);
  ok('aviso completar tarjeta', /Completa tu AMEX/.test(home), true);
  await p.screenshot({ path: require('path').join(__dirname, 'out', 'p1-inicio.png') });
  await p.click('[data-nudge="saldo"] button:has-text("Este mes no")'); await p.waitForTimeout(400);
  ok('este mes no lo oculta', !!(await p.$('[data-nudge="saldo"]')), false);
  ok('aparece el de estado de cuenta', !!(await p.$('[data-nudge="estado"]')), true);
  // Estado de cuenta
  const debt0 = await p.evaluate(() => getTotalDebt(JSON.parse(localStorage.getItem('mipres-data-v6'))));
  await p.click('[data-nudge="estado"] button:has-text("Cargar")'); await p.waitForTimeout(400);
  await p.fill('.b-sheet .b-field:has-text("Total de compras") input', '8000');
  await p.fill('.b-sheet .b-stmt-row:has-text("Comida") input', '5000'); await p.waitForTimeout(200);
  ok('resto a Otro', /Va a «Otro» \(resto del total\)\$3,000/.test((await p.textContent('.b-sheet')).replace(/\s+/g, ' ')), true);
  await p.screenshot({ path: require('path').join(__dirname, 'out', 'p1-estado.png') });
  await p.click('.b-sheet button:has-text("Guardar $8,000")'); await p.waitForTimeout(1300);
  const d = await D();
  ok('dos compras de tarjeta', d.cardTransactions.filter(t => t.statement).map(t => t.cat + ':' + t.amount).sort().join(','), 'comida:5000,v6:3000');
  ok('no sube la deuda (ya estaba en el saldo)', await p.evaluate(() => getTotalDebt(JSON.parse(localStorage.getItem('mipres-data-v6')))), debt0);
  ok('estado de cuenta registrado', (d.statements || []).length, 1);
  ok('ya no pide el estado de cuenta', !!(await p.$('[data-nudge="estado"]')), false);
  // Presupuesto
  await p.click('.b-tab:has-text("Presupuesto")'); await p.waitForTimeout(500);
  const plan = (await p.textContent('[data-tour="plan-mes"]')).replace(/\s+/g, ' ');
  ok('plan: fila salió sin anotar', /Salió sin anotar.*?\$18,240/.test(plan), true);
  const regla = (await p.textContent('[data-tour="regla"]')).replace(/\s+/g, ' ');
  ok('50/30/20: comida es necesidad', /Necesidades\d+%meta 50%\$\d{2},\d{3} al mes/.test(regla) && !/Gustos\d+%meta 30%\$9,000/.test(regla), true);
  ok('50/30/20: netflix es gusto', await p.evaluate(() => rule503020(JSON.parse(localStorage.getItem('mipres-data-v6'))).wants >= 300), true);
  ok('50/30/20: fila sin anotar', /Salió sin anotar\d+%\$18,240 al mes/.test(regla), true);
  // Junio: con lo juntado sí alcanza
  await p.click('[data-tour="plan-mes"] .b-chip:has-text("jun")'); await p.waitForTimeout(300);
  const jun = (await p.textContent('[data-tour="plan-mes"]')).replace(/\s+/g, ' ');
  ok('junio: lo juntado', /Juntando lo libre desde hoy, a fin de junio 2027 llevarías \$[\d,]+/.test(jun), true);
  ok('junio: alcanza juntando', /Junio 2027 solo no alcanza, pero si juntas lo libre de los meses anteriores sí/.test(jun), true);
  // Movimientos y deudas
  await p.click('.b-tab:has-text("Movimientos")'); await p.waitForTimeout(400);
  ok('movimientos: anotados', /anotados en diciembre/.test(await p.innerText('body')), true);
  await p.click('.b-tab:has-text("Metas")'); await p.waitForTimeout(400);
  ok('deudas: tarjeta no es deuda que arrastres', /en tus tarjetas\. Si las pagas completas/.test(await p.innerText('body')), true);
});

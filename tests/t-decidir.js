// Decidir desde Tu plan del mes: mover un antojo de mes o "mejor no", y ver al momento qué cambia
const { run, base } = require('./lib');
run(async ({ p, ok, load, D }) => {
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await load(base({ q1: '52500', q2: '52500', saldoDebito: '25000', balanceDate: '2026-12-22', balanceAt: new Date('2026-12-22T08:00:00').getTime(),
    exps: [{ id: 'r', name: 'Renta', amount: 14500, day: 1, catId: 1 }, { id: 's', name: 'Servicios', amount: 2500, day: 10, catId: 6 }, { id: 'a', name: 'Seguro', amount: 13570, day: 15, catId: 6, saving: true }],
    varExps: [{ id: 'c', catId: 'comida', amount: 18000 }],
    antojos: [{ id: 'x1', n: 'Tenis', cat: 'Tenis', precio: 12000, q: '2027-01-16' }, { id: 'x2', n: 'Reloj', cat: 'Relojes', precio: 4000, q: '2027-01-01' }] }));
  await p.click('.b-tab:has-text("Presupuesto")'); await p.waitForTimeout(400);
  const T = () => p.textContent('[data-tour="plan-mes"]').then(t => t.replace(/\s+/g, ' '));
  await p.click('[data-tour="plan-mes"] .b-chip:has-text("ene")'); await p.waitForTimeout(300);
  ok('enero antes', /Te queda libre\$40,430/.test(await T()), true);
  await p.click('[data-tour="plan-mes"] .b-pm-h:has-text("Antojos")'); await p.waitForTimeout(200);
  // Mover los tenis a octubre
  await p.selectOption('[data-tour="plan-mes"] select[aria-label="Mes para Tenis"]', '2027-10'); await p.waitForTimeout(1300);
  ok('tenis en octubre', (await D()).antojos.find(a => a.id === 'x1').q.slice(0, 7), '2027-10');
  let t = await T();
  ok('enero se libera al momento', /Te queda libre\$52,430/.test(t), true);
  ok('te dice qué cambió', /Tenis pasó a octubre 2027\. Enero 2027: te quedan libres \$52,430 \(antes \$40,430\)/.test(t), true);
  // Mejor no: el reloj deja de contar
  await p.click('[data-tour="plan-mes"] .b-pm-ant:has-text("Reloj") button:has-text("Mejor no")'); await p.waitForTimeout(1300);
  ok('reloj en pausa', (await D()).antojos.find(a => a.id === 'x2').pausa, true);
  t = await T();
  ok('enero sin antojos', /Te queda libre\$56,430/.test(t), true);
  ok('lista de mejor no', /Mejor no por ahora \(1\) · \$4,000/.test(t), true);
  ok('no cuenta en antojos', await p.evaluate(() => antojosPlan(JSON.parse(localStorage.getItem('mipres-data-v6'))).pendiente), 12000);
  // Regresarlo
  await p.click('[data-tour="plan-mes"] summary:has-text("Mejor no por ahora")'); await p.click('[data-tour="plan-mes"] button:has-text("Regresar a enero")'); await p.waitForTimeout(1300);
  ok('regresa', !!(await D()).antojos.find(a => a.id === 'x2').pausa, false); ok('enero con el reloj', /Te queda libre\$52,430/.test(await T()), true);
  await p.click('[data-tour="plan-mes"] .b-pm-h:has-text("Antojos")').catch(() => {}); await p.waitForTimeout(200);
  if (!(await p.$('[data-tour="plan-mes"] .b-pm-ant'))) { await p.click('[data-tour="plan-mes"] .b-pm-h:has-text("Antojos")'); await p.waitForTimeout(200); }
  await (await p.$('[data-tour="plan-mes"]')).screenshot({ path: require('path').join(__dirname, 'out', 'decidir.png') });
  // En Metas: el antojo en pausa aparece aparte y se puede volver a planear
  await p.click('[data-tour="plan-mes"] .b-pm-ant:has-text("Reloj") button:has-text("Mejor no")'); await p.waitForTimeout(1300);
  await p.click('.b-tab:has-text("Metas")'); await p.waitForTimeout(400); await p.click('.b-metsub button:has-text("Lo que viene")'); await p.waitForTimeout(300);
  ok('metas: grupo mejor no', /Mejor no por ahora\$4,000/.test((await p.textContent('[data-tour="antojos"]')).replace(/\s+/g, ' ')), true);
  await p.click('[data-tour="antojos"] .b-rows button:has-text("Reloj")'); await p.waitForTimeout(300);
  await p.click('.b-sheet button:has-text("Volver a planearlo")'); await p.waitForTimeout(1300);
  ok('metas: vuelve a planear', !!(await D()).antojos.find(a => a.id === 'x2').pausa, false);
});

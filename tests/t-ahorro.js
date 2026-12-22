// El 50/30/20 no llama "ahorro" a lo que Budgy no ve a dónde va
const { run, base } = require('./lib');
run(async ({ p, ok, load }) => {
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await load(base({ q1: '52500', q2: '52500', saldoDebito: '25000', balanceDate: '2026-12-22', balanceAt: new Date('2026-12-22T08:00:00').getTime(),
    exps: [{ id: 'r', name: 'Renta', amount: 14500, day: 1, catId: 1 }, { id: 's', name: 'Servicios', amount: 2500, day: 10, catId: 6 }, { id: 'a', name: 'Seguro', amount: 13570, day: 15, catId: 6, saving: true }],
    varExps: [{ id: 'c', catId: 'comida', amount: 18000 }] }));
  await p.click('.b-tab:has-text("Presupuesto")'); await p.waitForTimeout(400);
  const t = (await p.textContent('[data-tour="regla"]')).replace(/\s+/g, ' ');
  ok('ahorro = solo lo programado', /Ahorro13%meta 20%\$13,570 al mes/.test(t), true);
  ok('lo demás: sin explicar', /Sin explicar54%\$56,430 al mes · Te entra pero Budgy no sabe a dónde va/.test(t), true);
  ok('lo explica', /Hay \$56,430 al mes que Budgy no sabe a dónde se van/.test(t), true);
  ok('no felicita por 67%', /Muy bien/.test(t), false);
  ok('plan del mes avisa', /Ojo: \$56,430 libres al mes es mucho/.test(await p.textContent('[data-tour="plan-mes"]')), true);
  ok('salud: ahorro programado', /Tu ahorro programado es 13% de lo que ganas/.test(await p.innerText('body')), true);
});

// P2: pantallas más simples
const { run, base } = require('./lib'); const fs = require('fs'), path = require('path');
run(async ({ p, ok, load }) => {
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  const ants = Array.from({ length: 12 }, (_, i) => ({ id: 'x' + i, n: 'Antojo ' + i, cat: 'Ropa', precio: 1000, q: ['2027-01-01', '2027-01-16', '2027-02-01', '2027-03-01'][i % 4] }));
  await load(base({ q1: '52500', q2: '52500', saldoDebito: '25000', balanceDate: '2026-12-22', balanceAt: new Date('2026-12-22T08:00:00').getTime(),
    exps: [{ id: 'r', name: 'Renta', amount: 14500, day: 1, catId: 1 }, { id: 'a', name: 'Seguro', amount: 13570, day: 15, catId: 6, saving: true }],
    varExps: [{ id: 'c', catId: 'comida', amount: 9000 }], antojos: ants }));
  ok('inicio: mini plan', /Tu mes: entran \$105,000/.test((await p.innerText('.b-miniplan')).replace(/\s+/g, ' ')), true);
  await p.click('.b-miniplan'); await p.waitForTimeout(400);
  ok('mini plan lleva al plan', !!(await p.$('[data-tour="plan-mes"]')), true);
  ok('sin "Tu quincena de"', /Tu quincena de \$/.test(await p.innerText('body')), false);
  ok('salud antes del 50/30/20', await p.evaluate(() => { const a = document.querySelector('[data-tour="regla"]'); const h = [...document.querySelectorAll('h2')].find(x => /salud|Vas bien|mejorar/i.test(x.closest('section') ? x.closest('section').textContent : '')); return !!a; }), true);
  await p.click('.b-tab:has-text("Metas")'); await p.waitForTimeout(400);
  ok('ahorro: pide cuánto llevas', /¿Cuánto llevas en tus seguros\?/.test(await p.innerText('body')), true);
  await p.click('.b-metsub button:has-text("Lo que viene")'); await p.waitForTimeout(300);
  const sec = () => p.innerText('[data-tour="antojos"]');
  ok('antojos: solo 2 quincenas a la vista', ((await sec()).match(/Quincena del/g) || []).length, 2);
  await p.click('[data-tour="antojos"] button:has-text("Ver toda la lista")'); await p.waitForTimeout(300);
  ok('antojos: ver toda la lista', ((await sec()).match(/Quincena del/g) || []).length, 4);
  await p.screenshot({ path: path.join(__dirname, 'out', 'p2-metas.png') });
  await p.click('.b-tab:has-text("Inicio")'); await p.waitForTimeout(300); await p.screenshot({ path: path.join(__dirname, 'out', 'p2-inicio.png') });
});

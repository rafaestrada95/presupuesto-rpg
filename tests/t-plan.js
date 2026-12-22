// Tu plan del mes: lo que te entra y a dónde va, por mes; las cuentas cuadran
const { run, base } = require('./lib');
run(async ({ p, ok, load }) => {
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await load(base({ q1: '52500', q2: '52500', saldoDebito: '25000', balanceDate: '2026-12-22', balanceAt: new Date('2026-12-22T08:00:00').getTime(),
    exps: [{ id: 'r', name: 'Renta', amount: 14500, day: 1, catId: 1 }, { id: 's', name: 'Servicios', amount: 2500, day: 10, catId: 6 }, { id: 'a', name: 'Seguro', amount: 13570, day: 15, catId: 6, saving: true }],
    varExps: [{ id: 'c', catId: 'comida', amount: 18000 }],
    antojos: [{ id: 'x1', n: 'Tenis', cat: 'Tenis', precio: 12000, q: '2027-01-16' }, { id: 'x2', n: 'Reloj', cat: 'Relojes', precio: 4000, q: '2027-01-01' },
      { id: 'x3', n: 'Anillo', cat: 'Joyería', precio: 147000, q: '2027-06-01' }, { id: 'x4', n: 'Perfume', cat: 'Perfumes', precio: 1000, q: '2026-12-01', comprado: { fecha: '2026-12-10', precio: 900 } }] }));
  await p.click('.b-tab:has-text("Presupuesto")'); await p.waitForTimeout(400);
  const T = () => p.textContent('[data-tour="plan-mes"]').then(t => t.replace(/\s+/g, ' '));
  let t = await T();
  ok('arriba en Presupuesto', await p.evaluate(() => { const a = document.querySelector('[data-tour="plan-mes"]'), b = document.querySelector('[data-tour="categorias"]'); return !!(a && b && a.compareDocumentPosition(b) & 4); }), true);
  ok('te entran', /En diciembre te entran\$105,000/.test(t), true);
  ok('fijos sin el ahorro', /Gastos fijos.*?\$17,000/.test(t), true);
  ok('ahorro aparte', /Ahorro programado.*?\$13,570/.test(t), true);
  ok('día a día', /Día a día.*?\$18,000/.test(t), true);
  ok('antojo comprado este mes, al precio real', /Antojos.*?\$900/.test(t), true);
  ok('libre = entra − todo', /Te queda libre\$55,530/.test(t), true);
  ok('sin meta: sugiere fondo de emergencia', /Sugerencia: \$55,530 a tu fondo de emergencia/.test(t), true);
  await p.click('[data-tour="plan-mes"] .b-chip:has-text("ene")'); await p.waitForTimeout(300); t = await T();
  ok('enero: suma sus dos quincenas de antojos', /Antojos.*?\$16,000/.test(t), true); ok('enero: libre', /Te queda libre\$40,430/.test(t), true);
  await p.click('[data-tour="plan-mes"] .b-pm-h:has-text("Antojos")'); await p.waitForTimeout(200);
  ok('detalle de antojos', /Tenis\$12,000.*Reloj\$4,000/.test(await T()), true);
  await p.click('[data-tour="plan-mes"] .b-chip:has-text("jun")'); await p.waitForTimeout(300); t = await T();
  ok('junio: te faltan', /Te faltan\$90,570/.test(t), true);
  ok('junio: alcanza juntando lo libre', /Junio 2027 solo no alcanza, pero si juntas lo libre de los meses anteriores sí: llegas con \$321,680 y después de tus antojos te quedan \$231,110/.test(t), true);
  // Con meta de fondo: lo que falta y lo que se puede invertir
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mipres-data-v6')); d.emerGoal = 20000; d.emerSaved = 0; localStorage.setItem('mipres-data-v6', JSON.stringify(d)); });
  await p.reload(); await p.waitForTimeout(300); for (const k of '1234') await p.click('#b' + k); await p.waitForTimeout(900);
  await p.click('.b-tab:has-text("Presupuesto")'); await p.waitForTimeout(400);
  ok('fondo y luego invertir', /Sugerencia: \$20,000 a tu fondo de emergencia y \$35,530 a invertir/.test(await T()), true);
  // Inicio ya no dice "fondo completo" cuando no hay meta
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('mipres-data-v6')); delete d.emerGoal; localStorage.setItem('mipres-data-v6', JSON.stringify(d)); });
  await p.reload(); await p.waitForTimeout(300); for (const k of '1234') await p.click('#b' + k); await p.waitForTimeout(900);
  ok('sin meta no dice "completo"', /Fondo de emergencia completo y/.test(await p.innerText('body')), false);
});

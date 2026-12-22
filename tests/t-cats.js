// Categorías propias (p. ej. "Martha"): crearla al anotar, usarla, adivinarla y verla en "¿A dónde se va?"
const { run, base } = require('./lib');
run(async ({ p, ok, load, unlock, D, keypad }) => {
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await load(base({ saldoDebito: '10000', balanceDate: '2026-12-01', balanceAt: 1 }));
  await p.click('.b-fab'); await p.waitForTimeout(300); await keypad(500);
  await p.click('.b-sheet .b-cat-more:has-text("Más")'); await p.waitForTimeout(150);
  await p.click('.b-sheet .b-cat-more:has-text("Nueva")'); await p.waitForTimeout(150);
  await p.fill('.b-newcat input', 'martha');
  ok('botón crear y guardar', (await p.textContent('.b-newcat .b-primary')).trim(), 'Crear y guardar $500');
  await p.click('.b-newcat .b-primary'); await p.waitForTimeout(1300);
  let d = await D();
  ok('categoría creada', JSON.stringify(d.customCats.map(c => c.n)), '["Martha"]');
  ok('gasto en Martha', d.cashTransactions[0].cat, d.customCats[0].id);
  // Vuelve a aparecer arriba al anotar (es de las que más usas) y se adivina al escribir
  await p.click('.b-fab'); await p.waitForTimeout(300); await keypad(300);
  ok('Martha entre las categorías', await p.isVisible('.b-sheet .b-cat:has-text("Martha")'), true);
  await p.fill('.b-sheet .b-what', 'Cena con Martha');
  ok('se adivina al escribir', (await p.textContent('.b-what-save')).trim(), 'Guardar $300 en Cena con Martha');
  await p.click('.b-what-save'); await p.waitForTimeout(1300);
  d = await D(); ok('segundo gasto en Martha', d.cashTransactions[1].cat, d.customCats[0].id);
  // No se duplica si la creas otra vez
  await p.click('.b-fab'); await p.waitForTimeout(300); await keypad(100);
  await p.click('.b-sheet .b-cat-more:has-text("Más")'); await p.click('.b-sheet .b-cat-more:has-text("Nueva")');
  await p.fill('.b-newcat input', 'Martha'); await p.click('.b-newcat .b-primary'); await p.waitForTimeout(1300);
  d = await D(); ok('sin duplicados', d.customCats.length, 1); ok('usa la misma', d.cashTransactions[2].cat, d.customCats[0].id);
  // Se queda al volver a abrir y aparece en "¿A dónde se va tu dinero?"
  await p.reload(); await unlock();
  await p.click('.b-tab:has-text("Presupuesto")'); await p.waitForTimeout(400);
  ok('en ¿A dónde se va?', /Martha\W*\$900/.test(await p.textContent('[data-tour="categorias"]')), true);
  await p.click('.b-bar-row:has-text("Martha")'); await p.waitForTimeout(200);
  ok('detalle de Martha', (await p.textContent('.b-wm-det')).replace(/\s+/g, ''), 'Martha2veces$600CenaconMartha$300');
  // Se puede poner límite a Martha
  ok('límite disponible para Martha', /Martha/.test(await p.evaluate(() => { const el = [...document.querySelectorAll('summary')].find(s => /límites por categoría/.test(s.textContent)); el.click(); return el.parentElement.textContent; })), true);
});

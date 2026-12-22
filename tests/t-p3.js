// P3: pulido
const { run, base } = require('./lib');
run(async ({ p, ok, load }) => {
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await load(base({ q1: '52500', q2: '52500', saldoDebito: '25000', balanceDate: '2026-12-22', balanceAt: new Date('2026-12-22T08:00:00').getTime() }));
  await p.click('.b-tabbar .b-fab, button:has-text("Anotar un gasto")'); await p.waitForTimeout(400);
  ok('categorías no deshabilitadas', await p.$$eval('.b-sheet .b-cat', b => b.some(x => x.disabled)), false);
  await p.click('.b-sheet .b-cat:has-text("Comida")'); await p.waitForTimeout(300);
  ok('sin monto: te pide el monto', /Primero escribe cuánto fue/.test(await p.innerText('.b-sheet')), true);
  ok('sin monto: no guarda', ((await p.evaluate(() => JSON.parse(localStorage.getItem('mipres-data-v6')).cashTransactions)) || []).length, 0);
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.click('.b-avatar'); await p.waitForTimeout(400);
  p.once('dialog', d => d.accept('Rafa'));
  await p.click('.b-namebtn'); await p.waitForTimeout(400);
  ok('nombre guardado', await p.evaluate(() => JSON.parse(localStorage.getItem('mipres-name'))), 'Rafa');
  ok('nombre en perfil', /Rafa/.test(await p.innerText('.b-me')), true);
});

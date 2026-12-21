// Puente a Jarvis: oculto por defecto, manda el resumen del presupuesto y nunca movimientos ni nombres
const { run, base } = require('./lib');
run(async ({ p, ok, load, unlock }) => {
  await p.clock.setFixedTime(new Date('2027-03-10T12:00:00'));
  const B0 = new Date('2027-03-04T08:00:00').getTime();
  const t = (id, amount, cat, date, method) => ({ id, amount, desc: 'Secreto ' + id, cat, date, method: method || 'debit', ts: B0 + 864e5 });
  await load(base({ saldoDebito: '10000', saldoEfectivo: '500', balanceDate: '2027-03-04', balanceAt: B0,
    exps: [{ id: 'r', name: 'RentaPrivada', amount: 9000, day: 28 }, { id: 's', name: 'Ahorro', amount: 2000, day: 28, saving: true }],
    varExps: [{ id: 'v', catId: 'comida', amount: 4000 }],
    debts: [{ id: 'd', type: 'prestamo', name: 'BancoPrivado', balance: 12000, payment: 1000, minPayment: 1000, dueDay: '25', monthlyPayments: [] }],
    investments: [{ id: 'a', kind: 'liquida', name: 'Cajita', amount: 5000, rate: 0, start: '2027-03-01' }, { id: 'b', kind: 'variable', name: 'GBM', amount: 3000, value: 3300, start: '2027-03-01' }],
    cashTransactions: [t('a', 300, 'comida', '2027-03-05'), t('b', 200, 'comida', '2027-03-09'), t('c', 100, 'cafe', '2027-03-08'), t('z', 999, 'comida', '2027-02-20')] }));
  const goInv = async () => { await p.click('.b-tab:has-text("Metas")'); await p.waitForTimeout(400); };
  await goInv();
  ok('oculto por defecto', await p.locator('button:has-text("Mandar a Jarvis")').count(), 0);
  for (let i = 0; i < 5; i++) await p.click('h2:text-is("Inversiones")');
  await p.waitForTimeout(300);
  ok('5 toques lo activan', await p.locator('button:has-text("Mandar a Jarvis")').count(), 1);
  await p.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async x => { window.__code = x; } } }); });
  await p.fill('.b-field:has-text("Monto a invertir") input', '1500');
  await p.click('button:has-text("Mandar a Jarvis")'); await p.waitForTimeout(300);
  const code = await p.evaluate(() => window.__code);
  ok('prefijo', code.startsWith('JARVIS:'), true);
  const txt = Buffer.from(code.slice(7), 'base64').toString('utf8'), d = JSON.parse(txt), b = d.presupuesto;
  if (process.env.JARVIS_OUT) require('fs').writeFileSync(process.env.JARVIS_OUT, code);
  ok('formato', d.budgy, 1); ok('invertir', d.invertir, 1500); ok('mes', d.mes, '2027-03');
  ok('último movimiento', b.ultimo_movimiento, '2027-03-09'); ok('movimientos del mes', b.movimientos_mes, 3);
  ok('gasto del mes', b.gasto_mes, 600); ok('cuentas: 10,500 − 600', b.cuentas, 9900);
  ok('entra', b.entra, 40000); ok('fijos', b.fijos, 9000); ok('ahorro', b.ahorro, 2000); ok('deuda', b.deuda_total, 12000);
  ok('sobra = entra − todo', b.sobra, b.entra - b.fijos - b.ahorro - b.deudas_mes - b.dia_a_dia);
  ok('sobra igual que en la app', b.sobra, d.sobra_mes);
  ok('inversiones aparte de las variables', b.inversiones + ',' + b.inversiones_variables, '5000,3300');
  ok('comida con límite', JSON.stringify(b.categorias[0]), JSON.stringify({ n: 'Comida', gasto: 500, limite: 4000 }));
  ok('sin nombres ni descripciones', /Secreto|Privad|Cajita|GBM/.test(txt), false);
  // Para el calendario de compras: comprometido, seguros de ahorro y próximas quincenas (solo totales)
  ok('comprometido = cuentas − libre', Math.abs(b.comprometido - (b.cuentas - b.libre)) <= 1, true);
  ok('seguros de ahorro', b.seguros_ahorro, 0);
  ok('6 quincenas proyectadas', b.quincenas.length, 6);
  ok('quincenas: fechas y números', b.quincenas.every(q => /^\d{4}-\d{2}-(01|16)$/.test(q.desde) && ['entra', 'pagos', 'dia_a_dia', 'queda'].every(k => Number.isFinite(q[k]))), true);
  ok('quincenas: empiezan después de hoy', b.quincenas[0].desde, '2027-03-16');
  ok('quincenas: te queda = anterior + entra − pagos − día a día', b.quincenas.slice(1).every((q, i) => Math.abs(q.queda - (b.quincenas[i].queda + q.entra - q.pagos - q.dia_a_dia)) <= 2), true);
  console.log('    quincenas:', JSON.stringify(b.quincenas));
  // Sin datos: no truena
  await load(base({ q1: '', q2: '', saldoDebito: '', saldoEfectivo: '' }));
  const v = await p.evaluate(() => jarvisBudget(JSON.parse(localStorage.getItem('mipres-data-v6'))));
  ok('vacío: sin fecha', v.ultimo_movimiento, ''); ok('vacío: sin quincenas', v.quincenas.length, 0); ok('vacío: números', Object.values(v).some(x => typeof x === 'number' && isNaN(x)), false);
});

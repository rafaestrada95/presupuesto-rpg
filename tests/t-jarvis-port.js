// Traer el portafolio de Jarvis a Budgy con un código BUDGY:
const { run, base } = require('./lib');
run(async ({ p, ok, load, D }) => {
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await load(base({ q1: '52500', q2: '52500', saldoDebito: '25000', balanceDate: '2026-12-22', balanceAt: Date.now() }));
  await p.evaluate(() => localStorage.setItem('budgy-jarvis', '1'));
  await p.reload(); for (const k of '1234') await p.click('#b' + k); await p.waitForTimeout(900);
  const before = await p.evaluate(() => getWealth(JSON.parse(localStorage.getItem('mipres-data-v6'))).netWorth);
  await p.click('.b-tab:has-text("Metas")'); await p.waitForTimeout(400);
  ok('se ve la sección', !!(await p.$('.b-jport')), true);
  const payload = { jarvis: 1, fecha: '2026-12-21', vale: 61500, metiste: 55000, pos: [{ t: 'VWRA', n: 20, val: 41500, paid: 36000 }, { t: 'NVDA', n: 3, val: 20000, paid: 19000 }] };
  const code = 'BUDGY:' + Buffer.from(JSON.stringify(payload)).toString('base64');
  await p.fill('.b-jport textarea', 'basura'); await p.click('.b-jport button:has-text("Cargar de Jarvis")'); await p.waitForTimeout(200);
  ok('código malo: avisa', /no parece de Jarvis/.test(await p.innerText('.b-jport')), true);
  await p.fill('.b-jport textarea', code); await p.waitForTimeout(1300);
  const t = (await p.innerText('.b-jport')).replace(/\s+/g, ' ');
  ok('vale hoy', /Vale hoy \$61\.5k/.test(t) || /Vale hoy \$61,500/.test(t), true);
  ok('ganas +11.8%', /\+11\.8%/.test(t), true);
  ok('posiciones', /VWRA.*NVDA/.test(t), true);
  ok('guardado', (await D()).jarvisPort.vale, 61500);
  const after = await p.evaluate(() => getWealth(JSON.parse(localStorage.getItem('mipres-data-v6'))).netWorth);
  ok('suma al patrimonio', after - before, 61500);
});

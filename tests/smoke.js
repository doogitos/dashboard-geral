// Abre cada tela do dashboard com o banco simulado e falha se aparecer erro de JavaScript.
// Uso: node tests/seed.js && node tests/smoke.js [--fotos]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const PAGINA = path.resolve(__dirname, '..', 'index.html');
const TELAS = ['inicio', 'demandas', 'relatorios', 'dia', 'semana', 'mes', 'xpdev', 'xpcom', 'ponto', 'consres', 'consultoria',
  'camres', 'camisas', 'camest', 'faculdade', 'estudos', 'pessoal', 'financas', 'treino', 'entregas', 'ciclo'];
const fotos = process.argv.includes('--fotos');
(async () => {
  const seed = fs.readFileSync(path.join(__dirname, 'seed.json'), 'utf8');
  const mock = fs.readFileSync(path.join(__dirname, 'mock.js'), 'utf8');
  const b = await chromium.launch();
  let falhas = 0;
  for (const [nome, vp] of [['desktop', { width: 1366, height: 900 }], ['celular', { width: 390, height: 800 }]]) {
    const ctx = await b.newContext({ viewport: vp });
    for (const v of TELAS) {
      const p = await ctx.newPage(); const erros = [];
      await p.route(/gstatic\.com|accounts\.google\.com/, r => r.abort());
      p.on('pageerror', e => erros.push(e.message));
      await p.addInitScript(`window.__SEED__=${seed};try{localStorage.setItem('pm-view','${v}')}catch(e){};` + mock);
      await p.goto('file://' + PAGINA); await p.waitForTimeout(700);
      if (fotos) { fs.mkdirSync(path.join(__dirname, 'fotos'), { recursive: true }); await p.screenshot({ path: path.join(__dirname, 'fotos', `${v}-${nome}.png`), fullPage: true }); }
      if (erros.length) { falhas++; console.log(`ERRO ${v} (${nome}):`, erros.join(' | ')); }
      await p.close();
    }
    await ctx.close();
  }
  await b.close();
  console.log(falhas ? `${falhas} tela(s) com erro` : `OK: ${TELAS.length} telas sem erro, desktop e celular`);
  process.exit(falhas ? 1 : 0);
})();

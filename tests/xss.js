// Teste de injeção de HTML: coloca textos hostis em todos os campos do banco simulado e nos compromissos
// da agenda simulada (onde qualquer pessoa pode mandar um convite) e falha se algum código injetado rodar.
// Uso: node tests/seed.js && node tests/xss.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const PAGINA = path.resolve(__dirname, '..', 'index.html');
const TELAS = ['inicio', 'demandas', 'relatorios', 'dia', 'semana', 'mes', 'xpdev', 'xpcom', 'ponto', 'consres', 'consultoria',
  'camres', 'camisas', 'camest', 'faculdade', 'estudos', 'pessoal', 'financas', 'treino', 'entregas', 'ciclo'];
const P = `"'><img src=x onerror="window.__xss=(window.__xss||[]).concat(location.hash||'x')"><svg onload="window.__xss=(window.__xss||[]).concat('svg')">`;
const dataLike = /^(\d{4}-\d\d(-\d\d)?|\d\d:\d\d)$/;
function envenenar(v) {
  if (typeof v === 'string') return dataLike.test(v) ? v : v + P;
  if (Array.isArray(v)) return v.map(envenenar);
  if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = envenenar(v[k]); return o; }
  return v;
}
const seed = envenenar(JSON.parse(fs.readFileSync(path.join(__dirname, 'seed.json'), 'utf8')));
const hoje = new Date(), d = n => { const x = new Date(hoje); x.setDate(x.getDate() + n); return x; };
const pad = n => String(n).padStart(2, '0'), isoD = x => x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate());
const eventos = [0, 1, 2].map(n => ({
  id: 'ev' + n + P, status: 'confirmed', summary: 'Convite' + P, description: 'Categoria: X' + P + '\n' + P, location: P,
  htmlLink: n === 0 ? 'javascript:window.__xss=["link"]' : 'https://www.google.com/calendar/event?eid=' + P,
  recurringEventId: n === 2 ? 'r' + P : undefined,
  start: n === 1 ? { date: isoD(d(n)) } : { dateTime: d(n).toISOString() },
  end: n === 1 ? { date: isoD(d(n + 1)) } : { dateTime: new Date(d(n).getTime() + 3600e3).toISOString() }
}));
const mcp = `(function(){var ev=${JSON.stringify(eventos)};var u=window.claude.use;window.claude.use=function(c){
  if(c==="mcp") return Promise.resolve({callTool:function(){return Promise.resolve({payload:{}});},
    watchTool:function(s,t,i,cb){ if(t==="list_events") setTimeout(function(){cb({type:"data",result:{payload:{events:ev},cache:{storedAt:Date.now()}}});},0); return function(){}; }});
  return u(c);};})();`;
(async () => {
  const mock = fs.readFileSync(path.join(__dirname, 'mock.js'), 'utf8');
  const b = await chromium.launch();
  let falhas = 0;
  for (const [nome, vp] of [['desktop', { width: 1366, height: 900 }], ['celular', { width: 390, height: 800 }]]) {
    const ctx = await b.newContext({ viewport: vp });
    for (const v of TELAS) {
      const p = await ctx.newPage();
      await p.route(/gstatic\.com|accounts\.google\.com|fonts\./, r => r.abort());
      await p.addInitScript(`window.__SEED__=${JSON.stringify(seed)};try{localStorage.setItem('pm-view','${v}')}catch(e){};` + mock + mcp);
      await p.goto('file://' + PAGINA); await p.waitForTimeout(500);
      // abre os detalhes recolhidos e clica nos links da agenda, onde um link perigoso rodaria
      await p.evaluate(() => document.querySelectorAll('details').forEach(x => x.open = true));
      await p.waitForTimeout(150);
      // abre os formulários de edição, que repõem os textos salvos dentro dos campos
      await p.evaluate(() => { window.confirm = () => false; window.prompt = () => null; });
      const SEL = '[data-act$="-edit"],[data-act="edit"],[data-act="cli-abrir"],[data-act="cam-mais"],[data-act="est-sel"],[data-act="saldoini-edit"],[data-act="marca-edit"]';
      const n = await p.$$eval(SEL, x => x.length); if (process.env.XSS_DEBUG) console.log(v, nome, n);
      for (let i = 0; i < Math.min(n, 12); i++) {
        await p.evaluate(([s, i]) => { const e = document.querySelectorAll(s)[i]; if (e) e.click(); document.querySelectorAll('details').forEach(x => x.open = true); }, [SEL, i]);
        await p.waitForTimeout(80);
      }
      const links = await p.$$eval('a[href^="javascript:" i]', as => as.map(a => a.outerHTML.slice(0, 120)));
      const r = await p.evaluate(() => window.__xss || null);
      if (r || links.length) { falhas++; console.log(`INJEÇÃO ${v} (${nome}):`, JSON.stringify(r), links.join(' ')); }
      await p.close();
    }
    await ctx.close();
  }
  await b.close();
  console.log(falhas ? `${falhas} tela(s) com injeção` : `OK: nenhuma injeção em ${TELAS.length} telas, desktop e celular`);
  process.exit(falhas ? 1 : 0);
})();

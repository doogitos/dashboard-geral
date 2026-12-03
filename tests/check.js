// Confere a sintaxe do JavaScript embutido no index.html.
const fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');
const blocos = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
let ok = true;
blocos.forEach((js, i) => { try { new vm.Script(js, { filename: `index.html#script${i + 1}` }); } catch (e) { ok = false; console.log(e.stack.split('\n').slice(0, 3).join('\n')); } });
console.log(ok ? `OK: ${blocos.length} bloco(s) de script sem erro de sintaxe` : 'Erro de sintaxe');
process.exit(ok ? 0 : 1);

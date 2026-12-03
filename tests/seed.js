// Dados FICTÍCIOS para testar o dashboard sem tocar no banco real.
// Gera tests/seed.json, que o mock (tests/mock.js) carrega como banco em memória.
const fs = require('fs');
const B = 'data/users/u_test/';
const seed = {};
const now = Date.now();
const iso = d => d.toISOString().slice(0, 10);
const D = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const mes = D(0).slice(0, 7);

// Camisas
const clientes = ['Cliente A', 'Cliente B', 'Cliente C', 'Cliente D', 'Cliente E', 'Cliente F'];
clientes.forEach((c, i) => {
  seed[B + 'camisas/pedidos/p' + (i + 1)] = {
    num: i + 1, cliente: c, itens: [{ qtd: 1 + (i % 3), modelo: i % 2 ? 'Polo' : 'Básica', cor: i % 3 ? 'Branco' : 'Cinza', tam: ['P', 'M', 'G', 'GG'][i % 4] }],
    arte: i % 2 ? 'Arte de teste' : '', valor: 30 + i * 10, custo: 12 + i * 3, extra: i === 2 ? 5 : null, comissao: 3 + i,
    mes, pago: i % 2 === 0, feito: i < 3, cancelado: false, estoque: true, ts: now + i
  };
});
seed[B + 'camisas/estoque/basica-branco-g'] = { qtd: 5, ts: now };
seed[B + 'camisas/estoque/basica-branco-m'] = { qtd: 1, ts: now };

// Agenda e trabalho
[['Tarefa atrasada', 'alta', -2, 'trabalho'], ['Tarefa de hoje', 'media', 0, ''], ['Tarefa de amanhã', 'alta', 1, 'consultoria'], ['Tarefa futura', 'baixa', 5, 'trabalho']]
  .forEach((t, i) => { seed[B + 'agenda/tarefas/t' + i] = { texto: t[0], prioridade: t[1], feita: false, ts: now + i, tipo: 'prazo', data: D(t[2]), hora: '', area: t[3] }; });

// Faculdade
seed[B + 'faculdade/atividades/a1'] = { titulo: 'Trabalho de teste', tipo: 'Trabalho', disciplina: 'Disciplina X', prazo: D(3), hora: '', eventoId: '', obs: '', status: 'a_fazer', ts: now };
seed[B + 'faculdade/atividades/a2'] = { titulo: 'Prova de teste', tipo: 'Prova', disciplina: 'Disciplina Y', prazo: D(-1), hora: '19:00', eventoId: '', obs: '', status: 'a_fazer', ts: now };

// Finanças
seed[B + 'financas/lancamentos/l1'] = { tipo: 'entrada', desc: 'Salário', cat: 'Entrada', valor: 2000, data: D(-8), ts: now };
seed[B + 'financas/lancamentos/l2'] = { tipo: 'saida', desc: 'Mercado', cat: 'Alimentação', valor: 300, data: D(-3), ts: now + 1 };
seed[B + 'financas/contas/c1'] = { desc: 'Internet', valor: 100, venc: D(2), recorrente: true, pago: false, ts: now };

// Consultoria
seed[B + 'consultoria/clientes/k1'] = { nome: 'Empresa Teste', contato: 'Fulano', telefone: '', ramo: 'Comércio', etapa: 'proposta', proximo: 'Enviar proposta', dataProximo: D(1), valor: 1000, notas: '', ts: now };

// Entregas
[[-6, 'iFood', 22, 180, 96, 6.2], [-5, 'iFood', 18, 142, 80, 5], [-3, '99Food', 25, 210, 110, 7], [-1, 'iFood', 20, 165, 88, 5.5], [0, 'iFood', 8, 64, 35, 2]]
  .forEach((x, i) => { seed[B + 'entregas/dias/e' + i] = { data: D(x[0]), plat: x[1], qtd: x[2], ganhos: x[3], km: x[4], horas: x[5], ts: now + i }; });
[[-6, 30, 4.9], [-4, 35, 5.7], [-2, 30, 4.85], [0, 25, 4.1]]
  .forEach((x, i) => { seed[B + 'entregas/abast/a' + i] = { data: D(x[0]), valor: x[1], litros: x[2], ts: now + i }; });

fs.writeFileSync(__dirname + '/seed.json', JSON.stringify(seed));
console.log('seed.json:', Object.keys(seed).length, 'registros fictícios');

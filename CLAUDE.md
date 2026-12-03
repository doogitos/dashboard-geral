# Dashboard Geral: instruções para o Claude

## Quem usa e como responder

- Dono: Mateus. Responda sempre em português do Brasil, curto, com a resposta primeiro.
- Não use travessão, jargão corporativo (alavancar, otimizar, robusto, sinergia, fluido, destravar, transformador), emoji, nem as expressões "português claro" e "genérico".
- Não abra com elogio à pergunta, não termine oferecendo mais coisas, não invente número ou dado. Se ele estiver errado, corrija antes de seguir.
- Ele pede uma mudança por mensagem e corrige em seguida. Faça a mudança pedida, teste e publique; não reescreva partes que não foram pedidas.

## O projeto

Página estática servida pelo GitHub Pages (`https://doogitos.github.io/dashboard-geral/`), sem build:

- `index.html`: o app inteiro (cerca de 4 mil linhas). Foi escrito para o runtime de Artifacts do claude.ai e continua chamando `window.claude.use("db" | "user" | "mcp" | "sample")`.
- `plataforma.js`: entrega esse mesmo `window.claude` fora do claude.ai. Banco e login = Firebase (Firestore + Authentication com Google, SDK compat 10.14.1). Agenda = API REST do Google Calendar com token do Google Identity Services (dura cerca de 1 hora; o botão "Conectar Google Agenda" renova). Gmail e assistente não existem nesta versão (`use("sample")` devolve `null`).
- `config.js`: configuração pública do Firebase e o ID do cliente OAuth. Não é segredo; quem protege os dados é `firestore.rules`.
- `firestore.rules`: modelo das regras do Firestore. As regras valem só depois de coladas no console do Firebase (com o e-mail real no lugar de `SEU_EMAIL`).
- Projeto Firebase: `dashboard-geral-2078c`. Dados em `data/users/<uid do Firebase>/...`.
- Backup: em "Conta e backup" (menu lateral) dá para baixar, importar arquivo ou colar o backup copiado da versão antiga do claude.ai.
- A versão antiga continua no Artifact `6a5b7bf2-73e4-4bd9-99ae-f97a2965a8d6` (https://claude.ai/artifact/E8jxhJTuRRjpEscoMs1E77) só como cópia de segurança; não publique mais nela.

## Arquitetura do código

- Estado global no objeto `S`. `render()` redesenha a tela atual com um "morph" do DOM; `renderLater()` agenda um redesenho. Inputs com `id` estável mantêm o foco; um input que precisa ser recriado ganha `id` único.
- Banco: `col("caminho/colecao")` e `S.db.doc(base("documento"))`. As coleções chegam por `sub("caminho","chaveEmS")` dentro da conexão com o banco (procure `sub("camisas/pedidos"`). Toda escrita começa com `if(precisaDb()) return;`.
- Menu: `ABAS` (grupos) e `SUBS`/`SUB_*` (subtópicos). Cada tela é uma função `vNome()` registrada no mapa de telas (procure `entregas:vEntregas`). `irPara(view)` navega.
- Eventos são delegados: cliques por `data-act` (procure `else if(a==="del")`), formulários pelo `id` no `submit` (procure `if(f.id==="f-ciclo-ini")`), e há handlers globais de `input` e `change`.
- Avisos: `toast(msg)`, `fim(msg)` e `falhou` para erros.
- Cores por área em variáveis CSS (`--camisas`, `--entregas` etc., com versão para tema escuro) e classes `c-area`.
- Números digitados em pt-BR: use `numBR`/`numF`; dinheiro com `brl()`.

## Regras do negócio que já estão no código

- Trabalho: segunda a quinta das 08:00 às 18:00, sexta até 17:00, almoço das 12:50 às 13:50. O relógio do ponto da empresa fica adiantado em relação ao celular; o ajuste é editável na aba Ponto.
- Camisas: modelos Básica, Polo e Gola V; tamanhos PP a EXG, mas o XG não entra na contagem de estoque (`CAM_TAM_EST`). Preto só existe na Básica. Preços e custos de fornecedor ficam no documento `camisasprecos` (branca, colorida e, na Básica, preta). A mão de obra de R$ 1,50 por peça só entra no custo quando o pedido tem estampa: a caixa "Com estampa" se marca sozinha quando o campo de arte é preenchido. O pedido tem "Adicionais (R$)" com descrição, que entram no lucro e na comissão. A comissão é 30% do lucro (Mateus fica com 70%). Pedidos já fechados nunca são recalculados.
- Entregas (motoboy): dias com ganhos, km, entregas e horas; abastecimentos com valor e litros, que podem gerar uma saída em Finanças (apagada junto). Consumo calculado pelos últimos 28 dias, ou por um km/l fixo nos ajustes.
- Agenda: a Agenda Google guarda só compromissos. Rotina de expediente não vai para a agenda.

## Fluxo de trabalho

1. Altere `index.html` (ou `plataforma.js`, se a mudança for de banco, login ou agenda).
2. `npm run check` (sintaxe) e `npm test` (abre as 21 telas no desktop e no celular com o banco simulado de `tests/mock.js` e dados fictícios de `tests/seed.js`; falha se houver erro de JavaScript; depois `tests/xss.js` repete as telas com textos hostis em todos os campos e na agenda simulada e falha se algum código injetado rodar). Para mudanças visuais, `npm run fotos` e olhe as capturas em `tests/fotos/`.
3. Faça o commit com uma mensagem em português dizendo o que mudou e envie para a branch `main`. O GitHub Pages publica sozinho em alguns minutos.
4. Coleção ou documento novo no banco: acrescente o caminho em `COLECOES` ou `DOCS` no `plataforma.js`, senão ele fica fora do backup.
5. Segurança: todo texto que vai para HTML passa por `esc()`, e todo link vindo do banco, da agenda ou do e-mail passa por `urlSegura()` (só aceita https). Convites da agenda chegam de qualquer pessoa.
6. O repositório é público: nunca coloque dados reais do banco (clientes, valores, lançamentos), e-mail ou senhas no código, nos testes ou nos commits.

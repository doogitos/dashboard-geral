# Dashboard Geral

Sistema pessoal de gestão: agenda, central de demandas, trabalho e ponto, consultoria, camisas personalizadas, faculdade e estudos, finanças, treino e entregas de moto. Uma página estática, sem build, publicada pelo GitHub Pages.

## Como funciona

| Arquivo | Papel |
|---|---|
| `index.html` | O app inteiro: HTML, CSS e JavaScript |
| `plataforma.js` | Login com Google e banco no Firebase; leitura e criação de eventos no Google Agenda |
| `config.js` | Configuração pública do Firebase e do cliente OAuth do Google |
| `firestore.rules` | Modelo das regras do banco: cada conta só acessa a própria pasta |

O app nasceu como Artifact do claude.ai e usa a interface `window.claude.use(...)` daquele ambiente. O `plataforma.js` recria essa interface em cima do Firebase, por isso as telas não precisaram ser reescritas.

## Configurar do zero

1. Crie um projeto no Firebase com Firestore (modo produção) e Authentication (provedor Google).
2. Em Authentication, Configurações, Domínios autorizados, adicione o domínio do GitHub Pages.
3. Registre um app Web e copie o `firebaseConfig` para o `config.js`.
4. Cole o conteúdo de `firestore.rules` em Firestore, Regras, trocando `SEU_EMAIL` pelo e-mail que vai usar.
5. Para a Agenda: no Google Cloud do mesmo projeto, ative a Google Calendar API, configure a tela de consentimento OAuth e crie um ID do cliente OAuth "Aplicativo da Web" com a origem do Pages. Coloque o ID em `googleClientId` no `config.js`.
6. Em Settings, Pages, publique a branch `main`, pasta raiz.

## Testes

```bash
npm install
npx playwright install chromium
npm test        # sintaxe + abre as 21 telas no desktop e no celular com dados fictícios
npm run fotos   # igual, e salva capturas em tests/fotos/
```

Os testes usam um banco simulado (`tests/mock.js`) e dados inventados (`tests/seed.js`). Nenhum dado real está neste repositório.

## Estrutura dos dados

Coleções em `data/users/<uid>/`: `agenda/tarefas`, `camisas/pedidos`, `camisas/estoque`, `camisas/despesas`, `consultoria/clientes`, `consultoria/servicos`, `entregas/dias`, `entregas/abast`, `estudos/logs`, `estudos/revisoes`, `faculdade/atividades`, `faculdade/disciplinas`, `financas/lancamentos`, `financas/contas`, `financas/metas`, `financas/cartoes`, `financas/faturas`, `ponto/dias`, `treinoinfo/sessoes`, `ciclo/registros`.

Documentos de configuração: `camisasinfo`, `camisasprecos`, `entregasinfo`, `pontoinfo`, `prefs`, `progresso`, `rotina`, `treinoinfo`, `cicloinfo`, `habitos`.

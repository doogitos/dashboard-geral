/*
 * Plataforma do Dashboard Geral fora do claude.ai.
 *
 * O index.html foi escrito para o runtime de Artifacts do claude.ai, que oferece
 * window.claude.use("db" | "user" | "mcp" | "sample"). Este arquivo entrega a mesma
 * interface usando:
 *   - Firebase Authentication (login com Google) e Cloud Firestore (banco);
 *   - a API REST do Google Agenda, com token do Google Identity Services.
 * O Gmail e o assistente não existem nesta versão.
 *
 * A configuração vem de window.DASH_CONFIG (arquivo config.js).
 */
(function(){
  "use strict";
  /* Nos testes, tests/mock.js já entrega um window.claude simulado. */
  if(window.claude && window.claude.__mock) return;
  var CFG = window.DASH_CONFIG || {};
  var CAL = "Google Calendar";
  var ESCOPO_AGENDA = "https://www.googleapis.com/auth/calendar.events";
  var TZ = (function(){ try{ return Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Bahia"; }catch(e){ return "America/Bahia"; } })();

  /* Coleções e documentos do usuário, relativos a data/users/<uid>/ (usado no backup). */
  var COLECOES = ["estudos/logs","estudos/revisoes","agenda/tarefas","faculdade/atividades","faculdade/disciplinas",
    "consultoria/clientes","consultoria/servicos","financas/lancamentos","financas/contas","financas/metas",
    "financas/cartoes","financas/faturas","ciclo/registros","treinoinfo/sessoes","ponto/dias","camisas/pedidos",
    "camisas/despesas","camisas/estoque","entregas/dias","entregas/abast"];
  var DOCS = ["camisasinfo","camisasprecos","cicloinfo","entregasinfo","habitos","pontoinfo","prefs","progresso","rotina","treinoinfo"];

  function ls(k, v){ try{ if(v===undefined) return localStorage.getItem(k); if(v===null) localStorage.removeItem(k); else localStorage.setItem(k, v); }catch(e){ return null; } }
  function erro(code, msg){ var e = new Error(msg || code); e.code = code; return e; }

  /* ---------------- Firebase ---------------- */
  var configurado = !!(window.firebase && CFG.firebase && CFG.firebase.apiKey && CFG.firebase.apiKey.indexOf("COLE_")!==0);
  var auth = null, db = null, usuario = null, resolverPronto;
  var pronto = new Promise(function(r){ resolverPronto = r; });

  if(configurado){
    firebase.initializeApp(CFG.firebase);
    auth = firebase.auth();
    db = firebase.firestore();
    try{ db.settings({ignoreUndefinedProperties:true}); }catch(e){}
    try{ db.enablePersistence({synchronizeTabs:true}).catch(function(){}); }catch(e){}
    auth.onAuthStateChanged(function(u){
      if(u && CFG.emailPermitido && (u.email||"").toLowerCase()!==CFG.emailPermitido.toLowerCase()){
        telaLogin("A conta "+u.email+" não tem acesso a este painel."); auth.signOut(); return;
      }
      if(u){ usuario = u; esconderLogin(); resolverPronto(u); }
      else { usuario = null; telaLogin(); }
    });
  } else {
    document.addEventListener("DOMContentLoaded", function(){ telaLogin("Falta configurar o Firebase no arquivo config.js.", true); });
  }

  /* ---------------- tela de login ---------------- */
  function telaLogin(msg, semBotao){
    var el = document.getElementById("pl-login");
    if(!el){
      el = document.createElement("div"); el.id = "pl-login";
      el.innerHTML = '<div class="pl-card"><h1>Dashboard Geral</h1><p class="pl-msg"></p><button type="button" class="pl-btn">Entrar com Google</button></div>';
      var st = document.createElement("style");
      st.textContent = '#pl-login{position:fixed;inset:0;z-index:999;display:flex;align-items:center;justify-content:center;padding:16px;background:var(--bg,#F4EFE8)}'
        + '#pl-login .pl-card{max-width:360px;width:100%;padding:28px 24px;border-radius:18px;background:var(--surface,#FBF8F4);border:1px solid var(--line,#E2D9CC);text-align:center;font-family:Inter,system-ui,sans-serif;color:var(--ink,#2A211A)}'
        + '#pl-login h1{font-family:Sora,Inter,sans-serif;font-size:1.4rem;margin:0 0 8px}'
        + '#pl-login .pl-msg{margin:0 0 18px;color:var(--muted,#7A6B5D);font-size:.95rem;min-height:1.2em}'
        + '#pl-login .pl-btn{font:inherit;font-weight:700;padding:12px 18px;border-radius:999px;border:0;cursor:pointer;background:var(--accent,#5B3A21);color:#fff;width:100%}';
      document.head.appendChild(st);
      var ir = function(){ document.body ? document.body.appendChild(el) : document.addEventListener("DOMContentLoaded", function(){ document.body.appendChild(el); }); };
      ir();
      el.querySelector(".pl-btn").addEventListener("click", entrar);
    }
    el.hidden = false;
    el.querySelector(".pl-msg").textContent = msg || "Entre com a sua conta Google para abrir seus registros.";
    el.querySelector(".pl-btn").hidden = !!semBotao;
  }
  function esconderLogin(){ var el = document.getElementById("pl-login"); if(el) el.hidden = true; }
  function entrar(){
    if(!auth) return;
    var p = new firebase.auth.GoogleAuthProvider();
    p.setCustomParameters({prompt:"select_account"});
    auth.signInWithPopup(p).catch(function(e){
      if(e && (e.code==="auth/popup-blocked" || e.code==="auth/operation-not-supported-in-this-environment")) return auth.signInWithRedirect(p);
      if(e && e.code!=="auth/popup-closed-by-user" && e.code!=="auth/cancelled-popup-request") telaLogin("Não deu pra entrar: "+(e.message||e.code));
    });
  }

  /* ---------------- Google Agenda ---------------- */
  var token = null, tokenExp = 0, tokenClient = null, watchers = [];
  (function(){ try{ var t = JSON.parse(ls("pl-agenda-token")||"null"); if(t && t.exp > Date.now()+60000){ token = t.v; tokenExp = t.exp; } }catch(e){} })();
  function temToken(){ return !!token && Date.now() < tokenExp - 60000; }
  function agendaDisponivel(){ return !!CFG.googleClientId && CFG.googleClientId.indexOf("COLE_")!==0; }

  /* Precisa ser chamada a partir de um clique (abre a janela do Google). */
  function conectarAgenda(){
    return new Promise(function(res, rej){
      if(!agendaDisponivel()) return rej(erro("server_not_connected", "Falta o googleClientId no config.js."));
      if(!(window.google && google.accounts && google.accounts.oauth2)) return rej(erro("server_not_connected", "O login do Google ainda não carregou."));
      if(!tokenClient) tokenClient = google.accounts.oauth2.initTokenClient({client_id:CFG.googleClientId, scope:ESCOPO_AGENDA, callback:function(){}});
      tokenClient.callback = function(r){
        if(!r || r.error){ return rej(erro("not_granted", (r && r.error) || "recusado")); }
        token = r.access_token; tokenExp = Date.now() + (+r.expires_in||3600)*1000;
        ls("pl-agenda-token", JSON.stringify({v:token, exp:tokenExp})); ls("pl-agenda-ok", "1");
        watchers.forEach(function(w){ w.agora(); }); res();
      };
      tokenClient.requestAccessToken({prompt: ls("pl-agenda-ok") ? "" : "consent", hint: usuario && usuario.email || undefined});
    });
  }
  function api(metodo, caminho, corpo){
    if(!agendaDisponivel()) return Promise.reject(erro("server_not_connected"));
    if(!temToken()) return Promise.reject(erro("needs_reauth"));
    return fetch("https://www.googleapis.com/calendar/v3"+caminho, {
      method:metodo, headers:{Authorization:"Bearer "+token, "Content-Type":"application/json"}, body: corpo ? JSON.stringify(corpo) : undefined
    }).then(function(r){
      if(r.status===401){ token = null; ls("pl-agenda-token", null); throw erro("needs_reauth"); }
      if(r.status===403) throw erro("not_granted");
      if(!r.ok) throw erro("tool_error", "HTTP "+r.status);
      return r.status===204 ? {} : r.json();
    });
  }
  /* "2026-12-01T00:00:00" sem fuso = hora local, como o index.html manda. */
  function paraRFC(s){ return new Date(s).toISOString(); }
  function listarEventos(inp){
    var q = "?singleEvents=true&orderBy=startTime&maxResults=250&timeZone="+encodeURIComponent(TZ)
      + "&timeMin="+encodeURIComponent(paraRFC(inp.startTime)) + "&timeMax="+encodeURIComponent(paraRFC(inp.endTime));
    var todos = [];
    function pagina(tok, n){
      return api("GET", "/calendars/primary/events"+q+(tok?"&pageToken="+encodeURIComponent(tok):"")).then(function(r){
        todos = todos.concat(r.items||[]);
        if(r.nextPageToken && n<4) return pagina(r.nextPageToken, n+1);
        return {payload:{events:todos}, cache:{storedAt:Date.now()}};
      });
    }
    return pagina(null, 0);
  }
  function criarEvento(e){
    var b = {summary:e.summary};
    if(e.location) b.location = e.location;
    if(e.description) b.description = e.description;
    if(e.colorId) b.colorId = String(e.colorId);
    if(e.allDay){ b.start = {date:e.startTime.slice(0,10)}; b.end = {date:e.endTime.slice(0,10)}; }
    else { b.start = {dateTime:e.startTime, timeZone:TZ}; b.end = {dateTime:e.endTime, timeZone:TZ}; }
    return api("POST", "/calendars/primary/events", b).then(function(r){ return {payload:r}; });
  }
  var mcp = {
    callTool: function(servidor, ferramenta, entrada){
      if(servidor===CAL && ferramenta==="list_events") return listarEventos(entrada);
      if(servidor===CAL && ferramenta==="create_event") return criarEvento(entrada);
      return Promise.reject(erro("server_not_connected"));
    },
    watchTool: function(servidor, ferramenta, entrada, cb, opts){
      if(servidor!==CAL || ferramenta!=="list_events") return function(){};
      var vivo = true, w = {agora:rodar};
      function rodar(){ if(!vivo) return; listarEventos(entrada).then(function(r){ if(vivo) cb({type:"data", result:r}); }, function(e){ if(vivo) cb({type:"error", error:e}); }); }
      watchers.push(w); rodar();
      var iv = setInterval(rodar, (opts && opts.refetchInterval) || 300000);
      return function(){ vivo = false; clearInterval(iv); watchers = watchers.filter(function(x){ return x!==w; }); };
    },
    invalidate: function(){ watchers.forEach(function(w){ w.agora(); }); return Promise.resolve(); }
  };

  /* ---------------- backup ---------------- */
  function raiz(){ return "data/users/"+usuario.uid+"/"; }
  function exportar(){
    if(!usuario) return Promise.reject(erro("sem_login"));
    var out = {versao:1, exportadoEm:new Date().toISOString(), docs:{}};
    var ps = COLECOES.map(function(c){ return db.collection(raiz()+c).get().then(function(q){ q.docs.forEach(function(d){ out.docs[c+"/"+d.id] = d.data(); }); }); })
      .concat(DOCS.map(function(d){ return db.doc(raiz()+d).get().then(function(s){ if(s.exists) out.docs[d] = s.data(); }); }));
    return Promise.all(ps).then(function(){ return out; });
  }
  /* Aceita o formato {docs:{"caminho/relativo": {...}}}. Grava por cima do que tiver o mesmo caminho. */
  function importar(backup, aoProgresso){
    if(!usuario) return Promise.reject(erro("sem_login"));
    var docs = backup && backup.docs; if(!docs || typeof docs!=="object") return Promise.reject(erro("formato", "Arquivo de backup inválido."));
    var chaves = Object.keys(docs).filter(function(k){ var n = k.split("/").length; return n===1 || n===3; });
    var feitos = 0, i = 0;
    function lote(){
      if(i>=chaves.length) return Promise.resolve({total:feitos});
      var b = db.batch();
      chaves.slice(i, i+400).forEach(function(k){ b.set(db.doc(raiz()+k), docs[k]); });
      var n = Math.min(400, chaves.length-i); i += 400;
      return b.commit().then(function(){ feitos += n; if(aoProgresso) aoProgresso(feitos, chaves.length); return lote(); });
    }
    return lote();
  }

  /* Sair apaga do aparelho o que identifica a conta ou guarda registros: o token da agenda, as notificações
     e a cópia offline do Firestore. Sem isso, quem pegasse o aparelho depois ainda leria os dados guardados. */
  function sair(){
    try{ if(token && window.google && google.accounts && google.accounts.oauth2) google.accounts.oauth2.revoke(token, function(){}); }catch(e){}
    ["pl-agenda-token","pl-agenda-ok","pm-notifs","pm-chat","pm-mail-vistos","pm-notif-dia"].forEach(function(k){ ls(k, null); });
    token = null; tokenExp = 0;
    var fim = function(){ location.reload(); };
    if(!auth) return Promise.resolve().then(fim);
    return auth.signOut()
      .then(function(){ return db.terminate(); })
      .then(function(){ return db.clearPersistence(); })
      .catch(function(){})
      .then(fim);
  }

  window.Plataforma = {
    nome: "github",
    conectarAgenda: conectarAgenda,
    agendaConectada: temToken,
    agendaDisponivel: agendaDisponivel,
    usuario: function(){ return usuario ? {email:usuario.email, nome:usuario.displayName} : null; },
    sair: sair,
    exportar: exportar,
    importar: importar
  };

  window.claude = {
    use: function(cap){
      if(cap==="db") return configurado ? pronto.then(function(){ return db; }) : Promise.resolve(null);
      if(cap==="user") return configurado ? pronto.then(function(u){ return {id:function(){ return Promise.resolve(u.uid); }}; }) : Promise.resolve(null);
      if(cap==="mcp") return Promise.resolve(agendaDisponivel() ? mcp : null);
      return Promise.resolve(null); /* sample (assistente) não existe nesta versão */
    }
  };
})();

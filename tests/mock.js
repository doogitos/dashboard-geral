// mock de window.claude com banco em memória
(function(){
  var UID = "u_test";
  var store = window.__SEED__ || {}; // path -> data (docs)
  var subs = [];
  function parent(p){ return p.split("/").slice(0,-1).join("/"); }
  function fire(){ subs.forEach(function(s){ try{ s(); }catch(e){ console.error(e); } }); }
  function later(){ setTimeout(fire, 0); }
  function docSnap(p){ var d = store[p]; return {exists: d!==undefined, id:p.split("/").pop(), data:function(){ return JSON.parse(JSON.stringify(d||{})); }}; }
  function mkDoc(p){ return {
    id: p.split("/").pop(),
    set: function(d, o){ store[p] = (o&&o.merge) ? Object.assign({}, store[p]||{}, d) : JSON.parse(JSON.stringify(d)); later(); return Promise.resolve(); },
    update: function(d){ store[p] = Object.assign({}, store[p]||{}, d); later(); return Promise.resolve(); },
    delete: function(){ delete store[p]; later(); return Promise.resolve(); },
    get: function(){ return Promise.resolve(docSnap(p)); },
    onSnapshot: function(cb){ var f = function(){ cb(docSnap(p)); }; subs.push(f); setTimeout(f,0); return function(){ subs = subs.filter(function(x){ return x!==f; }); }; },
    collection: function(n){ return mkCol(p+"/"+n); }
  }; }
  var n = 0;
  function mkCol(p){ return {
    doc: function(id){ return mkDoc(p+"/"+(id||("d"+(++n)))); },
    add: function(d){ var id = "n"+(++n); store[p+"/"+id] = JSON.parse(JSON.stringify(d)); later(); return Promise.resolve(mkDoc(p+"/"+id)); },
    onSnapshot: function(cb){ var f = function(){ var docs = Object.keys(store).filter(function(k){ return parent(k)===p; }).map(docSnap); cb({docs:docs, size:docs.length, forEach:function(g){ docs.forEach(g); }}); }; subs.push(f); setTimeout(f,0); return function(){ subs = subs.filter(function(x){ return x!==f; }); }; }
  }; }
  var db = {doc: mkDoc, collection: mkCol};
  window.__store = store;
  window.claude = {__mock:true, use: function(c){
    if(c==="db") return Promise.resolve(db);
    if(c==="user") return Promise.resolve({id:function(){ return Promise.resolve(UID); }, name:function(){ return Promise.resolve("Mateus"); }, get:function(){ return Promise.resolve({id:UID, name:"Mateus"}); }});
    return Promise.resolve(null);
  }};
})();

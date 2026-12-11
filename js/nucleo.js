/* 4Closer — núcleo: estado, conversa com o servidor, login, rotas e utilidades */
(function () {
  'use strict';
  const CFG = window.CLOSER_CONFIG || {};
  const C = window.C4 = {
    CFG: CFG,
    S: { token: localStorage.getItem('c4_token') || '', user: null, campanhas: [], resumo: {}, camp: null, dados: null, aba: 'hoje' },
    telas: {}
  };

  /* ---------------------------------------------------------------- utilidades */
  C.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  C.$ = function (sel, el) { return (el || document).querySelector(sel); };
  C.$$ = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };
  C.sem = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
  C.iniciais = function (n) { const p = String(n || '?').trim().split(/\s+/); return ((p[0] || '')[0] + ((p[1] || '')[0] || '')).toUpperCase(); };
  C.primeiro = function (n) { return String(n || '').trim().split(/\s+/)[0] || ''; };
  C.brl = function (n, dec) { return 'R$ ' + Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: dec ? 2 : 0, maximumFractionDigits: dec ? 2 : 0 }); };
  C.num = function (v) { if (typeof v === 'number') return v; const s = String(v || '').replace(/[R$\s]/g, ''); const n = Number(/,/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s); return isNaN(n) ? 0 : n; };
  C.data = function (t) { if (!t) return null; const d = new Date(String(t).replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(t) || String(t).length <= 10 ? '' : '-03:00')); return isNaN(d) ? null : d; };
  C.dataBr = function (t, comHora) {
    const d = C.data(t); if (!d) return '';
    const o = { day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' };
    if (String(t).length <= 10) { const p = String(t).split('-'); return p[2] + '/' + p[1] + (comHora === 'ano' ? '/' + p[0] : ''); }
    if (comHora) { o.hour = '2-digit'; o.minute = '2-digit'; }
    return d.toLocaleString('pt-BR', o).replace(',', '');
  };
  C.agoraTxt = function () { const d = new Date(Date.now() - 3 * 3600000); return d.toISOString().slice(0, 19); };   // horário de Brasília em texto
  C.ha = function (t) {
    const d = C.data(t); if (!d) return '';
    const min = Math.round((Date.now() - d.getTime()) / 60000);
    if (min < 1) return 'agora'; if (min < 60) return min + ' min';
    const h = Math.round(min / 60); if (h < 24) return h + ' h';
    const dias = Math.round(h / 24); return dias + (dias === 1 ? ' dia' : ' dias');
  };
  C.horasDesde = function (t) { const d = C.data(t); return d ? (Date.now() - d.getTime()) / 3600000 : 0; };
  C.telZap = function (t) { let d = String(t || '').replace(/\D/g, ''); if (d.length === 10 || d.length === 11) d = '55' + d; return d; };
  C.linkSeguro = function (u) { return /^https:\/\//.test(String(u || '')) ? u : ''; };
  C.copiar = function (txt, msg) {
    const fim = function () { C.toast(msg || 'Copiado.'); };
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(fim, function () { prompt('Copie:', txt); });
    else prompt('Copie:', txt);
  };
  C.toast = function (msg, erro) {
    const t = document.createElement('div'); t.className = 'toast' + (erro ? ' erro' : ''); t.textContent = msg;
    C.$('#toasts').appendChild(t); setTimeout(function () { t.remove(); }, erro ? 7000 : 3500);
  };
  C.json = function (t, p) { if (t && typeof t === 'object') return t; try { const v = JSON.parse(t || ''); return v == null ? p : v; } catch (e) { return p; } };

  /* ---------------------------------------------------------------- servidor */
  C.api = function (action, dados, opcoes) {
    const corpo = Object.assign({ action: action, token: C.S.token }, dados || {});
    if (C.S.camp && corpo.campanha_id === undefined && action.indexOf('c.') === 0) corpo.campanha_id = C.S.camp;
    return fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo), keepalive: !!(opcoes && opcoes.keepalive), redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .catch(function () { throw new Error('Não consegui falar com o servidor. Confira a internet e tente de novo.'); })
      .then(function (r) {
        if (!r.ok) {
          if (r.auth) { C.sair(true); throw new Error('Sua sessão expirou. Entre de novo.'); }
          throw new Error(r.error || 'Algo deu errado.');
        }
        return r.data;
      });
  };
  /* Ação que não pode se perder (ex.: abrir o WhatsApp tira a pessoa da página): guarda e reenvia. */
  C.apiGarantida = function (action, dados) {
    const fila = C.json(localStorage.getItem('c4_pendentes'), []);
    const item = { id: Date.now() + '' + Math.random(), action: action, dados: Object.assign({ campanha_id: C.S.camp }, dados) };
    fila.push(item); localStorage.setItem('c4_pendentes', JSON.stringify(fila.slice(-50)));
    return C.api(action, item.dados, { keepalive: true }).then(function (r) { C.tirarPendente(item.id); return r; });
  };
  C.tirarPendente = function (id) { localStorage.setItem('c4_pendentes', JSON.stringify(C.json(localStorage.getItem('c4_pendentes'), []).filter(function (x) { return x.id !== id; }))); };
  C.reenviarPendentes = function () {
    C.json(localStorage.getItem('c4_pendentes'), []).forEach(function (it) {
      C.api(it.action, it.dados).then(function () { C.tirarPendente(it.id); }, function (e) { if (/não tem acesso|não achei|está com/i.test(e.message)) C.tirarPendente(it.id); });
    });
  };

  /* ---------------------------------------------------------------- login */
  C.telaLogin = function (erro) {
    document.body.className = '';
    C.$('#app').innerHTML = '<div class="login"><div class="login-caixa">' +
      '<div class="logo-escuro"><img src="img/logo-branco.png" alt="4blue"><b>4<span>Closer</span></b></div>' +
      '<div class="faixa"></div><h1>Central de tratativas do comercial</h1>' +
      '<p>Entre com a sua conta Google @4blue. Você vê só as campanhas liberadas para você.</p>' +
      '<div id="botao-google"></div>' + (erro ? '<p class="erro">' + C.esc(erro) + '</p>' : '') + '</div></div>';
    if (CFG.DEV_LOGIN) {
      C.$('#botao-google').innerHTML = '<p class="mini" style="margin-bottom:8px">Laboratório (só no computador): entrar como</p><div class="linha">' +
        CFG.DEV_LOGIN.map(function (e) { return '<button class="btn btn-sec btn-p" data-dev="' + C.esc(e) + '">' + C.esc(e.split('@')[0]) + '</button>'; }).join('') + '</div>';
      C.$$('[data-dev]').forEach(function (b) { b.onclick = function () { entrar({ action: 'login.dev', email: b.dataset.dev }); }; });
      return;
    }
    if (!CFG.GOOGLE_CLIENT_ID) { C.$('#botao-google').innerHTML = '<p class="erro">Falta o GOOGLE_CLIENT_ID no config.js.</p>'; return; }
    const iniciar = function () {
      google.accounts.id.initialize({ client_id: CFG.GOOGLE_CLIENT_ID, hd: CFG.DOMINIO, callback: function (r) { entrar({ action: 'login.google', credential: r.credential }); }, ux_mode: 'popup' });
      google.accounts.id.renderButton(C.$('#botao-google'), { theme: 'filled_blue', size: 'large', text: 'signin_with', shape: 'pill', locale: 'pt-BR' });
    };
    if (window.google && google.accounts) iniciar();
    else { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = iniciar; document.head.appendChild(s); }
  };
  function entrar(corpo) {
    C.$('#botao-google').innerHTML = '<p class="carregando" style="padding:10px 0">Entrando…</p>';
    fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (!r.ok) return C.telaLogin(r.error);
        C.S.token = r.data.token; localStorage.setItem('c4_token', C.S.token);
        C.aplicarInicio(r.data); C.rota();
      })
      .catch(function () { C.telaLogin('Não consegui falar com o servidor. Tente de novo.'); });
  }
  C.sair = function (expirou) {
    if (!expirou && C.S.token) C.api('sair').catch(function () {});
    C.S.token = ''; localStorage.removeItem('c4_token'); C.S.user = null; C.S.dados = null;
    C.telaLogin(expirou ? 'Sua sessão expirou. Entre de novo.' : '');
  };
  C.aplicarInicio = function (d) { C.S.user = d.user; C.S.campanhas = d.campanhas || []; C.S.resumo = d.resumo || {}; };
  C.admin = function () { return C.S.user && C.S.user.perfil === 'admin'; };

  /* ---------------------------------------------------------------- rotas (#/ , #/c/<id>/<aba>, #/admin/<tela>) */
  C.ir = function (hash) { if (location.hash === hash) C.rota(); else location.hash = hash; };
  C.rota = function () {
    if (!C.S.token) return C.telaLogin();
    const partes = location.hash.replace(/^#\/?/, '').split('/');
    C.fecharGaveta(true);
    if (!C.S.user) {
      C.$('#app').innerHTML = '<div class="carregando">Carregando…</div>';
      return C.api('inicio').then(function (d) { C.aplicarInicio(d); C.rota(); }, function (e) { if (C.S.token) C.telaLogin(e.message); });
    }
    if (partes[0] === 'c' && partes[1]) return C.telas.campanha(partes[1], partes[2] || 'hoje', partes[3] || '');
    C.S.camp = null; C.S.dados = null;
    if (partes[0] === 'admin' && C.admin()) return C.telas.admin(partes[1] || 'pessoas');
    if (partes[0] === 'nova' && C.admin()) return C.telas.nova();
    return C.telas.inicio(partes[0] === 'encerradas' ? 'inativa' : partes[0] === 'rascunhos' ? 'rascunho' : 'ativa');
  };
  window.addEventListener('hashchange', function () { C.rota(); });

  /* ---------------------------------------------------------------- moldura (menu lateral) */
  const ICONES = {
    casa: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    hoje: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    funil: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
    lista: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    vendas: '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
    equipe: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/>',
    passos: '<path d="M4 6h16M4 12h10M4 18h6"/><circle cx="19" cy="16" r="3"/>',
    telao: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    pessoa: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    plug: '<path d="M9 7V3M15 7V3M7 7h10v4a5 5 0 0 1-10 0zM12 16v5"/>',
    mais: '<path d="M12 5v14M5 12h14"/>',
    arquivo: '<path d="M4 7h16v13H4zM2 3h20v4H2zM10 12h4"/>'
  };
  C.icone = function (n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ICONES[n] || '') + '</svg>'; };

  C.moldura = function (menuHtml, conteudoHtml, tituloMovel, campAtual) {
    document.body.className = '';
    C.$('#app').innerHTML = '<div class="layout"><aside class="lateral" id="lateral">' +
      '<a class="marca" href="#/"><img src="img/logo-branco.png" alt="4blue"><b>4<span>Closer</span></b></a>' +
      (campAtual ? '<div class="camp-atual"><small>Campanha</small><b>' + C.esc(campAtual) + '</b></div>' : '') +
      '<nav class="menu">' + menuHtml + '</nav>' +
      '<div class="usuario"><b>' + C.esc(C.S.user.nome) + '</b>' + C.esc(C.S.user.email) +
      (C.admin() ? '<br><span class="etq ouro" style="margin-top:6px">Administrador</span>' : '') +
      '<br><button id="sair">Sair</button></div></aside>' +
      '<div><div class="barra-movel"><button id="abrir-menu" aria-label="Menu">☰</button><b>' + C.esc(tituloMovel || '4Closer') + '</b></div>' +
      '<main class="conteudo" id="conteudo">' + conteudoHtml + '</main></div></div>';
    C.$('#sair').onclick = function () { C.sair(false); };
    C.$('#abrir-menu').onclick = function (ev) { ev.stopPropagation(); C.$('#lateral').classList.toggle('aberta'); };
    C.$('#lateral').onclick = function (ev) { if (ev.target.closest('a')) C.$('#lateral').classList.remove('aberta'); };
  };
  C.itemMenu = function (href, icone, nome, ativo, qtd) {
    return '<a href="' + href + '" class="' + (ativo ? 'ativo' : '') + '">' + C.icone(icone) + C.esc(nome) + (qtd ? '<span class="qtd">' + qtd + '</span>' : '') + '</a>';
  };
  C.cabecalho = function (titulo, sub, direita) {
    return '<div class="topo"><div><h1>' + C.esc(titulo) + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (direita ? '<div class="linha">' + direita + '</div>' : '') + '</div><div class="faixa"></div>';
  };

  /* ---------------------------------------------------------------- modal e gaveta */
  C.modal = function (html, larga) {
    C.fecharModal();
    const f = document.createElement('div'); f.className = 'fundo-modal'; f.id = 'fundo-modal';
    f.innerHTML = '<div class="janela' + (larga ? ' larga' : '') + '" role="dialog">' + html + '</div>';
    f.addEventListener('mousedown', function (ev) { if (ev.target === f) C.fecharModal(); });
    C.$('#modal').appendChild(f);
    const pri = f.querySelector('input,select,textarea'); if (pri) setTimeout(function () { pri.focus(); }, 30);
    return f;
  };
  C.fecharModal = function () { const f = C.$('#fundo-modal'); if (f) f.remove(); };
  C.confirmar = function (texto, botao, perigo) {
    return new Promise(function (ok) {
      const f = C.modal('<h2>Confirma?</h2><p class="sub">' + texto + '</p><div class="rodape-modal"><span></span><div><button class="btn btn-sec" data-n>Cancelar</button><button class="btn ' + (perigo ? 'btn-perigo' : 'btn-pri') + '" data-s>' + C.esc(botao || 'Confirmar') + '</button></div></div>');
      f.querySelector('[data-n]').onclick = function () { C.fecharModal(); ok(false); };
      f.querySelector('[data-s]').onclick = function () { C.fecharModal(); ok(true); };
    });
  };
  C.gaveta = function (html) {
    C.fecharGaveta(true);
    const fundo = document.createElement('div'); fundo.className = 'gaveta-fundo'; fundo.id = 'gaveta-fundo';
    const g = document.createElement('div'); g.className = 'gaveta'; g.id = 'gaveta'; g.innerHTML = html;
    fundo.onclick = function () { C.fecharGaveta(); };
    document.body.appendChild(fundo); document.body.appendChild(g);
    return g;
  };
  C.fecharGaveta = function (silencioso) {
    const g = C.$('#gaveta'), f = C.$('#gaveta-fundo');
    if (g) g.remove(); if (f) f.remove();
    if (!silencioso && C.aoFecharGaveta) { const fn = C.aoFecharGaveta; C.aoFecharGaveta = null; fn(); }
  };
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { if (C.$('#fundo-modal')) C.fecharModal(); else C.fecharGaveta(); } });

  /* Botão com "trabalhando…" enquanto a promessa roda */
  C.ocupado = function (btn, promessa) {
    const txt = btn.innerHTML; btn.disabled = true; btn.innerHTML = 'Salvando…';
    return promessa.then(function (r) { btn.disabled = false; btn.innerHTML = txt; return r; }, function (e) { btn.disabled = false; btn.innerHTML = txt; C.toast(e.message, true); throw e; });
  };

  /* ---------------------------------------------------------------- versão nova do site */
  function conferirVersao() {
    fetch('versao.txt?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (v) {
      v = String(v || '').trim();
      if (v && CFG.VERSAO && v !== CFG.VERSAO && !C.$('.atualizar')) {
        const b = document.createElement('button'); b.className = 'atualizar'; b.textContent = 'Saiu uma versão nova do 4Closer · clique para atualizar';
        b.onclick = function () { location.reload(); }; document.body.appendChild(b);
      }
    }).catch(function () {});
  }
  setInterval(conferirVersao, 5 * 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { conferirVersao(); if (C.S.token) C.reenviarPendentes(); } });

  window.addEventListener('DOMContentLoaded', function () {
    if (!CFG.API_URL) { C.$('#app').innerHTML = '<div class="carregando">Falta a API_URL no config.js.</div>'; return; }
    if (C.S.token) C.reenviarPendentes();
    C.rota();
  });
})();

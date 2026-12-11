/* 4Closer — dentro da campanha: Hoje, Funil, Leads, Vendas e Equipe */
(function () {
  'use strict';
  const C = window.C4, S = C.S, esc = C.esc;
  const ROT_STATUS = { novo: 'Sem contato', tratativa: 'Em tratativa', ganho: 'Ganho', perdido: 'Perdido', descartado: 'Descartado' };
  const COR_STATUS = { novo: 'laranja', tratativa: '', ganho: 'verde', perdido: 'vermelho', descartado: 'cinza' };
  const ROT_PAG = { aprovado: 'Comprou', abandono: 'Abandonou carrinho', pendente: 'Pix/boleto pendente', recusado: 'Cartão recusado', expirou: 'Pix/boleto expirou', reembolsado: 'Reembolsou' };
  const COR_PAG = { aprovado: 'verde', abandono: 'vermelho', pendente: 'laranja', recusado: 'vermelho', expirou: 'laranja', reembolsado: 'cinza' };
  const PENDENTES = ['abandono', 'pendente', 'recusado', 'expirou'];
  C.ROT_STATUS = ROT_STATUS; C.COR_STATUS = COR_STATUS; C.ROT_PAG = ROT_PAG; C.COR_PAG = COR_PAG;
  S.filtros = S.filtros || {};
  let relogio = null;

  /* ---------------------------------------------------------------- dados */
  function carregar(id) {
    return C.api('c.dados', { campanha_id: id }).then(function (d) { S.camp = id; S.dados = d; return d; });
  }
  C.recarregar = function () { return carregar(S.camp).then(function () { desenhar(); }); };
  C.trocarLead = function (lead) {
    if (!lead || !S.dados) return;
    const i = S.dados.leads.findIndex(function (l) { return l.id === lead.id; });
    if (i >= 0) S.dados.leads[i] = lead; else S.dados.leads.push(lead);
  };
  C.fase = function (id) { return (S.dados.fases || []).filter(function (f) { return f.id === id; })[0] || null; };
  C.marcosDe = function (l) { return C.json(l.marcos, {}); };
  C.emRecuperacao = function (l) { return PENDENTES.indexOf(l.pagamento) >= 0 && (l.status === 'novo' || l.status === 'tratativa'); };
  C.aberto = function (l) { return l.status === 'novo' || l.status === 'tratativa'; };
  C.paradoDesde = function (l) { return l.ultima_acao || l.atribuido_em || l.criado_em; };
  C.coord = function () { return S.dados && S.dados.coord; };
  C.etqPag = function (l) { return l.pagamento ? '<span class="etq ' + (COR_PAG[l.pagamento] || 'cinza') + '">' + esc(ROT_PAG[l.pagamento] || l.pagamento) + '</span>' : ''; };
  C.etqStatus = function (l) { return '<span class="etq ' + (COR_STATUS[l.status] || '') + '">' + esc(ROT_STATUS[l.status] || l.status) + '</span>'; };

  /* Leads que aparecem nas telas: a coordenação escolhe de quem; atendente vê os dela (e os livres onde faz sentido) */
  function meus() {
    const d = S.dados, uid = d.me.id;
    const dono = S.filtros.dono || (C.coord() ? 'todos' : 'meus');
    return d.leads.filter(function (l) {
      if (l.teste === 'sim' && !S.filtros.testes) return false;
      if (dono === 'todos') return true;
      if (dono === 'meus') return l.responsavel_id === uid;
      if (dono === 'livres') return !l.responsavel_id;
      return l.responsavel_id === dono;
    });
  }
  C.meus = meus;
  function seletorDono() {
    if (!C.coord()) return '';
    const d = S.dados, v = S.filtros.dono || 'todos';
    return '<select id="f-dono"><option value="todos">Todos os leads</option><option value="meus"' + (v === 'meus' ? ' selected' : '') + '>Só os meus</option><option value="livres"' + (v === 'livres' ? ' selected' : '') + '>Sem dona</option>' +
      d.equipe.map(function (e) { return '<option value="' + esc(e.id) + '"' + (v === e.id ? ' selected' : '') + '>' + esc(e.nome) + '</option>'; }).join('') + '</select>';
  }
  function ligarDono() { const s = C.$('#f-dono'); if (s) s.onchange = function () { S.filtros.dono = s.value; desenhar(); }; }
  function bateBusca(l, q) { if (!q) return true; q = C.sem(q); return C.sem([l.nome, l.email, l.telefone, l.empresa, l.cidade, l.responsavel_nome].join(' ')).indexOf(q) >= 0 || String(l.telefone || '').indexOf(q.replace(/\D/g, '') || '§') >= 0; }

  /* ---------------------------------------------------------------- moldura da campanha */
  C.telas.campanha = function (id, aba, sub) {
    S.aba = aba; S.sub = sub;
    if (S.camp !== id || !S.dados) {
      S.filtros = {};
      C.moldura('', '<div class="carregando">Abrindo a campanha…</div>', 'Carregando');
      return carregar(id).then(desenhar, function (e) { C.moldura('<a href="#/">← Campanhas</a>', '<div class="vazio">' + esc(e.message) + '<br><br><a class="btn btn-sec" href="#/">Voltar</a></div>', 'Erro'); });
    }
    desenhar();
  };

  function menuCampanha() {
    const d = S.dados, c = d.campanha, aba = S.aba, base = '#/c/' + c.id + '/';
    const ls = meus();
    const urg = ls.filter(function (l) { return (l.status === 'novo' || C.emRecuperacao(l)) && (C.coord() ? true : l.responsavel_id === d.me.id); }).length;
    return C.itemMenu('#/', 'casa', 'Todas as campanhas', false) + '<div class="menu-titulo">Trabalho</div>' +
      C.itemMenu(base + 'hoje', 'hoje', 'Hoje', aba === 'hoje', urg || '') +
      C.itemMenu(base + 'funil', 'funil', 'Funil', aba === 'funil') +
      C.itemMenu(base + 'leads', 'lista', 'Leads', aba === 'leads') +
      C.itemMenu(base + 'vendas', 'vendas', 'Vendas e ranking', aba === 'vendas') +
      (C.coord() ? '<div class="menu-titulo">Coordenação</div>' +
        C.itemMenu(base + 'equipe', 'equipe', 'Equipe e números', aba === 'equipe') +
        C.itemMenu(base + 'configurar', 'passos', 'Configurar', aba === 'configurar') +
        C.itemMenu(base + 'telao', 'telao', 'Telão de vendas', aba === 'telao') : '');
  }

  function desenhar() {
    const d = S.dados; if (!d) return;
    const c = d.campanha;
    const telas = { hoje: telaHoje, funil: telaFunil, leads: telaLeads, vendas: telaVendas, equipe: telaEquipe, configurar: C.telaPassos, telao: telaTelao };
    const fn = telas[S.aba] && (['equipe', 'configurar', 'telao'].indexOf(S.aba) < 0 || C.coord()) ? telas[S.aba] : telaHoje;
    const rolagem = window.scrollY;
    const aviso = c.status === 'inativa' ? '<div class="aviso" style="margin-bottom:14px"><b>Campanha encerrada.</b> Dá para consultar tudo, mas só administradores mudam alguma coisa.</div>'
      : c.status === 'rascunho' ? '<div class="aviso azul" style="margin-bottom:14px"><b>Em configuração.</b> A equipe só vê esta campanha depois que um administrador ativar (último passo do Configurar).</div>' : '';
    C.moldura(menuCampanha(), aviso + '<div id="tela"></div>', c.nome, c.nome);
    fn(C.$('#tela'));
    if (S.manterRolagem) { window.scrollTo(0, rolagem); S.manterRolagem = false; }
    if (relogio) clearInterval(relogio);
    relogio = setInterval(function () {
      if (document.hidden || !S.camp || C.$('#fundo-modal') || C.$('#gaveta') || S.aba === 'configurar' || C.$('.barra-sel')) return;
      const id = S.camp;
      carregar(id).then(function () { if (S.camp === id && !C.$('#fundo-modal') && !C.$('#gaveta')) { S.manterRolagem = true; desenhar(); } }).catch(function () {});
    }, (C.CFG.ATUALIZAR_SEGUNDOS || 60) * 1000);
  }
  C.desenharCampanha = function () { S.manterRolagem = true; desenhar(); };

  function itemLead(l, lado, urgente) {
    return '<div class="item" data-lead="' + esc(l.id) + '"><div class="av">' + esc(C.iniciais(l.nome)) + '</div><div class="txt"><b>' + esc(l.nome) + '</b><span>' +
      esc([l.empresa, C.coord() && l.responsavel_nome ? l.responsavel_nome : '', l.telefone].filter(Boolean).join(' · ')) + '</span></div>' +
      '<div class="lado' + (urgente ? ' urgente' : '') + '">' + lado + '</div></div>';
  }
  function ligarLeads(raiz) { C.$$('[data-lead]', raiz).forEach(function (el) { el.onclick = function (ev) { if (ev.target.closest('input,button,a,select')) return; C.abrirLead(el.dataset.lead); }; }); }

  /* ---------------------------------------------------------------- HOJE */
  function telaHoje(el) {
    const d = S.dados, c = d.campanha, uid = d.me.id;
    const todos = meus();
    const abertos = todos.filter(C.aberto);
    const fimHoje = C.agoraTxt().slice(0, 10) + 'T23:59:59';
    const recuperar = abertos.filter(C.emRecuperacao).sort(function (a, b) { return String(b.pagamento_em).localeCompare(String(a.pagamento_em)); });
    const semContato = abertos.filter(function (l) { return l.status === 'novo' && l.responsavel_id && !C.emRecuperacao(l); }).sort(function (a, b) { return String(a.atribuido_em || a.criado_em).localeCompare(String(b.atribuido_em || b.criado_em)); });
    const retornos = abertos.filter(function (l) { return l.proxima_acao_em && l.proxima_acao_em <= fimHoje; }).sort(function (a, b) { return String(a.proxima_acao_em).localeCompare(String(b.proxima_acao_em)); });
    const parados = abertos.filter(function (l) { return l.status === 'tratativa' && C.horasDesde(C.paradoDesde(l)) > 72 && !(l.proxima_acao_em > fimHoje); }).sort(function (a, b) { return String(C.paradoDesde(a)).localeCompare(String(C.paradoDesde(b))); });
    const livres = c.pegar_livres !== 'NAO' && !C.coord() ? d.leads.filter(function (l) { return !l.responsavel_id && C.aberto(l); }) : [];
    const vendas = d.vendas.filter(function (v) { return v.status === 'ativa'; });
    const minhas = vendas.filter(function (v) { return v.usuario_id === uid; });
    const ranking = rankingVendas(vendas);
    const pos = ranking.findIndex(function (r) { return r.id === uid; });
    const contatados = todos.filter(function (l) { return l.primeiro_contato_em; }).length;
    const quem = C.coord() && (S.filtros.dono || 'todos') === 'todos' ? 'da equipe' : 'seus';
    let html = C.cabecalho('Olá, ' + C.primeiro(C.S.user.nome) + '!', 'O que precisa de você agora, em ordem de prioridade.', seletorDono());
    html += '<div class="kpis">' +
      '<div class="kpi"><span>Leads ' + quem + ' em aberto</span><b>' + abertos.length + '</b><small>de ' + todos.length + ' no total</small></div>' +
      '<div class="kpi"><span>Já contatados</span><b>' + (todos.length ? Math.round(contatados / todos.length * 100) : 0) + '%</b><small>' + contatados + ' leads</small></div>' +
      '<div class="kpi"><span>' + (C.coord() && quem === 'da equipe' ? 'Vendas da campanha' : 'Minhas vendas') + '</span><b>' + (quem === 'da equipe' ? vendas.length : minhas.length) + '</b><small>' + C.brl(soma(quem === 'da equipe' ? vendas : minhas)) + '</small></div>' +
      '<div class="kpi"><span>Recuperadas</span><b>' + (quem === 'da equipe' ? vendas : minhas).filter(function (v) { return v.recuperada === 'sim'; }).length + '</b><small>compras salvas pelo comercial</small></div>' +
      (pos >= 0 && ranking[pos].n > 0 ? '<div class="kpi ouro"><span>Sua posição</span><b>' + (pos + 1) + 'º</b><small>no ranking de vendas</small></div>' : '') + '</div>';
    const bloco = function (titulo, sub, lista, cor, lado) {
      return '<div class="bloco"><h3><span>' + titulo + '<small>' + sub + '</small></span><span class="etq ' + cor + '">' + lista.length + '</span></h3><div class="itens">' +
        (lista.length ? lista.slice(0, 60).map(lado).join('') : '<div class="mini" style="padding:14px">Nada aqui. 👏</div>') + '</div></div>';
    };
    html += '<div class="fila">';
    if (c.tipo === 'pago' || recuperar.length) html += bloco('Recuperar compra', 'Abandonou, Pix pendente ou cartão recusado. Quanto antes, melhor.', recuperar, 'vermelho', function (l) {
      return itemLead(l, esc(ROT_PAG[l.pagamento]) + '<br>há ' + C.ha(l.pagamento_em), C.horasDesde(l.pagamento_em) < 2);
    });
    html += bloco('Sem contato', 'Ainda ninguém falou com eles. Mais antigos primeiro.', semContato, 'laranja', function (l) {
      const h = C.horasDesde(l.atribuido_em || l.criado_em); return itemLead(l, 'chegou há<br>' + C.ha(l.atribuido_em || l.criado_em), h > 1);
    });
    html += bloco('Retornos marcados', 'Agendados para hoje ou atrasados.', retornos, 'marinho', function (l) {
      const atrasado = l.proxima_acao_em < C.agoraTxt(); return itemLead(l, (atrasado ? 'atrasado<br>' : 'hoje<br>') + C.dataBr(l.proxima_acao_em, true).slice(-5) + (l.proxima_acao ? '<br>' + esc(l.proxima_acao.slice(0, 22)) : ''), atrasado);
    });
    html += bloco('Parados há mais de 3 dias', 'Em tratativa sem nenhuma ação recente.', parados, 'cinza', function (l) { return itemLead(l, 'parado<br>' + C.ha(C.paradoDesde(l))); });
    if (livres.length) html += bloco('Livres para pegar', 'Sem dona. Quem abrir e falar primeiro fica com o lead.', livres, '', function (l) { return itemLead(l, 'chegou há<br>' + C.ha(l.criado_em)); });
    html += '</div>';
    el.innerHTML = html;
    ligarLeads(el); ligarDono();
  }

  /* ---------------------------------------------------------------- FUNIL */
  function telaFunil(el) {
    const d = S.dados;
    const q = S.filtros.qFunil || '';
    const mostrarFechados = !!S.filtros.fechados;
    const ls = meus().filter(function (l) { return (mostrarFechados || l.status !== 'perdido' && l.status !== 'descartado') && bateBusca(l, q); });
    const sel = S.selFunil || null;
    const ROT_AUTO = { inscricao: 'entram aqui os inscritos do formulário', recuperacao: 'entram aqui abandonos, Pix pendente e cartão recusado', compra: 'entram aqui as compras aprovadas' };
    let html = C.cabecalho('Funil', 'Arraste o cartão para mudar de fase. Os mais parados ficam em cima (borda laranja = 2 dias, vermelha = 4).',
      seletorDono() + '<input type="search" class="entrada" id="f-q" placeholder="Buscar nome, telefone…" value="' + esc(q) + '" style="width:220px">' +
      '<label class="check"><input type="checkbox" id="f-fech"' + (mostrarFechados ? ' checked' : '') + '> Perdidos</label>');
    html += '<div class="kanban">' + d.fases.map(function (f) {
      const doFase = ls.filter(function (l) { return l.fase_id === f.id || (!C.fase(l.fase_id) && f === d.fases[0]); })
        .sort(function (a, b) { return String(C.paradoDesde(a)).localeCompare(String(C.paradoDesde(b))); });
      return '<section class="coluna" data-fase="' + esc(f.id) + '"><header><b><i style="background:' + esc(f.cor) + '"></i>' + esc(f.nome) + '<span class="n">' + doFase.length + '</span></b>' +
        (f.auto ? '<div class="auto">⚡ ' + ROT_AUTO[f.auto] + '</div>' : '') +
        '<div class="linha" style="margin-top:6px"><button class="btn-txt" data-sel-fase="' + esc(f.id) + '">' + (sel === f.id ? 'Cancelar seleção' : 'Mover vários') + '</button>' +
        (sel === f.id ? '<button class="btn-txt" data-todos="' + esc(f.id) + '">Marcar todos</button>' : '') + '</div></header>' +
        '<div class="cartoes">' + doFase.slice(0, 250).map(function (l) { return cartao(l, sel === f.id); }).join('') +
        (doFase.length > 250 ? '<div class="mini" style="padding:6px">+' + (doFase.length - 250) + ' (use a busca ou a tela Leads)</div>' : '') + '</div></section>';
    }).join('') + '</div>';
    if (sel) html += '<div class="barra-sel"><b id="n-sel">0 selecionados</b><span>mover para</span><select id="sel-destino">' + d.fases.map(function (f) { return '<option value="' + esc(f.id) + '">' + esc(f.nome) + '</option>'; }).join('') + '</select><button class="btn btn-ouro btn-p" id="sel-mover">Mover</button><button class="btn-txt" style="color:#fff" id="sel-cancela">Cancelar</button></div>';
    el.innerHTML = html;
    ligarDono();
    const busca = C.$('#f-q'); busca.oninput = function () { S.filtros.qFunil = busca.value; clearTimeout(busca.t); busca.t = setTimeout(function () { telaFunil(el); const b = C.$('#f-q'); b.focus(); b.setSelectionRange(b.value.length, b.value.length); }, 250); };
    C.$('#f-fech').onchange = function (ev) { S.filtros.fechados = ev.target.checked; telaFunil(el); };
    C.$$('[data-sel-fase]', el).forEach(function (b) { b.onclick = function () { S.selFunil = S.selFunil === b.dataset.selFase ? null : b.dataset.selFase; telaFunil(el); }; });
    C.$$('[data-todos]', el).forEach(function (b) { b.onclick = function () { C.$$('.coluna[data-fase="' + b.dataset.todos + '"] .marcar input', el).forEach(function (i) { i.checked = true; }); contarSel(); }; });
    const contarSel = function () { const n = C.$$('.marcar input:checked', el).length; const e = C.$('#n-sel'); if (e) e.textContent = n + ' selecionados'; };
    C.$$('.marcar input', el).forEach(function (i) { i.onchange = contarSel; });
    if (sel) {
      C.$('#sel-cancela').onclick = function () { S.selFunil = null; telaFunil(el); };
      C.$('#sel-mover').onclick = function (ev) {
        const ids = C.$$('.marcar input:checked', el).map(function (i) { return i.value; });
        if (!ids.length) return C.toast('Marque os cartões primeiro.', true);
        const destino = C.$('#sel-destino').value;
        C.ocupado(ev.target, C.api('c.lead.faseLote', { ids: ids, fase_id: destino })).then(function (r) {
          S.selFunil = null; C.toast(r.movidos + ' movidos.' + (r.erros.length ? ' ' + r.erros[0] : ''), !!r.erros.length); C.recarregar();
        });
      };
    }
    ligarLeads(el);
    // arrastar e soltar
    C.$$('.cartao', el).forEach(function (cd) {
      cd.draggable = !sel;
      cd.ondragstart = function (ev) { ev.dataTransfer.setData('text/plain', cd.dataset.lead); ev.dataTransfer.effectAllowed = 'move'; };
    });
    C.$$('.coluna', el).forEach(function (col) {
      col.ondragover = function (ev) { ev.preventDefault(); col.classList.add('alvo'); };
      col.ondragleave = function () { col.classList.remove('alvo'); };
      col.ondrop = function (ev) {
        ev.preventDefault(); col.classList.remove('alvo');
        const id = ev.dataTransfer.getData('text/plain'); const l = d.leads.filter(function (x) { return x.id === id; })[0];
        if (!l || l.fase_id === col.dataset.fase) return;
        const antes = l.fase_id; l.fase_id = col.dataset.fase; telaFunil(el);
        C.api('c.lead.fase', { id: id, fase_id: col.dataset.fase }).then(function (r) { C.trocarLead(r.lead); }, function (e) { l.fase_id = antes; telaFunil(el); C.toast(e.message, true); });
      };
    });
  }

  function cartao(l, comCheck) {
    const h = C.horasDesde(C.paradoDesde(l));
    const marcos = C.marcosDe(l), nM = Object.keys(marcos).length;
    const cls = C.aberto(l) ? (h > 96 ? ' muito-parado' : h > 48 ? ' parado' : '') : '';
    return '<div class="cartao' + cls + '" data-lead="' + esc(l.id) + '">' + (comCheck ? '<label class="marcar"><input type="checkbox" value="' + esc(l.id) + '"></label>' : '') +
      '<b>' + esc(l.nome) + '</b><div class="sub"><span>' + esc(C.coord() ? (l.responsavel_nome || 'sem dona') : (l.empresa || l.telefone || '')) + '</span><span>' + C.ha(C.paradoDesde(l)) + '</span></div>' +
      '<div class="etqs">' + (l.status !== 'tratativa' ? C.etqStatus(l) : '') + C.etqPag(l) + (nM ? '<span class="etq cinza">✓ ' + nM + '</span>' : '') +
      (l.proxima_acao_em ? '<span class="etq ' + (l.proxima_acao_em < C.agoraTxt() ? 'vermelho' : 'marinho') + '">⏰ ' + C.dataBr(l.proxima_acao_em, true) + '</span>' : '') +
      (l.teste === 'sim' ? '<span class="etq cinza">teste</span>' : '') + '</div></div>';
  }

  /* ---------------------------------------------------------------- LEADS (lista) */
  function telaLeads(el) {
    const d = S.dados, f = S.filtros;
    const marcos = d.campanha.marcos || [];
    let ls = meus().filter(function (l) {
      if (f.status && l.status !== f.status) return false;
      if (f.fase && l.fase_id !== f.fase) return false;
      if (f.pag && (f.pag === 'sem' ? l.pagamento : l.pagamento !== f.pag)) return false;
      if (f.origem && l.origem !== f.origem) return false;
      if (f.marco) { const tem = !!C.marcosDe(l)[f.marco.replace(/^!/, '')]; if (f.marco[0] === '!' ? tem : !tem) return false; }
      return bateBusca(l, f.q);
    });
    const ord = f.ord || 'recentes';
    const ordens = { recentes: function (a, b) { return String(b.criado_em).localeCompare(String(a.criado_em)); }, parados: function (a, b) { return String(C.paradoDesde(a)).localeCompare(String(C.paradoDesde(b))); }, nome: function (a, b) { return String(a.nome).localeCompare(String(b.nome)); } };
    ls.sort(ordens[ord]);
    const opt = function (v, t, atual) { return '<option value="' + esc(v) + '"' + (atual === v ? ' selected' : '') + '>' + esc(t) + '</option>'; };
    const origens = {}; d.leads.forEach(function (l) { origens[l.origem || ''] = 1; });
    let html = C.cabecalho('Leads', ls.length + ' de ' + meus().length + ' leads', '<button class="btn btn-pri" id="l-novo">+ Novo lead</button>' + (C.coord() ? '<button class="btn btn-sec" id="l-csv">Baixar CSV</button>' : ''));
    html += '<div class="filtros">' + seletorDono() + '<input type="search" id="lf-q" placeholder="Buscar nome, e-mail, telefone…" value="' + esc(f.q || '') + '">' +
      '<select id="lf-status">' + opt('', 'Todos os status', f.status) + Object.keys(ROT_STATUS).map(function (k) { return opt(k, ROT_STATUS[k], f.status); }).join('') + '</select>' +
      '<select id="lf-fase">' + opt('', 'Todas as fases', f.fase) + d.fases.map(function (x) { return opt(x.id, x.nome, f.fase); }).join('') + '</select>' +
      '<select id="lf-pag">' + opt('', 'Pagamento: todos', f.pag) + opt('sem', 'Sem compra/carrinho', f.pag) + Object.keys(ROT_PAG).map(function (k) { return opt(k, ROT_PAG[k], f.pag); }).join('') + '</select>' +
      (marcos.length ? '<select id="lf-marco">' + opt('', 'Marcos: todos', f.marco) + marcos.map(function (m) { return opt(m.id, '✓ ' + m.nome, f.marco) + opt('!' + m.id, '✗ sem ' + m.nome, f.marco); }).join('') + '</select>' : '') +
      '<select id="lf-origem">' + opt('', 'Todas as origens', f.origem) + Object.keys(origens).filter(Boolean).map(function (o) { return opt(o, o, f.origem); }).join('') + '</select>' +
      '<select id="lf-ord">' + opt('recentes', 'Mais recentes', ord) + opt('parados', 'Mais parados', ord) + opt('nome', 'Nome A-Z', ord) + '</select>' +
      (C.coord() ? '<label class="check"><input type="checkbox" id="lf-testes"' + (f.testes ? ' checked' : '') + '> testes</label>' : '') + '</div>';
    html += '<div class="tabela-caixa"><table class="tabela"><thead><tr>' + (C.coord() ? '<th><input type="checkbox" id="l-todos"></th>' : '') +
      '<th>Nome</th><th>Contato</th><th>Status</th><th>Fase</th><th>Pagamento</th>' + (C.coord() ? '<th>Dona</th>' : '') + '<th>Última ação</th><th>Retorno</th></tr></thead><tbody>' +
      ls.slice(0, 500).map(function (l) {
        const fz = C.fase(l.fase_id);
        return '<tr class="clica" data-lead="' + esc(l.id) + '">' + (C.coord() ? '<td><input type="checkbox" class="l-sel" value="' + esc(l.id) + '"></td>' : '') +
          '<td><b>' + esc(l.nome) + '</b>' + (l.empresa ? '<div class="mini">' + esc(l.empresa) + '</div>' : '') + '</td><td class="mini">' + esc(l.telefone) + '<br>' + esc(l.email) + '</td>' +
          '<td>' + C.etqStatus(l) + '</td><td>' + (fz ? '<span class="estado"><i style="background:' + esc(fz.cor) + '"></i>' + esc(fz.nome) + '</span>' : '') + '</td><td>' + C.etqPag(l) + '</td>' +
          (C.coord() ? '<td>' + esc(l.responsavel_nome || '—') + '</td>' : '') + '<td class="mini">' + C.ha(C.paradoDesde(l)) + '</td><td class="mini">' + (l.proxima_acao_em ? C.dataBr(l.proxima_acao_em, true) : '') + '</td></tr>';
      }).join('') + '</tbody></table>' + (ls.length > 500 ? '<div class="mini" style="padding:10px">Mostrando 500 de ' + ls.length + '. Use os filtros.</div>' : '') + (ls.length ? '' : '<div class="vazio" style="border:0">Nenhum lead com esses filtros.</div>') + '</div>';
    if (C.coord()) html += '<div class="barra-sel oculto" id="l-barra"><b id="l-n">0</b><select id="l-acao"><option value="">Escolha…</option><optgroup label="Passar para">' +
      d.equipe.map(function (e) { return '<option value="u:' + esc(e.id) + '">' + esc(e.nome) + '</option>'; }).join('') + '<option value="u:">Ninguém (liberar)</option></optgroup><optgroup label="Mover para a fase">' +
      d.fases.map(function (x) { return '<option value="f:' + esc(x.id) + '">' + esc(x.nome) + '</option>'; }).join('') + '</optgroup></select><button class="btn btn-ouro btn-p" id="l-aplicar">Aplicar</button></div>';
    el.innerHTML = html;
    ligarDono(); ligarLeads(el);
    const liga = function (id, k) { const e = C.$('#' + id); if (!e) return; e.onchange = function () { S.filtros[k] = e.type === 'checkbox' ? e.checked : e.value; telaLeads(el); }; };
    liga('lf-status', 'status'); liga('lf-fase', 'fase'); liga('lf-pag', 'pag'); liga('lf-marco', 'marco'); liga('lf-origem', 'origem'); liga('lf-ord', 'ord'); liga('lf-testes', 'testes');
    const q = C.$('#lf-q'); q.oninput = function () { clearTimeout(q.t); q.t = setTimeout(function () { S.filtros.q = q.value; telaLeads(el); const b = C.$('#lf-q'); b.focus(); b.setSelectionRange(b.value.length, b.value.length); }, 300); };
    C.$('#l-novo').onclick = novoLead;
    if (C.coord()) {
      C.$('#l-csv').onclick = function () { baixarCsv(ls); };
      const atualizaBarra = function () { const n = C.$$('.l-sel:checked', el).length; C.$('#l-barra').classList.toggle('oculto', !n); C.$('#l-n').textContent = n + ' selecionados'; };
      C.$$('.l-sel', el).forEach(function (c) { c.onchange = atualizaBarra; });
      C.$('#l-todos').onchange = function (ev) { C.$$('.l-sel', el).forEach(function (c) { c.checked = ev.target.checked; }); atualizaBarra(); };
      C.$('#l-aplicar').onclick = function (ev) {
        const ids = C.$$('.l-sel:checked', el).map(function (c) { return c.value; }); const a = C.$('#l-acao').value;
        if (!a) return C.toast('Escolha o que fazer.', true);
        const p = a[0] === 'u' ? C.api('c.lead.atribuir', { ids: ids, usuario_id: a.slice(2) }) : C.api('c.lead.faseLote', { ids: ids, fase_id: a.slice(2) });
        C.ocupado(ev.target, p).then(function () { C.toast('Feito.'); C.recarregar(); });
      };
    }
  }

  function novoLead() {
    const f = C.modal('<h2>Novo lead</h2><p class="sub">Para quem chegou por fora (indicação, WhatsApp, evento). Se o e-mail ou o telefone já existir, o 4Closer só completa os dados.</p><div class="campos">' +
      '<label class="campo cheio">Nome<input id="nl-nome"></label><label class="campo">WhatsApp com DDD<input id="nl-tel"></label><label class="campo">E-mail<input id="nl-email" type="email"></label>' +
      '<label class="campo">Empresa<input id="nl-emp"></label><label class="campo">Cidade<input id="nl-cid"></label></div>' +
      '<div class="rodape-modal"><span></span><div><button class="btn btn-sec" id="nl-c">Cancelar</button><button class="btn btn-pri" id="nl-s">Salvar</button></div></div>');
    f.querySelector('#nl-c').onclick = C.fecharModal;
    f.querySelector('#nl-s').onclick = function (ev) {
      C.ocupado(ev.target, C.api('c.lead.criar', { lead: { nome: C.$('#nl-nome').value, telefone: C.$('#nl-tel').value, email: C.$('#nl-email').value, empresa: C.$('#nl-emp').value, cidade: C.$('#nl-cid').value } }))
        .then(function (r) { C.fecharModal(); C.trocarLead(r.lead); C.toast(r.criado ? 'Lead criado.' : 'Esse contato já existia: dados completados.'); C.desenharCampanha(); C.abrirLead(r.lead.id); });
    };
  }

  function baixarCsv(ls) {
    const cols = ['nome', 'email', 'telefone', 'empresa', 'cidade', 'estado', 'status', 'fase', 'pagamento', 'produtos_comprados', 'valor_total', 'responsavel_nome', 'origem', 'utm_source', 'utm_campaign', 'sck', 'criado_em', 'primeiro_contato_em', 'ultima_acao', 'motivo_perda'];
    const marcos = S.dados.campanha.marcos || [];
    const linhas = [cols.concat(marcos.map(function (m) { return m.nome; })).join(';')].concat(ls.map(function (l) {
      const m = C.marcosDe(l);
      return cols.map(function (k) { return k === 'fase' ? (C.fase(l.fase_id) || {}).nome || '' : l[k] || ''; }).concat(marcos.map(function (x) { return m[x.id] ? 'sim' : ''; }))
        .map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(';');
    }));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + linhas.join('\n')], { type: 'text/csv' }));
    a.download = 'leads-' + S.dados.campanha.id + '.csv'; a.click();
  }

  /* ---------------------------------------------------------------- VENDAS */
  function soma(vs) { return vs.reduce(function (s, v) { return s + C.num(v.valor_total); }, 0); }
  function rankingVendas(vendas) {
    const por = {};
    S.dados.equipe.forEach(function (e) { if (e.papel !== 'coordenadora' || e.recebe_leads === 'SIM') por[e.id] = { id: e.id, nome: e.nome, n: 0, valor: 0, rec: 0 }; });
    vendas.forEach(function (v) {
      if (!v.usuario_id) return;
      const r = por[v.usuario_id] = por[v.usuario_id] || { id: v.usuario_id, nome: v.usuario_nome, n: 0, valor: 0, rec: 0 };
      r.n++; r.valor += C.num(v.valor_total); if (v.recuperada === 'sim') r.rec++;
    });
    return Object.keys(por).map(function (k) { return por[k]; }).sort(function (a, b) { return b.valor - a.valor || b.n - a.n; });
  }
  C.rankingVendas = rankingVendas;
  function telaVendas(el) {
    const d = S.dados;
    const vendas = d.vendas.filter(function (v) { return v.status === 'ativa'; });
    const fat = soma(vendas), liq = vendas.reduce(function (s, v) { return s + C.num(v.liquido); }, 0);
    const rec = vendas.filter(function (v) { return v.recuperada === 'sim'; });
    const ranking = rankingVendas(vendas), max = Math.max.apply(null, ranking.map(function (r) { return r.valor; }).concat([1]));
    const porChave = function (k) { const o = {}; vendas.forEach(function (v) { const x = v[k] || '—'; o[x] = o[x] || { n: 0, v: 0 }; o[x].n++; o[x].v += C.num(v.valor_total); }); return Object.keys(o).map(function (x) { return [x, o[x]]; }).sort(function (a, b) { return b[1].v - a[1].v; }); };
    let html = C.cabecalho('Vendas e ranking', 'Vendas aprovadas na Hotmart (e as registradas à mão). Reembolsos e testes ficam fora.');
    html += '<div class="kpis"><div class="kpi ouro"><span>Faturamento</span><b>' + C.brl(fat) + '</b><small>' + vendas.length + ' vendas</small></div>' +
      '<div class="kpi"><span>Líquido Hotmart</span><b>' + C.brl(liq) + '</b><small>quando a Hotmart informa</small></div>' +
      '<div class="kpi"><span>Ticket médio</span><b>' + C.brl(vendas.length ? fat / vendas.length : 0) + '</b></div>' +
      '<div class="kpi"><span>Recuperadas pelo comercial</span><b>' + rec.length + '</b><small>' + C.brl(soma(rec)) + '</small></div>' +
      '<div class="kpi"><span>Pelo link do comercial</span><b>' + vendas.filter(function (v) { return v.canal === 'Comercial'; }).length + '</b></div></div>';
    html += '<div class="grade" style="grid-template-columns:minmax(300px,1.3fr) minmax(260px,1fr)"><div><div class="secao-titulo" style="margin-top:0">Ranking da equipe</div><div class="rank">' +
      (ranking.length ? ranking.map(function (r, i) {
        return '<div class="r' + (r.id === d.me.id ? ' eu' : '') + '"><span class="pos">' + (i + 1) + 'º</span><div><b>' + esc(r.nome) + '</b><div class="mini">' + r.n + ' vendas' + (r.rec ? ' · ' + r.rec + ' recuperadas' : '') + '</div><div class="barra"><i style="width:' + Math.round(r.valor / max * 100) + '%"></i></div></div><b>' + C.brl(r.valor) + '</b></div>';
      }).join('') : '<div class="vazio">Ninguém vendeu ainda.</div>') + '</div>' + (function () { const sem = vendas.filter(function (v) { return !v.usuario_id; }); return sem.length ? '<p class="mini" style="margin-top:8px">' + sem.length + ' vendas (' + C.brl(soma(sem)) + ') entraram sozinhas, sem atendente: não contam no ranking.</p>' : ''; })() + '</div>' +
      '<div><div class="secao-titulo" style="margin-top:0">Por produto</div><div class="tabela-caixa"><table class="tabela"><tbody>' + porChave('produto_nome').map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td class="num">' + x[1].n + '</td><td class="num"><b>' + C.brl(x[1].v) + '</b></td></tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="secao-titulo">Por canal (sck)</div><div class="tabela-caixa"><table class="tabela"><tbody>' + porChave('canal').map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td class="num">' + x[1].n + '</td><td class="num"><b>' + C.brl(x[1].v) + '</b></td></tr>'; }).join('') + '</tbody></table></div></div></div>';
    const todas = d.vendas.slice().sort(function (a, b) { return String(b.aprovada_em || b.data).localeCompare(String(a.aprovada_em || a.data)); });
    html += '<div class="secao-titulo">Todas as vendas</div><div class="tabela-caixa"><table class="tabela"><thead><tr><th>Quando</th><th>Cliente</th><th>Produto</th><th class="num">Valor</th><th>Quem</th><th>Canal</th><th>Situação</th>' + (C.coord() ? '<th></th>' : '') + '</tr></thead><tbody>' +
      todas.slice(0, 400).map(function (v) {
        const st = v.status === 'ativa' ? '<span class="etq verde">Ativa</span>' : '<span class="etq ' + (v.status === 'teste' ? 'cinza' : 'vermelho') + '">' + esc(v.status) + '</span>';
        return '<tr class="clica" data-lead="' + esc(v.lead_id) + '"><td class="mini">' + C.dataBr(v.aprovada_em || v.data, true) + '</td><td><b>' + esc(v.lead_nome) + '</b></td><td>' + esc(v.produto_nome) + (v.recorrente === 'sim' ? ' <span class="etq cinza">' + esc(v.parcelas_pagas || 1) + '/' + esc(v.parcelas) + '</span>' : '') + '</td>' +
          '<td class="num">' + C.brl(v.valor_total, true) + '</td><td>' + esc(v.usuario_nome || '—') + (v.recuperada === 'sim' ? ' <span class="etq ouro">recuperada</span>' : '') + '</td><td class="mini">' + esc(v.canal || '') + '</td><td>' + st + '</td>' +
          (C.coord() ? '<td><select class="v-st" data-v="' + esc(v.id) + '"><option value="">mudar…</option><option value="ativa">Ativa</option><option value="teste">É teste</option><option value="reembolsada">Reembolsada</option><option value="reclamada">Reclamada</option><option value="cancelada">Cancelada</option></select></td>' : '') + '</tr>';
      }).join('') + '</tbody></table>' + (todas.length ? '' : '<div class="vazio" style="border:0">Nenhuma venda ainda.</div>') + '</div>';
    el.innerHTML = html;
    ligarLeads(el);
    C.$$('.v-st', el).forEach(function (s) {
      s.onclick = function (ev) { ev.stopPropagation(); };
      s.onchange = function () { if (!s.value) return; C.api('c.venda.status', { id: s.dataset.v, status: s.value }).then(function () { C.toast('Venda atualizada.'); C.recarregar(); }, function (e) { C.toast(e.message, true); }); };
    });
  }

  /* ---------------------------------------------------------------- EQUIPE E NÚMEROS (coordenação) */
  function telaEquipe(el) {
    const d = S.dados;
    const leads = d.leads.filter(function (l) { return l.teste !== 'sim'; });
    const vendas = d.vendas.filter(function (v) { return v.status === 'ativa'; });
    const agora = C.agoraTxt();
    const linha = function (id, nome) {
      const ls = leads.filter(function (l) { return id === '' ? !l.responsavel_id : l.responsavel_id === id; });
      const contatos = ls.filter(function (l) { return l.primeiro_contato_em; });
      const tempos = contatos.map(function (l) { const a = C.data(l.atribuido_em || l.criado_em), b = C.data(l.primeiro_contato_em); return a && b ? Math.max(0, (b - a) / 3600000) : null; }).filter(function (x) { return x !== null; });
      const vs = vendas.filter(function (v) { return id === '' ? !v.usuario_id : v.usuario_id === id; });
      return { nome: nome, id: id, total: ls.length, abertos: ls.filter(C.aberto).length, sem: ls.filter(function (l) { return l.status === 'novo'; }).length,
        rec: ls.filter(C.emRecuperacao).length, t1: tempos.length ? tempos.reduce(function (a, b) { return a + b; }, 0) / tempos.length : null,
        atras: ls.filter(function (l) { return C.aberto(l) && l.proxima_acao_em && l.proxima_acao_em < agora; }).length,
        parados: ls.filter(function (l) { return l.status === 'tratativa' && C.horasDesde(C.paradoDesde(l)) > 72; }).length,
        ganhos: ls.filter(function (l) { return l.status === 'ganho'; }).length, vendas: vs.length, valor: soma(vs), recup: vs.filter(function (v) { return v.recuperada === 'sim'; }).length };
    };
    const linhas = d.equipe.map(function (e) { return linha(e.id, e.nome + (e.papel === 'coordenadora' ? ' (coord.)' : '') + (e.recebe_leads === 'SIM' ? '' : ' · não recebe')); }).concat([linha('', 'Sem dona')]);
    const t1 = function (h) { return h === null ? '—' : h < 1 ? Math.round(h * 60) + ' min' : (Math.round(h * 10) / 10).toString().replace('.', ',') + ' h'; };
    const fases = d.fases.map(function (f) { return [f, leads.filter(function (l) { return l.fase_id === f.id && C.aberto(l); }).length]; });
    const pag = {}; leads.forEach(function (l) { if (l.pagamento) pag[l.pagamento] = (pag[l.pagamento] || 0) + 1; });
    const livres = leads.filter(function (l) { return !l.responsavel_id && C.aberto(l); }).length;
    let html = C.cabecalho('Equipe e números', 'Como está cada atendente. Tempo de 1º contato = da chegada do lead até a primeira conversa.',
      '<button class="btn btn-pri" id="eq-dist"' + (livres ? '' : ' disabled') + '>Distribuir ' + livres + ' sem dona</button><button class="btn btn-sec" id="eq-imp">Importar planilha</button><button class="btn btn-sec" id="eq-dup">Duplicados</button>' +
      (d.campanha.planilha_url ? '<a class="btn btn-sec" target="_blank" rel="noopener" href="' + esc(d.campanha.planilha_url) + '">Planilha ↗</a>' : ''));
    html += '<div class="tabela-caixa"><table class="tabela"><thead><tr><th>Pessoa</th><th class="num">Leads</th><th class="num">Abertos</th><th class="num">Sem contato</th><th class="num">1º contato</th><th class="num">Recuperar</th><th class="num">Retornos atrasados</th><th class="num">Parados 3d+</th><th class="num">Ganhos</th><th class="num">Vendas</th><th class="num">Recuperadas</th><th class="num">Faturamento</th></tr></thead><tbody>' +
      linhas.map(function (r) {
        const alerta = function (n) { return n ? '<b style="color:var(--vermelho)">' + n + '</b>' : '0'; };
        return '<tr><td><b>' + esc(r.nome) + '</b></td><td class="num">' + r.total + '</td><td class="num">' + r.abertos + '</td><td class="num">' + alerta(r.sem) + '</td><td class="num">' + t1(r.t1) + '</td><td class="num">' + alerta(r.rec) + '</td><td class="num">' + alerta(r.atras) + '</td><td class="num">' + r.parados + '</td><td class="num">' + r.ganhos + '</td><td class="num">' + r.vendas + '</td><td class="num">' + r.recup + '</td><td class="num"><b>' + C.brl(r.valor) + '</b></td></tr>';
      }).join('') + '</tbody></table></div>';
    html += '<div class="grade" style="margin-top:18px"><div class="card"><h3 style="color:var(--marinho);margin-bottom:10px">Funil (leads em aberto)</h3>' + fases.map(function (x) { return '<div class="entre" style="padding:5px 0"><span class="estado"><i style="background:' + esc(x[0].cor) + '"></i>' + esc(x[0].nome) + '</span><b>' + x[1] + '</b></div>'; }).join('') + '</div>' +
      '<div class="card"><h3 style="color:var(--marinho);margin-bottom:10px">Pagamentos na Hotmart</h3>' + (Object.keys(pag).length ? Object.keys(pag).map(function (k) { return '<div class="entre" style="padding:5px 0">' + C.etqPag({ pagamento: k }) + '<b>' + pag[k] + '</b></div>'; }).join('') : '<p class="mini">Nada ainda.</p>') + '</div>' +
      '<div class="card"><h3 style="color:var(--marinho);margin-bottom:10px">Marcos</h3>' + (d.campanha.marcos || []).map(function (m) { return '<div class="entre" style="padding:5px 0"><span>' + esc(m.nome) + '</span><b>' + leads.filter(function (l) { return C.marcosDe(l)[m.id]; }).length + '</b></div>'; }).join('') + '</div></div>';
    el.innerHTML = html;
    C.$('#eq-dist').onclick = function (ev) {
      C.ocupado(ev.target, C.api('c.distribuir', {})).then(function (r) { C.toast('Distribuídos: ' + Object.keys(r.distribuidos).map(function (k) { return k + ' ' + r.distribuidos[k]; }).join(', ')); C.recarregar(); });
    };
    C.$('#eq-imp').onclick = importar;
    C.$('#eq-dup').onclick = duplicados;
  }

  /* Importar: cola a planilha (com cabeçalho). Serve para inscritos de outra fonte e para marcar presença (relatório do Zoom). */
  function importar() {
    const marcos = S.dados.campanha.marcos || [];
    const f = C.modal('<h2>Importar planilha</h2><p class="sub">Copie as linhas da planilha <b>com o cabeçalho</b> (Ctrl+C) e cole aqui. O 4Closer reconhece as colunas nome, e-mail, telefone/WhatsApp, empresa, cidade e estado. Ninguém é duplicado: quem já existe só tem os dados completados.</p>' +
      '<textarea class="entrada" id="im-txt" style="min-height:160px;font-family:monospace;font-size:12px" placeholder="nome	email	telefone"></textarea><p class="mini" id="im-prev" style="margin:8px 0"></p>' +
      '<div class="campos"><label class="campo">O que fazer<select id="im-modo"><option value="criar">Criar os leads (e completar quem já existe)</option><option value="marcar">Só marcar um marco em quem já está (ex.: presença do Zoom)</option></select></label>' +
      '<label class="campo">Marco (opcional)<select id="im-marco"><option value="">Nenhum</option>' + marcos.map(function (m) { return '<option value="' + esc(m.id) + '">' + esc(m.nome) + '</option>'; }).join('') + '</select></label>' +
      '<label class="check campo cheio"><input type="checkbox" id="im-dist" checked> Distribuir os leads novos para a equipe</label></div>' +
      '<div class="rodape-modal"><span></span><div><button class="btn btn-sec" id="im-c">Cancelar</button><button class="btn btn-pri" id="im-s">Importar</button></div></div>', true);
    let linhas = [];
    const ler = function () {
      const txt = C.$('#im-txt').value.trim(); if (!txt) { linhas = []; C.$('#im-prev').textContent = ''; return; }
      const sep = txt.split('\n')[0].indexOf('\t') >= 0 ? '\t' : (txt.split('\n')[0].indexOf(';') >= 0 ? ';' : ',');
      const rows = txt.split(/\r?\n/).map(function (r) { return r.split(sep).map(function (x) { return x.replace(/^"|"$/g, '').trim(); }); });
      const cab = rows[0].map(function (h) { return C.sem(h).replace(/[^a-z]/g, ''); });
      const idx = function (alvos) { for (let i = 0; i < cab.length; i++) if (alvos.some(function (a) { return cab[i].indexOf(a) >= 0; })) return i; return -1; };
      const m = { nome: idx(['nome', 'name']), email: idx(['email', 'mail']), telefone: idx(['telefone', 'whatsapp', 'celular', 'phone', 'fone']), empresa: idx(['empresa', 'company']), cidade: idx(['cidade', 'city']), estado: idx(['estado', 'uf', 'state']) };
      linhas = rows.slice(1).map(function (r) { const o = {}; Object.keys(m).forEach(function (k) { if (m[k] >= 0) o[k] = r[m[k]] || ''; }); return o; }).filter(function (o) { return o.email || o.telefone; });
      C.$('#im-prev').innerHTML = linhas.length + ' linhas com e-mail ou telefone · colunas achadas: ' + Object.keys(m).filter(function (k) { return m[k] >= 0; }).join(', ') + (m.email < 0 && m.telefone < 0 ? ' <b style="color:var(--vermelho)">— não achei coluna de e-mail nem de telefone</b>' : '');
    };
    f.querySelector('#im-txt').oninput = ler;
    f.querySelector('#im-c').onclick = C.fecharModal;
    f.querySelector('#im-s').onclick = function (ev) {
      if (!linhas.length) return C.toast('Cole as linhas primeiro.', true);
      const modo = C.$('#im-modo').value, marco = C.$('#im-marco').value;
      if (modo === 'marcar' && !marco) return C.toast('Escolha o marco.', true);
      const partes = []; for (let i = 0; i < linhas.length; i += 400) partes.push(linhas.slice(i, i + 400));
      const total = { criados: 0, atualizados: 0, marcados: 0, nao_achados: 0, sem_contato: 0 };
      let p = Promise.resolve();
      partes.forEach(function (parte) { p = p.then(function () { return C.api('c.importar', { linhas: parte, marco: marco, so_marcar: modo === 'marcar', distribuir: C.$('#im-dist').checked }).then(function (r) { Object.keys(total).forEach(function (k) { total[k] += r[k] || 0; }); }); }); });
      C.ocupado(ev.target, p).then(function () {
        C.fecharModal(); C.toast('Criados ' + total.criados + ' · completados ' + total.atualizados + ' · marcados ' + total.marcados + (total.nao_achados ? ' · não achados ' + total.nao_achados : '')); C.recarregar();
      });
    };
  }

  function duplicados() {
    C.modal('<h2>Duplicados</h2><div class="carregando">Procurando…</div>', true);
    C.api('c.duplicados', {}).then(function (r) {
      const f = C.modal('<h2>Duplicados</h2><p class="sub">Mesma pessoa em mais de um lead (mesmo e-mail ou mesmo celular). Ao juntar, fica o lead mais avançado e os outros dados, vendas e marcos passam para ele.</p>' +
        (r.grupos.length ? r.grupos.map(function (g) { return '<div class="card" style="margin-bottom:8px;padding:12px">' + g.map(function (l) { return '<div class="mini"><b>' + esc(l.nome) + '</b> · ' + esc(l.email) + ' · ' + esc(l.telefone) + ' · ' + esc(ROT_STATUS[l.status]) + ' · ' + esc(l.responsavel_nome || 'sem dona') + '</div>'; }).join('') + '</div>'; }).join('') : '<div class="vazio">Nenhum duplicado. 👍</div>') +
        '<div class="rodape-modal"><span></span><div><button class="btn btn-sec" id="du-c">Fechar</button>' + (r.grupos.length ? '<button class="btn btn-pri" id="du-s">Juntar ' + r.grupos.length + ' grupos</button>' : '') + '</div></div>', true);
      f.querySelector('#du-c').onclick = C.fecharModal;
      const s = f.querySelector('#du-s'); if (s) s.onclick = function (ev) { C.ocupado(ev.target, C.api('c.duplicados.juntar', {})).then(function (x) { C.fecharModal(); C.toast(x.juntados + ' leads juntados.'); C.recarregar(); }); };
    }, function (e) { C.fecharModal(); C.toast(e.message, true); });
  }

  /* ---------------------------------------------------------------- TELÃO */
  function telaTelao(el) {
    const c = S.dados.campanha;
    const site = C.CFG.SITE_URL || (location.origin + location.pathname.replace(/[^/]*$/, ''));
    const link = site + 'telao.html?c=' + encodeURIComponent(c.id) + '#k=' + (c.telao_chave || '');
    el.innerHTML = C.cabecalho('Telão de vendas', 'O pregão ao vivo da campanha, para a TV da sala. Atualiza a cada 15 segundos e comemora cada venda.') +
      '<div class="card"><div class="copiar"><input class="entrada" readonly value="' + esc(link) + '"><button class="btn btn-sec" data-copiar="' + esc(link) + '">Copiar</button><a class="btn btn-ouro" target="_blank" rel="noopener" href="' + esc(link) + '">Abrir o telão ↗</a></div>' +
      '<ol class="passo-lista" style="margin-top:16px"><li>Abra o link na TV (ou no computador ligado nela).</li><li>Clique em <b>Ativar som</b> (o navegador exige um clique) e aperte <b>F</b> para tela cheia.</li><li>Metas, título e frase ficam no passo <b>Telão</b> do Configurar. Quem tem o link vê o telão: se ele vazar, gere uma chave nova lá.</li><li>Para ver sem dados reais: acrescente <code>&demo=1</code> ao endereço (V simula venda, M simula meta).</li></ol></div>';
    C.ligarCopiar(el);
  }
})();

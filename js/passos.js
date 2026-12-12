/* 4Closer — Configurar: passo a passo da campanha (tudo dentro do sistema) */
(function () {
  'use strict';
  const C = window.C4, S = C.S, esc = C.esc;
  const PASSOS = [
    ['basico', 'Básico'], ['produtos', 'Produtos e links'], ['equipe', 'Equipe'], ['funil', 'Funil e marcos'],
    ['mensagens', 'Mensagens'], ['conexoes', 'Conexões'], ['telao', 'Telão'], ['ativar', 'Revisar e ativar']
  ];
  const AUTO = [['', 'Nenhuma'], ['inscricao', 'Inscrição pelo formulário'], ['recuperacao', 'Abandono / Pix / recusado'], ['compra', 'Compra aprovada']];

  C.telaPassos = function (el) {
    const c = S.dados.campanha;
    const atual = PASSOS.some(function (p) { return p[0] === S.sub; }) ? S.sub : (c.status === 'rascunho' ? (PASSOS.filter(function (p) { return !(c.passos || {})[p[0]]; })[0] || PASSOS[0])[0] : 'basico');
    S.sub = atual;
    el.innerHTML = C.cabecalho('Configurar a campanha', 'Siga os passos na ordem. Cada um explica para que serve. Dá para voltar e mudar quando quiser.') +
      '<div class="passos"><nav>' + PASSOS.map(function (p, i) {
        return '<button data-p="' + p[0] + '" class="' + (p[0] === atual ? 'ativo ' : '') + ((c.passos || {})[p[0]] ? 'feito' : '') + '"><span class="bola">' + ((c.passos || {})[p[0]] && p[0] !== atual ? '✓' : i + 1) + '</span>' + p[1] + '</button>';
      }).join('') + '</nav><section class="passo" id="passo"></section></div>';
    C.$$('[data-p]', el).forEach(function (b) { b.onclick = function () { C.ir('#/c/' + c.id + '/configurar/' + b.dataset.p); }; });
    ({ basico: basico, produtos: produtos, equipe: equipe, funil: funil, mensagens: mensagens, conexoes: conexoes, telao: telao, ativar: ativar })[atual](C.$('#passo'));
  };

  function proximo(passo) {
    const i = PASSOS.findIndex(function (p) { return p[0] === passo; });
    const prox = PASSOS[i + 1];
    return prox ? '<button class="btn btn-sec" data-prox="' + prox[0] + '">Próximo: ' + prox[1] + ' →</button>' : '';
  }
  function ligarProximo(el) { C.$$('[data-prox]', el).forEach(function (b) { b.onclick = function () { C.ir('#/c/' + S.dados.campanha.id + '/configurar/' + b.dataset.prox); }; }); }
  function salvar(btn, campanha, passo) {
    return C.ocupado(btn, C.api('c.config.salvar', { campanha: campanha, passos_feitos: [passo] })).then(function (r) {
      S.dados.campanha = Object.assign(S.dados.campanha, r.campanha);
      C.toast('Salvo.');
      return r;
    });
  }
  const val = function (id) { const e = C.$('#' + id); return e ? (e.type === 'checkbox' ? e.checked : e.value) : undefined; };
  const dt = function (v) { return String(v || '').slice(0, 16); };

  /* 1. Básico */
  function basico(el) {
    const c = S.dados.campanha;
    el.innerHTML = '<h2>1. Básico</h2><p class="explica">Nome, datas e links. As datas aparecem para a equipe, entram nas mensagens (<b>{data_evento}</b>) e no telão. O link do grupo entra em <b>{link_grupo}</b>.</p>' +
      '<div class="campos"><label class="campo cheio">Nome da campanha<input id="b-nome" value="' + esc(c.nome) + '"></label>' +
      '<label class="campo cheio">Descrição (aparece no card)<input id="b-desc" value="' + esc(c.descricao) + '" placeholder="Ex.: Workshop online R$ 47 com Renan, Thauan e Aleks"></label>' +
      '<label class="campo">Início da captação<input type="date" id="b-ini" value="' + esc(String(c.inicio).slice(0, 10)) + '"><span class="ajuda">A conferência da Hotmart só olha vendas a partir daqui.</span></label>' +
      '<label class="campo">Fim da campanha<input type="date" id="b-fim" value="' + esc(String(c.fim).slice(0, 10)) + '"><span class="ajuda">Depois disso, encerre no último passo.</span></label>' +
      '<label class="campo">Evento começa<input type="datetime-local" id="b-ev1" value="' + esc(dt(c.evento_inicio)) + '"></label>' +
      '<label class="campo">Evento termina<input type="datetime-local" id="b-ev2" value="' + esc(dt(c.evento_fim)) + '"></label>' +
      '<label class="campo">Abertura do carrinho (oferta)<input type="date" id="b-car" value="' + esc(String(c.carrinho_inicio).slice(0, 10)) + '"><span class="ajuda">Opcional. Quando começa a venda do produto principal.</span></label>' +
      '<label class="campo">Onde acontece<input id="b-local" value="' + esc(c.evento_local) + '" placeholder="Zoom, Hotel X…"></label>' +
      '<label class="campo">Link do grupo dos participantes<input id="b-grupo" value="' + esc(c.link_grupo) + '" placeholder="https://4blue.com.br/zap"></label>' +
      '<label class="campo">Página do comercial<input id="b-pag" value="' + esc(c.link_pagina) + '" placeholder="https://cont.4blue.com.br/...-comercial-a/"><span class="ajuda">Entra em {link_pagina}.</span></label>' +
      '<label class="campo">Cor<input type="color" class="cor-in" id="b-cor" value="' + esc(c.cor || '#0069B5') + '"></label><span></span>' +
      '<label class="check campo cheio"><input type="checkbox" id="b-dist"' + (c.distribuicao_auto !== 'NAO' ? ' checked' : '') + '> Distribuir sozinho: cada lead novo vai para quem está com menos leads em aberto</label>' +
      '<label class="check campo cheio"><input type="checkbox" id="b-livres"' + (c.pegar_livres !== 'NAO' ? ' checked' : '') + '> Leads sem dona aparecem para a equipe pegar (quem falar primeiro fica com o lead)</label></div>' +
      '<div class="rodape-modal"><span></span><div><button class="btn btn-pri" id="b-salvar">Salvar</button>' + proximo('basico') + '</div></div>';
    ligarProximo(el);
    C.$('#b-salvar').onclick = function (ev) {
      salvar(ev.target, { nome: val('b-nome'), descricao: val('b-desc'), inicio: val('b-ini'), fim: val('b-fim'), evento_inicio: val('b-ev1'), evento_fim: val('b-ev2'), carrinho_inicio: val('b-car'),
        evento_local: val('b-local'), link_grupo: val('b-grupo').trim(), link_pagina: val('b-pag').trim(), cor: val('b-cor'), distribuicao_auto: val('b-dist') ? 'SIM' : 'NAO', pegar_livres: val('b-livres') ? 'SIM' : 'NAO' }, 'basico')
        .then(function () { C.telaPassos(C.$('#tela')); });
    };
  }

  /* 2. Produtos e links */
  function produtos(el) {
    const c = S.dados.campanha;
    let lista = JSON.parse(JSON.stringify(c.produtos || []));
    const ROT = { entrada: 'Ingresso / entrada', oferta: 'Oferta principal (venda = ganho)', orderbump: 'Order bump', upsell: 'Upsell' };
    const desenhar = function () {
      C.$('#pr-lista').innerHTML = lista.length ? lista.map(function (p, i) {
        return '<div class="produto" data-i="' + i + '"><div class="campos" style="grid-template-columns:140px 1fr 220px">' +
          '<label class="campo">ID do produto<input data-k="id" value="' + esc(p.id) + '" placeholder="6828387"></label>' +
          '<label class="campo">Nome curto<input data-k="nome" value="' + esc(p.nome) + '"></label>' +
          '<label class="campo">Papel<select data-k="papel">' + Object.keys(ROT).map(function (k) { return '<option value="' + k + '"' + (p.papel === k ? ' selected' : '') + '>' + ROT[k] + '</option>'; }).join('') + '</select></label>' +
          '<label class="campo cheio">Link do checkout (opcional)<input data-k="checkout" value="' + esc(p.checkout || '') + '" placeholder="https://pay.hotmart.com/...?off=..."></label></div>' +
          '<div class="ofertas" style="margin-top:10px"><div class="mini" style="margin-bottom:6px">Ofertas (código <code>off=</code> do link, nome e preço cheio). O preço serve para entender parcelamento.</div>' +
          (p.ofertas || []).map(function (o, j) { return '<div class="of" data-j="' + j + '"><input class="entrada" data-o="codigo" value="' + esc(o.codigo) + '" placeholder="código"><input class="entrada" data-o="nome" value="' + esc(o.nome) + '" placeholder="nome"><input class="entrada" data-o="preco" value="' + esc(o.preco || '') + '" placeholder="R$"><button class="btn-txt" data-tira-of="' + j + '">✕</button></div>'; }).join('') +
          '<button class="btn-txt" data-add-of>+ oferta</button></div>' +
          '<div class="linha" style="margin-top:8px"><label class="check"><input type="checkbox" data-k="telao"' + (p.telao !== false ? ' checked' : '') + '> Conta no telão</label><span style="flex:1"></span><button class="btn-txt" data-tira style="color:var(--vermelho)">Remover produto</button></div></div>';
      }).join('') : '<div class="vazio">Nenhum produto ainda.</div>';
      C.$$('.produto').forEach(function (box) {
        const i = Number(box.dataset.i);
        C.$$('[data-k]', box).forEach(function (inp) { inp.onchange = function () { lista[i][inp.dataset.k] = inp.type === 'checkbox' ? inp.checked : inp.value; }; });
        C.$$('.of', box).forEach(function (of) { C.$$('[data-o]', of).forEach(function (inp) { inp.onchange = function () { lista[i].ofertas[Number(of.dataset.j)][inp.dataset.o] = inp.value; }; }); });
        box.querySelector('[data-add-of]').onclick = function () { (lista[i].ofertas = lista[i].ofertas || []).push({ codigo: '', nome: '', preco: '' }); desenhar(); };
        C.$$('[data-tira-of]', box).forEach(function (b) { b.onclick = function () { lista[i].ofertas.splice(Number(b.dataset.tiraOf), 1); desenhar(); }; });
        box.querySelector('[data-tira]').onclick = function () { lista.splice(i, 1); desenhar(); };
      });
    };
    el.innerHTML = '<h2>2. Produtos e links</h2><p class="explica">Os produtos da Hotmart desta campanha. É por eles que o 4Closer sabe que uma compra, um abandono ou um Pix é desta campanha. ' +
      '<b>Onde achar:</b> Hotmart › Produtos › o produto › o número "ID" embaixo do nome; as ofertas ficam em Precificação e ofertas (coluna Código). ' +
      'Compra de <b>ingresso</b> leva o lead para Boas-vindas; compra da <b>oferta principal</b> marca o lead como ganho.</p>' +
      (c.tipo === 'gratuito' ? '<div class="aviso azul" style="margin-bottom:12px">Campanha gratuita: cadastre aqui só o produto da oferta (se tiver venda na Hotmart). Os inscritos chegam pelo formulário (passo Conexões).</div>' : '') +
      '<div id="pr-lista"></div><button class="btn btn-sec" id="pr-add">+ Adicionar produto</button>' +
      '<div class="secao-titulo">Link de compra do comercial</div><p class="explica" style="margin-top:0">Cada atendente recebe o <b>mesmo link com o código dela no sck</b> (ex.: <code>' + esc((c.sck_prefixo || 'wpe_20270201') + '_comercial_ana') + '</code>). Venda por esse link conta para ela no ranking, mesmo que o lead seja de outra pessoa.</p>' +
      '<div class="campos"><label class="campo cheio">Link do checkout que o comercial manda<input id="pr-check" value="' + esc(c.checkout_padrao) + '" placeholder="https://pay.hotmart.com/...?off=...&split=12"><span class="ajuda">Se o link já tiver sck, o 4Closer troca pelo da atendente.</span></label>' +
      '<label class="campo">Começo do sck<input id="pr-sck" value="' + esc(c.sck_prefixo) + '" placeholder="wpe_20270201"><span class="ajuda">O mesmo padrão das páginas da campanha.</span></label>' +
      '<label class="campo">Filtro de sck (avançado)<input id="pr-filtro" value="' + esc(c.sck_filtro) + '" placeholder="vazio = não usar"><span class="ajuda">Só use se o mesmo produto estiver em duas campanhas ativas ao mesmo tempo.</span></label></div>' +
      '<div class="rodape-modal"><span></span><div><button class="btn btn-pri" id="pr-salvar">Salvar</button>' + proximo('produtos') + '</div></div>';
    ligarProximo(el); desenhar();
    C.$('#pr-add').onclick = function () { lista.push({ id: '', nome: '', papel: c.tipo === 'gratuito' ? 'oferta' : (lista.length ? 'oferta' : 'entrada'), telao: true, ofertas: [] }); desenhar(); };
    C.$('#pr-salvar').onclick = function (ev) {
      C.$$('.produto input, .produto select').forEach(function (i) { i.dispatchEvent(new Event('change')); });
      if (lista.some(function (p) { return !String(p.id).replace(/\D/g, ''); })) return C.toast('Todo produto precisa do ID (só números).', true);
      salvar(ev.target, { produtos: lista, checkout_padrao: val('pr-check').trim(), sck_prefixo: val('pr-sck').trim(), sck_filtro: val('pr-filtro').trim() }, 'produtos').then(function () { C.telaPassos(C.$('#tela')); });
    };
  }

  /* 3. Equipe */
  function equipe(el) {
    let lista = S.dados.equipe.map(function (e) { return { email: e.email, nome: e.nome, papel: e.papel, recebe_leads: e.recebe_leads, codigo: e.codigo }; });
    const desenhar = function () {
      C.$('#eq-lista').innerHTML = '<div class="eq mini" style="font-weight:700"><span>E-mail @4blue</span><span>Nome</span><span>Papel</span><span>Recebe leads</span><span>Código</span><span></span></div>' +
        lista.map(function (p, i) {
          return '<div class="eq" data-i="' + i + '"><input class="entrada" data-k="email" value="' + esc(p.email) + '" placeholder="nome@4blue.com.br"><input class="entrada" data-k="nome" value="' + esc(p.nome) + '">' +
            '<select class="entrada" data-k="papel"><option value="atendente">Atendente</option><option value="coordenadora"' + (p.papel === 'coordenadora' ? ' selected' : '') + '>Coordenação</option></select>' +
            '<select class="entrada" data-k="recebe_leads"><option value="SIM">Sim</option><option value="NAO"' + (p.recebe_leads === 'NAO' ? ' selected' : '') + '>Não</option></select>' +
            '<input class="entrada" data-k="codigo" value="' + esc(p.codigo || '') + '" placeholder="auto"><button class="btn-txt" data-tira="' + i + '" style="color:var(--vermelho)">✕</button></div>';
        }).join('') + (lista.length ? '' : '<div class="vazio">Ninguém ainda.</div>');
      C.$$('.eq[data-i]').forEach(function (row) { const i = Number(row.dataset.i); C.$$('[data-k]', row).forEach(function (inp) { inp.onchange = function () { lista[i][inp.dataset.k] = inp.value; }; }); });
      C.$$('[data-tira]').forEach(function (b) { b.onclick = function () { lista.splice(Number(b.dataset.tira), 1); desenhar(); }; });
    };
    el.innerHTML = '<h2>3. Equipe</h2><p class="explica">Quem trabalha nesta campanha. <b>Só essas pessoas</b> (e os administradores) veem a campanha. ' +
      '<b>Atendente</b> vê os leads dela; <b>Coordenação</b> vê todos, distribui, configura e vê os números. ' +
      '"Recebe leads" = entra na distribuição automática. O <b>código</b> vai no sck do link de compra dela (ex.: <code>_comercial_ana</code>). Quem você tirar da lista perde o acesso; os leads dela ficam com ela até a coordenação passar para outra pessoa.</p>' +
      '<div class="equipe-edit" id="eq-lista"></div><div class="linha"><button class="btn btn-sec" id="eq-add">+ Adicionar pessoa</button><button class="btn-txt" id="eq-colar">Colar vários e-mails</button></div>' +
      '<div class="rodape-modal"><span></span><div><button class="btn btn-pri" id="eq-salvar">Salvar equipe</button>' + proximo('equipe') + '</div></div>';
    ligarProximo(el); desenhar();
    C.$('#eq-add').onclick = function () { lista.push({ email: '', nome: '', papel: 'atendente', recebe_leads: 'SIM' }); desenhar(); };
    C.$('#eq-colar').onclick = function () {
      const t = prompt('Cole os e-mails (um por linha ou separados por vírgula):'); if (!t) return;
      t.split(/[\s,;]+/).filter(function (x) { return /@/.test(x); }).forEach(function (e) { if (!lista.some(function (p) { return p.email === e.toLowerCase(); })) lista.push({ email: e.toLowerCase(), nome: '', papel: 'atendente', recebe_leads: 'SIM' }); });
      desenhar();
    };
    C.$('#eq-salvar').onclick = function (ev) {
      C.$$('.eq [data-k]').forEach(function (i) { i.dispatchEvent(new Event('change')); });
      const limpa = lista.filter(function (p) { return p.email.trim(); });
      C.ocupado(ev.target, C.api('c.equipe.salvar', { equipe: limpa })).then(function (r) {
        S.dados.equipe = r.equipe; S.dados.campanha.passos = Object.assign(S.dados.campanha.passos || {}, { equipe: true }); C.toast('Equipe salva.'); C.telaPassos(C.$('#tela'));
      });
    };
  }

  /* 4. Funil e marcos */
  function funil(el) {
    const d = S.dados;
    let marcos = JSON.parse(JSON.stringify(d.campanha.marcos || []));
    el.innerHTML = '<h2>4. Funil e marcos</h2><p class="explica"><b>Fases</b> são as colunas do funil. A atendente arrasta o lead de uma para outra. A <b>entrada automática</b> faz o 4Closer levar o lead sozinho para a fase quando o evento acontece (sempre para a frente, nunca para trás). O <b>checklist</b> aparece no lead para lembrar o que fazer.</p>' +
      '<div class="lista-edit">' + d.fases.map(function (f) {
        return '<div class="le" data-f="' + esc(f.id) + '"><input type="number" class="entrada" data-k="ordem" value="' + esc(f.ordem) + '" title="ordem"><input class="entrada" data-k="nome" value="' + esc(f.nome) + '">' +
          '<input type="color" class="cor-in" data-k="cor" value="' + esc(f.cor || '#0069B5') + '"><div><select class="entrada" data-k="auto">' + AUTO.map(function (a) { return '<option value="' + a[0] + '"' + (f.auto === a[0] ? ' selected' : '') + '>Entrada automática: ' + a[1] + '</option>'; }).join('') + '</select>' +
          '<textarea class="entrada" data-k="checklist" placeholder="Checklist (uma linha por item)" style="margin-top:6px">' + esc(f.checklist) + '</textarea><div class="linha fim" style="margin-top:6px"><button class="btn btn-sec btn-p" data-salva-fase>Salvar fase</button></div></div>' +
          '<button class="btn-txt" data-exclui-fase style="color:var(--vermelho)" title="Excluir fase">✕</button></div>';
      }).join('') + '</div><button class="btn btn-sec" id="fu-add">+ Nova fase</button>' +
      '<div class="secao-titulo">Marcos da jornada</div><p class="explica" style="margin-top:0">Coisas que a pessoa fez, independente da fase: entrou no grupo, confirmou presença, participou do dia 1… A atendente marca com um clique, e a coordenação pode marcar em lote importando a lista de presença do Zoom (Equipe › Importar).</p>' +
      '<div id="mc-lista"></div><button class="btn btn-sec" id="mc-add">+ Marco</button>' +
      '<div class="rodape-modal"><span></span><div><button class="btn btn-pri" id="mc-salvar">Salvar marcos</button>' + proximo('funil') + '</div></div>';
    ligarProximo(el);
    const desenharMarcos = function () {
      C.$('#mc-lista').innerHTML = marcos.map(function (m, i) { return '<div class="linha" style="margin-bottom:6px" data-m="' + i + '"><input class="entrada" style="max-width:340px" value="' + esc(m.nome) + '" placeholder="Ex.: Participou do dia 1"><button class="btn-txt" data-tira-m="' + i + '" style="color:var(--vermelho)">✕</button></div>'; }).join('');
      C.$$('[data-m] input').forEach(function (inp) { inp.onchange = function () { marcos[Number(inp.parentNode.dataset.m)].nome = inp.value; }; });
      C.$$('[data-tira-m]').forEach(function (b) { b.onclick = function () { marcos.splice(Number(b.dataset.tiraM), 1); desenharMarcos(); }; });
    };
    desenharMarcos();
    C.$('#mc-add').onclick = function () { marcos.push({ id: '', nome: '' }); desenharMarcos(); };
    C.$('#mc-salvar').onclick = function (ev) {
      C.$$('[data-m] input').forEach(function (i) { i.dispatchEvent(new Event('change')); });
      salvar(ev.target, { marcos: marcos.filter(function (m) { return m.nome.trim(); }) }, 'funil').then(function () { C.telaPassos(C.$('#tela')); });
    };
    const salvarFase = function (row, btn) {
      const o = { id: row.dataset.f || '' }; C.$$('[data-k]', row).forEach(function (i) { o[i.dataset.k] = i.value; });
      C.ocupado(btn, C.api('c.fase.salvar', { fase: o })).then(function (r) { d.fases = r.fases; C.api('c.config.salvar', { campanha: {}, passos_feitos: ['funil'] }).then(function (x) { d.campanha = Object.assign(d.campanha, x.campanha); }); C.toast('Fase salva.'); C.telaPassos(C.$('#tela')); });
    };
    C.$$('[data-salva-fase]', el).forEach(function (b) { b.onclick = function () { salvarFase(b.closest('.le'), b); }; });
    C.$$('[data-exclui-fase]', el).forEach(function (b) {
      b.onclick = function () {
        const row = b.closest('.le');
        C.confirmar('Excluir a fase? Os leads dela vão para outra fase.', 'Excluir', true).then(function (ok) {
          if (ok) C.api('c.fase.excluir', { id: row.dataset.f }).then(function (r) { d.fases = r.fases; C.toast(r.movidos + ' leads foram para ' + r.para + '.'); C.telaPassos(C.$('#tela')); }, function (e) { C.toast(e.message, true); });
        });
      };
    });
    C.$('#fu-add').onclick = function () {
      const nova = document.createElement('div'); nova.className = 'le'; nova.dataset.f = '';
      nova.innerHTML = '<input type="number" class="entrada" data-k="ordem" value="' + (d.fases.length + 1) + '"><input class="entrada" data-k="nome" placeholder="Nome da fase"><input type="color" class="cor-in" data-k="cor" value="#131172"><div><select class="entrada" data-k="auto">' + AUTO.map(function (a) { return '<option value="' + a[0] + '">Entrada automática: ' + a[1] + '</option>'; }).join('') + '</select><textarea class="entrada" data-k="checklist" placeholder="Checklist" style="margin-top:6px"></textarea><div class="linha fim" style="margin-top:6px"><button class="btn btn-pri btn-p">Criar fase</button></div></div><span></span>';
      C.$('.lista-edit', el).appendChild(nova);
      nova.querySelector('button').onclick = function (ev) { salvarFase(nova, ev.target); };
      nova.querySelector('[data-k=nome]').focus();
    };
  }

  /* 5. Mensagens */
  function mensagens(el) {
    const d = S.dados;
    el.innerHTML = '<h2>5. Mensagens prontas</h2><p class="explica">Os textos que a atendente manda pelo WhatsApp com um clique. As mensagens ligadas a uma fase aparecem primeiro quando o lead está nela. ' +
      'Variáveis: <b>{primeiro_nome}</b>, <b>{nome}</b>, <b>{atendente}</b>, <b>{campanha}</b>, <b>{link_compra}</b> (o link da atendente, com o sck dela), <b>{link_grupo}</b>, <b>{link_pagina}</b>, <b>{data_evento}</b>, <b>{local}</b>. Do diagnóstico: <b>{faturamento}</b>, <b>{lucro}</b>, <b>{meta}</b>, <b>{ineficiencia}</b> (por mês), <b>{oportunidade}</b> (por mês), <b>{perfil}</b>, <b>{tema}</b>, <b>{problema}</b>, <b>{cargo}</b>, <b>{faixa}</b>, <b>{maturidade}</b>.</p>' +
      '<div id="ms-lista">' + d.mensagens.map(caixa).join('') + '</div><button class="btn btn-sec" id="ms-add">+ Nova mensagem</button>' +
      '<div class="rodape-modal"><span></span><div>' + proximo('mensagens') + '</div></div>';
    ligarProximo(el);
    function caixa(m) {
      return '<div class="produto" data-m="' + esc(m.id || '') + '"><div class="campos" style="grid-template-columns:1fr 1fr 90px"><label class="campo">Título<input data-k="titulo" value="' + esc(m.titulo || '') + '"></label>' +
        '<label class="campo">Fase<select data-k="fase_id"><option value="">Qualquer fase</option>' + d.fases.map(function (f) { return '<option value="' + esc(f.id) + '"' + (f.id === m.fase_id ? ' selected' : '') + '>' + esc(f.nome) + '</option>'; }).join('') + '</select></label>' +
        '<label class="campo">Ordem<input type="number" data-k="ordem" value="' + esc(m.ordem || 99) + '"></label>' +
        '<label class="campo cheio">Texto<textarea data-k="texto" style="min-height:90px">' + esc(m.texto || '') + '</textarea></label></div>' +
        '<div class="linha" style="margin-top:8px"><span class="mini" data-prev></span><span style="flex:1"></span>' + (m.id ? '<button class="btn-txt" data-exclui style="color:var(--vermelho)">Excluir</button>' : '') + '<button class="btn btn-pri btn-p" data-salva>Salvar</button></div></div>';
    }
    const ligar = function () {
      C.$$('#ms-lista .produto').forEach(function (box) {
        box.querySelector('[data-salva]').onclick = function (ev) {
          const o = { id: box.dataset.m }; C.$$('[data-k]', box).forEach(function (i) { o[i.dataset.k] = i.value; });
          C.ocupado(ev.target, C.api('c.mensagem.salvar', { mensagem: o })).then(function (r) { d.mensagens = r.mensagens; C.api('c.config.salvar', { campanha: {}, passos_feitos: ['mensagens'] }).then(function (x) { d.campanha = Object.assign(d.campanha, x.campanha); }); C.toast('Mensagem salva.'); C.telaPassos(C.$('#tela')); });
        };
        const ex = box.querySelector('[data-exclui]');
        if (ex) ex.onclick = function () { C.api('c.mensagem.excluir', { id: box.dataset.m }).then(function () { d.mensagens = d.mensagens.filter(function (m) { return m.id !== box.dataset.m; }); C.telaPassos(C.$('#tela')); }, function (e) { C.toast(e.message, true); }); };
        const t = box.querySelector('[data-k=texto]'), prev = box.querySelector('[data-prev]');
        const mostra = function () { prev.textContent = 'Exemplo: ' + C.preencher(t.value, { nome: 'Maria Souza', empresa: 'Padaria Sol' }).slice(0, 160); };
        t.oninput = mostra; mostra();
      });
    };
    ligar();
    C.$('#ms-add').onclick = function () { C.$('#ms-lista').insertAdjacentHTML('beforeend', caixa({ ordem: d.mensagens.length + 1 })); ligar(); };
  }

  /* 6. Conexões */
  function conexoes(el) {
    el.innerHTML = '<h2>6. Conexões</h2><div class="carregando">Carregando…</div>';
    C.api('c.conexoes', {}).then(function (x) {
      const c = S.dados.campanha;
      const st = function (u) { return u ? '<span class="estado ok"><i></i>Último: ' + C.dataBr(u.data, true) + ' · ' + esc(u.resultado) + '</span>' : '<span class="estado nao"><i></i>Nada chegou ainda</span>'; };
      const copia = function (v) { return '<div class="copiar" style="margin:6px 0"><input class="entrada" readonly value="' + esc(v) + '"><button class="btn btn-sec" data-copiar="' + esc(v) + '">Copiar</button></div>'; };
      el.innerHTML = '<h2>6. Conexões</h2><p class="explica">Como os leads e as vendas chegam sozinhos. Faça uma vez por campanha. Depois confira aqui embaixo se chegou.</p>' +
        (c.tipo !== 'gratuito' || (c.produtos || []).length ? '<div class="secao-titulo" style="margin-top:0">Hotmart (compras, abandonos, Pix, recusados, reembolsos)</div>' + st(x.ultimo_hotmart) +
          '<ol class="passo-lista"><li>Na Hotmart: <b>Ferramentas › Webhook (API e notificações) › Cadastrar webhook</b>.</li>' +
          '<li>Nome: <b>4Closer · ' + esc(c.nome) + '</b>. URL:' + copia(x.webhook_hotmart) + '</li>' +
          '<li>Produtos: marque <b>' + esc((c.produtos || []).map(function (p) { return p.nome + ' (' + p.id + ')'; }).join(', ') || 'os produtos do passo 2') + '</b>.</li>' +
          '<li>Eventos: <b>Compra aprovada, Compra completa, Abandono de carrinho, Boleto/Pix impresso, Compra atrasada, Compra cancelada, Compra expirada, Pedido de reembolso/Reembolsada, Chargeback, Disputa</b>. Versão 2.0.</li>' +
          '<li>Clique em <b>Enviar teste</b>: em até 1 minuto aparece aqui embaixo como "TESTE" (fica fora das contas). A Hotmart às vezes mostra "302 – em retentativa" para o Apps Script; é normal, o evento chega mesmo assim.</li></ol>' : '') +
        '<div class="secao-titulo">Formulário (inscrição sem compra)</div>' + st(x.ultimo_form) +
        '<p class="mini" style="margin:6px 0 4px"><b>Elementor (formulário da página):</b> no formulário › Ações após o envio › adicione <b>Webhook</b> e cole:</p>' + copia(x.webhook_form) +
        '<p class="mini" style="margin:10px 0 4px"><b>ActiveCampaign (automação):</b> ação <b>Webhook</b> com esta URL (os dados vão no próprio link, porque o Active perde o corpo no redirecionamento do Google):</p>' + copia(x.webhook_active_get) +
        (c.tipo !== 'gratuito' ? '<p class="mini" style="margin:8px 0 4px">Automação de <b>quem já comprou</b> (ex.: tag APROVADO): use esta, que já põe o lead em <b>Boas-vindas</b>. O editor novo do Active não aceita <b>%EMAIL%</b> no link: cole a URL e, em <b>Parâmetros de consulta personalizados</b>, adicione email = %EMAIL%, telefone = %PHONE% e nome = %FIRSTNAME% %LASTNAME%.</p>' + copia(String(x.webhook_active_compra || '').replace(/&email=.*$/, '')) : '') +
        '<div class="secao-titulo">Diagnóstico (respostas dos inscritos)</div>' +
        '<p class="mini" style="margin:6px 0 4px">Cole o link da planilha de respostas (ex.: a da Calculadora Máquina de Lucros). A cada 10 minutos o 4Closer lê as respostas novas e põe faturamento, lucro, meta e custo da ineficiência na ficha de cada pessoa (acha pelo e-mail ou WhatsApp; se não achar, cria o lead).</p>' +
        '<div class="copiar" style="margin:6px 0"><input class="entrada" id="cx-diag" placeholder="https://docs.google.com/spreadsheets/d/..." value="' + esc(c.diagnostico_planilha || '') + '"><button class="btn btn-sec" id="cx-diag-salva">Salvar e buscar</button></div>' +
        (c.diagnostico_planilha ? '<div class="linha"><span class="estado ok"><i></i>Ligado · ' + S.dados.leads.filter(function (l) { return l.diagnostico; }).length + ' fichas com diagnóstico</span><button class="btn-txt" id="cx-diag-agora">Buscar agora</button></div>' : '') +
        '<div class="linha" style="margin-top:12px"><button class="btn btn-sec" id="cx-teste">Criar um lead de teste</button><button class="btn-txt" id="cx-apaga">Apagar os leads de teste</button></div>' +
        (x.pendencias.length ? '<div class="aviso" style="margin-top:16px"><b>Falta:</b><br>' + x.pendencias.map(esc).join('<br>') + '</div>' : '') +
        '<div class="secao-titulo">Origem dos leads</div><div class="linha">' + Object.keys(x.por_origem).map(function (k) { return '<span class="etq cinza">' + esc(k) + ': ' + x.por_origem[k] + '</span>'; }).join('') + (Object.keys(x.por_origem).length ? '' : '<span class="mini">Nenhum lead ainda.</span>') + '</div>' +
        '<div class="secao-titulo">Últimos webhooks desta campanha</div>' + C.tabelaWebhooks(x.fila) +
        '<div class="rodape-modal"><button class="btn btn-sec" id="cx-ok">Marcar este passo como feito</button><div>' + proximo('conexoes') + '</div></div>';
      C.ligarCopiar(el); ligarProximo(el);
      C.$('#cx-teste').onclick = function (ev) { C.ocupado(ev.target, C.api('c.teste.lead', {})).then(function (r) { C.toast('Lead de teste criado' + (r.atendente ? ' e entregue para ' + r.atendente : ' (sem dona: ninguém recebe leads ainda)') + '. Ele só aparece para a coordenação.'); carregarDeNovo(); }); };
      C.$('#cx-apaga').onclick = function (ev) { C.ocupado(ev.target, C.api('c.teste.lead', { apagar: true })).then(function (r) { C.toast(r.apagados + ' leads de teste apagados.'); carregarDeNovo(); }); };
      const diagFeito = function (r) {
        const x = r.resultado || {};
        C.toast(r.ligado ? 'Diagnóstico: ' + (x.lidas || 0) + ' respostas lidas, ' + (x.criados || 0) + ' leads novos, ' + (x.atualizados || 0) + ' fichas completadas.' : 'Planilha do diagnóstico desligada.');
        carregarDeNovo();
      };
      C.$('#cx-diag-salva').onclick = function (ev) { C.ocupado(ev.target, C.api('c.diagnostico', { planilha: C.$('#cx-diag').value.trim() })).then(diagFeito); };
      if (C.$('#cx-diag-agora')) C.$('#cx-diag-agora').onclick = function (ev) { C.ocupado(ev.target, C.api('c.diagnostico', {})).then(diagFeito); };
      C.$('#cx-ok').onclick = function (ev) { salvar(ev.target, {}, 'conexoes').then(function () { C.telaPassos(C.$('#tela')); }); };
    }, function (e) { el.innerHTML = '<div class="vazio">' + esc(e.message) + '</div>'; });
    function carregarDeNovo() { C.api('c.dados', {}).then(function (d) { S.dados = d; conexoes(el); }); }
  }

  /* 7. Telão */
  function telao(el) {
    const c = S.dados.campanha;
    let metas = (C.json(c.telao_metas, []) || []).map(function (m) { return Object.assign({ grupo: 'carrinho' }, m); });
    const GRUPOS = { inscricao: 'Inscritos (pessoas)', carrinho: 'Carrinho (R$)' };
    const desenhar = function () {
      C.$('#tl-metas').innerHTML = metas.map(function (m, i) { return '<div class="ofertas"><div class="of" data-i="' + i + '" style="grid-template-columns:150px 110px minmax(0,1fr) 30px"><select class="entrada" data-k="grupo">' + Object.keys(GRUPOS).map(function (g) { return '<option value="' + g + '"' + (m.grupo === g ? ' selected' : '') + '>' + GRUPOS[g] + '</option>'; }).join('') + '</select><input class="entrada" data-k="valor" value="' + esc(m.valor || '') + '" placeholder="' + (m.grupo === 'inscricao' ? 'Pessoas' : 'R$') + '"><input class="entrada" data-k="nome" value="' + esc(m.nome || '') + '" placeholder="Nome da meta"><button class="btn-txt" data-tira="' + i + '">✕</button><input class="entrada" data-k="premio" value="' + esc(m.premio || '') + '" placeholder="Prêmio (opcional)" style="grid-column:2 / 4"></div></div>'; }).join('');
      C.$$('#tl-metas [data-i]').forEach(function (r) { C.$$('[data-k]', r).forEach(function (inp) { inp.onchange = function () { metas[Number(r.dataset.i)][inp.dataset.k] = inp.value; if (inp.dataset.k === 'grupo') desenhar(); }; }); });
      C.$$('#tl-metas [data-tira]').forEach(function (b) { b.onclick = function () { metas.splice(Number(b.dataset.tira), 1); desenhar(); }; });
    };
    const site = C.CFG.SITE_URL || (location.origin + location.pathname.replace(/[^/]*$/, ''));
    const link = site + 'telao.html?c=' + encodeURIComponent(c.id) + '#k=' + (c.telao_chave || '');
    el.innerHTML = '<h2>7. Telão de vendas</h2><p class="explica">Toda campanha tem o pregão ao vivo, como na Black: cada venda aparece com som e confete, com ranking da equipe e a corrida das metas. Contam as vendas dos produtos marcados "Conta no telão" no passo 2.</p><p class="explica">São duas corridas. <b>Inscritos pagantes</b>: meta em número de pessoas; conta quem comprou o ingresso, e o faturamento soma ingresso, order bump e upsell. <b>Vendas do carrinho</b>: meta em R$ com a oferta principal (Hotmart ou venda marcada como Ganho na ficha). O telão mostra as inscrições até a data de abertura do carrinho (passo 1) e troca sozinho depois; a tecla M alterna. A meta é obrigatória; o prêmio, opcional.</p>' +
      '<div class="campos"><label class="campo">Título no telão<input id="tl-tit" value="' + esc(c.telao_titulo) + '"></label><label class="campo">Frase do rodapé<input id="tl-fr" value="' + esc(c.telao_frase) + '"></label></div>' +
      '<div class="secao-titulo">Metas</div><div id="tl-metas"></div><button class="btn btn-sec" id="tl-add">+ Meta</button>' +
      '<div class="secao-titulo">Link</div><div class="copiar"><input class="entrada" readonly value="' + esc(link) + '"><button class="btn btn-sec" data-copiar="' + esc(link) + '">Copiar</button><a class="btn btn-ouro" href="' + esc(link) + '" target="_blank" rel="noopener">Abrir ↗</a></div>' +
      '<p style="margin-top:8px"><button class="btn-txt" id="tl-chave">Gerar link novo (o antigo para de funcionar)</button></p>' +
      '<div class="rodape-modal"><span></span><div><button class="btn btn-pri" id="tl-salvar">Salvar</button>' + proximo('telao') + '</div></div>';
    desenhar(); C.ligarCopiar(el); ligarProximo(el);
    C.$('#tl-add').onclick = function () { metas.push({ grupo: metas.some(function (m) { return m.grupo === 'carrinho'; }) || c.tipo === 'gratuito' ? 'carrinho' : 'inscricao', valor: '', nome: '', premio: '' }); desenhar(); };
    C.$('#tl-salvar').onclick = function (ev) {
      C.$$('#tl-metas [data-k]').forEach(function (i) { i.dispatchEvent(new Event('change')); });
      salvar(ev.target, { telao_titulo: val('tl-tit'), telao_frase: val('tl-fr'), telao_metas: metas }, 'telao').then(function () { C.telaPassos(C.$('#tela')); });
    };
    C.$('#tl-chave').onclick = function () {
      C.confirmar('O link atual do telão para de funcionar. Abra o novo link na TV depois.', 'Gerar link novo', true).then(function (ok) {
        if (ok) C.api('c.telao.chave', {}).then(function () { return C.api('c.dados', {}); }).then(function (d) { S.dados = d; telao(el); C.toast('Link novo gerado.'); }, function (e) { C.toast(e.message, true); });
      });
    };
  }

  /* 8. Revisar e ativar */
  function ativar(el) {
    const d = S.dados, c = d.campanha;
    const feitos = c.passos || {};
    const admin = C.admin();
    el.innerHTML = '<h2>8. Revisar e ativar</h2><p class="explica">Quando a campanha está <b>ativa</b>, a equipe vê, os webhooks entram e o telão conta. <b>Encerrada</b>: some das ativas, a equipe só consulta e as compras novas param de entrar. Só administradores mudam a situação.</p>' +
      '<div class="tabela-caixa"><table class="tabela"><tbody>' + PASSOS.slice(0, 7).map(function (p) { return '<tr><td>' + p[1] + '</td><td>' + (feitos[p[0]] ? '<span class="estado ok"><i></i>Feito</span>' : '<span class="estado nao"><i></i>Falta</span>') + '</td></tr>'; }).join('') +
      '<tr><td>Equipe</td><td>' + d.equipe.length + ' pessoas · ' + d.equipe.filter(function (e) { return e.recebe_leads === 'SIM'; }).length + ' recebem leads</td></tr>' +
      '<tr><td>Produtos</td><td>' + ((c.produtos || []).map(function (p) { return esc(p.nome); }).join(', ') || '—') + '</td></tr>' +
      '<tr><td>Situação</td><td><b>' + { ativa: 'Ativa', inativa: 'Encerrada', rascunho: 'Em configuração' }[c.status] + '</b></td></tr></tbody></table></div>' +
      '<div id="at-pend"></div>' +
      (admin ? '<div class="linha" style="margin-top:18px">' + (c.status !== 'ativa' ? '<button class="btn btn-ouro" data-st="ativa">Ativar a campanha</button>' : '') +
        (c.status !== 'rascunho' ? '<button class="btn btn-sec" data-st="rascunho">Voltar para configuração</button>' : '') +
        (c.status !== 'inativa' ? '<button class="btn btn-perigo" data-st="inativa">Encerrar</button>' : '') + '</div>' : '<div class="aviso azul" style="margin-top:14px">Peça para um administrador (Dhione, Renan ou Camila) ativar ou encerrar.</div>');
    C.$$('[data-st]', el).forEach(function (b) {
      b.onclick = function () {
        const st = b.dataset.st;
        const vai = function (forcar) {
          C.ocupado(b, C.api('admin.campanha.status', { id: c.id, status: st, forcar: forcar })).then(function (r) {
            if (r.pendencias) {
              C.$('#at-pend').innerHTML = '<div class="aviso" style="margin-top:14px"><b>Antes de ativar:</b><br>' + r.pendencias.map(esc).join('<br>') + '<br><button class="btn btn-sec btn-p" id="at-forca" style="margin-top:8px">Ativar mesmo assim</button></div>';
              C.$('#at-forca').onclick = function () { vai(true); };
              return;
            }
            S.campanhas = r.campanhas; d.campanha.status = st; C.toast({ ativa: 'Campanha ativa!', inativa: 'Campanha encerrada.', rascunho: 'Voltou para configuração.' }[st]); C.desenharCampanha();
          });
        };
        if (st === 'inativa') C.confirmar('Encerrar a campanha? A equipe só vai poder consultar e as compras novas param de entrar.', 'Encerrar', true).then(function (ok) { if (ok) vai(false); });
        else vai(false);
      };
    });
  }
})();

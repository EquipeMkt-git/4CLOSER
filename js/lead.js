/* 4Closer — gaveta do lead: WhatsApp, fase, marcos, retorno, anotação, resultado e histórico */
(function () {
  'use strict';
  const C = window.C4, S = C.S, esc = C.esc;
  const MOTIVOS = ['Não respondeu', 'Sem dinheiro agora', 'Não pode na data', 'Achou caro', 'Não tem perfil (não decide)', 'Já é cliente', 'Comprou com outra empresa', 'Número errado', 'Pediu para não ser contatado'];

  function lead(id) { return (S.dados.leads || []).filter(function (l) { return l.id === id; })[0]; }
  function linkCompra() { return S.dados.me.link_compra || ''; }
  function dataEvento() {
    const c = S.dados.campanha; if (!c.evento_inicio) return '';
    const d = C.data(c.evento_inicio); if (!d) return '';
    let t = d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', timeZone: 'America/Sao_Paulo' });
    if (String(c.evento_inicio).length > 10) t += ', às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).replace(':00', 'h').replace(':', 'h');
    if (c.evento_fim && c.evento_fim.slice(0, 10) !== c.evento_inicio.slice(0, 10)) t += ' (e ' + C.data(c.evento_fim).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' }) + ')';
    return t;
  }
  C.preencher = function (txt, l) {
    const c = S.dados.campanha;
    const v = { nome: l.nome, primeiro_nome: C.primeiro(l.nome), atendente: C.primeiro(S.dados.me.nome), campanha: c.nome, link_compra: linkCompra(),
      link_grupo: c.link_grupo || '', link_pagina: c.link_pagina || '', data_evento: dataEvento(), local: c.evento_local || '', empresa: l.empresa || '' };
    const dg = C.diag(l);
    if (dg) {
      v.faturamento = C.brl(dg.fat); v.lucro = C.pct(dg.lucro); v.meta = C.brl(dg.meta); v.ineficiencia = C.brl(Math.max(dg.inef, 0)); v.oportunidade = C.brl(Math.max(dg.oport, 0));
      v.perfil = dg.perfil || ''; v.tema = dg.tema || ''; v.problema = dg.problema || ''; v.cargo = dg.cargo || ''; v.faixa = dg.faixa || '';
      v.maturidade = dg.maturidade !== undefined && dg.maturidade !== null ? Math.round(dg.maturidade * 100) + '%' : '';
    }
    return String(txt || '').replace(/\{(\w+)\}/g, function (m, k) { return v[k] !== undefined ? v[k] : m; });
  };

  C.diag = function (l) { if (!l || !l.diagnostico) return null; try { return JSON.parse(l.diagnostico); } catch (e) { return null; } };
  C.pct = function (v) { return (Math.round((Number(v) || 0) * 1000) / 10).toString().replace('.', ',') + '%'; };
  function blocoDiag(l) {
    const g = C.diag(l);
    if (!g) return '';
    const item = function (r, v, ouro) { return '<div><span>' + r + '</span><b' + (ouro ? ' class="ouro-txt"' : '') + '>' + v + '</b></div>'; };
    const numeros = g.sem_empresa ? item('Empresa', 'Não tem empresa') :
      item('Faturamento/mês', C.brl(g.fat)) + item('Lucro médio', C.pct(g.lucro)) + item('Meta de faturamento', C.brl(g.meta)) +
      item(g.inef >= 0 ? 'Ineficiência/mês' : 'Margem acima de 20%', C.brl(Math.abs(g.inef)), g.inef > 0) +
      item(g.oport > 0 ? 'Falta p/ lucro da meta' : 'Meta de lucro', g.oport > 0 ? C.brl(g.oport) + '/mês' : 'já batida', g.oport > 0);
    const perfil = (g.perfil ? item('Perfil', esc(g.perfil), true) : '') + (g.tema ? item('Tema principal', esc(g.tema)) : '') +
      (g.maturidade !== undefined && g.maturidade !== null ? item('Maturidade da gestão', Math.round(g.maturidade * 100) + '%') : '') +
      (g.cargo ? item('Cargo', esc(g.cargo)) : '') + (g.colab ? item('Colaboradores', esc(g.colab)) : '') +
      (g.faixa && !g.fat ? item('Faixa de faturamento', esc(g.faixa)) : '') +
      (g.fez_pe ? item('Já fez planejamento', esc(g.fez_pe)) : '') + (g.conhece ? item('Conhece a 4blue', esc(g.conhece)) : '');
    const textos = (g.problema ? '<div class="diag-texto"><span>Maior problema</span>' + esc(g.problema) + '</div>' : '') +
      (g.experiencia ? '<div class="diag-texto"><span>Experiência com o planejamento</span>' + esc(g.experiencia) + '</div>' : '') +
      (g.pdf ? '<a class="btn-txt" href="' + esc(g.pdf) + '" target="_blank" rel="noopener">Abrir o PDF do diagnóstico</a>' : '');
    return '<div class="secao-titulo">Diagnóstico do negócio <span class="mini">· ' + esc(C.dataBr(g.em, true)) + (g.tipo ? ' · ' + esc(g.tipo) : '') + '</span></div><div class="diag">' +
      numeros + perfil + '</div>' + textos;
  }

  C.abrirLead = function (id) {
    const l = lead(id);
    if (!l) return C.toast('Esse lead não está mais na sua lista. Recarregue a página.', true);
    const d = S.dados, c = d.campanha, coord = d.coord;
    const fase = C.fase(l.fase_id);
    const marcos = C.marcosDe(l);
    const minha = l.responsavel_id === d.me.id, livre = !l.responsavel_id;
    const encerrada = c.status === 'inativa' && C.S.user.perfil !== 'admin';
    const tel = C.telZap(l.telefone);
    const quando = l.proxima_acao_em ? l.proxima_acao_em.slice(0, 16) : '';
    const html = '<header><h2><span>' + esc(l.nome) + '</span><button class="fechar" id="g-fechar" aria-label="Fechar">×</button></h2>' +
      '<div class="info">' + esc([l.telefone, l.email, l.empresa, [l.cidade, l.estado].filter(Boolean).join('/')].filter(Boolean).join(' · ')) + '</div>' +
      '<div class="etqs">' + C.etqStatus(l) + C.etqPag(l) + (fase ? '<span class="etq cinza">' + esc(fase.nome) + '</span>' : '') +
      '<span class="etq ' + (livre ? 'laranja' : 'cinza') + '">' + (livre ? 'Sem dona' : esc(l.responsavel_nome)) + '</span>' + (l.teste === 'sim' ? '<span class="etq cinza">TESTE</span>' : '') + '</div></header>' +
      '<div class="corpo">' +
      (encerrada ? '<div class="aviso" style="margin-bottom:12px">Campanha encerrada: só consulta.</div>' : '') +
      '<div class="acoes-top">' + (tel ? '<button class="btn btn-zap" id="g-zap">WhatsApp</button>' : '<span class="aviso vermelho">Sem telefone válido</span>') +
      (linkCompra() ? '<button class="btn btn-sec" id="g-link">Copiar meu link de compra</button>' : '') +
      (livre && !coord ? '<button class="btn btn-ouro" id="g-pegar">Pegar para mim</button>' : '') +
      '<button class="btn btn-sec" id="g-editar">Editar dados</button></div>' +
      (fase && fase.checklist ? '<div class="aviso azul" style="margin-bottom:12px"><b>' + esc(fase.nome) + ':</b><br>' + esc(fase.checklist).replace(/\n/g, '<br>') + '</div>' : '') +
      (l.pagamento && l.pagamento !== 'aprovado' ? '<div class="aviso vermelho" style="margin-bottom:12px"><b>' + esc(C.ROT_PAG[l.pagamento]) + '</b> ' + esc(l.pagamento_produto || '') + ' há ' + C.ha(l.pagamento_em) + '. Mande o seu link de compra para a venda contar para você.</div>' : '') +
      '<div class="secao-titulo" style="margin-top:4px">Fase</div><select class="entrada" id="g-fase">' + d.fases.map(function (f) { return '<option value="' + esc(f.id) + '"' + (f.id === l.fase_id ? ' selected' : '') + '>' + esc(f.nome) + '</option>'; }).join('') + '</select>' +
      ((c.marcos || []).length ? '<div class="secao-titulo">Marcos da jornada</div><div class="marcos">' + c.marcos.map(function (m) { return '<button data-marco="' + esc(m.id) + '" class="' + (marcos[m.id] ? 'on' : '') + '" title="' + (marcos[m.id] ? 'em ' + C.dataBr(marcos[m.id], true) : 'clique para marcar') + '">' + esc(m.nome) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="secao-titulo">Próximo contato</div><div class="linha"><input type="datetime-local" class="entrada" id="g-quando" value="' + esc(quando) + '" style="width:auto"><input class="entrada" id="g-oque" placeholder="O que fazer (ex.: ligar depois do almoço)" value="' + esc(l.proxima_acao || '') + '" style="flex:1;min-width:180px"></div>' +
      '<div class="linha" style="margin-top:6px"><button class="btn btn-sec btn-p" data-rap="1">Amanhã 9h</button><button class="btn btn-sec btn-p" data-rap="2">Em 2 dias</button><button class="btn btn-sec btn-p" data-rap="7">Em 1 semana</button><span style="flex:1"></span>' + (quando ? '<button class="btn-txt" id="g-limpa">Apagar</button>' : '') + '<button class="btn btn-pri btn-p" id="g-agenda">Salvar retorno</button></div>' +
      '<div class="secao-titulo">Anotação</div><textarea class="entrada" id="g-nota" placeholder="O que ficou combinado, objeções, tamanho da empresa…" style="min-height:70px"></textarea>' +
      '<div class="linha fim" style="margin-top:6px"><button class="btn btn-pri btn-p" id="g-salvanota">Salvar anotação</button></div>' +
      '<div class="secao-titulo">Resultado</div><div class="linha">' +
      (C.aberto(l) ? '<button class="btn btn-ouro" id="g-ganho">Ganho</button><button class="btn btn-perigo" id="g-perdido">Perdido</button><button class="btn btn-sec" id="g-descartar">Descartar</button>'
        : '<span class="mini">' + esc(C.ROT_STATUS[l.status]) + (l.motivo_perda ? ': ' + esc(l.motivo_perda) : '') + '</span><button class="btn btn-sec" id="g-reabrir">Reabrir</button>') + '</div>' +
      blocoDiag(l) +
      '<div class="secao-titulo">Dados</div><dl class="dados-lead">' + [
        ['Entrou', C.dataBr(l.criado_em, true) + ' · ' + (l.origem || '')], ['1º contato', l.primeiro_contato_em ? C.dataBr(l.primeiro_contato_em, true) : 'ainda não'],
        ['Comprou', l.produtos_comprados ? l.produtos_comprados + (C.num(l.valor_total) ? ' · ' + C.brl(l.valor_total, true) : '') : ''],
        ['Cargo', l.cargo], ['Origem (UTM)', [l.utm_source, l.utm_medium, l.utm_campaign, l.utm_content].filter(Boolean).join(' / ')], ['sck', l.sck]
      ].filter(function (x) { return x[1]; }).map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl>' +
      (coord ? '<div class="secao-titulo">Coordenação</div><div class="linha"><select class="entrada" id="g-dono" style="width:auto"><option value="">Sem dona</option>' +
        d.equipe.map(function (e) { return '<option value="' + esc(e.id) + '"' + (e.id === l.responsavel_id ? ' selected' : '') + '>' + esc(e.nome) + '</option>'; }).join('') + '</select><button class="btn btn-sec btn-p" id="g-passar">Passar</button>' +
        '<span style="flex:1"></span><button class="btn-txt" id="g-teste">' + (l.teste === 'sim' ? 'Não é teste' : 'Marcar como teste') + '</button><button class="btn-txt" id="g-excluir" style="color:var(--vermelho)">Excluir</button></div>' : '') +
      '<div class="secao-titulo">Histórico</div><div class="hist" id="g-hist"><div class="mini">Carregando…</div></div></div>';
    const g = C.gaveta(html);
    C.aoFecharGaveta = function () { C.desenharCampanha(); };
    const feito = function (r, msg) { C.trocarLead(r.lead); C.abrirLead(id); if (msg) C.toast(msg); };
    const falha = function (e) { C.toast(e.message, true); };
    const bind = function (sel, fn) { const e = g.querySelector(sel); if (e) e.onclick = fn; };
    bind('#g-fechar', function () { C.fecharGaveta(); });
    bind('#g-zap', function () { escolherMensagem(l); });
    bind('#g-link', function () { C.copiar(linkCompra(), 'Link de compra copiado (as vendas por ele contam para você).'); });
    bind('#g-pegar', function (ev) { C.ocupado(ev.target, C.api('c.lead.pegar', { id: id })).then(function (r) { feito(r, 'O lead é seu.'); }); });
    bind('#g-editar', function () { editarDados(l); });
    g.querySelector('#g-fase').onchange = function (ev) { C.api('c.lead.fase', { id: id, fase_id: ev.target.value }).then(function (r) { feito(r, 'Fase alterada.'); }, falha); };
    C.$$('[data-marco]', g).forEach(function (b) { b.onclick = function () { C.api('c.lead.marco', { id: id, marco: b.dataset.marco, valor: !b.classList.contains('on') }).then(function (r) { feito(r); }, falha); }; });
    C.$$('[data-rap]', g).forEach(function (b) {
      b.onclick = function () { const n = Number(b.dataset.rap); const dt = new Date(Date.now() - 3 * 3600000 + n * 864e5); g.querySelector('#g-quando').value = dt.toISOString().slice(0, 10) + 'T' + (n === 1 ? '09:00' : dt.toISOString().slice(11, 16)); };
    });
    bind('#g-agenda', function (ev) {
      const q = g.querySelector('#g-quando').value; if (!q) return C.toast('Escolha a data e a hora.', true);
      C.ocupado(ev.target, C.api('c.lead.proxima', { id: id, quando: q, texto: g.querySelector('#g-oque').value })).then(function (r) { feito(r, 'Retorno marcado.'); });
    });
    bind('#g-limpa', function () { C.api('c.lead.proxima', { id: id, quando: '', texto: '' }).then(function (r) { feito(r, 'Retorno apagado.'); }, falha); });
    bind('#g-salvanota', function (ev) {
      const t = g.querySelector('#g-nota').value.trim(); if (!t) return C.toast('Escreva a anotação.', true);
      C.ocupado(ev.target, C.api('c.lead.obs', { id: id, texto: t })).then(function (r) { feito(r, 'Anotação salva.'); });
    });
    bind('#g-ganho', function () { ganho(l); });
    bind('#g-perdido', function () { perdido(l, false); });
    bind('#g-descartar', function () { perdido(l, true); });
    bind('#g-reabrir', function (ev) { C.ocupado(ev.target, C.api('c.lead.reabrir', { id: id })).then(function (r) { feito(r, 'Reaberto.'); }); });
    bind('#g-passar', function (ev) { C.ocupado(ev.target, C.api('c.lead.atribuir', { ids: [id], usuario_id: g.querySelector('#g-dono').value })).then(function () { C.toast('Feito.'); C.fecharGaveta(true); C.recarregar(); }); });
    bind('#g-teste', function (ev) { C.ocupado(ev.target, C.api('c.lead.teste', { id: id, teste: l.teste !== 'sim' })).then(function (r) { feito(r, l.teste === 'sim' ? 'Voltou a contar.' : 'Marcado como teste: sai das contas e do telão.'); }); });
    bind('#g-excluir', function () {
      C.confirmar('Excluir <b>' + esc(l.nome) + '</b>? O lead some da campanha (fica registrado no histórico). Para venda de teste, prefira "Marcar como teste".', 'Excluir', true).then(function (ok) {
        if (ok) C.api('c.lead.excluir', { id: id }).then(function () { C.toast('Excluído.'); C.fecharGaveta(true); C.recarregar(); }, falha);
      });
    });
    if (encerrada) C.$$('button:not(#g-fechar):not(#g-link):not(#g-zap), select, textarea, input', g).forEach(function (x) { x.disabled = true; });
    // histórico + vendas
    C.api('c.lead.historico', { id: id }).then(function (r) {
      const h = g.querySelector('#g-hist'); if (!h) return;
      const vendas = (r.vendas || []).map(function (v) { return '<div><b>💰 ' + esc(v.produto_nome) + ' · ' + C.brl(v.valor_total, true) + '</b> <span class="etq ' + (v.status === 'ativa' ? 'verde' : 'cinza') + '">' + esc(v.status) + '</span><small>' + C.dataBr(v.aprovada_em || v.data, true) + ' · ' + esc(v.canal || '') + ' · ' + esc(v.transacao || '') + '</small></div>'; }).join('');
      h.innerHTML = vendas + (r.historico.length ? r.historico.map(function (x) { return '<div>' + esc(x.detalhe || x.acao) + '<small>' + C.dataBr(x.data, true) + ' · ' + esc(x.usuario_nome) + ' · ' + esc(x.acao) + '</small></div>'; }).join('') : '<div class="mini">Sem histórico.</div>');
    }, function (e) { const h = g.querySelector('#g-hist'); if (h) h.innerHTML = '<div class="mini">' + esc(e.message) + '</div>'; });
  };

  /* Escolher a mensagem e abrir o WhatsApp. A ação fica guardada até o servidor confirmar (não se perde ao sair da página). */
  function escolherMensagem(l) {
    const d = S.dados;
    const msgs = d.mensagens.slice().sort(function (a, b) { return (b.fase_id === l.fase_id) - (a.fase_id === l.fase_id) || Number(a.ordem) - Number(b.ordem); });
    const f = C.modal('<h2>Mensagem para ' + esc(C.primeiro(l.nome)) + '</h2><p class="sub">Clique na mensagem: o WhatsApp abre com o texto pronto e o contato fica registrado. As da fase atual aparecem primeiro.</p><div class="msgs">' +
      msgs.map(function (m) { return '<div class="msg" data-m="' + esc(m.id) + '"><b>' + esc(m.titulo) + (m.fase_id === l.fase_id ? ' <span class="etq">desta fase</span>' : '') + '</b><p>' + esc(C.preencher(m.texto, l)) + '</p></div>'; }).join('') +
      '<div class="msg" data-m=""><b>Só abrir a conversa</b><p>Sem texto pronto.</p></div></div>' +
      '<div class="rodape-modal"><span class="mini">Variáveis: {primeiro_nome}, {atendente}, {link_compra}, {link_grupo}, {data_evento}, {faturamento}, {ineficiencia}, {perfil}, {tema}</span><button class="btn btn-sec" id="m-c">Fechar</button></div>', true);
    f.querySelector('#m-c').onclick = C.fecharModal;
    C.$$('[data-m]', f).forEach(function (el) {
      el.onclick = function () {
        const m = msgs.filter(function (x) { return x.id === el.dataset.m; })[0];
        const texto = m ? C.preencher(m.texto, l) : '';
        window.open('https://wa.me/' + C.telZap(l.telefone) + (texto ? '?text=' + encodeURIComponent(texto) : ''), '_blank', 'noopener');
        C.fecharModal();
        C.apiGarantida('c.lead.conversa', { id: l.id, mensagem: m ? m.titulo : '' }).then(function (r) { C.trocarLead(r.lead); if (C.$('#gaveta')) C.abrirLead(l.id); }, function (e) { C.toast(e.message, true); });
      };
    });
  }

  function editarDados(l) {
    const campos = [['nome', 'Nome'], ['telefone', 'WhatsApp'], ['email', 'E-mail'], ['empresa', 'Empresa'], ['cargo', 'Cargo'], ['cidade', 'Cidade'], ['estado', 'Estado (UF)']];
    const f = C.modal('<h2>Editar dados</h2><div class="campos">' + campos.map(function (c) { return '<label class="campo">' + c[1] + '<input data-k="' + c[0] + '" value="' + esc(l[c[0]] || '') + '"></label>'; }).join('') + '</div>' +
      '<div class="rodape-modal"><span></span><div><button class="btn btn-sec" id="ed-c">Cancelar</button><button class="btn btn-pri" id="ed-s">Salvar</button></div></div>');
    f.querySelector('#ed-c').onclick = C.fecharModal;
    f.querySelector('#ed-s').onclick = function (ev) {
      const o = {}; C.$$('[data-k]', f).forEach(function (i) { if (i.value !== (l[i.dataset.k] || '')) o[i.dataset.k] = i.value; });
      if (!Object.keys(o).length) return C.fecharModal();
      C.ocupado(ev.target, C.api('c.lead.editar', { id: l.id, campos: o })).then(function (r) { C.fecharModal(); C.trocarLead(r.lead); C.abrirLead(l.id); C.toast('Dados salvos.'); });
    };
  }

  function ganho(l) {
    const ofertas = (S.dados.campanha.produtos || []).filter(function (p) { return p.papel === 'oferta'; });
    const f = C.modal('<h2>Ganho 🎉</h2><p class="sub">Vendas pela Hotmart entram sozinhas (e contam no telão). Preencha o valor só se a venda foi <b>fora</b> da Hotmart; senão deixe em branco.</p><div class="campos">' +
      '<label class="campo">Produto<input id="ga-p" list="ga-lista" value="' + esc(ofertas[0] ? ofertas[0].nome : '') + '"><datalist id="ga-lista">' + (S.dados.campanha.produtos || []).map(function (p) { return '<option value="' + esc(p.nome) + '">'; }).join('') + '</datalist></label>' +
      '<label class="campo">Valor fora da Hotmart (R$)<input id="ga-v" inputmode="decimal" placeholder="em branco = não registrar venda"></label></div>' +
      '<div class="rodape-modal"><span></span><div><button class="btn btn-sec" id="ga-c">Cancelar</button><button class="btn btn-ouro" id="ga-s">Marcar ganho</button></div></div>');
    f.querySelector('#ga-c').onclick = C.fecharModal;
    f.querySelector('#ga-s').onclick = function (ev) {
      C.ocupado(ev.target, C.api('c.lead.ganho', { id: l.id, produto: C.$('#ga-p').value, valor: C.$('#ga-v').value })).then(function (r) { C.fecharModal(); C.trocarLead(r.lead); C.abrirLead(l.id); C.toast('Ganho registrado!'); });
    };
  }

  function perdido(l, descartar) {
    const f = C.modal('<h2>' + (descartar ? 'Descartar' : 'Perdido') + '</h2><p class="sub">' + (descartar ? 'Para contato inválido, teste, fora do público.' : 'O motivo ajuda a melhorar a próxima campanha.') + '</p>' +
      '<div class="marcos" style="margin-bottom:12px">' + MOTIVOS.map(function (m) { return '<button data-mot="' + esc(m) + '">' + esc(m) + '</button>'; }).join('') + '</div>' +
      '<label class="campo">Ou escreva<input id="pe-txt"></label>' +
      '<div class="rodape-modal"><span></span><div><button class="btn btn-sec" id="pe-c">Cancelar</button><button class="btn btn-perigo" id="pe-s">Confirmar</button></div></div>');
    C.$$('[data-mot]', f).forEach(function (b) { b.onclick = function () { C.$$('[data-mot]', f).forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); C.$('#pe-txt').value = b.dataset.mot; }; });
    f.querySelector('#pe-c').onclick = C.fecharModal;
    f.querySelector('#pe-s').onclick = function (ev) {
      C.ocupado(ev.target, C.api('c.lead.perdido', { id: l.id, motivo: C.$('#pe-txt').value, descartar: descartar })).then(function (r) { C.fecharModal(); C.trocarLead(r.lead); C.abrirLead(l.id); C.toast('Registrado.'); });
    };
  }
})();

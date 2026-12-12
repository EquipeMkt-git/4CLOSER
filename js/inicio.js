/* 4Closer — início (campanhas), pessoas, integrações e nova campanha */
(function () {
  'use strict';
  const C = window.C4, S = C.S, esc = C.esc;
  const ROT_TIPO = { pago: 'Evento pago', gratuito: 'Gratuito com formulário', externa: 'Sistema antigo' };
  const ROT_STATUS = { ativa: 'Ativa', inativa: 'Encerrada', rascunho: 'Em configuração' };

  function menuGeral(ativo) {
    const qtd = function (st) { return S.campanhas.filter(function (c) { return c.status === st; }).length; };
    return '<div class="menu-titulo">Campanhas</div>' +
      C.itemMenu('#/', 'casa', 'Ativas', ativo === 'ativa', qtd('ativa')) +
      C.itemMenu('#/encerradas', 'arquivo', 'Encerradas', ativo === 'inativa') +
      (C.admin() ? C.itemMenu('#/rascunhos', 'passos', 'Em configuração', ativo === 'rascunho', qtd('rascunho')) +
        '<div class="menu-titulo">Administração</div>' +
        C.itemMenu('#/nova', 'mais', 'Nova campanha', ativo === 'nova') +
        C.itemMenu('#/admin/pessoas', 'pessoa', 'Pessoas', ativo === 'pessoas') +
        C.itemMenu('#/admin/integracoes', 'plug', 'Integrações', ativo === 'integracoes') : '');
  }

  function periodo(c) {
    const p = [];
    if (c.evento_inicio) p.push('Evento ' + C.dataBr(c.evento_inicio) + (c.evento_fim && c.evento_fim.slice(0, 10) !== c.evento_inicio.slice(0, 10) ? ' a ' + C.dataBr(c.evento_fim) : ''));
    if (c.fim) p.push('até ' + C.dataBr(c.fim.slice(0, 10), 'ano'));
    return p.join(' · ');
  }

  function cardCampanha(c) {
    const r = S.resumo[c.id] || {};
    const externa = c.tipo === 'externa';
    const etqs = '<div class="linha"><span class="etq ' + (externa ? 'cinza' : 'ouro') + '">' + ROT_TIPO[c.tipo] + '</span>' +
      (c.status !== 'ativa' ? '<span class="etq cinza">' + ROT_STATUS[c.status] + '</span>' : '') +
      (c.papel && c.papel !== 'admin' ? '<span class="etq">' + (c.papel === 'coordenadora' ? 'Coordenação' : 'Atendimento') + '</span>' : '') + '</div>';
    const numeros = !externa && c.status === 'ativa' && r.leads !== undefined ? '<div class="numeros">' +
      '<div><b>' + (r.meus_abertos || 0) + '</b><span>Meus abertos</span></div>' +
      '<div class="' + (r.sem_contato ? 'alerta' : '') + '"><b>' + (r.sem_contato || 0) + '</b><span>Sem contato</span></div>' +
      '<div class="' + (r.atrasados ? 'alerta' : '') + '"><b>' + (r.atrasados || 0) + '</b><span>Retornos</span></div></div>' : '';
    const link = externa ? C.linkSeguro(c.link_externo) : '#/c/' + c.id + '/' + (c.status === 'rascunho' ? 'configurar' : 'hoje');
    return '<a class="card camp' + (externa ? ' externa' : '') + '" style="--cor:' + esc(c.cor || '#0069B5') + '" href="' + esc(link) + '"' + (externa ? ' target="_blank" rel="noopener"' : '') + '>' +
      etqs + '<h3>' + esc(c.nome) + '</h3>' + (c.descricao ? '<div class="desc">' + esc(c.descricao) + '</div>' : '') +
      (periodo(c) ? '<div class="mini">' + esc(periodo(c)) + '</div>' : '') + numeros +
      (externa ? '<div class="mini">Abre em outra aba ↗' + (C.admin() ? ' · <span data-editar-ext="' + esc(c.id) + '" style="color:var(--azul);font-weight:700">editar</span>' : '') + '</div>' : '') + '</a>';
  }

  C.telas.inicio = function (status) {
    const lista = S.campanhas.filter(function (c) { return c.status === status; })
      .sort(function (a, b) { return (a.tipo === 'externa') - (b.tipo === 'externa') || String(b.evento_inicio || b.inicio || '').localeCompare(String(a.evento_inicio || a.inicio || '')) || (Number(a.ordem) || 99) - (Number(b.ordem) || 99); });
    const titulo = { ativa: 'Campanhas ativas', inativa: 'Campanhas encerradas', rascunho: 'Em configuração' }[status];
    const sub = { ativa: 'Escolha a campanha para trabalhar. Você só vê as que foram liberadas para você.',
      inativa: 'Campanhas que já acabaram: dá para consultar leads, vendas e histórico.', rascunho: 'Campanhas que ainda estão no passo a passo. A equipe só vê depois de ativar.' }[status];
    const novas = lista.filter(function (c) { return c.tipo !== 'externa'; }), antigas = lista.filter(function (c) { return c.tipo === 'externa'; });
    let html = C.cabecalho(titulo, sub, C.admin() ? '<a class="btn btn-ouro" href="#/nova">' + C.icone('mais').replace('<svg', '<svg width="15" height="15"') + 'Nova campanha</a>' : '');
    if (!lista.length) html += '<div class="vazio">' + (status === 'ativa' ? 'Nenhuma campanha ativa liberada para você. Fale com a coordenação.' : 'Nada por aqui.') + '</div>';
    if (novas.length) html += '<div class="grade">' + novas.map(cardCampanha).join('') + '</div>';
    if (antigas.length) html += '<div class="secao-titulo">Sistemas antigos</div><div class="grade">' + antigas.map(cardCampanha).join('') + '</div>';
    if (C.admin() && status !== 'rascunho') html += '<p style="margin-top:16px"><button class="btn-txt" id="add-ext">+ Adicionar um sistema antigo (só o link)</button></p>';
    C.moldura(menuGeral(status), html, titulo);
    C.$$('[data-editar-ext]').forEach(function (s) { s.onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); editarExterna(S.campanhas.filter(function (c) { return c.id === s.dataset.editarExt; })[0]); }; });
    const add = C.$('#add-ext'); if (add) add.onclick = function () { editarExterna({ status: status }); };
    // atualiza os números dos cards sem travar a tela
    C.api('inicio').then(function (d) { const antes = JSON.stringify([S.campanhas, S.resumo]); C.aplicarInicio(d); if (JSON.stringify([S.campanhas, S.resumo]) !== antes && !location.hash.match(/^#\/(c|admin|nova)/)) C.telas.inicio(status); }).catch(function () {});
  };

  function editarExterna(c) {
    c = c || {};
    const f = C.modal('<h2>' + (c.id ? 'Editar sistema antigo' : 'Adicionar sistema antigo') + '</h2><p class="sub">Sistemas feitos antes do 4Closer continuam com o login deles. Aqui fica só o atalho: os admins veem sempre; a equipe vê se o e-mail estiver na lista abaixo.</p>' +
      '<div class="campos"><label class="campo cheio">Nome<input id="e-nome" value="' + esc(c.nome || '') + '"></label>' +
      '<label class="campo cheio">Descrição<input id="e-desc" value="' + esc(c.descricao || '') + '"></label>' +
      '<label class="campo cheio">Link do sistema<input id="e-link" value="' + esc(c.link_externo || '') + '" placeholder="https://..."></label>' +
      '<label class="campo cheio">Planilha (só admins veem)<input id="e-plan" value="' + esc(c.planilha_externa || '') + '"></label>' +
      '<label class="campo">Situação<select id="e-st"><option value="ativa">Ativa</option><option value="inativa"' + (c.status !== 'ativa' ? ' selected' : '') + '>Encerrada</option></select></label>' +
      '<label class="campo">Ordem<input id="e-ord" type="number" value="' + esc(c.ordem || '50') + '"></label>' +
      '<label class="campo cheio">Quem vê este card (e-mails @4blue, um por linha)<textarea id="e-emails" style="min-height:80px">' + esc((c.acesso_emails || []).join('\n')) + '</textarea><span class="ajuda">Só mostra o atalho. Para entrar, a pessoa usa o login do próprio sistema antigo.</span></label></div>' +
      '<div class="rodape-modal">' + (c.id && c.status !== 'ativa' ? '<button class="btn btn-ouro" id="e-importa" title="Copia leads, vendas e histórico para uma campanha encerrada do 4Closer. O sistema antigo não muda.">Trazer o histórico para o 4Closer</button>' : '<span></span>') +
      '<div><button class="btn btn-sec" id="e-cancela">Cancelar</button><button class="btn btn-pri" id="e-salva">Salvar</button></div></div>');
    f.querySelector('#e-cancela').onclick = C.fecharModal;
    const imp = f.querySelector('#e-importa');
    if (imp) imp.onclick = function () {
      const plan = C.$('#e-plan').value.trim();
      if (!plan) return C.toast('Preencha o link da planilha do sistema antigo.', true);
      C.confirmar('Trazer o histórico de <b>' + esc(c.nome) + '</b>? O 4Closer cria uma campanha <b>encerrada</b> com os leads, as vendas e o histórico, e quem atendeu lá passa a ver (só consulta). O sistema antigo continua igual. Pode levar até 5 minutos.', 'Trazer histórico').then(function (ok) {
        if (!ok) return;
        imp.textContent = 'Trazendo… (até 5 min)';
        C.ocupado(imp, C.api('admin.importar.antigo', { id: c.id, planilha: plan })).then(function (r) {
          S.campanhas = r.campanhas; C.fecharModal();
          C.toast('Pronto: ' + r.leads + ' leads, ' + r.vendas + ' vendas e ' + r.historico + ' registros de histórico. Está em Encerradas.');
          C.ir('#/c/' + r.id + '/leads');
        });
      });
    };
    f.querySelector('#e-salva').onclick = function (ev) {
      C.ocupado(ev.target, C.api('admin.campanha.externa', { campanha: { id: c.id, nome: C.$('#e-nome').value, descricao: C.$('#e-desc').value, link_externo: C.$('#e-link').value.trim(), planilha_externa: C.$('#e-plan').value.trim(), status: C.$('#e-st').value, ordem: C.$('#e-ord').value, emails: C.$('#e-emails').value } }))
        .then(function (d) { S.campanhas = d.campanhas; C.fecharModal(); C.toast('Salvo.'); C.rota(); });
    };
  }

  /* ---------------------------------------------------------------- nova campanha */
  C.telas.nova = function () {
    const html = C.cabecalho('Nova campanha', 'O 4Closer cria a planilha da campanha, o funil e as mensagens. Depois você completa no passo a passo.') +
      '<div class="card" style="max-width:720px"><div class="campos">' +
      '<label class="campo cheio">Nome da campanha<input id="n-nome" placeholder="Ex.: Workshop de Planejamento Estratégico 2027"></label>' +
      '<div class="campo cheio">Tipo<div class="grade" style="grid-template-columns:1fr 1fr">' +
      '<label class="card check" style="align-items:flex-start;padding:14px"><input type="radio" name="n-tipo" value="pago" checked><span><b>Evento pago</b><br><span class="mini">Ingresso na Hotmart. Os leads chegam pela compra, abandono de carrinho, Pix/boleto gerado ou cartão recusado. Pode ter formulário também.</span></span></label>' +
      '<label class="card check" style="align-items:flex-start;padding:14px"><input type="radio" name="n-tipo" value="gratuito"><span><b>Gratuito com formulário</b><br><span class="mini">Inscrição por formulário (Elementor ou ActiveCampaign). Venda da oferta depois, pela Hotmart.</span></span></label>' +
      '</div></div>' +
      '<label class="campo">Cor da campanha<input type="color" class="cor-in" id="n-cor" value="#0069B5"></label>' +
      '</div><div class="rodape-modal"><a class="btn btn-sec" href="#/">Cancelar</a><button class="btn btn-ouro" id="n-criar">Criar e abrir o passo a passo</button></div></div>';
    C.moldura(menuGeral('nova'), html, 'Nova campanha');
    C.$('#n-criar').onclick = function (ev) {
      const nome = C.$('#n-nome').value.trim();
      if (nome.length < 3) return C.toast('Dê um nome para a campanha.', true);
      const tipo = C.$('input[name=n-tipo]:checked').value;
      ev.target.textContent = 'Criando a planilha… (leva uns 10 s)'; ev.target.disabled = true;
      C.api('admin.campanha.criar', { campanha: { nome: nome, tipo: tipo, cor: C.$('#n-cor').value } }).then(function (d) {
        S.campanhas = d.campanhas; C.toast('Campanha criada. Agora é só seguir o passo a passo.');
        C.ir('#/c/' + d.id + '/configurar/basico');
      }, function (e) { ev.target.disabled = false; ev.target.textContent = 'Criar e abrir o passo a passo'; C.toast(e.message, true); });
    };
  };

  /* ---------------------------------------------------------------- administração */
  C.telas.admin = function (tela) {
    C.moldura(menuGeral(tela), '<div class="carregando">Carregando…</div>', tela === 'pessoas' ? 'Pessoas' : 'Integrações');
    if (tela === 'pessoas') return C.api('admin.usuarios').then(telaPessoas, function (e) { C.$('#conteudo').innerHTML = '<div class="vazio">' + esc(e.message) + '</div>'; });
    return C.api('admin.integracoes').then(telaIntegracoes, function (e) { C.$('#conteudo').innerHTML = '<div class="vazio">' + esc(e.message) + '</div>'; });
  };

  function telaPessoas(d) {
    const us = d.usuarios.slice().sort(function (a, b) { return (b.perfil === 'admin') - (a.perfil === 'admin') || String(a.nome).localeCompare(String(b.nome)); });
    let html = C.cabecalho('Pessoas', 'Quem pode entrar no 4Closer. O acesso a cada campanha é dado no passo <b>Equipe</b> da campanha (a coordenação faz).', '<button class="btn btn-pri" id="p-novo">Adicionar pessoa</button>') +
      '<div class="aviso azul" style="margin-bottom:14px"><b>Administradores</b> veem e configuram todas as campanhas. <b>Membros</b> só veem as campanhas em que estão na equipe. Só entram e-mails @4blue.com.br, com o login do Google.</div>' +
      '<div class="tabela-caixa"><table class="tabela"><thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Situação</th><th>Último acesso</th><th></th></tr></thead><tbody>' +
      us.map(function (u) {
        return '<tr><td><b>' + esc(u.nome) + '</b></td><td>' + esc(u.email) + '</td><td>' + (u.perfil === 'admin' ? '<span class="etq ouro">Administrador</span>' : '<span class="etq cinza">Membro</span>') + '</td>' +
          '<td>' + (u.ativo === 'SIM' ? '<span class="estado ok"><i></i>Ativo</span>' : '<span class="estado nao"><i></i>Bloqueado</span>') + '</td><td class="mini">' + (u.ultimo_acesso ? C.dataBr(u.ultimo_acesso, true) : 'nunca entrou') + '</td>' +
          '<td><button class="btn btn-sec btn-p" data-u="' + esc(u.email) + '">Editar</button></td></tr>';
      }).join('') + '</tbody></table></div>';
    C.$('#conteudo').innerHTML = html;
    const editar = function (u) {
      u = u || { perfil: 'membro', ativo: 'SIM' };
      const f = C.modal('<h2>' + (u.email ? 'Editar pessoa' : 'Adicionar pessoa') + '</h2><div class="campos">' +
        '<label class="campo cheio">E-mail @4blue<input id="u-email" value="' + esc(u.email || '') + '"' + (u.email ? ' readonly' : '') + '></label>' +
        '<label class="campo">Nome<input id="u-nome" value="' + esc(u.nome || '') + '"></label>' +
        '<label class="campo">WhatsApp (opcional)<input id="u-tel" value="' + esc(u.telefone || '') + '"></label>' +
        '<label class="campo">Perfil<select id="u-perfil"><option value="membro">Membro</option><option value="admin"' + (u.perfil === 'admin' ? ' selected' : '') + '>Administrador</option></select></label>' +
        '<label class="campo">Situação<select id="u-ativo"><option value="SIM">Ativo</option><option value="NAO"' + (u.ativo === 'NAO' ? ' selected' : '') + '>Bloqueado</option></select></label></div>' +
        '<div class="rodape-modal"><span></span><div><button class="btn btn-sec" id="u-c">Cancelar</button><button class="btn btn-pri" id="u-s">Salvar</button></div></div>');
      f.querySelector('#u-c').onclick = C.fecharModal;
      f.querySelector('#u-s').onclick = function (ev) {
        C.ocupado(ev.target, C.api('admin.usuario.salvar', { usuario: { email: C.$('#u-email').value, nome: C.$('#u-nome').value, telefone: C.$('#u-tel').value, perfil: C.$('#u-perfil').value, ativo: C.$('#u-ativo').value } }))
          .then(function (r) { C.fecharModal(); C.toast('Salvo.'); telaPessoas(r); });
      };
    };
    C.$('#p-novo').onclick = function () { editar(null); };
    C.$$('[data-u]').forEach(function (b) { b.onclick = function () { editar(us.filter(function (u) { return u.email === b.dataset.u; })[0]); }; });
  }

  function telaIntegracoes(d) {
    const cfg = d.config || {};
    let html = C.cabecalho('Integrações', 'Ajustes que valem para todas as campanhas.') +
      '<div class="card"><h3 style="color:var(--marinho);margin-bottom:6px">Webhook da Hotmart (um para todas as campanhas)</h3>' +
      '<p class="mini" style="margin-bottom:10px">Cada campanha mostra no passo <b>Conexões</b> a mesma URL com o <code>&camp=</code> dela, que é o jeito recomendado. Esta, sem o <code>&c=</code>, manda cada compra para a campanha ativa que tem aquele produto.</p>' +
      '<div class="copiar"><input class="entrada" readonly value="' + esc(d.webhook_hotmart) + '"><button class="btn btn-sec" data-copiar="' + esc(d.webhook_hotmart) + '">Copiar</button></div>' +
      '<p style="margin-top:10px"><button class="btn-txt" id="i-nova-chave">Gerar chave nova (os webhooks antigos param de funcionar)</button></p></div>' +
      '<div class="card" style="margin-top:14px"><h3 style="color:var(--marinho);margin-bottom:6px">Conferência pela API da Hotmart ' + (d.hotmart_api ? '<span class="estado ok"><i></i>ligada</span>' : '<span class="estado nao"><i></i>desligada</span>') + '</h3>' +
      '<p class="mini" style="margin-bottom:12px">A cada 15 minutos o 4Closer pergunta à Hotmart as vendas dos produtos das campanhas ativas. Pega venda que o webhook perdeu e tira da conta o que foi reclamado, cancelado ou reembolsado. Hotmart › Ferramentas › Credenciais do desenvolvedor. As credenciais ficam guardadas no servidor e não aparecem de novo aqui.' +
      (d.hotmart_api_ultima ? '<br>Última conferência: ' + esc(d.hotmart_api_ultima) : '') + '</p>' +
      '<div class="campos"><label class="campo">Client ID<input id="i-id" placeholder="' + (d.hotmart_api ? '•••• já salvo' : '') + '"></label><label class="campo">Client Secret<input id="i-seg" placeholder="' + (d.hotmart_api ? '•••• já salvo' : '') + '"></label>' +
      '<label class="campo cheio">Basic<input id="i-basic" placeholder="' + (d.hotmart_api ? '•••• já salvo' : 'o texto que vem depois de Basic') + '"></label></div>' +
      '<div class="linha" style="margin-top:12px"><button class="btn btn-pri" id="i-salvar">Salvar credenciais</button>' + (d.hotmart_api ? '<button class="btn btn-sec" id="i-conferir">Conferir agora</button>' : '') + '</div></div>' +
      '<div class="card" style="margin-top:14px"><h3 style="color:var(--marinho);margin-bottom:10px">Ajustes gerais</h3><div class="campos">' +
      '<label class="campo">Endereço do site<input id="i-site" value="' + esc(cfg.SITE_URL || '') + '"><span class="ajuda">Usado no link do telão.</span></label>' +
      '<label class="campo">Dias que a conferência olha<input id="i-dias" type="number" value="' + esc(cfg.HOTMART_API_DIAS || '45') + '"></label>' +
      '<label class="campo">Taxa estimada da Hotmart (%)<input id="i-taxa" value="' + esc(cfg.TAXA_PCT || '9.9') + '"><span class="ajuda">Só para o líquido de venda sem comissão no webhook.</span></label>' +
      '<label class="campo">Taxa fixa por venda (R$)<input id="i-fixa" value="' + esc(cfg.TAXA_FIXA || '1') + '"></label></div>' +
      '<div class="linha" style="margin-top:12px"><button class="btn btn-pri" id="i-gerais">Salvar ajustes</button></div></div>' +
      '<div class="secao-titulo">Últimos webhooks (todas as campanhas)</div>' + C.tabelaWebhooks(d.fila) +
      '<div class="linha" style="margin-top:10px"><button class="btn btn-sec btn-p" id="i-fila">Processar a fila agora</button></div>' +
      '<div class="secao-titulo">Registro de mudanças</div><div class="tabela-caixa"><table class="tabela"><thead><tr><th>Quando</th><th>Quem</th><th>Campanha</th><th>O quê</th></tr></thead><tbody>' +
      (d.log || []).map(function (l) { return '<tr><td class="mini">' + C.dataBr(l.data, true) + '</td><td>' + esc(l.usuario_nome) + '</td><td class="mini">' + esc(l.campanha_id) + '</td><td>' + esc(l.acao) + ' · ' + esc(l.detalhe) + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    C.$('#conteudo').innerHTML = html;
    C.ligarCopiar();
    C.$('#i-nova-chave').onclick = function () {
      C.confirmar('Gerar uma chave nova faz o webhook antigo da Hotmart parar. Você vai precisar trocar a URL em <b>todas</b> as configurações de webhook da Hotmart.', 'Gerar chave nova', true).then(function (ok) {
        if (ok) C.api('admin.config', { config: { nova_chave_hotmart: true } }).then(function (r) { telaIntegracoes(r); C.toast('Chave nova gerada.'); }, function (e) { C.toast(e.message, true); });
      });
    };
    C.$('#i-salvar').onclick = function (ev) {
      C.ocupado(ev.target, C.api('admin.config', { config: { hotmart_id: C.$('#i-id').value, hotmart_segredo: C.$('#i-seg').value, hotmart_basic: C.$('#i-basic').value } }))
        .then(function (r) { telaIntegracoes(r); C.toast('Credenciais salvas.'); });
    };
    const conf = C.$('#i-conferir');
    if (conf) conf.onclick = function (ev) { C.ocupado(ev.target, C.api('admin.hotmart.conferir')).then(function (r) { C.toast(r.erro || ('Conferidas ' + r.lidas + ' vendas · novas: ' + r.novas + ' · fora da conta: ' + r.fora), !!r.erro); }); };
    C.$('#i-gerais').onclick = function (ev) {
      C.ocupado(ev.target, C.api('admin.config', { config: { SITE_URL: C.$('#i-site').value, HOTMART_API_DIAS: C.$('#i-dias').value, TAXA_PCT: C.$('#i-taxa').value, TAXA_FIXA: C.$('#i-fixa').value } }))
        .then(function (r) { telaIntegracoes(r); C.toast('Salvo.'); });
    };
    C.$('#i-fila').onclick = function (ev) { C.ocupado(ev.target, C.api('admin.fila')).then(function (r) { C.toast(r.processados + ' processados.'); C.telas.admin('integracoes'); }); };
  }

  C.tabelaWebhooks = function (fila) {
    if (!fila || !fila.length) return '<div class="vazio">Nenhum webhook chegou ainda.</div>';
    const cor = { ok: 'verde', ignorado: 'cinza', erro: 'vermelho', pendente: 'laranja' };
    return '<div class="tabela-caixa"><table class="tabela"><thead><tr><th>Quando</th><th>Origem</th><th>Quem</th><th>Situação</th><th>O que aconteceu</th></tr></thead><tbody>' +
      fila.map(function (w) {
        return '<tr><td class="mini">' + C.dataBr(w.data, true) + '</td><td>' + (w.tipo === 'hotmart' ? 'Hotmart' : 'Formulário') + '</td><td class="mini">' + esc(w.ident) + '</td>' +
          '<td><span class="etq ' + (cor[w.status] || 'cinza') + '">' + esc(w.status) + '</span></td><td>' + esc(w.resultado) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  };
  C.ligarCopiar = function (raiz) { C.$$('[data-copiar]', raiz).forEach(function (b) { b.onclick = function () { C.copiar(b.dataset.copiar); }; }); };
})();

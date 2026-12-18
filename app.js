/* Interface da demo da sala de engenharia: painel lateral (resumo e fichas), busca, abas de vista e botões.
 * Lê os dados de window.DEMO_SALA (demo_sala_engenharia.js, gerado por tools/gerar_json.py) e conversa com a
 * cena 3D por window.DemoSala.cena (registrada em cena3d.js). Sem o 3D, painel e busca continuam funcionando.
 */
(function () {
  'use strict';
  const D = window.DEMO_SALA;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const fm = (v, c) => (c == null ? v.toFixed(2) : v.toFixed(c)).replace('.', ',');

  // ---------- fichas: um item por id ----------
  const COR = { Bancada: '#4cbc6b', Equipamento: '#86aee0', Rampa: '#f2c14e', 'Máquina': '#ff9d4d', Sala: '#9aa6a0', 'Ar-condicionado': '#7fd1e0', 'Elétrica': '#ff7a6b', 'Segurança': '#ff7a6b', 'Sinalização': '#f2c14e', 'Iluminação': '#e6e0b0' };
  const ITENS = {};
  function add(o, grupo, extra) {
    ITENS[o.id] = Object.assign({
      id: o.id, nome: o.nome, grupo, funcao: o.funcao, medidas: o.medidas || [], nota: o.nota || '',
      busca: norm([o.nome, o.funcao, o.busca, o.id, grupo].join(' ')), filhos: [], pai: null,
    }, extra || {});
  }
  D.bancadas.forEach((b) => {
    add(b, 'Bancada', { lado: b.lado });
    b.equipamentos.forEach((e) => { add(e, 'Equipamento', { pai: b.id }); ITENS[b.id].filhos.push(e.id); ITENS[e.id].busca += ' ' + norm(b.nome); });
  });
  const S = D.sala;
  add(S.portao, 'Sala'); add(S.porta_pessoas, 'Sala');
  S.ar_condicionado.forEach((a) => add(a, 'Ar-condicionado'));
  add(S.quadro_eletrico, 'Elétrica');
  S.extintores.forEach((e) => add(e, 'Segurança'));
  S.placas.forEach((p) => add(p, 'Sinalização'));
  add(S.luminarias, 'Iluminação');
  S.equipamentos_piso.forEach((t) => add(t, 'Equipamento'));
  add(D.rampa, 'Rampa');
  D.rampa.partes.forEach((p) => { add(p, 'Rampa', { pai: D.rampa.id }); ITENS[D.rampa.id].filhos.push(p.id); });
  D.maquinas.forEach((m) => add(m, 'Máquina'));
  const ORDEM = Object.keys(ITENS);

  const app = window.DemoSala = {
    D, ITENS, cena: null,
    st: { sel: null, matches: null, q: '' },
  };

  // ---------- topo e aviso ----------
  const meta = D.meta;
  $('#meta').innerHTML = [
    `Sala ${fm(S.largura_x)} × ${fm(S.profundidade_z)} m, pé-direito ${fm(S.pe_direito)} m`,
    `${D.bancadas.length} bancadas`,
    `Data ${meta.data.split('-').reverse().join('/')}`,
    'Proposta fictícia',
  ].map((t) => `<span>${esc(t)}</span>`).join('');
  $('#aviso').innerHTML = `<b>Proposta visual.</b> <span>Rampa, guarda-corpo e capacidade precisam ser validados pela engenharia e pela segurança do trabalho (NR-11 e NR-12) antes de construir. Medidas e modelos de máquina são assumidos.</span>`;

  // ---------- painel ----------
  const painel = $('#painel');
  const corVar = (g) => `style="--zc:${COR[g] || '#9aa6a0'}"`;
  function botaoLista(id) {
    const it = ITENS[id];
    const achado = app.st.matches && app.st.matches.has(id) ? ' achado' : '';
    const tag = it.grupo === 'Bancada' ? `<span class="cid">${esc(it.id)}</span>` : `<span class="cid">${esc(it.id.length > 9 ? it.grupo.slice(0, 3).toUpperCase() : it.id)}</span>`;
    return `<button type="button" class="lista-btn${achado}" data-id="${esc(id)}" ${corVar(it.grupo)}>${tag}<span><b>${esc(it.nome)}</b><small>${esc(it.grupo)}</small></span></button>`;
  }
  function resumo() {
    const R = D.rampa, G = S.portao;
    const A = D.bancadas.filter((b) => b.lado === 'A'), B = D.bancadas.filter((b) => b.lado === 'B');
    const maior = Math.max.apply(null, D.maquinas.map((m) => m.largura));
    const alt = D.meta.alternativas_manutencao.map((a) => `<tr><td>${esc(a.nome)}</td><td>${esc(a.sala)}</td><td>${esc(a.acesso_inferior)}</td></tr>`).join('');
    const info = app.st.matches ? `<div class="busca-info"><span>${app.st.matches.size} ${app.st.matches.size === 1 ? 'item destacado' : 'itens destacados'} em amarelo no 3D para “${esc(app.st.q)}”</span><button type="button" id="limparBusca">Limpar</button></div>` : '';
    painel.innerHTML = `
      <div class="p-sec">
        ${info}
        <h2>Resumo da proposta</h2>
        <div class="tiles">
          <div class="tile"><b>${fm(S.largura_x)} × ${fm(S.profundidade_z)} m</b><span>sala, pé-direito ${fm(S.pe_direito)} m</span></div>
          <div class="tile"><b>${D.bancadas.length}</b><span>bancadas: ${A.length} eletrônica, ${B.length} livres</span></div>
          <div class="tile"><b>+${fm(R.altura)} m</b><span>rampa de ${fm(R.comprimento_total)} m, 12%</span></div>
          <div class="tile"><b>${fm(G.largura)} × ${fm(G.altura)} m</b><span>portão para máquina de ${fm(maior)} m</span></div>
        </div>
      </div>
      <div class="p-sec"><h3>Lado A · eletrônica, testes e automação</h3>${A.map((b) => botaoLista(b.id)).join('')}${botaoLista('TESTADOR')}</div>
      <div class="p-sec"><h3>Lado B · bancadas livres</h3>${B.map((b) => botaoLista(b.id)).join('')}</div>
      <div class="p-sec"><h3>Rampa de manutenção</h3>${botaoLista('RAMPA')}${R.partes.map((p) => botaoLista(p.id)).join('')}</div>
      <div class="p-sec"><h3>Máquinas</h3>${D.maquinas.map((m) => botaoLista(m.id)).join('')}</div>
      <div class="p-sec"><h3>Sala</h3>${[G.id, S.porta_pessoas.id].concat(S.ar_condicionado.map((a) => a.id), [S.quadro_eletrico.id], S.extintores.map((e) => e.id), S.placas.map((p) => p.id), [S.luminarias.id]).map(botaoLista).join('')}</div>
      <div class="p-sec"><h3>Rampa, fosso ou elevador</h3>
        <table class="alt-tab"><tr><th>Alternativa</th><th>Sala</th><th>Acesso por baixo</th></tr>${alt}</table>
        <p class="small mut">Fosso: avaliar NR-33 se for espaço confinado. Elevador: ancoragem e laudo NR-12. Em 10 × 8 m só cabem fosso ou elevador.</p>
      </div>
      <div class="p-sec"><p class="small mut">${esc(meta.observacao_seguranca)}</p></div>`;
  }
  function ficha(id) {
    const it = ITENS[id];
    if (!it) return resumo();
    const st = app.cena ? app.cena.estado() : {};
    const med = it.medidas.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
    const filhos = it.filhos.length ? `<h3 style="margin-top:14px">${it.grupo === 'Bancada' ? 'Equipamentos nesta bancada' : 'Partes'}</h3>${it.filhos.map(botaoLista).join('')}` : '';
    const pai = it.pai ? `<button type="button" class="voltar" data-id="${esc(it.pai)}" style="margin:12px 0 0">↑ ${esc(ITENS[it.pai].nome)}</button>` : '';
    const acoes = ['<button type="button" data-acao="ver">Ver no 3D</button>'];
    if (id === 'PORTAO') acoes.push(`<button type="button" data-acao="portao">${st.portao ? 'Fechar' : 'Abrir'} portão</button>`);
    if (id === 'PORTA') acoes.push(`<button type="button" data-acao="porta">${st.porta ? 'Fechar' : 'Abrir'} porta</button>`);
    if (id === 'RAMPA' || id.startsWith('MAQ-')) acoes.push(`<button type="button" data-acao="subir">${st.sobe ? 'Descer' : 'Subir'} a máquina</button>`);
    if (id.startsWith('MAQ-') && st.maquina !== id) acoes.push('<button type="button" data-acao="alternar">Mostrar esta máquina</button>');
    painel.innerHTML = `
      <div class="p-sec p-head ficha" ${corVar(it.grupo)}>
        <button type="button" class="voltar" id="voltar">← Resumo</button><br>
        <span class="chip">${esc(it.grupo)}${it.lado ? ' · lado ' + it.lado : ''}</span>
        <h2>${esc(it.nome)}</h2>
        <p class="fn">${esc(it.funcao)}</p>
        <dl class="med">${med}</dl>
        ${it.nota ? `<div class="nota">${esc(it.nota)}</div>` : ''}
        <div class="acoes-ficha">${acoes.join('')}</div>
        ${filhos}${pai}
      </div>`;
  }
  function pintar() { if (app.st.sel) ficha(app.st.sel); else resumo(); }
  painel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.id) { app.selecionar(b.dataset.id, true); return; }
    if (b.id === 'voltar') { app.limparSelecao(); return; }
    if (b.id === 'limparBusca') { limparBusca(); return; }
    const c = app.cena, id = app.st.sel;
    if (b.dataset.acao === 'ver') { if (c) c.focar(id); }
    else if (b.dataset.acao === 'portao') { if (c) c.portao(); }
    else if (b.dataset.acao === 'porta') { if (c) c.porta(); }
    else if (b.dataset.acao === 'subir') { if (c) c.maquina(); }
    else if (b.dataset.acao === 'alternar') { if (c) { while (c.estado().maquina !== id) c.alternarMaquina(); } }
  });

  // ---------- seleção ----------
  app.selecionar = function (id, foco) {
    if (!ITENS[id]) return;
    app.st.sel = id;
    if (app.cena) app.cena.selecionar(id, foco);
    pintar();
    painel.scrollTop = 0;
  };
  app.limparSelecao = function () {
    app.st.sel = null;
    if (app.cena) app.cena.selecionar(null);
    pintar();
  };
  app.dica = (id) => (ITENS[id] ? `<b>${esc(ITENS[id].nome)}</b><br><small>${esc(ITENS[id].grupo)} · clique para a ficha</small>` : null);
  const tip = $('#tooltip');
  app.tooltip = function (html, x, y) {
    if (!html) { tip.hidden = true; return; }
    tip.innerHTML = html; tip.hidden = false;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.min(window.innerWidth - w - 8, x + 14) + 'px';
    tip.style.top = Math.min(window.innerHeight - h - 8, y + 16) + 'px';
  };

  // ---------- busca ----------
  const inp = $('#busca'), res = $('#resultados'), lim = $('#limpar');
  let achados = [], ativo = -1;
  function buscar(q) {
    const toks = norm(q).split(/\s+/).filter(Boolean);
    if (!toks.length) return [];
    return ORDEM.filter((id) => toks.every((t) => ITENS[id].busca.includes(t)));
  }
  function limparBusca() {
    inp.value = ''; app.st.q = ''; app.st.matches = null; achados = []; res.hidden = true; lim.hidden = true;
    if (app.cena) app.cena.destacarBusca(null);
    pintar();
  }
  function atualizarBusca() {
    const q = inp.value;
    lim.hidden = !q;
    achados = buscar(q);
    app.st.q = q.trim();
    app.st.matches = achados.length ? new Set(achados) : null;
    ativo = -1;
    if (!q.trim()) { res.hidden = true; app.st.matches = null; if (app.cena) app.cena.destacarBusca(null); pintar(); return; }
    res.hidden = false;
    res.innerHTML = achados.length
      ? `<li class="r-cab">${achados.length} ${achados.length === 1 ? 'resultado' : 'resultados'} · destacados em amarelo no 3D</li>` +
        achados.slice(0, 40).map((id, i) => `<li><button type="button" data-id="${esc(id)}" data-i="${i}"><span class="cid" style="background:${COR[ITENS[id].grupo] || '#ccc'}">${esc(ITENS[id].id.length > 9 ? '•' : ITENS[id].id)}</span><span><b>${esc(ITENS[id].nome)}</b><br><small>${esc(ITENS[id].grupo)}${ITENS[id].pai ? ' · ' + esc(ITENS[ITENS[id].pai].nome) : ''}</small></span><span></span></button></li>`).join('')
      : '<li class="r-cab">Nada encontrado. Tente “fonte”, “solda”, “CLP”, “rampa”, “extintor”…</li>';
    if (app.cena) app.cena.destacarBusca(app.st.matches);
    pintar();
  }
  inp.addEventListener('input', atualizarBusca);
  inp.addEventListener('keydown', (e) => {
    const bs = [...res.querySelectorAll('button')];
    if (e.key === 'ArrowDown' && bs.length) { e.preventDefault(); ativo = Math.min(bs.length - 1, ativo + 1); }
    else if (e.key === 'ArrowUp' && bs.length) { e.preventDefault(); ativo = Math.max(0, ativo - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); const id = achados[ativo >= 0 ? ativo : 0]; if (id) { res.hidden = true; app.selecionar(id, true); } return; }
    else if (e.key === 'Escape') { limparBusca(); return; }
    else return;
    bs.forEach((b, i) => b.classList.toggle('ativo', i === ativo));
    if (bs[ativo]) bs[ativo].scrollIntoView({ block: 'nearest' });
  });
  res.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) { res.hidden = true; app.selecionar(b.dataset.id, true); }
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.busca')) res.hidden = true; });
  inp.addEventListener('focus', () => { if (inp.value.trim() && achados.length) res.hidden = false; });
  lim.addEventListener('click', () => { limparBusca(); inp.focus(); });

  // ---------- botões e abas ----------
  const bPortao = $('#btnPortao'), bPorta = $('#btnPorta'), bMaq = $('#btnMaquina'), bAlt = $('#btnAlterna'), bCotas = $('#btnCotas');
  const rot = (b, txt, press) => { b.querySelector('span').textContent = txt; if (press !== undefined) b.setAttribute('aria-pressed', press ? 'true' : 'false'); };
  app.estadoMudou = function () {
    const c = app.cena;
    if (!c) return;
    const e = c.estado();
    rot(bPortao, e.portao ? 'Fechar portão' : 'Abrir portão', e.portao);
    rot(bPorta, e.porta ? 'Fechar porta' : 'Abrir porta', e.porta);
    rot(bMaq, e.sobe ? 'Descer máquina' : 'Subir máquina', e.sobe);
    rot(bAlt, 'Máquina: ' + (e.maquina === 'MAQ-RET' ? 'retrátil' : 'empilhadeira'));
    rot(bCotas, e.cotas ? 'Ocultar cotas' : 'Mostrar cotas', e.cotas);
    if (app.st.sel && /^(PORTAO|PORTA|RAMPA|MAQ-)/.test(app.st.sel)) pintar();
  };
  bPortao.addEventListener('click', () => app.cena && app.cena.portao());
  bPorta.addEventListener('click', () => app.cena && app.cena.porta());
  bMaq.addEventListener('click', () => app.cena && app.cena.maquina());
  bAlt.addEventListener('click', () => app.cena && app.cena.alternarMaquina());
  bCotas.addEventListener('click', () => app.cena && app.cena.cotas());
  document.querySelectorAll('.zoom button').forEach((b) => b.addEventListener('click', () => {
    if (!app.cena) return;
    if (b.dataset.zoom === 'reset') { app.cena.reset(); marcarAba('geral'); } else app.cena.zoom(parseFloat(b.dataset.zoom));
  }));
  function marcarAba(nome) { document.querySelectorAll('#abas button').forEach((b) => b.classList.toggle('ativa', b.dataset.preset === nome)); }
  document.querySelectorAll('#abas button').forEach((b) => b.addEventListener('click', () => {
    marcarAba(b.dataset.preset);
    if (app.cena) app.cena.preset(b.dataset.preset);
  }));

  // ---------- ciclo de vida da cena ----------
  app.cenaPronta = function () {
    $('#carregando').hidden = true;
    app.estadoMudou();
    // links de teste: #vista=rampa, #id=A1
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.get('vista')) { marcarAba(h.get('vista')); app.cena.preset(h.get('vista')); }
    if (h.get('id')) app.selecionar(h.get('id'), !h.get('vista'));
    if (h.get('maquina') === 'sobe') app.cena.maquina(true);
  };
  app.cenaFalhou = function (e) {
    $('#carregando').hidden = true;
    const el = $('#erro3d');
    el.hidden = false;
    el.innerHTML = `<div><b>O modelo 3D não carregou.</b><br>O Three.js vem da internet (cdn.jsdelivr.net). Confira a conexão e recarregue a página.<br>A lista, a busca e as fichas ao lado continuam funcionando.<br><small class="mut">${esc(e && e.message ? e.message : e)}</small></div>`;
    $('#acoes').hidden = true;
  };
  pintar();
})();

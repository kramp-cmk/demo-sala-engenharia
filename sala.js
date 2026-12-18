/* Sala fechada: piso epóxi com faixas amarelas, quatro paredes (translúcidas quando a câmera está do lado de fora),
 * forro com luminárias LED, portão seccional animado, porta de pessoas, ar-condicionado split, quadro elétrico,
 * extintores e placas de sinalização. Registra em window.SalaModelo.
 */
(function () {
  'use strict';
  function criar(THREE, U, D) {
    const S = D.sala, X = S.largura_x, Z = S.profundidade_z, H = S.pe_direito, T = S.espessura_parede;
    const g = new THREE.Group();
    const g_ = S.portao, pp = S.porta_pessoas;

    // ---------- piso e entorno ----------
    const rnd = (a, b) => a + Math.random() * (b - a);
    const tConc = U.tex(512, 512, (c) => {
      c.fillStyle = '#4d524f'; c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 9000; i++) { const v = 60 + Math.random() * 50; c.fillStyle = `rgba(${v},${v + 3},${v},${0.12 + Math.random() * 0.2})`; c.fillRect(rnd(0, 512), rnd(0, 512), rnd(1, 3), rnd(1, 3)); }
      c.strokeStyle = 'rgba(20,24,22,.35)'; c.lineWidth = 2; c.strokeRect(0, 0, 512, 512);
    }, { repetir: [14, 14] });
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ map: tConc, roughness: 0.92 }));
    chao.rotation.x = -Math.PI / 2; chao.position.set(X / 2, -0.03, Z / 2); chao.receiveShadow = true;
    g.add(chao);

    const tEpox = U.tex(512, 512, (c) => {
      c.fillStyle = '#8e9693'; c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 5000; i++) { const v = 130 + Math.random() * 30; c.fillStyle = `rgba(${v},${v + 4},${v + 2},0.18)`; c.fillRect(rnd(0, 512), rnd(0, 512), rnd(1, 2.5), rnd(1, 2.5)); }
      c.strokeStyle = 'rgba(40,46,44,.25)'; c.lineWidth = 1.5; c.strokeRect(0, 0, 512, 512);
    }, { repetir: [6, 4] });
    const piso = new THREE.Mesh(new THREE.BoxGeometry(X, 0.05, Z), new THREE.MeshStandardMaterial({ map: tEpox, roughness: 0.38, metalness: 0.05 }));
    piso.position.set(X / 2, -0.025, Z / 2); piso.receiveShadow = true;
    g.add(piso);

    // faixas amarelas de circulação e centro livre (plano de cima)
    const amar = U.mat('#e6b31e', 0.65, 0);
    const faixa = (x0, z0, x1, z1) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.abs(x1 - x0) || 0.1, Math.abs(z1 - z0) || 0.1), amar);
      m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0.004, (z0 + z1) / 2); m.receiveShadow = true; g.add(m); return m;
    };
    const B = D.bancadas.filter((b) => b.lado === 'A')[0].posicao_3d, Bx1 = D.bancadas.filter((b) => b.lado === 'A').slice(-1)[0].posicao_3d.x1;
    faixa(B.x0, B.profundidade + 0.9, Bx1, B.profundidade + 0.9 + 0.1);          // faixa de trabalho, lado A
    faixa(B.x0, Z - B.profundidade - 0.9 - 0.1, Bx1, Z - B.profundidade - 0.9);   // faixa de trabalho, lado B
    const R = D.rampa, rz0 = R.z0 - 0.3, rz1 = R.z0 + R.largura_externa + 0.3, rx0 = R.x0 - 0.3, rx1 = R.plataforma.x0 + R.plataforma.comprimento + 0.3;
    faixa(rx0, rz0, rx1, rz0 + 0.1); faixa(rx0, rz1 - 0.1, rx1, rz1); faixa(rx1 - 0.1, rz0, rx1, rz1); // centro da rampa demarcado
    for (let k = 0; k < 3; k++) {                                                   // chevrons de entrada alinhados ao portão
      const cx = 0.55 + k * 0.45, zc = g_.centro;
      const ch = new THREE.Shape(); ch.moveTo(0, 0); ch.lineTo(0.28, 0.3); ch.lineTo(0.28, 0.5); ch.lineTo(0, 0.2); ch.lineTo(-0.28, 0.5); ch.lineTo(-0.28, 0.3); ch.closePath();
      const m = new THREE.Mesh(new THREE.ShapeGeometry(ch), amar);
      m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.PI / 2; m.position.set(cx, 0.004, zc); g.add(m);
    }

    // ---------- paredes ----------
    const paredes = {};
    const nova = (cor) => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.85, transparent: true, opacity: 1 });
    function parede(nome, cor) { paredes[nome] = { mat: nova(cor), meshes: [], alvo: 1 }; return paredes[nome]; }
    function peca(nome, w, h, d, x, y, z) {
      const p = paredes[nome];
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), p.mat);
      m.position.set(x, y, z); m.receiveShadow = true; m.userData.parede = nome; g.add(m); p.meshes.push(m); return m;
    }
    parede('norte', '#d6dbd8'); parede('sul', '#d6dbd8'); parede('oeste', '#d6dbd8'); parede('leste', '#d6dbd8');
    parede('teto', '#e4e8e6');
    const xL = X + 2 * T;
    peca('norte', xL, H, T, X / 2, H / 2, -T / 2);
    // sul, com o vão da porta de pessoas
    const px0 = pp.x0, px1 = pp.x0 + pp.largura;
    peca('sul', px0 + T, H, T, (-T + px0) / 2, H / 2, Z + T / 2);
    peca('sul', X + T - px1, H, T, (px1 + X + T) / 2, H / 2, Z + T / 2);
    peca('sul', pp.largura, H - pp.altura, T, (px0 + px1) / 2, pp.altura + (H - pp.altura) / 2, Z + T / 2);
    // leste
    peca('leste', T, H, Z, X + T / 2, H / 2, Z / 2);
    // oeste, com o vão do portão
    const gz0 = g_.centro - g_.largura / 2, gz1 = g_.centro + g_.largura / 2;
    peca('oeste', T, H, gz0, -T / 2, H / 2, gz0 / 2);
    peca('oeste', T, H, Z - gz1, -T / 2, H / 2, (gz1 + Z) / 2);
    peca('oeste', T, H - g_.altura, g_.largura, -T / 2, g_.altura + (H - g_.altura) / 2, g_.centro);
    // forro / laje
    const teto = peca('teto', xL, 0.15, Z + 2 * T, X / 2, H + 0.075, Z / 2);
    // faixa de proteção (rodapé escuro) por dentro, sempre visível
    const rod = U.mat('#2c3431', 0.8, 0);
    U.box(X, 0.12, 0.03, rod, X / 2, 0.06, 0.015, g, false);
    U.box(X, 0.12, 0.03, rod, X / 2, 0.06, Z - 0.015, g, false);
    U.box(0.03, 0.12, Z, rod, X - 0.015, 0.06, Z / 2, g, false);
    const lz = gz0;
    U.box(0.03, 0.12, lz, rod, 0.015, 0.06, lz / 2, g, false);
    U.box(0.03, 0.12, Z - gz1, rod, 0.015, 0.06, (gz1 + Z) / 2, g, false);

    // ---------- luminárias LED + luz do ambiente ----------
    const lum = new THREE.Group();
    const L = S.luminarias;
    for (let i = 0; i < L.colunas; i++) for (let j = 0; j < L.linhas; j++) {
      const lg = new THREE.Group();
      U.box(L.dim.l, 0.04, L.dim.p, U.mat('#dfe3e1', 0.5, 0.2), 0, 0, 0, lg, false);
      U.box(L.dim.l - 0.06, 0.012, L.dim.p - 0.06, U.emissivo('#fff7e6', 2.2), 0, -0.026, 0, lg, false);
      lg.position.set((i + 0.5) * X / L.colunas, H - 0.03, (j + 0.5) * Z / L.linhas);
      lum.add(lg);
    }
    U.registrar(L.id, lum);
    g.add(lum);
    const luzes = [];
    [[3.1, 2.0], [9.4, 2.0], [3.1, 6.0], [9.4, 6.0]].forEach(([x, z]) => {
      const pl = new THREE.PointLight('#fff1dc', 9, 15, 1.6);
      pl.position.set(x, H - 0.4, z); g.add(pl); luzes.push(pl);
    });

    // ---------- portão seccional ----------
    const gate = { prog: 0, paineis: [], mat: nova('#c9d0d5') };
    const gg = new THREE.Group();
    const nP = g_.paineis, hP = g_.altura / nP;
    const visor = U.mat('#16222b', 0.15, 0.3);
    for (let i = 0; i < nP; i++) {
      const pg = new THREE.Group();
      const corpo = new THREE.Mesh(new THREE.BoxGeometry(0.06, hP - 0.012, g_.largura - 0.05), gate.mat);
      corpo.castShadow = true; pg.add(corpo);
      if (i === 3) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.07, hP * 0.45, g_.largura * 0.8), visor); pg.add(v); }
      const nerv = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.03, g_.largura - 0.05), U.mat('#9aa3a8', 0.5, 0.2)); nerv.position.y = -hP * 0.3; pg.add(nerv);
      gate.paineis.push(pg); gg.add(pg);
    }
    // batentes laterais amarelos e trilho
    U.box(0.12, g_.altura, 0.1, amar, -0.1, g_.altura / 2, gz0 - 0.05, g);
    U.box(0.12, g_.altura, 0.1, amar, -0.1, g_.altura / 2, gz1 + 0.05, g);
    U.registrar(g_.id, gg);
    g.add(gg);
    const CAMINHO = 3.3; // altura onde o painel vira horizontal sob o forro
    gate.set = function (p) {
      gate.prog = p;
      const e = p * p * (3 - 2 * p);
      gate.paineis.forEach((pn, i) => {
        const dd = (i + 0.5) * hP + e * (CAMINHO + 0.4); // distância percorrida ao longo do trilho
        pn.rotation.set(0, 0, 0);
        if (dd <= CAMINHO - 0.3) pn.position.set(-T * 0.5, dd, g_.centro);
        else if (dd >= CAMINHO + 0.3) { pn.position.set(0.15 + (dd - CAMINHO - 0.3), CAMINHO + 0.02, g_.centro); pn.rotation.z = Math.PI / 2; }
        else { const k = (dd - (CAMINHO - 0.3)) / 0.6; pn.position.set(-T * 0.5 + k * (0.15 + T * 0.5), dd - k * 0.28, g_.centro); pn.rotation.z = k * Math.PI / 2; }
      });
    };
    gate.set(0);

    // ---------- porta de pessoas ----------
    const porta = { prog: 0, pivo: new THREE.Group() };
    porta.pivo.position.set(px0, 0, Z + T / 2);
    const folha = new THREE.Group();
    U.box(pp.largura - 0.04, pp.altura - 0.04, 0.05, U.mat('#3f4c56', 0.5, 0.3), pp.largura / 2, pp.altura / 2, 0, folha);
    U.box(0.38, 0.9, 0.06, U.mat('#9ec6e0', 0.08, 0.1, { transparent: true, opacity: 0.55 }), pp.largura / 2, pp.altura * 0.68, 0, folha, false);
    U.box(0.025, 0.025, 0.2, U.mat('#c8ccd0', 0.3, 0.8), pp.largura - 0.1, 1.0, 0, folha);
    porta.pivo.add(folha);
    U.registrar(pp.id, porta.pivo);
    g.add(porta.pivo);
    U.box(pp.largura + 0.1, 0.05, T + 0.02, U.mat('#8a9399', 0.5, 0.4), (px0 + px1) / 2, pp.altura + 0.025, Z + T / 2, g);
    porta.set = function (p) { porta.prog = p; porta.pivo.rotation.y = -(p * p * (3 - 2 * p)) * 1.75; };

    // ---------- ar-condicionado ----------
    const branco = U.mat('#eef0ef', 0.45, 0), cinza = U.mat('#9fa7ab', 0.5, 0.3), cobre = U.mat('#b87333', 0.35, 0.8);
    S.ar_condicionado.forEach((a) => {
      const gr = new THREE.Group();
      const cz = (a.z0 + a.z1) / 2;
      if (a.tipo === 'evaporadora') {
        const { l, p, a: h } = a.dim; // l ao longo da parede (z)
        U.box(p, h, l, branco, X - p / 2, a.y0 + h / 2, cz, gr);
        U.box(p * 0.5, 0.05, l * 0.9, U.mat('#2c3236', 0.5, 0.2), X - p + 0.02, a.y0 + 0.07, cz, gr);        // grade de saída
        U.box(0.01, 0.025, 0.09, U.emissivo('#58d68d', 1.5), X - p - 0.002, a.y0 + h * 0.7, cz + l * 0.38, gr, false); // led
        U.box(0.07, 0.1, 0.07, branco, X - p / 2, a.y0 - 0.05, cz + l * 0.32, gr);
      } else {
        const { l, p, a: h } = a.dim; // l = profundidade (x), p = comprimento (z)
        const cx = X + T + 0.1 + l / 2;
        U.box(l, h, p, U.mat('#d9dddc', 0.55, 0.2), cx, a.y0 + h / 2, cz, gr);
        U.cil(0.26, 0.02, U.mat('#1d2326', 0.5, 0.4), cx + l / 2 + 0.005, a.y0 + h / 2, cz, gr, 'x', 28);
        for (let k = 0; k < 3; k++) U.cil(0.14 + k * 0.05, 0.022, cinza, cx + l / 2 + 0.012, a.y0 + h / 2, cz, gr, 'x', 28).scale.set(1, 1, 1);
        U.box(0.06, 0.5, 0.06, cinza, cx, a.y0 - 0.25, cz - p * 0.4, gr);
        U.box(0.06, 0.5, 0.06, cinza, cx, a.y0 - 0.25, cz + p * 0.4, gr);
      }
      U.registrar(a.id, gr);
      g.add(gr);
    });
    S.ar_condicionado.filter((a) => a.tipo === 'evaporadora').forEach((a, i) => {   // tubulação de cobre pela parede até a condensadora
      const cz = (a.z0 + a.z1) / 2 + 0.3, gr = new THREE.Group();
      U.cil(0.018, X + T + 0.4 - (X - 0.2), cobre, (X - 0.2 + X + T + 0.4) / 2, 2.5, cz, gr, 'x', 8);
      const cd = S.ar_condicionado.find((c) => c.tipo === 'condensadora' && Math.abs(c.z0 - a.z0) < 0.01);
      if (cd) U.cil(0.018, 2.5 - (cd.y0 + cd.dim.a), cobre, X + T + 0.4, (2.5 + cd.y0 + cd.dim.a) / 2, cz, gr, 'y', 8);
      g.add(gr);
    });

    // ---------- quadro elétrico ----------
    const q = S.quadro_eletrico;
    const qg = new THREE.Group();
    const qcz = (q.z0 + q.z1) / 2;
    U.box(q.profundidade, q.y1 - q.y0, q.z1 - q.z0, U.mat('#8b949a', 0.45, 0.4), X - q.profundidade / 2, (q.y0 + q.y1) / 2, qcz, qg);
    U.box(0.015, q.y1 - q.y0 - 0.1, (q.z1 - q.z0) / 2 - 0.05, U.mat('#a7b0b5', 0.4, 0.4), X - q.profundidade - 0.006, (q.y0 + q.y1) / 2, qcz - (q.z1 - q.z0) / 4, qg);
    U.box(0.015, q.y1 - q.y0 - 0.1, (q.z1 - q.z0) / 2 - 0.05, U.mat('#a7b0b5', 0.4, 0.4), X - q.profundidade - 0.006, (q.y0 + q.y1) / 2, qcz + (q.z1 - q.z0) / 4, qg);
    U.box(0.03, 0.12, 0.03, U.mat('#2b3236', 0.4, 0.6), X - q.profundidade - 0.02, (q.y0 + q.y1) / 2, qcz, qg);
    U.cil(0.03, H - q.y1, U.mat('#7c858a', 0.5, 0.6), X - q.profundidade / 2, (H + q.y1) / 2, qcz, qg, 'y', 10); // eletroduto até o forro
    U.registrar(q.id, qg);
    g.add(qg);

    // ---------- extintores e placas ----------
    S.extintores.forEach((e) => {
      const eg = new THREE.Group();
      U.cil(0.075, 0.42, U.mat('#c8261f', 0.4, 0.2), 0, 0.21, 0, eg, 'y', 18);
      U.cil(0.03, 0.06, U.mat('#1b1f21', 0.4, 0.5), 0, 0.45, 0, eg, 'y', 10);
      U.box(0.04, 0.05, 0.1, U.mat('#1b1f21', 0.4, 0.5), 0, 0.5, 0.04, eg);
      U.tubo([[0.04, 0.44, 0.0], [0.13, 0.36, 0.0], [0.12, 0.2, 0.0]], 0.008, U.mat('#1b1f21', 0.6, 0), eg);
      const dx = e.parede === 'oeste' ? 0.09 : 0, dz = e.parede === 'sul' ? -0.09 : 0;
      eg.position.set(e.x + dx, e.y0, e.z + dz);
      U.registrar(e.id, eg);
      g.add(eg);
      const t = U.tex(128, 128, (c, w, h) => {
        c.fillStyle = '#c8261f'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.fillRect(54, 20, 20, 56); c.fillRect(44, 20, 40, 10);
        c.beginPath(); c.arc(64, 94, 16, 0, 7); c.fill(); c.font = '800 19px sans-serif'; c.textAlign = 'center'; c.fillText('EXTINTOR', w / 2, 124);
      });
      const placa = U.plano(0.26, 0.26, t, e.x + (e.parede === 'oeste' ? 0.01 : 0), e.y0 + 0.95, e.z + (e.parede === 'sul' ? -0.01 : 0));
      U.paraDentro(placa, e.parede);
      U.registrar(e.id, placa);
      g.add(placa);
    });
    const FUNDO = { amarelo: ['#f2c31b', '#111'], verde: ['#1b8a4b', '#fff'], azul: ['#1d5fb0', '#fff'] };
    S.placas.forEach((p) => {
      const [bg, fg] = FUNDO[p.cor];
      const w = p.id === 'PL-CAP' ? 0.8 : p.id === 'PL-SAIDA' ? 0.3 : 0.4, h = p.id === 'PL-CAP' ? 0.5 : p.id === 'PL-SAIDA' ? 0.15 : 0.3;
      const t = U.tex(512, Math.round(512 * h / w), (c, cw, ch) => {
        c.fillStyle = bg; c.fillRect(0, 0, cw, ch);
        c.strokeStyle = fg; c.lineWidth = 8; c.strokeRect(10, 10, cw - 20, ch - 20);
        c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
        const linhas = p.id === 'PL-CAP' ? ['CAPACIDADE MÁX.', '5.000 kg', 'INCLINAÇÃO 12%', 'PROPOSTA · VALIDAR'] : p.texto.split(' ');
        const tam = p.id === 'PL-SAIDA' ? 70 : p.id === 'PL-CAP' ? 56 : 68;
        linhas.forEach((ln, i) => {
          c.font = `800 ${p.id === 'PL-CAP' && i === 1 ? 92 : tam * (linhas.length > 2 ? 0.8 : 1)}px sans-serif`;
          c.fillText(ln, cw / 2, ch * (i + 1) / (linhas.length + 1));
        });
        if (p.id === 'PL-ELET') { c.beginPath(); c.moveTo(cw / 2, 30); c.lineTo(cw / 2 + 36, 90); c.lineTo(cw / 2 - 36, 90); c.closePath(); c.stroke(); }
      });
      const m = U.plano(w, h, t, p.x, p.y, p.z);
      U.paraDentro(m, p.parede);
      U.registrar(p.id, m);
      g.add(m);
    });

    return {
      grupo: g, paredes, gate, porta, luzes, lum,
      clicaveis() { const l = []; g.traverse((o) => { if (o.isMesh && o.userData.id) l.push(o); }); return l; },
    };
  }
  window.SalaModelo = { criar };
})();

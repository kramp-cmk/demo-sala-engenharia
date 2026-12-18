/* Rampa de manutenção com plataforma (chapa xadrez, faixas zebradas, guarda-corpo com rodapé, batentes e calços)
 * e os modelos simples da empilhadeira contrabalançada e da retrátil, com a função de colocar a máquina na rampa.
 * Máquinas: origem na traseira, frente em +x (para o fim da plataforma), y = 0 no contato das rodas.
 */
(function () {
  'use strict';
  function criar(THREE, U, D) {
    const R = D.rampa, g = new THREE.Group();
    const x0 = R.x0, z0 = R.z0, w = R.largura_externa, pf = R.plataforma, xEnd = pf.x0 + pf.comprimento;
    const zc = z0 + w / 2;
    const amarelo = U.mat('#e3b01b', 0.5, 0.1);

    function hAt(x) {
      if (x <= x0) return 0;
      for (const t of R.trechos) if (x <= t.x1) return t.h0 + (t.h1 - t.h0) * ((x - t.x0) / (t.x1 - t.x0));
      return R.altura;
    }

    // ---------- texturas ----------
    const zebra = U.tex(128, 128, (c, cw, ch) => {
      c.fillStyle = '#e8b81c'; c.fillRect(0, 0, cw, ch); c.fillStyle = '#16191a';
      for (let i = -4; i < 8; i++) { c.beginPath(); c.moveTo(i * 32, ch); c.lineTo(i * 32 + 16, ch); c.lineTo(i * 32 + 16 + ch, 0); c.lineTo(i * 32 + ch, 0); c.closePath(); c.fill(); }
    }, { repetir: [1, 1] });
    zebra.wrapS = zebra.wrapT = THREE.RepeatWrapping;
    const xadrez = U.tex(128, 128, (c, cw, ch) => {
      c.fillStyle = '#5c6368'; c.fillRect(0, 0, cw, ch);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        c.save(); c.translate(i * 32 + 16, j * 32 + 16); c.rotate(((i + j) % 2 ? 1 : -1) * Math.PI / 4);
        c.fillStyle = '#2f3437'; c.fillRect(-10, -2, 22, 6); c.fillStyle = '#a9b0b4'; c.fillRect(-11, -4, 22, 6); c.restore();
      }
    });
    xadrez.wrapS = xadrez.wrapT = THREE.RepeatWrapping;
    const matXadrez = new THREE.MeshStandardMaterial({ map: xadrez, roughness: 0.45, metalness: 0.6 });
    const matZebra = new THREE.MeshStandardMaterial({ map: zebra, roughness: 0.6 });

    // ---------- corpo (perfil extrudado) + superfícies de chapa xadrez ----------
    const corpo = new THREE.Group();
    const sh = new THREE.Shape();
    sh.moveTo(x0, 0);
    R.trechos.forEach((t) => sh.lineTo(t.x1, t.h1));
    sh.lineTo(xEnd, R.altura); sh.lineTo(xEnd, 0); sh.closePath();
    const eg = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false });
    eg.translate(0, 0, z0);
    const mc = new THREE.Mesh(eg, matZebra);
    mc.castShadow = mc.receiveShadow = true;
    corpo.add(mc);
    const secoes = R.trechos.map((t) => [t.x0, t.h0, t.x1, t.h1]).concat([[pf.x0, R.altura, xEnd, R.altura]]);
    secoes.forEach(([xa, ha, xb, hb]) => {
      const d = Math.hypot(xb - xa, hb - ha), e = 0.002;
      const pos = new Float32Array([xa, ha + e, z0, xb, hb + e, z0, xb, hb + e, z0 + w, xa, ha + e, z0 + w]);
      const uv = new Float32Array([0, 0, d / 0.5, 0, d / 0.5, w / 0.5, 0, w / 0.5]);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setIndex([0, 3, 2, 0, 2, 1]);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, matXadrez);
      m.receiveShadow = true;
      corpo.add(m);
    });
    // rodapés zebrados no chão em volta da base
    U.registrar(R.id, corpo);
    g.add(corpo);

    // ---------- guarda-corpo com rodapé ----------
    const gc = R.guarda_corpo, guarda = new THREE.Group();
    const xs = [x0, 3.3, 4.5, 5.7, 7.0, 7.6, 9.0, 10.2, xEnd];
    const zl = [z0 + 0.04, z0 + w - 0.04];
    zl.forEach((z) => {
      xs.forEach((x) => U.cil(0.025, gc.altura, amarelo, x, hAt(x) + gc.altura / 2, z, guarda, 'y', 10));
      for (let i = 0; i < xs.length - 1; i++) {
        const a = xs[i], b = xs[i + 1], ha = hAt(a), hb = hAt(b);
        U.barra([a, ha + gc.altura, z], [b, hb + gc.altura, z], 0.022, amarelo, guarda);
        if (gc.travessas_intermediarias) U.barra([a, ha + gc.altura / 2, z], [b, hb + gc.altura / 2, z], 0.018, amarelo, guarda);
        const len = Math.hypot(b - a, hb - ha);
        const rb = U.box(len, gc.rodape_altura, 0.02, matZebra, (a + b) / 2, (ha + hb) / 2 + gc.rodape_altura / 2, z, guarda);
        rb.rotation.z = Math.atan2(hb - ha, b - a);
      }
    });
    if (gc.lados.includes('fundo')) {
      [gc.altura, gc.altura / 2].forEach((dy) => U.barra([xEnd, R.altura + dy, zl[0]], [xEnd, R.altura + dy, zl[1]], 0.02, amarelo, guarda));
      U.box(0.02, gc.rodape_altura, zl[1] - zl[0], matZebra, xEnd, R.altura + gc.rodape_altura / 2, zc, guarda);
    }
    U.registrar('GUARDA', guarda);
    g.add(guarda);

    // ---------- batentes de roda e calços ----------
    const bt = R.batente, batente = new THREE.Group();
    bt.z_centros.forEach((z) => U.box(bt.profundidade, bt.altura, bt.largura, matZebra, bt.x0 + bt.profundidade / 2, R.altura + bt.altura / 2, z, batente));
    U.registrar('BATENTE', batente);
    g.add(batente);
    const calcos = new THREE.Group();
    const cs = R.calcos, ws = new THREE.Shape();
    ws.moveTo(0, 0); ws.lineTo(cs.comprimento, 0); ws.lineTo(cs.comprimento, cs.altura); ws.closePath();
    [-0.4, 0.4].forEach((dz) => {
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(ws, { depth: 0.14, bevelEnabled: false }), U.mat('#c8261f', 0.6, 0));
      m.position.set(0, R.altura, zc + dz - 0.07); m.castShadow = true; calcos.add(m);
    });
    U.registrar('CALCOS', calcos);
    g.add(calcos);

    // ---------- máquinas ----------
    const preto = U.mat('#1b1e20', 0.8, 0.1), cinza = U.mat('#6c757b', 0.5, 0.4), escuro = U.mat('#3a4147', 0.55, 0.35);
    const rodas = (grupoMaq, lista, r, larg, x, z) => {
      const rg = new THREE.Group();
      U.cil(r, larg, U.mat('#161819', 0.9, 0), 0, 0, 0, rg, 'z', 24);
      U.cil(r * 0.55, larg + 0.012, U.mat('#9aa3a8', 0.4, 0.7), 0, 0, 0, rg, 'z', 16);
      U.box(r * 1.1, 0.03, larg + 0.02, preto, 0, 0, 0, rg);
      rg.position.set(x, r, z);
      grupoMaq.add(rg); lista.push({ obj: rg, r });
    };
    function contrabalancada(sp) {
      // Empilhadeira elétrica de 4 rodas no estilo das Toyota: carroceria laranja de perfil arredondado, protetor preto,
      // mastro preto e garfos. Só a forma e a cor, sem logo nem nome de marca.
      const mg = new THREE.Group(), lista = [], W = sp.largura;
      const lar = U.mat('#ee5a14', 0.42, 0.25), lar2 = U.mat('#c94610', 0.5, 0.2), pt = U.mat('#16191b', 0.6, 0.3), cz = U.mat('#2c3236', 0.55, 0.35);
      const perfil = (pts, prof, mat, z0) => {
        const sh = new THREE.Shape();
        pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
        sh.closePath();
        const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: prof, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), mat);
        m.position.z = z0; m.castShadow = m.receiveShadow = true; mg.add(m); return m;
      };
      // carroceria: contrapeso alto e arredondado atrás, tampa da bateria, piso baixo e painel na frente
      perfil([[0.02, 0.2], [0.02, 0.84], [0.08, 0.98], [0.2, 1.04], [0.62, 1.04], [0.74, 0.7], [1.45, 0.7], [1.54, 0.46], [1.74, 0.46], [1.8, 0.88], [1.9, 1.06], [2.04, 1.08], [2.08, 0.9], [2.08, 0.2]],
        W - 0.24, lar, -(W - 0.24) / 2);
      U.box(0.55, 0.16, W - 0.1, pt, 0.34, 0.18, 0, mg);                          // para-choque traseiro
      U.box(0.6, 0.05, W - 0.16, lar2, 0.36, 1.07, 0, mg);                         // topo do contrapeso (detalhe)
      U.box(0.5, 0.02, 0.5, cz, 1.0, 0.725, 0, mg);                                // base do assento
      U.box(0.5, 0.1, 0.46, pt, 1.0, 0.78, 0, mg);                                 // assento
      const enc = U.box(0.1, 0.5, 0.46, pt, 0.72, 1.06, 0, mg); enc.rotation.z = 0.16;   // encosto
      U.box(0.5, 0.04, 0.3, cz, 1.6, 0.5, 0, mg);                                  // pedais
      const col = U.box(0.07, 0.5, 0.07, pt, 1.72, 1.1, 0, mg); col.rotation.z = -0.5;  // coluna de direção
      const vol = U.cil(0.12, 0.025, pt, 1.62, 1.36, 0, mg, 'y', 18); vol.rotation.z = -0.5;
      U.cil(0.025, 0.12, U.mat('#9aa3a8', 0.4, 0.7), 1.62, 1.36, 0.0, mg, 'y', 8);
      [-0.22, 0.22].forEach((z) => U.box(0.03, 0.1, 0.14, U.emissivo('#fff6d8', 1.4), 2.09, 0.95, z, mg, false));   // faróis
      // protetor do operador (preto) com teto de barras
      [[0.45, -1], [0.45, 1], [1.82, -1], [1.82, 1]].forEach(([x, sg], i) => {
        const h = i < 2 ? 1.5 : 1.22;
        const poste = U.box(0.05, h, 0.05, pt, x, (i < 2 ? 1.0 : 0.95) + h / 2 - 0.2, sg * (W / 2 - 0.1), mg);
        if (i >= 2) poste.rotation.z = 0.02;
      });
      U.box(1.5, 0.05, W - 0.08, pt, 1.14, 2.07, 0, mg);                           // moldura do teto
      for (let i = 0; i < 7; i++) U.box(1.5, 0.02, 0.025, cz, 1.14, 2.095, -0.45 + i * 0.15, mg, false);
      U.cil(0.045, 0.09, U.emissivo('#ff9d1c', 1.8), 0.62, 2.15, 0, mg, 'y', 12);    // giroflex
      // mastro de dois estágios, carro e garfos
      [-0.29, 0.29].forEach((z) => { U.box(0.09, 1.95, 0.09, pt, 2.2, 0.975, z, mg); U.box(0.05, 1.7, 0.05, cz, 2.27, 0.95, z * 0.8, mg); });
      U.box(0.1, 0.09, 0.72, pt, 2.2, 1.95, 0, mg); U.box(0.1, 0.09, 0.72, pt, 2.2, 1.0, 0, mg);
      U.box(0.07, 0.55, 0.72, cz, 2.34, 0.4, 0, mg);                               // carro
      U.box(0.05, 0.95, 0.72, pt, 2.31, 0.88, 0, mg);                              // encosto da carga
      for (let i = 0; i < 4; i++) U.box(0.052, 0.02, 0.72, cz, 2.31, 0.5 + i * 0.22, 0, mg, false);
      [-0.28, 0.28].forEach((z) => {
        U.box(1.0, 0.045, 0.12, cz, 2.8, 0.05, z, mg);                              // garfos
        U.box(0.05, 0.5, 0.12, cz, 2.36, 0.28, z, mg);
      });
      // emblema Toyota (ilustrativo) nas laterais e na tampa traseira
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 170;
      const cx = cv.getContext('2d'); cx.strokeStyle = '#ffffff'; cx.lineWidth = 13;
      [[128, 85, 118, 78, 0], [128, 98, 76, 37, 0], [128, 68, 34, 65, 0]].forEach(([x, y, rx, ry]) => { cx.beginPath(); cx.ellipse(x, y, rx, ry, 0, 0, 7); cx.stroke(); });
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
      const dm = new THREE.MeshBasicMaterial({ map: tx, transparent: true });
      [-1, 1].forEach((s) => { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.2), dm); d.position.set(0.5, 0.72, s * (W / 2 - 0.115)); if (s < 0) d.rotation.y = Math.PI; mg.add(d); });
      const dt = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.2), dm); dt.rotation.y = -Math.PI / 2; dt.position.set(-0.013, 0.72, 0); mg.add(dt);
      // paralamas das rodas e rodas (dianteiras maiores)
      [-1, 1].forEach((s) => {
        U.box(0.62, 0.05, 0.22, pt, sp.eixo_dianteiro, 0.56, s * (W / 2 - 0.12), mg);
        rodas(mg, lista, 0.27, 0.2, sp.eixo_dianteiro, s * (W / 2 - 0.1));
        rodas(mg, lista, 0.2, 0.17, sp.eixo_traseiro, s * (W / 2 - 0.12));
      });
      return { grupo: mg, rodas: lista, spec: sp };
    }
    function retratil(sp) {
      const mg = new THREE.Group(), lista = [], W = sp.largura, vm = U.mat('#cf4a2a', 0.5, 0.15);
      U.box(1.0, 0.85, 0.92, vm, 0.5, 0.52, 0, mg);                                // unidade traseira (bateria)
      U.box(1.0, 0.08, 0.94, preto, 0.5, 0.12, 0, mg);
      U.box(0.45, 0.09, 0.42, preto, 0.62, 1.0, 0, mg);                            // assento
      U.box(0.08, 0.4, 0.42, preto, 0.42, 1.2, 0, mg);
      U.box(0.25, 0.5, 0.6, escuro, 0.98, 1.1, 0, mg);                             // painel de comando
      [0.2, 0.98].forEach((x) => [-1, 1].forEach((s) => U.box(0.05, 1.2, 0.05, preto, x, 1.5, s * 0.42, mg)));
      U.box(0.9, 0.05, 0.94, preto, 0.6, 2.1, 0, mg);
      for (let i = 0; i < 4; i++) U.box(0.9, 0.02, 0.02, escuro, 0.6, 2.075, -0.36 + i * 0.24, mg, false);
      U.cil(0.04, 0.08, U.emissivo('#ff9d1c', 1.6), 0.5, 2.16, 0, mg, 'y', 12);
      [-0.3, 0.3].forEach((z) => U.box(0.09, sp.altura, 0.09, escuro, 1.15, sp.altura / 2, z, mg));  // mastro
      U.box(0.1, 0.1, 0.7, escuro, 1.15, sp.altura - 0.05, 0, mg); U.box(0.1, 0.1, 0.7, escuro, 1.15, 1.2, 0, mg);
      [-1, 1].forEach((s) => U.box(1.0, 0.15, 0.17, vm, 1.45, 0.135, s * (W / 2 - 0.09), mg));      // pernas
      U.box(0.06, 0.55, 0.72, preto, 1.93, 0.42, 0, mg);                                           // carro de avanço
      U.box(0.05, 0.9, 0.72, escuro, 1.9, 0.88, 0, mg);
      [-0.28, 0.28].forEach((z) => U.box(1.05, 0.04, 0.12, U.mat('#2a2f32', 0.5, 0.5), 2.47, 0.08, z, mg));
      rodas(mg, lista, 0.18, 0.2, sp.eixo_traseiro, 0);
      [-1, 1].forEach((s) => { rodas(mg, lista, 0.1, 0.09, sp.eixo_dianteiro, s * (W / 2 - 0.09)); rodas(mg, lista, 0.08, 0.07, 0.3, s * 0.5); });
      return { grupo: mg, rodas: lista, spec: sp };
    }
    const maquinas = {};
    D.maquinas.forEach((sp) => {
      const m = sp.tipo === 'retratil' ? retratil(sp) : contrabalancada(sp);
      m.grupo.visible = false;
      U.registrar(sp.id, m.grupo);
      g.add(m.grupo);
      const b = bt;
      const contato = sp.raio_roda_dianteira <= b.altura ? sp.raio_roda_dianteira
        : Math.sqrt(sp.raio_roda_dianteira ** 2 - (sp.raio_roda_dianteira - b.altura) ** 2);
      m.traseiraSubida = b.x0 - contato - sp.eixo_dianteiro - 0.02;       // roda dianteira encosta no batente
      m.traseiraChao = Math.max(0.05, 1.85 - sp.eixo_dianteiro);          // espera no chão, antes da rampa
      maquinas[sp.id] = m;
    });
    // põe a máquina com a traseira em rearX, acompanhando a inclinação do perfil
    function colocar(m, rearX) {
      const sp = m.spec, xr = rearX + sp.eixo_traseiro, xf = rearX + sp.eixo_dianteiro;
      const hr = hAt(xr), hf = hAt(xf), th = Math.atan2(hf - hr, xf - xr);
      m.grupo.position.set(xr - sp.eixo_traseiro * Math.cos(th), hr - sp.eixo_traseiro * Math.sin(th), D.sala.portao.centro);
      m.grupo.rotation.z = th;
      return th;
    }
    // coloca o calço atrás da roda traseira da máquina estacionada
    function ajustarCalcos(m) {
      const xa = m.traseiraSubida + m.spec.eixo_traseiro;
      calcos.position.x = xa - 0.22 - R.calcos.comprimento;
    }
    return { grupo: g, hAt, maquinas, colocar, ajustarCalcos, calcos, xEnd };
  }
  window.SalaRampa = { criar };
})();

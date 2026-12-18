/* Área livre para máquina no meio da sala: marcação no piso com a medida de uma empilhadeira (faixa amarela,
 * preenchimento translúcido, folga tracejada e texto no chão) e os modelos simples da empilhadeira contrabalançada
 * e da retrátil, que entram pelo portão e estacionam na marca.
 * Máquinas: origem na traseira, frente em +x (para o interior da sala), y = 0 no contato das rodas.
 */
(function () {
  'use strict';
  function criar(THREE, U, D) {
    const A = D.area_maquina, g = new THREE.Group();
    const zc = A.eixo_z, f = A.folga;
    const amarelo = U.mat('#e6b31e', 0.65, 0);

    // ---------- marcação no piso ----------
    const marca = new THREE.Group();
    const plano = (w, d, mat, x, z, y) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
      m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; marca.add(m); return m;
    };
    const mFill = new THREE.MeshBasicMaterial({ color: '#f2c31b', transparent: true, opacity: 0.16, depthWrite: false });
    plano(A.comprimento, A.largura, mFill, A.x0 + A.comprimento / 2, zc, 0.006);
    const e = 0.1;  // espessura da faixa
    plano(A.comprimento + e, e, amarelo, A.x0 + A.comprimento / 2, A.z0 - e / 2, 0.008);
    plano(A.comprimento + e, e, amarelo, A.x0 + A.comprimento / 2, A.z0 + A.largura + e / 2, 0.008);
    plano(e, A.largura, amarelo, A.x0 - e / 2, zc, 0.008);
    plano(e, A.largura, amarelo, A.x0 + A.comprimento + e / 2, zc, 0.008);
    // folga de 0,50 m: traço tracejado em volta
    const tr = 0.3, vz = 0.2, e2 = 0.05, xa = A.x0 - f, xb = A.x0 + A.comprimento + f, za = A.z0 - f, zb = A.z0 + A.largura + f;
    for (let x = xa; x < xb - 0.01; x += tr + vz) {
      const w = Math.min(tr, xb - x);
      plano(w, e2, amarelo, x + w / 2, za, 0.007); plano(w, e2, amarelo, x + w / 2, zb, 0.007);
    }
    for (let z = za; z < zb - 0.01; z += tr + vz) {
      const w = Math.min(tr, zb - z);
      plano(e2, w, amarelo, xa, z + w / 2, 0.007); plano(e2, w, amarelo, xb, z + w / 2, 0.007);
    }
    // texto no chão, lido de quem entra pelo portão (de oeste para leste)
    const med = (v) => v.toFixed(2).replace('.', ',');
    const tx = U.tex(1024, 256, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = '#e6b31e'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '800 74px "Barlow Condensed", Arial, sans-serif'; c.fillText('ÁREA PARA MÁQUINA', w / 2, h * 0.36);
      c.font = '700 60px "Barlow Condensed", Arial, sans-serif'; c.fillText(med(A.comprimento) + ' × ' + med(A.largura) + ' m · empilhadeira', w / 2, h * 0.7);
    });
    const tm = new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false });
    const texto = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), tm);
    texto.rotation.x = -Math.PI / 2; texto.position.set(A.x0 + A.comprimento / 2, 0.01, zc); texto.scale.set(1, 1, 1);
    marca.add(texto);
    // cantos em L (fica claro que é a medida da máquina)
    U.registrar(A.id, marca);
    g.add(marca);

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
      // Empilhadeira de 4 rodas no estilo da foto de referência (Toyota série 8): contrapeso e garfos laranja, carroceria,
      // mastro e protetor do operador em cinza-grafite, pneus pretos grandes. Aparência ilustrativa.
      const mg = new THREE.Group(), lista = [], W = sp.largura, Wc = W - 0.2;
      const lar = U.mat('#ea5a1b', 0.38, 0.2), gra = U.mat('#3b4146', 0.5, 0.35), gra2 = U.mat('#2a2f33', 0.55, 0.3), pt = U.mat('#14171a', 0.6, 0.25), mt = U.mat('#8f989d', 0.35, 0.7);
      const perfil = (pts, prof, mat) => {
        const sh = new THREE.Shape();
        pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
        sh.closePath();
        const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: prof, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3 }), mat);
        m.position.z = -prof / 2; m.castShadow = m.receiveShadow = true; mg.add(m); return m;
      };
      // contrapeso (laranja) e corpo central/frontal (grafite)
      perfil([[0.02, 0.22], [0.02, 0.76], [0.1, 0.98], [0.3, 1.07], [0.66, 1.07], [0.92, 0.8], [0.96, 0.22]], Wc, lar);
      perfil([[0.9, 0.22], [0.9, 0.78], [1.0, 0.84], [1.5, 0.84], [1.58, 0.52], [1.84, 0.48], [1.84, 0.22]], Wc - 0.06, gra);
      U.box(0.5, 0.14, W - 0.08, gra2, 0.28, 0.2, 0, mg);                           // para-choque traseiro
      // painel/coluna de direção e volante
      U.box(0.22, 0.4, 0.5, gra2, 1.62, 0.98, 0, mg);
      const col = U.box(0.07, 0.5, 0.07, pt, 1.55, 1.25, 0, mg); col.rotation.z = -0.55;
      const vol = U.cil(0.17, 0.03, pt, 1.46, 1.46, 0, mg, 'y', 24); vol.rotation.z = -0.55;
      U.box(0.4, 0.04, 0.34, gra2, 1.78, 0.58, 0, mg);                              // pedais
      // assento com encosto alto e apoios de braço
      U.box(0.46, 0.1, 0.46, pt, 1.12, 0.9, 0, mg);
      const enc = U.box(0.1, 0.6, 0.44, pt, 0.9, 1.22, 0, mg); enc.rotation.z = 0.14;
      [-0.25, 0.25].forEach((z) => U.box(0.34, 0.04, 0.05, pt, 1.14, 1.08, z, mg));
      // protetor do operador (grafite): colunas, teto com barras e giroflex âmbar
      [[0.92, 1], [0.92, -1]].forEach(([x, sg]) => { const p = U.box(0.05, 1.3, 0.05, gra, x + 0.02, 1.62, sg * (W / 2 - 0.13), mg); p.rotation.z = 0.12; });
      [[1.82, 1], [1.82, -1]].forEach(([x, sg]) => { const p = U.box(0.05, 1.3, 0.05, gra, x, 1.55, sg * (W / 2 - 0.13), mg); p.rotation.z = -0.1; });
      U.box(1.12, 0.05, W - 0.16, gra, 1.4, 2.2, 0, mg);
      [-0.36, -0.12, 0.12, 0.36].forEach((z) => U.box(1.12, 0.025, 0.03, gra2, 1.4, 2.235, z, mg, false));
      [0.15, 0.55, 0.95].forEach((x) => U.box(0.03, 0.025, W - 0.16, gra2, 0.9 + x, 2.235, 0, mg, false));
      U.box(0.05, 0.05, W - 0.16, gra, 1.98, 2.18, 0, mg);
      U.cil(0.055, 0.1, U.emissivo('#ffa01c', 1.9), 1.98, 2.3, 0.3, mg, 'y', 14);
      // mastro: duas colunas largas em C, trilhos internos, correntes, travessas
      [-0.3, 0.3].forEach((z) => {
        U.box(0.1, 2.0, 0.12, gra, 2.12, 1.0, z, mg);
        U.box(0.06, 1.75, 0.08, mt, 2.2, 0.92, z * 0.82, mg);
        U.box(0.025, 1.7, 0.025, gra2, 2.24, 0.95, z * 0.45, mg, false);
      });
      [0.35, 1.0, 1.7, 1.98].forEach((y) => U.box(0.1, 0.07, 0.72, gra, 2.12, y, 0, mg));
      // inscrição vertical "TOYOTA" na coluna do mastro
      const tc = document.createElement('canvas'); tc.width = 64; tc.height = 320;
      const tg = tc.getContext('2d'); tg.fillStyle = '#e9edf0'; tg.font = '700 44px Arial'; tg.textAlign = 'center'; tg.textBaseline = 'middle';
      tg.translate(32, 160); tg.rotate(-Math.PI / 2); tg.fillText('TOYOTA', 0, 0);
      const tt = new THREE.CanvasTexture(tc); tt.colorSpace = THREE.SRGBColorSpace;
      const mm = new THREE.MeshBasicMaterial({ map: tt, transparent: true });
      [-0.3, 0.3].slice(0, 1).forEach((z) => { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.5), mm); t.rotation.y = Math.PI / 2; t.position.set(2.18, 1.35, z); mg.add(t); });
      // carro porta-garfos: placa preta, grade de encosto e garfos laranja
      U.box(0.07, 0.5, 0.76, gra2, 2.22, 0.38, 0, mg);
      U.box(0.05, 1.0, 0.8, pt, 2.3, 0.95, 0, mg);
      for (let i = 0; i < 9; i++) U.box(0.052, 1.0, 0.025, gra, 2.33, 0.95, -0.34 + i * 0.085, mg, false);
      [0.5, 0.95, 1.4].forEach((y) => U.box(0.054, 0.04, 0.8, gra, 2.33, y, 0, mg, false));
      [-0.27, 0.27].forEach((z) => {
        U.box(0.06, 0.56, 0.14, lar, 2.34, 0.35, z, mg);                              // haste do garfo
        U.box(1.0, 0.05, 0.14, lar, 2.82, 0.05, z, mg);                               // lâmina
      });
      // emblema no contrapeso e plaquinha lateral (ilustrativos)
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 170;
      const cx = cv.getContext('2d'); cx.strokeStyle = '#ffffff'; cx.lineWidth = 13;
      [[128, 85, 118, 78], [128, 98, 76, 37], [128, 68, 34, 65]].forEach(([x, y, rx, ry]) => { cx.beginPath(); cx.ellipse(x, y, rx, ry, 0, 0, 7); cx.stroke(); });
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
      const dm = new THREE.MeshBasicMaterial({ map: tx, transparent: true });
      const dt = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.2), dm); dt.rotation.y = -Math.PI / 2; dt.position.set(-0.025, 0.75, 0); mg.add(dt);
      // rodas: pneus grandes pretos com aro cinza; dianteiras maiores
      [-1, 1].forEach((s) => {
        U.box(0.7, 0.05, 0.26, gra2, sp.eixo_dianteiro, 0.66, s * (W / 2 - 0.12), mg);   // paralama
        rodas(mg, lista, 0.31, 0.22, sp.eixo_dianteiro, s * (W / 2 - 0.11));
        rodas(mg, lista, 0.26, 0.2, sp.eixo_traseiro, s * (W / 2 - 0.12));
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
      m.traseiraParada = A.x0 + (A.comprimento - sp.comprimento_total) / 2;   // centrada na marca
      m.traseiraFora = -sp.comprimento_total - 0.6;                          // fora da sala, antes do portão
      maquinas[sp.id] = m;
    });
    // põe a máquina com a traseira em rearX, no eixo do portão
    function colocar(m, rearX) {
      m.grupo.position.set(rearX, 0, zc);
      m.grupo.rotation.z = 0;
    }
    return { grupo: g, maquinas, colocar, marca };
  }
  window.SalaArea = { criar };
})();

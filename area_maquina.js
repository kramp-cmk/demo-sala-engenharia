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

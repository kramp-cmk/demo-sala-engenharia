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
      const mg = new THREE.Group(), lista = [], W = sp.largura, am = U.mat('#e0a81a', 0.5, 0.15);
      U.box(0.72, 0.78, W - 0.04, am, 0.36, 0.56, 0, mg);                          // contrapeso e traseira
      U.box(0.72, 0.1, W - 0.04, preto, 0.36, 0.2, 0, mg);                         // para-choque traseiro
      U.box(1.45, 0.34, W - 0.18, am, 1.45, 0.4, 0, mg);                           // chassi
      U.box(0.8, 0.28, W - 0.22, am, 1.05, 0.76, 0, mg);                           // capô da bateria
      U.box(0.42, 0.09, 0.42, preto, 0.95, 0.94, 0, mg);                           // assento
      U.box(0.08, 0.42, 0.42, preto, 0.76, 1.12, 0, mg);
      U.box(0.3, 0.62, W - 0.3, am, 1.75, 0.82, 0, mg);                            // painel frontal
      const vol = U.cil(0.13, 0.025, preto, 1.5, 1.38, 0, mg, 'y', 16); vol.rotation.z = -0.5;
      U.barra([1.62, 1.1, 0], [1.5, 1.37, 0], 0.02, preto, mg);
      [0.75, 1.75].forEach((x) => [-1, 1].forEach((s) => U.box(0.05, 1.3, 0.05, preto, x, 1.45, s * (W / 2 - 0.1), mg)));
      U.box(1.2, 0.05, W - 0.1, preto, 1.25, 2.1, 0, mg);                          // teto do protetor
      for (let i = 0; i < 5; i++) U.box(1.2, 0.02, 0.02, escuro, 1.25, 2.075, -0.4 + i * 0.2, mg, false);
      U.cil(0.045, 0.09, U.emissivo('#ff9d1c', 1.6), 1.0, 2.17, 0, mg, 'y', 12);   // giroflex
      [-0.3, 0.3].forEach((z) => { U.box(0.08, 1.95, 0.08, escuro, 2.12, 0.975, z, mg); });          // mastro
      U.box(0.06, 0.08, 0.7, escuro, 2.12, 1.93, 0, mg); U.box(0.06, 0.08, 0.7, escuro, 2.12, 1.0, 0, mg);
      U.box(0.07, 0.55, 0.72, preto, 2.2, 0.4, 0, mg);                             // carro
      U.box(0.05, 0.9, 0.72, escuro, 2.18, 0.85, 0, mg);                           // encosto da carga
      for (let i = 0; i < 4; i++) U.box(0.052, 0.02, 0.72, preto, 2.18, 0.5 + i * 0.22, 0, mg, false);
      [-0.28, 0.28].forEach((z) => {
        U.box(1.05, 0.04, 0.12, U.mat('#2a2f32', 0.5, 0.5), 2.62, 0.03, z, mg);
        U.box(0.05, 0.5, 0.12, U.mat('#2a2f32', 0.5, 0.5), 2.2, 0.27, z, mg);
      });
      [-1, 1].forEach((s) => { rodas(mg, lista, 0.27, 0.2, sp.eixo_dianteiro, s * (W / 2 - 0.1)); rodas(mg, lista, 0.2, 0.17, sp.eixo_traseiro, s * (W / 2 - 0.12)); });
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

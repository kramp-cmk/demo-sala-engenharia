/* Bancadas técnicas modulares (lado A com equipamentos, lado B vazias) e testador de bateria.
 * Estrutura inspirada na bancada de referência (sem marca, logo ou marca d'água): colunas laterais perfuradas
 * cinza-claro, tampo branco, 2 prateleiras + luminária, fileira de gavetinhas pretas, painel perfurado preto com
 * monitor, régua de tomadas, gaveteiro com porta e chave, suporte de teclado deslizante e CPU no chão.
 * Coordenadas locais da bancada: origem no centro da pegada, +x à direita de quem trabalha, +z para o operador.
 */
(function () {
  'use strict';
  function criar(THREE, U, D) {
    const grupo = new THREE.Group();
    const L = 1.6, P = 0.75, A = 1.9, TP = 0.9, ZB = -P / 2;
    const Y_P1 = 1.5, Y_P2 = 1.78, TOPO_P1 = Y_P1 + 0.0125;
    const cinza = U.mat('#c6cbc9', 0.55, 0.25), branco = U.mat('#f1f3f2', 0.35, 0.0), preto = U.mat('#1b1e20', 0.7, 0.1);
    const escuro = U.mat('#2a2f32', 0.5, 0.3), prata = U.mat('#b9c0c4', 0.3, 0.85);

    const tile = (fundo, furo, esc) => U.tex(64, 64, (c) => { c.fillStyle = fundo; c.fillRect(0, 0, 64, 64); c.fillStyle = furo; c.beginPath(); c.arc(32, 32, esc, 0, 7); c.fill(); });
    const tPainel = tile('#25292c', '#0b0d0e', 8); tPainel.wrapS = tPainel.wrapT = THREE.RepeatWrapping; tPainel.repeat.set(15, 4);
    const matPainel = new THREE.MeshStandardMaterial({ map: tPainel, roughness: 0.7, metalness: 0.2 });
    const tColuna = tile('#c6cbc9', '#7d8584', 6); tColuna.wrapS = tColuna.wrapT = THREE.RepeatWrapping; tColuna.repeat.set(1, 19);
    const matColuna = new THREE.MeshStandardMaterial({ map: tColuna, roughness: 0.55, metalness: 0.25 });

    const tela = U.tex(256, 144, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#0b3d91'); gr.addColorStop(1, '#2a95e0'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      const cores = ['#0f6cbd', '#2d7d9a', '#e8710a', '#107c10', '#6b2fa0', '#c42b1c', '#0099bc', '#4c4a48'];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { c.fillStyle = cores[(i * 3 + j) % 8]; c.fillRect(120 + i * 30, 14 + j * 30, 27, 27); }
      c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, h - 14, w, 14); c.fillStyle = '#fff'; c.fillRect(6, h - 10, 8, 6);
    });

    // ---------- estrutura ----------
    function estrutura(b, f) {
      const g = new THREE.Group();
      U.box(L, 0.04, P, branco, 0, TP - 0.02, 0, g);                                   // tampo
      [-1, 1].forEach((s) => {
        U.box(0.05, A, 0.04, matColuna, s * (L / 2 - 0.03), A / 2, ZB + 0.025, g);     // colunas perfuradas
      });
      U.box(0.045, TP - 0.05, 0.045, cinza, -(L / 2 - 0.03), (TP - 0.05) / 2, P / 2 - 0.05, g); // perna frontal esquerda
      U.box(0.045, 0.045, P - 0.08, cinza, -(L / 2 - 0.03), 0.0225, -0.005, g);                  // patim esquerdo
      U.box(L - 0.1, 0.04, 0.03, cinza, 0, 0.3, ZB + 0.06, g);                                    // travessa inferior traseira
      U.box(L - 0.1, 0.05, 0.03, cinza, 0, TP - 0.065, ZB + 0.05, g);                             // travessa sob o tampo
      if (f.gaveteiro) {
        const cx = L / 2 - 0.06 - 0.23;
        U.box(0.46, TP - 0.06, 0.62, cinza, cx, (TP - 0.06) / 2 + 0.0, -0.06, g);
        U.box(0.40, 0.55, 0.015, escuro, cx, 0.33, 0.256, g);                                    // porta escura
        U.box(0.40, 0.15, 0.015, escuro, cx, 0.72, 0.256, g);                                    // gaveta
        U.box(0.12, 0.012, 0.02, U.mat('#0e1112', 0.5, 0.2), cx, 0.72, 0.266, g);                 // puxador
        U.cil(0.011, 0.012, prata, cx + 0.12, 0.33, 0.268, g, 'z', 12);                           // fechadura (chave)
        U.box(0.007, 0.012, 0.004, U.mat('#111', 0.5), cx + 0.12, 0.33, 0.275, g);
      }
      if (f.teclado) {
        U.box(0.56, 0.015, 0.30, cinza, -0.15, 0.795, 0.27, g);                                  // suporte deslizante
        U.box(0.03, 0.02, 0.44, prata, -0.40, 0.83, 0.16, g);
        U.box(0.03, 0.02, 0.44, prata, 0.10, 0.83, 0.16, g);
      }
      if (f.painel_perfurado) {
        U.box(1.5, 0.40, 0.02, matPainel, 0, 1.15, ZB + 0.06, g);
        const reg = new THREE.Group();
        U.box(1.3, 0.06, 0.04, U.mat('#3b4146', 0.5, 0.3), 0, 0.93, ZB + 0.095, reg);        // régua de tomadas
        for (let i = 0; i < 8; i++) U.box(0.05, 0.035, 0.008, U.mat('#0c0e0f', 0.8), -0.5 + i * 0.145 + 0.1, 0.93, ZB + 0.118, reg, false);
        U.box(0.022, 0.022, 0.008, U.emissivo('#ff3b30', 1.6), -0.62, 0.945, ZB + 0.118, reg, false);   // led
        g.add(reg);
      }
      if (f.gavetinhas) {
        for (let i = 0; i < 14; i++) {
          const x = -0.7 + i * 0.1077;
          const bin = U.box(0.1, 0.11, 0.2, preto, x, 1.43, ZB + 0.15, g);
          bin.rotation.x = 0.0;
          U.box(0.07, 0.04, 0.008, U.mat('#e3e6e5', 0.5), x, 1.425, ZB + 0.254, g, false);   // etiqueta
        }
      }
      if (f.prateleiras) {
        U.box(L, 0.025, 0.46, branco, 0, Y_P1, ZB + 0.23, g);
        U.box(L, 0.025, 0.32, branco, 0, Y_P2, ZB + 0.16, g);
        U.box(L, 0.045, 0.28, branco, 0, A - 0.0225, ZB + 0.15, g);                                // luminária
        U.box(L - 0.14, 0.012, 0.18, U.emissivo('#fff4d6', 1.6), 0, A - 0.051, ZB + 0.15, g, false);
      }
      return g;
    }

    // ---------- equipamentos ----------
    const vermelho = '#ff3b30';
    function fonte(e) {
      const { l: w, p: d, a: h } = e.dim, g = new THREE.Group();
      U.box(w, h, d, U.mat('#eef0f1', 0.4, 0.05), 0, h / 2, 0, g);
      U.box(w - 0.016, h - 0.03, 0.006, U.mat('#1d2226', 0.5, 0.2), 0, h / 2, d / 2 + 0.003, g);
      const t = U.tex(128, 64, (c, cw, ch) => { c.fillStyle = '#0a0a0a'; c.fillRect(0, 0, cw, ch); c.fillStyle = vermelho; c.font = '700 26px monospace'; c.fillText('12.0 V', 10, 27); c.fillText('0.00 A', 10, 56); });
      U.plano(0.12, 0.06, t, -0.0, h * 0.68, d / 2 + 0.007, g, 1.4);
      [-0.045, 0.045].forEach((x) => U.cil(0.013, 0.02, prata, x, h * 0.28, d / 2 + 0.012, g, 'z', 14));
      ['#c8261f', '#161616', '#2a9d4b'].forEach((c, i) => U.cil(0.007, 0.014, U.mat(c, 0.4), -0.05 + i * 0.05, 0.026, d / 2 + 0.012, g, 'z', 10));
      return g;
    }
    function osc(e) {
      const { l: w, p: d, a: h } = e.dim, g = new THREE.Group();
      U.box(w, h, d, U.mat('#cdc9bd', 0.55, 0.1), 0, h / 2, 0, g);
      U.box(w - 0.02, h - 0.02, 0.006, U.mat('#2b3033', 0.5, 0.2), 0, h / 2, d / 2 + 0.003, g);
      const t = U.tex(160, 120, (c, cw, ch) => {
        c.fillStyle = '#041208'; c.fillRect(0, 0, cw, ch); c.strokeStyle = 'rgba(40,160,70,.35)'; c.lineWidth = 1;
        for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(i * cw / 8, 0); c.lineTo(i * cw / 8, ch); c.stroke(); }
        for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(0, i * ch / 6); c.lineTo(cw, i * ch / 6); c.stroke(); }
        c.strokeStyle = '#5dff8a'; c.lineWidth = 2.2; c.beginPath();
        for (let x = 0; x <= cw; x++) { const y = ch / 2 + Math.sin(x / 11) * 22 + (Math.floor(x / 26) % 2 ? 6 : -6); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
      });
      U.plano(0.17, 0.127, t, -0.05, h * 0.55, d / 2 + 0.007, g, 1.2);
      for (let i = 0; i < 6; i++) U.cil(0.011, 0.014, U.mat('#202426', 0.5), 0.105 + (i % 2) * 0.034 - 0.03, h * 0.78 - Math.floor(i / 2) * 0.05, d / 2 + 0.012, g, 'z', 12);
      for (let i = 0; i < 5; i++) U.box(0.022, 0.011, 0.008, U.mat('#8f9498', 0.5), -0.12 + i * 0.03, 0.025, d / 2 + 0.009, g, false);
      U.tubo([[-0.1, h, 0.05], [0, h + 0.03, 0.05], [0.1, h, 0.05]], 0.006, U.mat('#2a2e30', 0.6), g);
      return g;
    }
    function multimetro(e) {
      const g = new THREE.Group();
      U.box(0.095, 0.045, 0.19, U.mat('#26292b', 0.8), 0, 0.0225, 0, g);
      U.box(0.085, 0.04, 0.18, U.mat('#e8c21a', 0.55), 0, 0.025, 0, g);
      const t = U.tex(64, 32, (c, w, h) => { c.fillStyle = '#b6c4a2'; c.fillRect(0, 0, w, h); c.fillStyle = '#1e261a'; c.font = '700 22px monospace'; c.fillText('12.04', 4, 24); });
      const lcd = U.plano(0.06, 0.03, t, 0, 0.046, -0.05, g); lcd.rotation.x = -Math.PI / 2;
      U.cil(0.02, 0.012, U.mat('#1e2123', 0.5), 0, 0.05, 0.025, g, 'y', 18);
      U.box(0.012, 0.004, 0.03, U.mat('#e8e8e8', 0.4), 0, 0.058, 0.025, g, false);
      U.tubo([[-0.02, 0.02, 0.09], [-0.06, 0.004, 0.14], [-0.16, 0.004, 0.2], [-0.2, 0.004, 0.28]], 0.0032, U.mat('#c8261f', 0.6), g);
      U.tubo([[0.02, 0.02, 0.09], [0.06, 0.004, 0.14], [0.1, 0.004, 0.2], [0.1, 0.004, 0.27]], 0.0032, U.mat('#181818', 0.6), g);
      U.cil(0.004, 0.06, U.mat('#c8261f', 0.5), -0.2, 0.01, 0.3, g, 'z', 8);
      U.cil(0.004, 0.06, U.mat('#111', 0.5), 0.1, 0.01, 0.29, g, 'z', 8);
      return g;
    }
    function manta(e) {
      const g = new THREE.Group(), { l, p } = e.dim;
      U.box(l, 0.004, p, U.mat('#2f86bf', 0.85), 0, 0.002, 0, g, false);
      const t = U.tex(256, 170, (c, w, h) => {
        c.fillStyle = '#2f86bf'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1f5f8c'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
        c.strokeStyle = 'rgba(20,70,110,.35)'; c.lineWidth = 1; for (let i = 1; i < 10; i++) { c.beginPath(); c.moveTo(i * w / 10, 14); c.lineTo(i * w / 10, h - 14); c.stroke(); }
        c.fillStyle = '#e8eef2'; c.font = '700 14px sans-serif'; c.textAlign = 'center'; c.fillText('ESD · ANTIESTÁTICA', w / 2, h - 20);
      });
      const pl = U.plano(l, p, t, 0, 0.0045, 0, g); pl.rotation.x = -Math.PI / 2;
      U.cil(0.009, 0.006, prata, -l / 2 + 0.05, 0.007, -p / 2 + 0.05, g, 'y', 12);
      U.tubo([[-l / 2 + 0.05, 0.008, -p / 2 + 0.05], [-l / 2 + 0.0, 0.012, -p / 2 - 0.04], [-l / 2 - 0.05, 0.004, -p / 2 - 0.1]], 0.0028, U.mat('#2a9d4b', 0.6), g);
      return g;
    }
    function solda(e) {
      const g = new THREE.Group();
      const base = new THREE.Group(); base.position.x = -0.07; g.add(base);
      U.box(0.14, 0.075, 0.16, U.mat('#2a2f33', 0.55, 0.2), 0, 0.0375, 0, base);
      const t = U.tex(96, 48, (c, w, h) => { c.fillStyle = '#080808'; c.fillRect(0, 0, w, h); c.fillStyle = vermelho; c.font = '700 30px monospace'; c.fillText('350°', 8, 36); });
      const pl = U.plano(0.07, 0.035, t, -0.015, 0.05, 0.081, base, 1.4);
      U.cil(0.014, 0.02, prata, 0.04, 0.04, 0.085, base, 'z', 14);
      const st = new THREE.Group(); st.position.x = 0.085; g.add(st);
      U.box(0.075, 0.02, 0.1, U.mat('#3b4146', 0.5, 0.3), 0, 0.01, 0, st);
      U.cil(0.012, 0.075, prata, 0, 0.055, -0.02, st, 'y', 12);
      U.barra([0.0, 0.082, 0.045], [0.0, 0.06, -0.06], 0.007, U.mat('#1b1f21', 0.6), st);       // ferro apoiado
      U.barra([0.0, 0.06, -0.06], [0.0, 0.052, -0.088], 0.0035, U.mat('#c9ced1', 0.3, 0.9), st);
      U.tubo([[0.0, 0.085, 0.05], [0.02, 0.09, 0.09], [-0.1, 0.01, 0.06], [-0.13, 0.006, 0.0]], 0.0028, U.mat('#1b1f21', 0.6), g);
      return g;
    }
    function computador(e) {
      const g = new THREE.Group();
      const m = new THREE.Group(); m.position.set(e.x, 1.18, ZB + 0.06 + 0.01 + 0.08 + 0.015); g.add(m);
      U.box(0.52, 0.30, 0.03, U.mat('#14181a', 0.4, 0.3), 0, 0, 0, m);
      U.plano(0.49, 0.275, tela, 0, 0, 0.0155, m, 0.9);
      U.box(0.04, 0.05, 0.08, U.mat('#2b3033', 0.5, 0.4), 0, -0.02, -0.055, m);                  // braço no painel
      U.box(0.46, 0.013, 0.16, U.mat('#17191b', 0.6, 0.2), -0.0 + e.x * 0 - 0.0, 0.795 + 0.014, 0.0, g).position.set(-0.15, 0.82, 0.29);
      const teclas = U.tex(256, 64, (c, w, h) => { c.fillStyle = '#17191b'; c.fillRect(0, 0, w, h); c.fillStyle = '#3b4146'; for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) c.fillRect(6 + i * 17.5, 6 + j * 14, 14, 11); });
      const kb = U.plano(0.44, 0.11, teclas, -0.15, 0.8275, 0.29, g); kb.rotation.x = -Math.PI / 2;
      U.box(0.06, 0.02, 0.1, U.mat('#1c1f21', 0.5), -0.41 + 0.0, 0.83, 0.31, g);                  // mouse
      const cpu = new THREE.Group(); cpu.position.set(-0.62, 0, -0.05); g.add(cpu);
      U.box(0.2, 0.42, 0.45, U.mat('#1e2326', 0.5, 0.3), 0, 0.21, 0, cpu);
      U.box(0.17, 0.35, 0.01, U.mat('#9aa3a8', 0.35, 0.6), 0, 0.22, 0.226, cpu);
      U.box(0.14, 0.03, 0.012, U.mat('#0b0d0e', 0.6), 0, 0.36, 0.228, cpu);
      U.cil(0.011, 0.012, U.emissivo('#58d68d', 1.5), 0.05, 0.12, 0.232, cpu, 'z', 10);
      return g;
    }
    // placa didática do lado A4
    function placa(b) {
      const g = new THREE.Group();
      U.box(1.5, 0.8, 0.03, U.mat('#e4e8e6', 0.5, 0.1), 0, TP + 0.02 + 0.4, ZB + 0.05, g);
      U.box(1.52, 0.02, 0.04, preto, 0, TP + 0.02 + 0.81, ZB + 0.05, g); U.box(1.52, 0.02, 0.04, preto, 0, TP + 0.02 - 0.01, ZB + 0.05, g);
      [0.12, 0.34, 0.56].forEach((y) => U.box(1.38, 0.03, 0.008, prata, 0, TP + 0.02 + y + 0.04, ZB + 0.072, g));   // trilhos DIN
      const t = U.tex(512, 40, (c, w, h) => { c.fillStyle = '#26323a'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8eef2'; c.font = '700 24px sans-serif'; c.textAlign = 'center'; c.fillText('PAINEL DIDÁTICO · AUTOMAÇÃO INDUSTRIAL', w / 2, 29); });
      U.plano(1.2, 0.094, t, 0, TP + 0.02 + 0.74, ZB + 0.067, g);
      return g;
    }
    function itemPlaca(e) {
      const { l, p, a } = e.dim, g = new THREE.Group();
      const zb = ZB + 0.065 + p / 2, yc = TP + 0.02 + e.y;
      const rot = (txt, w) => U.plano(w, 0.03, U.tex(Math.round(w * 640), 19, (c, cw, ch) => { c.fillStyle = 'rgba(255,255,255,.0)'; c.fillRect(0, 0, cw, ch); c.fillStyle = '#26323a'; c.font = '700 15px sans-serif'; c.textAlign = 'center'; c.fillText(txt, cw / 2, 15); }), e.x, yc - a / 2 - 0.02, ZB + 0.066, g);
      const mt = (m) => { m.transparent = true; return m; };
      if (e.tipo === 'clp') {
        U.box(l, a, p, U.mat('#3a4147', 0.5, 0.3), e.x, yc, zb, g);
        U.box(l - 0.04, 0.04, 0.012, U.mat('#9aa3a8', 0.4, 0.6), e.x, yc + 0.025, zb + p / 2 + 0.006, g);
        for (let i = 0; i < 12; i++) U.box(0.012, 0.008, 0.006, U.emissivo(i % 3 === 0 ? '#58d68d' : '#274b36', 1.3), e.x - 0.14 + i * 0.025, yc - 0.01, zb + p / 2 + 0.003, g, false);
        for (let i = 0; i < 12; i++) { U.box(0.016, 0.018, 0.016, U.mat('#0c0e0f', 0.6), e.x - 0.14 + i * 0.025, yc + a / 2 + 0.009, zb + 0.0, g, false); U.box(0.016, 0.018, 0.016, U.mat('#0c0e0f', 0.6), e.x - 0.14 + i * 0.025, yc - a / 2 - 0.009, zb + 0.0, g, false); }
        rot('CLP', 0.12);
      } else if (e.tipo === 'contatoras') {
        for (let i = 0; i < 3; i++) {
          const x = e.x - 0.105 + i * 0.105;
          U.box(0.085, a, p, U.mat('#1e2326', 0.55, 0.2), x, yc, zb, g);
          U.box(0.06, 0.03, 0.012, U.mat('#c9552a', 0.5), x, yc + 0.015, zb + p / 2 + 0.006, g, false);
          U.box(0.03, 0.02, 0.012, U.mat('#9aa3a8', 0.4, 0.5), x, yc - 0.025, zb + p / 2 + 0.006, g, false);
        }
        rot('K1   K2   K3', 0.3);
      } else if (e.tipo === 'disjuntores') {
        for (let i = 0; i < 8; i++) {
          const termico = i >= 6, w = termico ? 0.07 : 0.045, x = e.x - l / 2 + 0.03 + (i < 6 ? i * 0.05 : 0.3 + (i - 6) * 0.075 - 0.0);
          U.box(w, a, p, termico ? U.mat('#5b7fa8', 0.5) : U.mat('#e9ecea', 0.45), x, yc, zb, g);
          if (!termico) U.box(0.012, 0.03, 0.014, preto, x, yc + 0.01, zb + p / 2 + 0.007, g, false);
        }
        rot('Q1…Q6   F1', 0.3);
      } else if (e.tipo === 'bornes') {
        const n = Math.round(l / 0.05);
        for (let i = 0; i < n; i++) U.box(0.045, a, p, U.mat(['#d0d4d6', '#d9822b', '#3a8f5a'][i % 3 === 2 ? 2 : i % 2], 0.5), e.x - l / 2 + 0.025 + i * 0.05, yc, zb, g);
        rot('BORNES · X1', 0.3);
      } else if (e.tipo === 'botoeiras') {
        U.box(l, a, 0.014, preto, e.x, yc, ZB + 0.072, g);
        ['#2a9d4b', '#c8261f', '#e6b31e'].forEach((c, i) => U.cil(0.026, 0.03, U.mat(c, 0.35), e.x - 0.11 + i * 0.07, yc + 0.012, ZB + 0.085 + 0.012, g, 'z', 20));
        [['#58d68d', 0.0], ['#ff3b30', 0.07]].forEach(([c, dx], i) => U.cil(0.018, 0.026, U.emissivo(c, 1.1), e.x + 0.06 + dx * 0 + i * 0.05, yc - 0.035, ZB + 0.085 + 0.013, g, 'z', 16));
        rot('LIGA · DESL. · EMERG.', 0.3);
      }
      return g;
    }

    const BUILD = { fonte, osciloscopio: osc, multimetro, manta_esd: manta, estacao_solda: solda, computador };
    const YB = (e) => (e.nivel === 'prateleira1' ? TOPO_P1 : e.nivel === 'tampo' ? TP + (e.y || 0) : 0);

    // ---------- monta cada bancada ----------
    D.bancadas.forEach((b) => {
      const p = b.posicao_3d, raiz = new THREE.Group();
      raiz.position.set(p.cx, 0, p.cz);
      if (p.frente === 'norte') raiz.rotation.y = Math.PI;
      const est = estrutura(b, b.estrutura);
      raiz.add(est);
      U.marcar(est, b.id);
      U.reg[b.id] = [raiz];
      if (b.tipo === 'painel_didatico') { const pl = placa(b); raiz.add(pl); U.marcar(pl, b.id); }
      b.equipamentos.forEach((e) => {
        let g;
        if (e.nivel === 'placa') g = itemPlaca(e);
        else {
          g = BUILD[e.tipo](e);
          if (e.tipo !== 'computador') g.position.set(e.x, YB(e), e.z);
        }
        raiz.add(g);
        U.registrar(e.id, g);
      });
      grupo.add(raiz);
    });

    // testador / carregador de bateria de tração (opcional)
    D.sala.equipamentos_piso.forEach((t) => {
      const g = new THREE.Group(), d = t.dim;
      g.position.set(t.x0 + d.l / 2, 0, t.z0 + d.p / 2);
      U.box(d.l, d.a, d.p, U.mat('#51606b', 0.5, 0.35), 0, d.a / 2, 0, g);
      U.box(d.l - 0.1, 0.5, 0.01, U.mat('#2a343b', 0.5, 0.4), 0, 0.55, d.p / 2 + 0.006, g);
      const tex = U.tex(128, 64, (c, w, h) => { c.fillStyle = '#071109'; c.fillRect(0, 0, w, h); c.fillStyle = '#5dff8a'; c.font = '700 22px monospace'; c.fillText('48,2 V', 8, 26); c.fillText('CARGA 82%', 8, 54); });
      U.plano(0.26, 0.13, tex, -0.25, 0.7, d.p / 2 + 0.012, g, 1.2);
      for (let i = 0; i < 3; i++) U.cil(0.025, 0.02, U.mat(['#2a9d4b', '#e6b31e', '#c8261f'][i], 0.4), 0.15 + i * 0.1, 0.78, d.p / 2 + 0.02, g, 'z', 14);
      U.tubo([[0.4, 0.2, d.p / 2], [0.55, 0.15, d.p / 2 + 0.2], [0.5, 0.02, d.p / 2 + 0.4]], 0.014, U.mat('#c8261f', 0.6), g);
      U.tubo([[0.45, 0.2, d.p / 2], [0.6, 0.12, d.p / 2 + 0.22], [0.58, 0.02, d.p / 2 + 0.42]], 0.014, U.mat('#161616', 0.6), g);
      U.box(0.09, 0.07, 0.05, U.mat('#8f979c', 0.4, 0.6), 0.5, 0.025, d.p / 2 + 0.4, g);
      U.registrar(t.id, g);
      grupo.add(g);
    });
    return { grupo };
  }
  window.SalaBancadas = { criar };
})();

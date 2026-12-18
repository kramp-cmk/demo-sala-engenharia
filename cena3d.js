/* Cena 3D da demo da sala de engenharia: câmera, luz, piso, clique, busca, voo de câmera, portão, porta, máquina na
 * área da máquina, cotas e paredes que ficam translúcidas entre a câmera e o interior.
 * Script clássico: carrega o Three.js 0.160 por import() de URL completa do jsDelivr (+esm), sem importmap.
 * Se o Three.js não carregar, a interface (painel, busca, lista) continua funcionando sem o 3D.
 */
(async function () {
  'use strict';
  const app = window.DemoSala;
  if (!app) return;
  const CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/';
  let THREE, OrbitControls, CSS2DRenderer, CSS2DObject, RoomEnvironment;
  try {
    THREE = await import(CDN + '+esm');
    ({ OrbitControls } = await import(CDN + 'examples/jsm/controls/OrbitControls.js/+esm'));
    ({ CSS2DRenderer, CSS2DObject } = await import(CDN + 'examples/jsm/renderers/CSS2DRenderer.js/+esm'));
    ({ RoomEnvironment } = await import(CDN + 'examples/jsm/environments/RoomEnvironment.js/+esm'));
  } catch (e) {
    app.cenaFalhou(e);
    return;
  }
  try {
    if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
    montar();
  } catch (e) {
    console.error(e);
    app.cenaFalhou(e);
  }

  function montar() {
    const D = app.D, S = D.sala, AM = D.area_maquina;
    const X = S.largura_x, Z = S.profundidade_z, H = S.pe_direito;
    const box = document.getElementById('cena');
    const U = window.SalaUtil.criar(THREE);

    // ---------- renderer, cena, luz ----------
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;   // sombras só recalculam quando algo se move (poupa o tablet)
    renderer.shadowMap.needsUpdate = true;
    let quadros = 0;
    box.appendChild(renderer.domElement);
    const rotulos = new CSS2DRenderer();
    rotulos.domElement.className = 'rotulos';
    box.appendChild(rotulos.domElement);

    const scene = new THREE.Scene();
    const cv = document.createElement('canvas');           // fundo em degradê, como o painel do PC1
    cv.width = 4; cv.height = 256;
    const cx = cv.getContext('2d');
    const gr = cx.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#1d2a23'); gr.addColorStop(1, '#0a0e0c');
    cx.fillStyle = gr; cx.fillRect(0, 0, 4, 256);
    const fundo = new THREE.CanvasTexture(cv);
    fundo.colorSpace = THREE.SRGBColorSpace;
    scene.background = fundo;
    scene.fog = new THREE.Fog('#0d1310', 26, 60);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
    scene.environmentIntensity = 0.55;
    scene.add(new THREE.HemisphereLight('#dfe9e2', '#1a211d', 0.7));
    // luz principal na direção do shader do PC1: normalize(-0.55, 0.30, 0.78), um pouco mais alta para a sombra
    const centro = new THREE.Vector3(X / 2, 0.6, Z / 2);
    const sol = new THREE.DirectionalLight('#fff6ea', 2.0);
    sol.position.copy(centro).add(new THREE.Vector3(-5.5, 9.5, 7.8));
    sol.target.position.copy(centro);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: 1, far: 30 });
    sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03;
    scene.add(sol, sol.target);
    const contra = new THREE.DirectionalLight('#9fc0ff', 0.45);
    contra.position.set(centro.x + 6, 4, centro.z - 9);
    scene.add(contra);

    // ---------- modelos ----------
    const sala = window.SalaModelo.criar(THREE, U, D);
    const banc = window.SalaBancadas.criar(THREE, U, D);
    const area = window.SalaArea.criar(THREE, U, D);
    scene.add(sala.grupo, banc.grupo, area.grupo);
    // as paredes e o forro não projetam sombra (a luz vem de fora)
    Object.values(sala.paredes).forEach((p) => p.meshes.forEach((m) => { m.castShadow = false; }));

    // ---------- cotas (linhas + rótulos) ----------
    const cotas = new THREE.Group();
    cotas.visible = false;
    scene.add(cotas);
    const rotulosCota = [];
    const matCota = new THREE.LineBasicMaterial({ color: '#f2c14e', depthTest: false, transparent: true });
    const fmt = (v) => v.toFixed(2).replace('.', ',') + ' m';
    function cota(a, b, texto, sentido) {
      const pa = new THREE.Vector3(...a), pb = new THREE.Vector3(...b);
      const dir = pb.clone().sub(pa).normalize();
      const t = sentido ? new THREE.Vector3(...sentido).multiplyScalar(0.12) : new THREE.Vector3(0, 0.12, 0);
      const pts = [pa, pb, pa.clone().sub(t), pa.clone().add(t), pb.clone().sub(t), pb.clone().add(t)];
      const ln = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([pts[0], pts[1], pts[2], pts[3], pts[4], pts[5]]), matCota);
      ln.renderOrder = 20;
      cotas.add(ln);
      const el = document.createElement('div');
      el.className = 'cota';
      el.textContent = texto;
      const lab = new CSS2DObject(el);
      lab.position.copy(pa.clone().add(pb).multiplyScalar(0.5));
      lab.visible = false;
      rotulosCota.push(lab);
      cotas.add(lab);
    }
    const yc = 0.04;
    const g0 = S.portao;
    cota([0, yc, -0.9], [X, yc, -0.9], fmt(X));
    cota([-0.9, yc, 0], [-0.9, yc, Z], fmt(Z), [1, 0, 0]);
    cota([X + 1.5, yc, 0], [X + 1.5, yc, Z], fmt(Z), [1, 0, 0]);
    const fa = AM.folga, xm1 = AM.x0 + AM.comprimento;
    const seg = [[0, AM.x0, 'entrada'], [AM.x0, xm1, 'marca da máquina'], [xm1, X, 'folga']];
    seg.forEach(([a, b, n]) => cota([a, yc, Z + 0.9], [b, yc, Z + 0.9], fmt(b - a) + ' · ' + n));
    cota([-0.35, yc, g0.centro - g0.largura / 2], [-0.35, yc, g0.centro + g0.largura / 2], 'portão ' + fmt(g0.largura), [1, 0, 0]);
    cota([-0.35, 0, g0.centro + g0.largura / 2 + 0.01], [-0.35, g0.altura, g0.centro + g0.largura / 2 + 0.01], fmt(g0.altura), [1, 0, 0]);
    cota([X + 0.9, 0, -0.9], [X + 0.9, H, -0.9], 'pé-direito ' + fmt(H), [1, 0, 0]);
    cota([AM.x0 + AM.comprimento / 2, yc + 0.02, AM.z0], [AM.x0 + AM.comprimento / 2, yc + 0.02, AM.z0 + AM.largura], fmt(AM.largura), [1, 0, 0]);
    cota([AM.x0, yc + 0.02, AM.z0 + AM.largura + 0.25], [xm1, yc + 0.02, AM.z0 + AM.largura + 0.25], fmt(AM.comprimento), [0, 0, 1]);
    const zA = D.bancadas.find((b) => b.lado === 'A').posicao_3d.z1, zB = D.bancadas.find((b) => b.lado === 'B').posicao_3d.z0;
    cota([3.0, yc, zA], [3.0, yc, AM.z0 - fa], fmt(AM.z0 - fa - zA), [1, 0, 0]);
    cota([3.0, yc, AM.z0 + AM.largura + fa], [3.0, yc, zB], fmt(zB - (AM.z0 + AM.largura + fa)), [1, 0, 0]);

    // ---------- máquina que entra pelo portão e estaciona na marca do piso ----------
    const maqIds = D.maquinas.map((m) => m.id);
    let maqIdx = 0, maqProg = 0, maqAlvo = 0;
    const maq = () => area.maquinas[maqIds[maqIdx]];
    function ajustarMaq() { maqIds.forEach((id, i) => { area.maquinas[id].grupo.visible = i === maqIdx && maqProg > 0; }); }
    function posMaq(prog, dt) {
      const m = maq();
      const e = prog * prog * (3 - 2 * prog);
      const rear = m.traseiraFora + (m.traseiraParada - m.traseiraFora) * e;
      const antes = m.grupo.position.x;
      area.colocar(m, rear);
      const d = m.grupo.position.x - antes;
      if (dt !== undefined) m.rodas.forEach((r) => { r.obj.rotation.z -= d / r.r; });
      m.grupo.visible = prog > 0;
    }
    ajustarMaq();
    posMaq(0);

    // ---------- câmera ----------
    const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 120);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.08;
    controls.minDistance = 0.8; controls.maxDistance = 38;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.screenSpacePanning = true;
    renderer.domElement.style.touchAction = 'none';

    const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const PRESETS = {
      geral: { pos: v3(-4.0, 12.0, 19.5), alvo: v3(X / 2, 0.8, Z / 2 - 0.3) },
      bancadasA: { pos: v3(5.2, 4.6, 8.0), alvo: v3(5.2, 0.8, 0.8), isolar: 'A' },
      bancadasB: { pos: v3(5.2, 4.6, -0.2), alvo: v3(5.2, 0.8, Z - 0.8), isolar: 'B' },
      area: { pos: v3(2.0, 8.0, 12.6), alvo: v3(6.1, 0.2, 4.0) },
      portao: { pos: v3(-6.8, 1.9, 8.5), alvo: v3(0.1, 1.4, 4.0), portao: true },
      planta: { pos: v3(X / 2, 17.5, Z / 2 + 0.05), alvo: v3(X / 2, 0, Z / 2), cotas: true },
    };
    camera.position.copy(PRESETS.geral.pos);
    controls.target.copy(PRESETS.geral.alvo);
    controls.update();

    let voo = null;
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    function voar(pos, alvo, dur) {
      voo = { p0: camera.position.clone(), a0: controls.target.clone(), p1: pos.clone(), a1: alvo.clone(), t: 0, dur: dur || 1.1 };
      acordar();
    }
    // ---------- vista isolada: só as bancadas de um lado, sem paredes, forro, portão nem máquina ----------
    let isolado = null, focoLado = null, soBancadas = true;
    const rotIso = document.createElement('div');
    rotIso.className = 'iso'; rotIso.hidden = true;
    rotIso.innerHTML = '<span class="iso-t"></span><div class="seg" role="group" aria-label="Exibição"><button type="button" data-m="so">Só as bancadas</button><button type="button" data-m="tudo">Com a sala</button></div>';
    rotIso.querySelectorAll('.seg button').forEach((bt) => bt.addEventListener('click', () => { soBancadas = bt.dataset.m === 'so'; isolar(focoLado); }));
    box.parentElement.appendChild(rotIso);
    function isolar(lado) {
      focoLado = lado || null;
      isolado = focoLado && soBancadas ? focoLado : null;
      sala.grupo.children.forEach((c, i) => { if (!c.isLight && i !== 0) c.visible = !isolado; });   // o filho 0 é o piso
      area.grupo.visible = !isolado;
      D.bancadas.forEach((b) => { (U.reg[b.id] || []).forEach((o) => { o.visible = !isolado || b.lado === isolado; }); });
      (U.reg.TESTADOR || []).forEach((o) => { o.visible = !isolado || isolado === 'A'; });
      if (isolado) setCotas(false); else ajustarMaq();
      rotIso.hidden = !focoLado;
      rotIso.querySelector('.iso-t').textContent = focoLado === 'A' ? 'Bancadas de eletrônica, testes e automação (A1 a A4)' : focoLado === 'B' ? 'Bancadas livres para testes e montagem (B1 a B4)' : '';
      rotIso.querySelectorAll('.seg button').forEach((bt) => bt.classList.toggle('on', (bt.dataset.m === 'so') === soBancadas));
      renderer.shadowMap.needsUpdate = true; acordar();
    }
    function preset(nome) {
      const p = PRESETS[nome] || PRESETS.geral;
      if (nome === 'planta') {   // de cima: a altura depende do formato da tela para a sala inteira (com as cotas) caber
        const th = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const y = Math.max((X + 4.2) / 2 / (th * camera.aspect), (Z + 4.6) / 2 / th);
        p.pos = v3(X / 2, y, Z / 2 + 0.35); p.alvo = v3(X / 2, 0, Z / 2 + 0.3);
      }
      let pos = p.pos;
      if (nome !== 'planta' && camera.aspect < 1.25) {   // tela estreita (tablet em pé): afasta para caber
        const k = Math.min(1.7, 1.25 / camera.aspect);
        pos = p.alvo.clone().add(p.pos.clone().sub(p.alvo).multiplyScalar(k));
      }
      isolar(p.isolar);
      if (p.portao) setPortao(true);
      if (p.cotas) setCotas(true);
      voar(pos, p.alvo);
    }
    function zoom(f) {
      const d = camera.position.clone().sub(controls.target);
      const n = THREE.MathUtils.clamp(d.length() * f, controls.minDistance, controls.maxDistance);
      voar(controls.target.clone().add(d.setLength(n)), controls.target.clone(), 0.35);
    }

    // ---------- estados animados ----------
    let portaoAberto = false, portaoP = 0, portaAberta = false, portaP = 0;
    function setPortao(v) {
      const n = v === undefined ? !portaoAberto : !!v;
      if (n === portaoAberto) return;
      portaoAberto = n; app.estadoMudou(); acordar();
    }
    function setPorta(v) {
      const n = v === undefined ? !portaAberta : !!v;
      if (n === portaAberta) return;
      portaAberta = n; app.estadoMudou(); acordar();
    }
    function setMaquina(sobe) {
      const n = sobe === undefined ? (maqAlvo === 0 ? 1 : 0) : (sobe ? 1 : 0);
      if (n === maqAlvo) return;
      maqAlvo = n;
      if (n) setPortao(true);
      app.estadoMudou(); acordar();
    }
    function alternarMaquina() {
      const sobe = maqAlvo;
      maq().grupo.visible = false;
      maqIdx = (maqIdx + 1) % maqIds.length;
      ajustarMaq();
      posMaq(maqProg);
      app.estadoMudou(); acordar();
      return sobe;
    }
    function setCotas(v) {
      cotas.visible = v === undefined ? !cotas.visible : !!v;
      rotulosCota.forEach((l) => { l.visible = cotas.visible; });
      app.estadoMudou(); acordar();
    }

    // ---------- destaque (seleção verde, busca âmbar) ----------
    const tmp = new THREE.Box3();
    const destaques = [];
    const matSel = new THREE.MeshBasicMaterial({ color: '#4cbc6b', transparent: true, opacity: 0.22, depthTest: false, depthWrite: false });
    const matBus = new THREE.MeshBasicMaterial({ color: '#f2c14e', transparent: true, opacity: 0.26, depthTest: false, depthWrite: false });
    const bordaSel = new THREE.LineBasicMaterial({ color: '#4cbc6b', depthTest: false, transparent: true });
    const bordaBus = new THREE.LineBasicMaterial({ color: '#f2c14e', depthTest: false, transparent: true });
    function caixaDe(id) {
      const objs = U.reg[id];
      if (!objs || !objs.length) return null;
      const b = new THREE.Box3();
      objs.forEach((o) => { o.updateWorldMatrix(true, true); tmp.setFromObject(o); b.union(tmp); });
      return b.isEmpty() ? null : b;
    }
    function limparDestaques() {
      destaques.splice(0).forEach((d) => { scene.remove(d.obj); d.obj.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); });
    }
    function colocarDestaques(ids, tipo) {
      ids.forEach((id) => {
        const b = caixaDe(id);
        if (!b) return;
        const s = b.getSize(new THREE.Vector3()).addScalar(0.06), c = b.getCenter(new THREE.Vector3());
        const g = new THREE.Group();
        const geo = new THREE.BoxGeometry(s.x, s.y, s.z);
        const m = new THREE.Mesh(geo, tipo === 'sel' ? matSel : matBus);
        m.renderOrder = 30;
        const l = new THREE.LineSegments(new THREE.EdgesGeometry(geo), tipo === 'sel' ? bordaSel : bordaBus);
        l.renderOrder = 31;
        g.add(m, l); g.position.copy(c);
        scene.add(g);
        destaques.push({ obj: g, id, tipo, mat: m.material });
      });
    }
    let selAtual = null, buscaAtual = null;
    function atualizarDestaques() {
      limparDestaques();
      if (buscaAtual && buscaAtual.size) colocarDestaques([...buscaAtual].filter((i) => i !== selAtual), 'bus');
      if (selAtual) colocarDestaques([selAtual], 'sel');
      acordar();
    }
    function focar(id) {
      const b = caixaDe(id);
      if (!b) return;
      const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
      const raio = Math.max(s.x, s.y, s.z, 0.35);
      const dist = Math.max(raio * 2.3, 1.6);
      // olha de dentro da sala, do lado do centro, um pouco de cima
      const dir = v3(X / 2 - c.x, 0, Z / 2 - c.z);
      if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
      dir.normalize();
      const alto = c.y > 2 ? 0.2 : 0.55;
      const pos = c.clone().add(dir.multiplyScalar(dist)).add(v3(0, dist * alto, 0));
      voar(pos, c, 1.0);
    }
    function selecionar(id, foco) {
      if (isolado && id && (U.reg[id] || []).every((o) => { for (let p = o; p; p = p.parent) if (!p.visible) return true; return false; })) isolar(null);
      selAtual = id || null;
      atualizarDestaques();
      if (id && foco) focar(id);
    }
    function destacarBusca(set) {
      buscaAtual = set;
      atualizarDestaques();
    }

    // ---------- clique e passagem do mouse ----------
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const clicaveis = [].concat(sala.clicaveis(), (function () { const l = []; banc.grupo.traverse((o) => { if (o.isMesh && o.userData.id) l.push(o); }); return l; })(),
      (function () { const l = []; area.grupo.traverse((o) => { if (o.isMesh && o.userData.id) l.push(o); }); return l; })());
    const paredesMesh = [];
    Object.values(sala.paredes).forEach((p) => p.meshes.forEach((m) => paredesMesh.push(m)));
    const alvos = clicaveis.concat(paredesMesh);
    function idEm(ev) {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hs = ray.intersectObjects(alvos, false);
      for (const h of hs) {
        const o = h.object;
        if (!o.visible) continue;
        let vis = true;
        for (let p = o; p; p = p.parent) if (!p.visible) { vis = false; break; }
        if (!vis) continue;
        const mt = o.material;
        if (o.userData.parede) {                       // parede ou forro: translúcido deixa passar, opaco bloqueia
          if (mt.opacity < 0.6) continue;
          return null;
        }
        if (mt && mt.transparent && mt.opacity < 0.6) continue;
        if (o.userData.id) return o.userData.id;
      }
      return null;
    }
    let down = null;
    renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
    renderer.domElement.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down = null; return; }
      down = null;
      const id = idEm(e);
      if (!id) { app.limparSelecao(); return; }
      app.selecionar(id, false);
    });
    let ultimoMove = null;
    renderer.domElement.addEventListener('pointermove', (e) => { ultimoMove = e; acordar(); });
    renderer.domElement.addEventListener('pointerleave', () => { ultimoMove = null; app.tooltip(null); renderer.domElement.style.cursor = ''; });
    function processarMove() {
      if (!ultimoMove) return;
      const e = ultimoMove; ultimoMove = null;
      if (e.buttons) { app.tooltip(null); return; }
      const id = idEm(e);
      renderer.domElement.style.cursor = id ? 'pointer' : '';
      app.tooltip(id ? app.dica(id) : null, e.clientX, e.clientY);
    }

    // ---------- laço ----------
    let ativo = true, rodando = false, ocioso = 0;
    const relogio = new THREE.Clock();
    controls.addEventListener('change', acordar);
    function acordar() {
      ocioso = 0;
      if (ativo && !rodando) { rodando = true; relogio.getDelta(); requestAnimationFrame(quadro); }
    }
    const NOMES = ['norte', 'sul', 'oeste', 'leste', 'teto'];
    function atualiza(dt, t) {
      if (voo) {
        voo.t += dt / voo.dur;
        const k = ease(Math.min(1, voo.t));
        camera.position.lerpVectors(voo.p0, voo.p1, k);
        controls.target.lerpVectors(voo.a0, voo.a1, k);
        if (voo.t >= 1) voo = null;
      }
      controls.update();

      // portão (2,2 s), porta (0,9 s) e máquina (velocidade constante com partida e parada suaves)
      const mq = maq(), naPorta = maqProg > 0 && mq.grupo.position.x < 0.4;   // máquina cruzando o portão: ele fica aberto
      const aP = portaoAberto || naPorta ? 1 : 0;
      if (portaoP !== aP) { portaoP = aP > portaoP ? Math.min(1, portaoP + dt / 2.2) : Math.max(0, portaoP - dt / 2.2); sala.gate.set(portaoP); }
      const aD = portaAberta ? 1 : 0;
      if (portaP !== aD) { portaP = aD > portaP ? Math.min(1, portaP + dt / 0.9) : Math.max(0, portaP - dt / 0.9); sala.porta.set(portaP); }
      if (maqProg !== maqAlvo && !(maqAlvo > maqProg && maqProg === 0 && portaoP < 0.95)) {   // espera o portão abrir
        const m = maq(), dist = m.traseiraParada - m.traseiraFora, v = 1.1; // m/s
        const passo = (dt * v) / dist * (maqAlvo > maqProg ? 1 : -1);
        maqProg = maqAlvo > maqProg ? Math.min(1, maqProg + passo) : Math.max(0, maqProg + passo);
        posMaq(maqProg, dt);
        if (maqProg === maqAlvo) app.estadoMudou();
      }

      // paredes entre a câmera e o interior ficam translúcidas (câmera do lado de fora e alvo para dentro)
      const cp = camera.position, ta = controls.target;
      const alvoOp = {
        norte: cp.z < 0 && ta.z > 0.5 ? 0.1 : 1,
        sul: cp.z > Z && ta.z < Z - 0.5 ? 0.1 : 1,
        oeste: cp.x < 0 && ta.x > 0.5 ? 0.1 : 1,
        leste: cp.x > X && ta.x < X - 0.5 ? 0.1 : 1,
        teto: cp.y > H && ta.y < H - 0.5 ? 0.1 : 1,
      };
      let mudando = false;
      NOMES.forEach((k) => {
        const p = sala.paredes[k], m = p.mat;
        m.opacity += (alvoOp[k] - m.opacity) * Math.min(1, dt * 6);
        if (Math.abs(m.opacity - alvoOp[k]) < 0.01) m.opacity = alvoOp[k]; else mudando = true;
        m.depthWrite = m.opacity > 0.98;
      });
      const og = sala.paredes.oeste.mat.opacity;
      sala.gate.mat.opacity = og; sala.gate.mat.transparent = true; sala.gate.mat.depthWrite = og > 0.98;
      sala.lum.visible = !isolado && sala.paredes.teto.mat.opacity > 0.5;
      sala.luzes.forEach((l) => { l.visible = isolado ? true : sala.lum.visible; });

      // destaques pulsam
      destaques.forEach((d) => { d.mat.opacity = (d.tipo === 'sel' ? 0.2 : 0.24) + 0.1 * Math.sin(t * 4); });
      processarMove();
      if (portaoP !== aP || portaP !== aD || maqProg !== maqAlvo || quadros++ < 6) renderer.shadowMap.needsUpdate = true;
      const animando = voo || mudando || portaoP !== aP || portaP !== aD || maqProg !== maqAlvo || destaques.length;
      return animando;
    }
    function quadro() {
      if (!ativo) { rodando = false; return; }
      const dt = Math.min(relogio.getDelta(), 0.05);
      const t = relogio.elapsedTime;
      const animando = atualiza(dt, t);
      renderer.render(scene, camera);
      rotulos.render(scene, camera);
      ocioso = animando ? 0 : ocioso + 1;
      if (ocioso > 30) { rodando = false; return; }
      requestAnimationFrame(quadro);
    }

    function redimensionar() {
      const w = box.clientWidth, h = box.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px';
      rotulos.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      acordar();
    }
    new ResizeObserver(redimensionar).observe(box);
    redimensionar();

    app.cena = {
      selecionar, destacarBusca, preset, zoom, focar,
      reset: () => preset('geral'),
      portao: setPortao, porta: setPorta, maquina: setMaquina, alternarMaquina, cotas: setCotas,
      estado: () => ({ portao: portaoAberto, porta: portaAberta, sobe: maqAlvo === 1, maquina: maqIds[maqIdx], cotas: cotas.visible }),
      avancar(seg) { for (let i = 0; i < seg / 0.05; i++) atualiza(0.05, i * 0.05); renderer.render(scene, camera); rotulos.render(scene, camera); },
      setAtivo(v) { ativo = !!v; if (ativo) { redimensionar(); acordar(); } },
      _debug: { THREE, scene, camera, controls, U, sala, banc, area, renderer },
    };
    app.cenaPronta();
  }
})();

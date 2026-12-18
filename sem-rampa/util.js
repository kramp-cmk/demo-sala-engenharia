/* Utilitários 3D da demo da sala de engenharia: materiais, caixas, cilindros, texturas de canvas e registro
 * de objetos clicáveis. Script clássico; o Three.js chega por parâmetro (carregado em cena3d.js).
 * Eixos: x = leste, z = sul, y = altura; origem no canto noroeste, por dentro da sala.
 */
(function () {
  'use strict';
  function criar(THREE) {
    const U = { THREE, reg: {} };
    const cache = new Map();

    U.mat = function (cor, rough, metal, extra) {
      const k = cor + '|' + rough + '|' + metal + (extra ? JSON.stringify(extra) : '');
      if (cache.has(k)) return cache.get(k);
      const m = new THREE.MeshStandardMaterial(Object.assign({ color: cor, roughness: rough == null ? 0.6 : rough, metalness: metal || 0 }, extra || {}));
      cache.set(k, m);
      return m;
    };
    U.emissivo = (cor, inten) => U.mat(cor, 0.4, 0, { emissive: cor, emissiveIntensity: inten == null ? 1 : inten });

    function sombra(m, sombras) {
      m.castShadow = sombras !== false;
      m.receiveShadow = true;
      return m;
    }
    U.box = function (w, h, d, mat, x, y, z, pai, sombras) {
      const m = sombra(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), sombras);
      m.position.set(x || 0, y || 0, z || 0);
      if (pai) pai.add(m);
      return m;
    };
    // eixo: 'y' (padrão), 'x' ou 'z'
    U.cil = function (r, h, mat, x, y, z, pai, eixo, seg) {
      const g = new THREE.CylinderGeometry(r, r, h, seg || 20);
      if (eixo === 'x') g.rotateZ(Math.PI / 2);
      else if (eixo === 'z') g.rotateX(Math.PI / 2);
      const m = sombra(new THREE.Mesh(g, mat));
      m.position.set(x || 0, y || 0, z || 0);
      if (pai) pai.add(m);
      return m;
    };
    // cilindro entre dois pontos (guarda-corpo, cabos)
    U.barra = function (p1, p2, r, mat, pai) {
      const a = new THREE.Vector3(...p1), b = new THREE.Vector3(...p2);
      const dir = b.clone().sub(a);
      const m = sombra(new THREE.Mesh(new THREE.CylinderGeometry(r, r, dir.length(), 10), mat));
      m.position.copy(a.clone().add(b).multiplyScalar(0.5));
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      if (pai) pai.add(m);
      return m;
    };
    U.tubo = function (pontos, r, mat, pai) {
      const curva = new THREE.CatmullRomCurve3(pontos.map((p) => new THREE.Vector3(...p)));
      const m = sombra(new THREE.Mesh(new THREE.TubeGeometry(curva, 24, r, 6, false), mat));
      if (pai) pai.add(m);
      return m;
    };
    U.tex = function (w, h, fn, opcoes) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      fn(c.getContext('2d'), w, h);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      if (opcoes && opcoes.repetir) {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(opcoes.repetir[0], opcoes.repetir[1]);
      }
      return t;
    };
    // face plana com textura de canvas (telas, placas, rótulos)
    U.plano = function (w, h, tex, x, y, z, pai, emissivo) {
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 });
      if (emissivo) { mat.emissive = new THREE.Color('#ffffff'); mat.emissiveMap = tex; mat.emissiveIntensity = emissivo; }
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      m.position.set(x || 0, y || 0, z || 0);
      if (pai) pai.add(m);
      return m;
    };
    // vira o objeto (plano com normal +z) para a normal apontar para dentro da sala
    U.paraDentro = function (obj, parede) {
      obj.rotation.y = { norte: 0, sul: Math.PI, oeste: Math.PI / 2, leste: -Math.PI / 2 }[parede] || 0;
      return obj;
    };

    // ---------- clique e busca ----------
    U.marcar = function (obj, id) {
      obj.traverse((o) => { o.userData.id = id; });
      return obj;
    };
    U.registrar = function (id, obj) {
      U.marcar(obj, id);
      (U.reg[id] = U.reg[id] || []).push(obj);
      return obj;
    };
    return U;
  }
  window.SalaUtil = { criar };
})();

/* Peças básicas das maquetes: materiais, blocos, rótulos, instâncias e tubos (three.js r158). */
(() => {
  "use strict";

  const T = window.THREE;
  const D = window.Defesa;
  if (!T) return;
  const { clamp, lerp } = D.curvas;

  /* Cor com significado fixo em todo o deck: azul-petróleo = destaque, dado sintético e WGAN-GP;
     tinta = dado real; vermelho = malware, só quando aparece ao lado dos benignos; verde = VAE,
     magenta = LDM, âmbar = TVAE e cinza = CTGAN e Copula. */
  const COR = {
    tinta: 0x2b333b,
    noite: 0x062044,
    azul: 0x00739a,
    azulClaro: 0x9ccbdb,
    vermelho: 0xc8372f,
    verde: 0x5fa046,
    cinza: 0xa7b0b8,
    claro: 0xdbe1e6,
    branco: 0xe1e5e9,
    ouro: 0xe0a526,
    prata: 0xc7ced4,
    wgan: 0x00739a,
    vae: 0x5fa046,
    ldm: 0xb0356b,
    tvae: 0xb96a00,
    outros: 0x9aa3ab,
  };

  /* ---------- materiais ---------- */

  const cacheMat = new Map();

  function guardado(chave, criar) {
    if (!cacheMat.has(chave)) cacheMat.set(chave, criar());
    return cacheMat.get(chave);
  }

  /* Superfícies claras: sem verniz e com um pouco de luz própria. Assim o topo fica quase branco,
     mas ainda se separa do fundo, e as sombras dos objetos aparecem nele. */
  const clara = () => new T.MeshStandardMaterial({ color: 0xa8aaac, emissive: 0x989da2, roughness: 0.9, envMapIntensity: 0.8 });

  const envernizada = (cor) => new T.MeshPhysicalMaterial({
    color: cor, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.35, envMapIntensity: 0.62,
  });

  const plastico = (cor) => guardado(`p${cor}`, () => (cor === COR.branco ? clara() : envernizada(cor)));

  const fosco = (cor) =>
    guardado(`f${cor}`, () => new T.MeshStandardMaterial({ color: cor, roughness: 0.7, envMapIntensity: 0.75 }));

  const metal = (cor) =>
    guardado(`m${cor}`, () => new T.MeshPhysicalMaterial({
      color: cor, roughness: 0.24, metalness: 0.88, clearcoat: 0.4, envMapIntensity: 1.25,
    }));

  /* Vidro novo a cada chamada: a opacidade é animada por peça. */
  const vidro = (cor, opacidade = 0.28) => new T.MeshPhysicalMaterial({
    color: cor, roughness: 0.12, transparent: true, opacity: opacidade, depthWrite: false, side: T.DoubleSide,
  });

  const luz = (cor, opacidade = 1) => new T.MeshBasicMaterial({
    color: cor, transparent: opacidade < 1, opacity: opacidade, depthWrite: opacidade >= 1,
  });

  /* ---------- geometrias ---------- */

  const cacheGeo = new Map();

  /* Bloco com cantos e arestas arredondados, apoiado em y = 0; `facetas` por canto. Com uma faceta, o
     canto vira um chanfro: é o que se usa nas peças pequenas repetidas às centenas. */
  function bloco(w, h, d, r = 0.1, facetas = 6) {
    const chave = [w, h, d, r, facetas].join();
    if (cacheGeo.has(chave)) return cacheGeo.get(chave);
    const rr = Math.min(r, w / 2 - 0.005, d / 2 - 0.005);
    const x0 = -w / 2 + rr;
    const y0 = -d / 2 + rr;
    const s = new T.Shape();
    s.absarc(x0, y0, rr, Math.PI, 1.5 * Math.PI);
    s.absarc(-x0, y0, rr, 1.5 * Math.PI, 2 * Math.PI);
    s.absarc(-x0, -y0, rr, 0, 0.5 * Math.PI);
    s.absarc(x0, -y0, rr, 0.5 * Math.PI, Math.PI);
    const bev = Math.min(rr * 0.6, h / 3);
    const geo = new T.ExtrudeGeometry(s, {
      depth: Math.max(h - 2 * bev, 0.001), bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.6,
      bevelSegments: Math.ceil(facetas / 2), curveSegments: facetas,
    });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, bev, 0);
    geo.computeVertexNormals();
    cacheGeo.set(chave, geo);
    return geo;
  }

  /* Cubo leve, para milhares de instâncias, apoiado em y = 0. */
  function cubo(lado, altura = lado) {
    const chave = `c${lado},${altura}`;
    if (!cacheGeo.has(chave)) {
      cacheGeo.set(chave, new T.BoxGeometry(lado, altura, lado).translate(0, altura / 2, 0));
    }
    return cacheGeo.get(chave);
  }

  function malha(geo, mat, pos = [0, 0, 0], sombra = true) {
    const m = new T.Mesh(geo, mat);
    m.position.set(...pos);
    m.castShadow = sombra;
    m.receiveShadow = true;
    return m;
  }

  function grupo(...filhos) {
    const g = new T.Group();
    if (filhos.length) g.add(...filhos);
    return g;
  }

  /* ---------- instâncias ---------- */

  const tmpObj = new T.Object3D();
  const tmpCor = new T.Color();

  function instancias(geo, mat, n, sombra = true) {
    const m = new T.InstancedMesh(geo, mat, n);
    m.castShadow = sombra;
    m.receiveShadow = true;
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    return m;
  }

  /* `escala` pode ser um número ou [x, y, z]; `rot` é o giro em torno de y ou [x, y, z]. */
  function por(inst, i, pos, escala = 1, rot = 0) {
    tmpObj.position.set(...pos);
    if (Array.isArray(rot)) tmpObj.rotation.set(...rot);
    else tmpObj.rotation.set(0, rot, 0);
    if (Array.isArray(escala)) tmpObj.scale.set(...escala.map((v) => Math.max(v, 1e-4)));
    else tmpObj.scale.setScalar(Math.max(escala, 1e-4));
    tmpObj.updateMatrix();
    inst.setMatrixAt(i, tmpObj.matrix);
    inst.instanceMatrix.needsUpdate = true;
  }

  function pintar(inst, i, cor) {
    inst.setColorAt(i, tmpCor.set(cor));
    inst.instanceColor.needsUpdate = true;
  }

  const misturar = (a, b, k) => new T.Color(a).lerp(new T.Color(b), clamp(k));

  /* ---------- brilho e anéis ---------- */

  function texturaBrilho() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,0.75)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }
  const BRILHO = texturaBrilho();

  function halo(cor, tamanho, opacidade = 0.6) {
    const s = new T.Sprite(new T.SpriteMaterial({
      map: BRILHO, color: cor, transparent: true, opacity: opacidade, depthWrite: false,
    }));
    s.scale.setScalar(tamanho);
    s.userData.solto = true;
    return s;
  }

  function pontos(n, tamanho, opacidade = 0.8) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute("color", new T.BufferAttribute(new Float32Array(n * 3), 3));
    const p = new T.Points(geo, new T.PointsMaterial({
      size: tamanho, map: BRILHO, vertexColors: true, transparent: true, opacity: opacidade, depthWrite: false,
    }));
    p.frustumCulled = false;
    return p;
  }

  /* Anel de destaque no chão: cresce e some conforme `pulsar`. */
  function anel(cor, raio = 1) {
    const m = new T.Mesh(
      new T.RingGeometry(raio * 0.88, raio, 64).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0, depthWrite: false }),
    );
    m.position.y = 0.03;
    m.userData.solto = true;
    return m;
  }

  function pulsar(m, k, alcance = 2) {
    m.scale.setScalar(lerp(0.4, alcance, k));
    m.material.opacity = k > 0 && k < 1 ? (1 - k) * 0.8 : 0;
  }

  /* ---------- rótulos ---------- */

  const FOV = 40;
  const rotulos = new Set();
  /* Palco em que os rótulos aparecem: altura lógica e ampliação da letra no celular em pé. */
  const tela = { largura: 1920, altura: 1080, zoom: 1 };
  const LARGURA_MAXIMA = 0.86;
  const FAMILIAS = { titulo: '"Space Grotesk", Inter, sans-serif', texto: "Inter, sans-serif" };

  /* O conteúdo é uma chave de tradução com arroba na frente, um texto fixo ou uma função que devolve o texto. */
  function lerConteudo(conteudo) {
    if (typeof conteudo === "function") return conteudo();
    if (conteudo[0] !== "@") return conteudo;
    /* Nas etiquetas, a barra vertical do texto quebra a linha. */
    return D.idioma.texto(conteudo.slice(1)).replace(/[*^]/g, "").replace(/\|/g, "\n");
  }

  /* Escreve as linhas em uma tela própria e devolve a textura e as medidas em alturas de letra. */
  function escrever(conteudo, o) {
    const linhas = lerConteudo(conteudo).split("\n");
    const c = document.createElement("canvas");
    const x = c.getContext("2d");
    const fonte = `${o.peso} ${o.tam}px ${FAMILIAS[o.fonte]}`;
    x.font = fonte;
    const largura = Math.max(...linhas.map((l) => x.measureText(l).width));
    const entre = o.tam * 1.2;
    c.width = Math.ceil(largura + o.tam * (o.fundo ? 1.1 : 0.4));
    c.height = Math.ceil(entre * linhas.length + o.tam * 0.5);
    if (o.fundo) {
      x.fillStyle = o.fundo;
      x.beginPath();
      x.roundRect(2, 2, c.width - 4, c.height - 4, Math.min(c.height / 2, o.tam * 0.85));
      x.fill();
    }
    x.font = fonte;
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillStyle = o.cor;
    linhas.forEach((l, i) => {
      x.fillText(l, c.width / 2, o.tam * 0.25 + entre * (i + 0.5) + o.tam * 0.05);
    });
    const textura = new T.CanvasTexture(c);
    textura.colorSpace = T.SRGBColorSpace;
    textura.anisotropy = 8;
    return { textura, texto: linhas.join(" "), larg: c.width / o.tam, alt: c.height / o.tam };
  }

  function trocarTextura(m, textura) {
    if (m.material.map) m.material.map.dispose();
    m.material.map = textura;
    m.material.needsUpdate = true;
  }

  function desenharRotulo(s, conteudo, o) {
    const { textura, texto, larg, alt } = escrever(conteudo, o);
    trocarTextura(s, textura);
    s.userData.letra = { texto, corpo: o.corpo, px: o.px, emPe: o.emPe || o.px, larg, alt };
    dimensionar(s);
  }

  /* Rótulo mais largo que a tela não cabe a distância nenhuma: a letra encolhe até caber. */
  function dimensionar(s) {
    const { corpo, px, emPe, larg, alt } = s.userData.letra;
    const pedida = tela.altura > tela.largura ? emPe : px;
    const letra = Math.min(pedida * tela.zoom, (tela.largura * LARGURA_MAXIMA) / larg);
    const inteiro = corpo || (letra * 2 * Math.tan((FOV * Math.PI) / 360)) / tela.altura;
    const lado = inteiro * Math.max(s.userData.nivel, 1e-4);
    s.scale.set(lado * larg, lado * alt, 1);
  }

  /* `nivel` de 0 (some) a 1 (tamanho normal). */
  function graduar(s, nivel) {
    if (s.userData.nivel === nivel) return;
    s.userData.nivel = nivel;
    dimensionar(s);
  }

  function ajustarTela(largura, altura, zoom) {
    Object.assign(tela, { largura, altura, zoom });
    rotulos.forEach(dimensionar);
  }

  /* Rótulo que sempre olha para a câmera. Com `px`, a letra tem o mesmo tamanho na tela a qualquer
     distância (nomes e valores), e `emPe` é o tamanho no celular em pé, para vizinhos apertados;
     com `corpo`, ela é pintada na peça e segue a perspectiva. */
  function rotulo(conteudo, opcoes = {}) {
    const o = { cor: "#1f2328", tam: 80, peso: 700, fonte: "titulo", fundo: "", px: 32, corpo: 0, sobre: true, ...opcoes };
    const s = new T.Sprite(new T.SpriteMaterial({
      transparent: true, depthWrite: false, depthTest: !o.sobre, sizeAttenuation: o.corpo > 0,
    }));
    Object.assign(s.userData, { fixo: !o.corpo, nivel: 1 });
    if (o.sobre) s.renderOrder = 10;
    if (o.pos) s.position.set(...o.pos);
    if (o.centro) s.center.set(...o.centro);
    s.userData.redesenhar = () => desenharRotulo(s, conteudo, o);
    s.userData.redesenhar();
    rotulos.add(s);
    return s;
  }

  /* Etiqueta clara com fundo branco, legível sobre qualquer peça. */
  const etiqueta = (conteudo, opcoes = {}) => rotulo(conteudo, { fundo: "rgba(255,255,255,0.92)", ...opcoes });

  /* Texto pintado em uma face: segue a perspectiva da peça, enquanto o rótulo olha para a câmera.
     `corpo` é a altura da letra e `cabe`, a largura máxima; `lado` alinha em -1, 0 ou 1. */
  const pinturas = new Set();

  function pintura(conteudo, opcoes = {}) {
    const o = { cor: "#ffffff", tam: 96, peso: 700, fonte: "titulo", fundo: "", corpo: 0.36, cabe: Infinity, lado: 0, pos: [0, 0, 0], ...opcoes };
    const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    m.userData.redesenhar = () => {
      const { textura, larg, alt } = escrever(conteudo, o);
      trocarTextura(m, textura);
      const corpo = Math.min(o.corpo, o.cabe / larg);
      m.scale.set(larg * corpo, alt * corpo, 1);
      m.position.set(o.pos[0] - (o.lado * larg * corpo) / 2, o.pos[1], o.pos[2]);
    };
    m.userData.redesenhar();
    pinturas.add(m);
    return m;
  }

  D.idioma.aoMudar(() => [...rotulos, ...pinturas].forEach((s) => s.userData.redesenhar()));

  /* ---------- tubos e fluxos ---------- */

  const curva = (pts) => new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));

  function tubo(caminho, raio, cor, segmentos = 64) {
    const m = malha(new T.TubeGeometry(caminho, segmentos, raio, 10), plastico(cor));
    const total = m.geometry.index.count;
    const indice = (k) => Math.floor(clamp(k) * segmentos) * (total / segmentos);
    /* Mostra só o trecho entre duas frações do comprimento. */
    m.userData.crescer = (k, de = 0) => m.geometry.setDrawRange(indice(de), indice(k) - indice(de));
    return m;
  }

  /* Cubinhos que percorrem um caminho sem parar; mudam de cor no ponto `virada`. */
  function fluxo(caminho, opcoes = {}) {
    const o = { n: 20, lado: 0.2, cor: COR.azul, corFim: null, virada: 0.5, ...opcoes };
    const inst = instancias(cubo(o.lado), fosco(0xffffff), o.n);
    const corFim = o.corFim === null ? o.cor : o.corFim;
    const p = new T.Vector3();
    inst.userData.mover = (t, liga = 1, vel = 0.12) => {
      for (let i = 0; i < o.n; i++) {
        const k = (i / o.n + t * vel) % 1;
        caminho.getPointAt(k, p);
        const borda = clamp(Math.min(k, 1 - k) * 12);
        por(inst, i, [p.x, p.y, p.z], liga * borda, k * 9 + i);
        pintar(inst, i, k < o.virada ? o.cor : corFim);
      }
    };
    inst.userData.mover(0);
    return inst;
  }

  /* ---------- contêiner da cena ---------- */

  function cena(...cameras) {
    const g = new T.Group();
    const animadores = [];
    /* Rótulo → câmeras em que ele aparece. Com tamanho fixo na tela, os nomes de uma estação vizinha
       não encolhem com a distância; por isso só os da estação em foco são mostrados. */
    const donos = new Map();
    const anotar = (raiz, camera) => raiz.traverse((o) => {
      if (o.userData.letra) donos.set(o, [...(donos.get(o) || []), camera]);
    });
    return {
      grupo: g,
      cameras,
      por(...objetos) {
        g.add(...objetos);
        return objetos[0];
      },
      anima: (f) => animadores.push(f),
      /* O que cada câmera precisa mostrar por inteiro; sem isso, a cena toda. */
      focos(...objetos) {
        objetos.forEach((o, i) => {
          cameras[i].foco = o;
          [o].flat().filter(Boolean).forEach((raiz) => anotar(raiz, i));
        });
      },
      atualizar(q) {
        animadores.forEach((f) => f(q));
        donos.forEach((vistas, r) => graduar(r, Math.max(...vistas.map((i) => q.foco(i)))));
      },
    };
  }

  /* Ponto de vista: só a direção importa, porque a distância sai do enquadramento automático. */
  const vista = (pos, alvo) => ({ pos, alvo, foco: null });

  /* Peça que pode passar da borda da tela sem afastar a câmera. */
  const solto = (obj) => {
    obj.userData.solto = true;
    return obj;
  };

  D.pecas = {
    COR, plastico, fosco, metal, vidro, luz, bloco, cubo, malha, grupo, instancias, por, pintar, misturar,
    halo, pontos, anel, pulsar, rotulo, etiqueta, pintura, curva, tubo, fluxo, cena, vista, solto, rotulos, ajustarTela, FOV,
  };
})();

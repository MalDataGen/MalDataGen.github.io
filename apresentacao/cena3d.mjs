/* Cenas 3D da apresentação do MalDataGen (three.js 0.160.0).
   Um único mundo com uma maquete por cena; a câmera voa de uma para outra.
   A matriz binária (linhas = aplicativos, colunas = features) se reorganiza ao longo da história.
   Sem WebGL, o módulo não faz nada e os slides continuam legíveis (a página só ganha a classe
   "com-3d" depois do primeiro quadro desenhado). ?quadro=8 congela as cenas no instante 8 s. */
import * as T from "three";

const canvas = document.getElementById("cena3d");
const raiz = document.documentElement;
const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const quadroFixo = Number(new URLSearchParams(location.search).get("quadro")) || 0;
/* Estático: movimento reduzido, ?quadro= ou WebGL por software (ver renderizadorLeve). */
let estatico = reduzido || quadroFixo > 0;
const ESPACO = 220;

const COR = {
  tinta: 0x172033,
  grafite: 0x4b5565,
  filete: 0xcfd6de,
  apagado: 0xe3e7ec,
  bit: 0xc2261f,
  destaque: 0x0a8a7a,
  sdv: 0xa9b2bd,
  modulo: 0xf6f7f9,
};

/* ================= utilidades ================= */

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const fase = (t, inicio, dur) => clamp((t - inicio) / dur);
const saida = (k) => 1 - (1 - k) ** 3;
const suave = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const lerp = (a, b, k) => a + (b - a) * k;

function quique(k) {
  const n = 7.5625;
  const d = 2.75;
  if (k < 1 / d) return n * k * k;
  if (k < 2 / d) return n * (k - 1.5 / d) ** 2 + 0.75;
  if (k < 2.5 / d) return n * (k - 2.25 / d) ** 2 + 0.9375;
  return n * (k - 2.625 / d) ** 2 + 0.984375;
}

function aleatorio(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Renderizador por software (SwiftShader, llvmpipe): sem sombras e com menos quadros por segundo. */
function renderizadorLeve(renderer) {
  const gl = renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const nome = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  return /swiftshader|llvmpipe|software|basic render/i.test(nome);
}

function webglDisponivel() {
  try {
    const teste = document.createElement("canvas");
    return Boolean(teste.getContext("webgl2") || teste.getContext("webgl"));
  } catch (erro) {
    console.info("WebGL indisponível:", erro.name);
    return false;
  }
}

const tmpObj = new T.Object3D();
const tmpCor = new T.Color();

/* Posição e escala chegam em vetores reaproveitados (P e E), sem alocar a cada quadro. */
const P = new T.Vector3();
const E = new T.Vector3();

function colocar(inst, i, pos, esc) {
  tmpObj.position.copy(pos);
  tmpObj.rotation.set(0, 0, 0);
  tmpObj.scale.set(Math.max(esc.x, 1e-4), Math.max(esc.y, 1e-4), Math.max(esc.z, 1e-4));
  tmpObj.updateMatrix();
  inst.setMatrixAt(i, tmpObj.matrix);
}

function caixaInstanciada(n, material) {
  const inst = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), material, n);
  inst.castShadow = true;
  inst.receiveShadow = true;
  inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for (let i = 0; i < n; i += 1) inst.setColorAt(i, tmpCor.setHex(COR.apagado));
  return inst;
}

/* Rótulo de texto como sprite (sempre voltado para a câmera). */
function rotulo(texto, opcoes = {}) {
  const { tam = 96, cor = "#172033", peso = 700, altura = 1 } = opcoes;
  const tela = document.createElement("canvas");
  const ctx = tela.getContext("2d");
  const fonte = `${peso} ${tam}px Archivo, "Helvetica Neue", arial, sans-serif`;
  ctx.font = fonte;
  tela.width = Math.ceil(ctx.measureText(texto).width + tam * 0.5);
  tela.height = Math.ceil(tam * 1.35);
  ctx.font = fonte;
  ctx.fillStyle = cor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(texto, tela.width / 2, tela.height / 2);
  const mapa = new T.CanvasTexture(tela);
  mapa.colorSpace = T.SRGBColorSpace;
  mapa.anisotropy = 4;
  const sprite = new T.Sprite(new T.SpriteMaterial({ map: mapa, transparent: true, depthWrite: false }));
  sprite.scale.set((altura * tela.width) / tela.height, altura, 1);
  return sprite;
}

function trocarRotulo(antigo, texto, opcoes) {
  const novo = rotulo(texto, opcoes);
  novo.position.copy(antigo.position);
  antigo.parent.add(novo);
  antigo.parent.remove(antigo);
  antigo.material.map.dispose();
  antigo.material.dispose();
  return novo;
}

function idiomaAtual() {
  return (window.MalDataGenDeck && window.MalDataGenDeck.idioma) || raiz.lang || "pt-BR";
}

function numero(valor, casas) {
  return new Intl.NumberFormat(idiomaAtual(), {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  }).format(valor);
}

/* ================= cena: matriz binária ================= */

const LIN = 16;
const COL = 30;
const RARO = 15;

function sortearBits(semente) {
  const rnd = aleatorio(semente);
  const bits = new Uint8Array(LIN * COL);
  for (let i = 0; i < bits.length; i += 1) {
    const c = i % COL;
    const prevalencia = 0.6 * Math.exp(-c / 5.5) + (c >= RARO ? 0.06 : 0.03);
    bits[i] = rnd() < prevalencia ? 1 : 0;
  }
  return bits;
}

/* Alvo de cada célula em cada pose: posição, altura, escala e cor. */
function alvoBase(qual, i, bit) {
  const sint = qual === "sint";
  let cor = COR.apagado;
  if (bit) cor = sint ? COR.destaque : COR.bit;
  return {
    r: Math.floor(i / COL),
    c: i % COL,
    x: (i % COL) - (COL - 1) / 2,
    z: Math.floor(i / COL) - (LIN - 1) / 2,
    h: bit ? 0.9 : 0.14,
    s: 0.84,
    cor,
    sint,
  };
}

const POSES_MATRIZ = {
  titulo: (a) => {
    if (a.sint) a.s = 0;
  },
  problema: (a) => {
    if (a.sint || a.r % 3 !== 0) a.s = 0;
  },
  desafios: (a, bit) => {
    if (a.sint) a.s = 0;
    a.h = bit ? 1.8 : 0.05;
  },
  estado: (a) => {
    a.z += a.sint ? 9.5 : -9.5;
  },
  raro: (a, bit, t) => {
    a.z += a.sint ? 9.5 : -9.5;
    if (a.sint && a.c >= RARO && t > 1.4 + (a.c - RARO) * 0.16) {
      a.h = 0.14;
      a.cor = COR.apagado;
    }
  },
  fim: (a) => {
    if (!a.sint) a.s = 0;
  },
};

function alvoCelula(pose, qual, i, bit, t) {
  const alvo = alvoBase(qual, i, bit);
  const ajuste = POSES_MATRIZ[pose];
  if (ajuste) ajuste(alvo, bit, t);
  return alvo;
}

function fabricaMatriz() {
  const g = new T.Group();
  const material = new T.MeshStandardMaterial({ roughness: 0.55, metalness: 0 });
  const partes = ["real", "sint"].map((qual, k) => {
    const inst = caixaInstanciada(LIN * COL, material);
    g.add(inst);
    const bits = sortearBits(k ? 41 : 7);
    const rnd = aleatorio(k ? 5 : 3);
    const atual = new Float32Array(LIN * COL * 5);
    const cor = [];
    for (let i = 0; i < LIN * COL; i += 1) {
      const a = rnd() * Math.PI * 2;
      const raio = 18 + rnd() * 22;
      atual.set([Math.cos(a) * raio, 12 + rnd() * 18, Math.sin(a) * raio, 0.2, 0], i * 5);
      cor.push(new T.Color(COR.apagado));
    }
    const atraso = Float32Array.from({ length: LIN * COL }, (_, i) => (i % COL) * 0.035 + rnd() * 0.5);
    return { qual, inst, bits, atual, cor, atraso };
  });
  const divisor = new T.Mesh(
    new T.BoxGeometry(0.08, 0.02, 40),
    new T.MeshBasicMaterial({ color: COR.grafite, transparent: true, opacity: 0 }),
  );
  divisor.position.set(RARO - (COL - 1) / 2 - 0.5, 0.02, 0);
  g.add(divisor);
  const e = { g, partes, divisor, pose: "titulo" };
  return {
    grupo: g,
    cameras: {
      titulo: { pos: [6, 24, 30], alvo: [0, 0, 1], lado: 0.29 },
      problema: { pos: [-10, 20, 28], alvo: [0, 0, 0], lado: 0.29 },
      desafios: { pos: [-20, 7, 15], alvo: [-3, 0, 0], lado: 0.29 },
      estado: { pos: [10, 34, 40], alvo: [0, 0, 0], lado: 0.29 },
      raro: { pos: [16, 30, 38], alvo: [3, 0, 2], lado: 0.29 },
      fim: { pos: [-4, 26, 30], alvo: [0, 0, 0], lado: 0.29 },
    },
    atualizar: (t, nome, dt) => atualizarMatriz(e, t, nome, dt),
  };
}

function atualizarParte(parte, pose, t, k) {
  const { inst, bits, atual, cor, atraso } = parte;
  for (let i = 0; i < bits.length; i += 1) {
    if (pose === "titulo" && t < atraso[i] && !estatico) continue;
    const a = alvoCelula(pose, parte.qual, i, bits[i], t);
    const o = i * 5;
    atual[o] = lerp(atual[o], a.x, k);
    atual[o + 2] = lerp(atual[o + 2], a.z, k);
    atual[o + 3] = lerp(atual[o + 3], a.h, k);
    atual[o + 4] = lerp(atual[o + 4], a.s, k);
    atual[o + 1] = lerp(atual[o + 1], (a.h * a.s) / 2, k);
    cor[i].lerp(tmpCor.setHex(a.cor), k);
    const s = atual[o + 4];
    colocar(inst, i, P.set(atual[o], atual[o + 1], atual[o + 2]), E.set(s, atual[o + 3] * Math.min(s / 0.84, 1), s));
    inst.setColorAt(i, cor[i]);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.instanceColor.needsUpdate = true;
}

function atualizarMatriz(e, t, nome, dt) {
  const k = estatico ? 1 : 1 - Math.exp(-dt * 4.5);
  e.partes.forEach((p) => atualizarParte(p, nome, t, k));
  const alvoDivisor = nome === "raro" ? 0.55 : 0;
  e.divisor.material.opacity = lerp(e.divisor.material.opacity, alvoDivisor, k);
  const giro = nome === "titulo" || nome === "fim" ? Math.sin(t * 0.25) * 0.12 : 0;
  e.g.rotation.y = lerp(e.g.rotation.y, estatico ? 0 : giro, k);
}

/* ================= cena: pipeline do MalDataGen ================= */

const GERADORES = ["cGAN", "WGAN-GP", "Autoencoder", "VAE", "VQ-VAE", "LDM"];

function blocoDados(g, x, corUm, semente) {
  const rnd = aleatorio(semente);
  const n = 6 * 8;
  const inst = caixaInstanciada(n, new T.MeshStandardMaterial({ roughness: 0.55 }));
  for (let i = 0; i < n; i += 1) {
    const um = rnd() < 0.3;
    const h = um ? 0.8 : 0.14;
    colocar(inst, i, P.set(x + (i % 6) - 2.5, h / 2, Math.floor(i / 6) - 3.5), E.set(0.82, h, 0.82));
    inst.setColorAt(i, tmpCor.setHex(um ? corUm : COR.apagado));
  }
  g.add(inst);
  return inst;
}

function criarModulos(g) {
  const geo = new T.BoxGeometry(3.4, 1.6, 3.4);
  const arestas = new T.EdgesGeometry(geo);
  return GERADORES.map((nome, i) => {
    const m = new T.Group();
    const corpo = new T.Mesh(geo, new T.MeshStandardMaterial({ color: COR.modulo, roughness: 0.4 }));
    corpo.castShadow = true;
    corpo.receiveShadow = true;
    const linhas = new T.LineSegments(arestas, new T.LineBasicMaterial({ color: COR.tinta }));
    const tampa = new T.Mesh(
      new T.BoxGeometry(3.42, 0.08, 3.42),
      new T.MeshStandardMaterial({ color: COR.destaque, transparent: true, opacity: 0 }),
    );
    tampa.position.y = 0.84;
    const nomeSprite = rotulo(nome, { altura: 0.95 });
    nomeSprite.position.set(0, 2.1, 0);
    m.add(corpo, linhas, tampa, nomeSprite);
    const base = new T.Vector3((i % 3) * 5 - 5, 0.8, i < 3 ? -3.4 : 3.4);
    m.position.copy(base);
    g.add(m);
    return { m, tampa, base, atraso: 0.3 + i * 0.14 };
  });
}

function fabricaPipeline() {
  const g = new T.Group();
  blocoDados(g, -13, COR.bit, 11);
  blocoDados(g, 13, COR.destaque, 12);
  const modulos = criarModulos(g);
  const nParticulas = 42;
  const particulas = caixaInstanciada(nParticulas, new T.MeshStandardMaterial({ roughness: 0.4 }));
  particulas.castShadow = false;
  g.add(particulas);
  const rnd = aleatorio(19);
  const rotas = Array.from({ length: nParticulas }, (_, i) => ({
    modulo: i % 6,
    fase: rnd(),
    z0: rnd() * 7 - 3.5,
    z1: rnd() * 7 - 3.5,
  }));
  const e = { g, modulos, particulas, rotas };
  return {
    grupo: g,
    cameras: {
      solucao: { pos: [0, 15, 24], alvo: [-1.5, 1, 0], lado: 0.29 },
      contribuicoes: { pos: [-11, 25, 16], alvo: [-1, 0, 0], lado: 0.29 },
    },
    atualizar: (t, nome) => atualizarPipeline(e, t, nome),
  };
}

const pA = new T.Vector3();
const pB = new T.Vector3();

function atualizarParticulas(e, t) {
  const visivel = fase(t, 1.4, 0.6);
  e.rotas.forEach((r, i) => {
    const u = (r.fase + t * 0.16) % 1;
    const mod = e.modulos[r.modulo].base;
    let s = 0.36 * visivel;
    if (u < 0.5) {
      pA.set(-10, 0.5, r.z0);
      pB.copy(mod);
    } else {
      pA.copy(mod);
      pB.set(10, 0.5, r.z1);
    }
    const k = (u % 0.5) * 2;
    if (u > 0.45 && u < 0.55) s = 0;
    pA.lerp(pB, k);
    pA.y += Math.sin(Math.PI * k) * 2.2;
    colocar(e.particulas, i, P.set(pA.x, pA.y, pA.z), E.set(s, s, s));
    e.particulas.setColorAt(i, tmpCor.setHex(u < 0.5 ? COR.bit : COR.destaque));
  });
  e.particulas.instanceMatrix.needsUpdate = true;
  e.particulas.instanceColor.needsUpdate = true;
}

function atualizarPipeline(e, t, nome) {
  e.modulos.forEach((m, i) => {
    const k = saida(fase(t, m.atraso, 0.9));
    m.m.position.set(m.base.x, m.base.y + (1 - k) * 9, m.base.z);
    m.m.scale.setScalar(Math.max(k, 1e-3));
    const pulso = nome === "contribuicoes" ? 0.5 + 0.5 * Math.sin(t * 2.4 - i * 0.9) : 0;
    m.tampa.material.opacity = estatico && nome === "contribuicoes" ? 0.8 : pulso * 0.9;
  });
  atualizarParticulas(e, estatico ? 6 : t);
}

/* ================= cena: folds da avaliação ================= */

function fabricaFolds() {
  const g = new T.Group();
  const porFold = 6 * 9;
  const inst = caixaInstanciada(porFold * 6, new T.MeshStandardMaterial({ roughness: 0.55 }));
  g.add(inst);
  const rnd = aleatorio(23);
  const bits = Uint8Array.from({ length: porFold * 6 }, (_, i) => {
    const c = i % 9;
    return rnd() < 0.55 * Math.exp(-c / 3) + 0.04 ? 1 : 0;
  });
  const e = { g, inst, bits, porFold };
  return {
    grupo: g,
    cameras: { avaliacao: { pos: [6, 16, 27], alvo: [1, 2.6, 0], lado: 0.29 } },
    atualizar: (t) => atualizarFolds(e, t),
  };
}

function posicaoFold(f, teste, t) {
  if (f === 5) {
    const k = saida(fase(t % 3, 0.9, 0.8));
    return { x: 6, y: 3.4, z: 0, s: k };
  }
  const sai = f === teste ? saida(fase(t % 3, 0.2, 0.7)) : 0;
  return { x: lerp(-7, 6, sai), y: lerp(f * 1.25, 0, sai), z: 0, s: 1 };
}

function atualizarFolds(e, t) {
  const tt = estatico ? 2.9 : t;
  const teste = Math.floor(tt / 3) % 5;
  for (let f = 0; f < 6; f += 1) {
    const p = posicaoFold(f, teste, tt);
    for (let j = 0; j < e.porFold; j += 1) {
      const i = f * e.porFold + j;
      const um = e.bits[i] === 1;
      const h = um ? 0.7 : 0.14;
      const x = p.x + (j % 9) - 4;
      const z = p.z + Math.floor(j / 9) - 2.5;
      colocar(e.inst, i, P.set(x, p.y + (h * p.s) / 2, z), E.set(0.82 * p.s, h * p.s, 0.82 * p.s));
      let cor = COR.apagado;
      if (um) cor = f === 5 ? COR.destaque : COR.bit;
      if (um && f !== 5 && f !== teste) cor = COR.sdv;
      e.inst.setColorAt(i, tmpCor.setHex(cor));
    }
  }
  e.inst.instanceMatrix.needsUpdate = true;
  e.inst.instanceColor.needsUpdate = true;
}

/* ================= cena: barras de F1 ================= */

const BARRAS = [
  { nome: "WGAN-GP", valor: 85.91, mdg: true },
  { nome: "VAE", valor: 86.92, mdg: true },
  { nome: "LDM", valor: 81.99, mdg: true },
  { nome: "TVAE", valor: 88.58, mdg: false },
  { nome: "CTGAN", valor: 52.81, mdg: false },
  { nome: "Copula", valor: 69.7, mdg: false },
];
const REFERENCIA = 92.5;
const ESCALA_F1 = 0.11;

function linhaReferencia(g, largura) {
  const y = REFERENCIA * ESCALA_F1;
  const geo = new T.BufferGeometry().setFromPoints([
    new T.Vector3(-largura / 2, y, 1.2),
    new T.Vector3(largura / 2, y, 1.2),
  ]);
  const linha = new T.Line(geo, new T.LineDashedMaterial({ color: COR.tinta, dashSize: 0.5, gapSize: 0.3 }));
  linha.computeLineDistances();
  const plano = new T.Mesh(
    new T.PlaneGeometry(largura, 2.4),
    new T.MeshBasicMaterial({ color: COR.tinta, transparent: true, opacity: 0.05, side: T.DoubleSide }),
  );
  plano.rotation.x = -Math.PI / 2;
  plano.position.y = y;
  g.add(linha, plano);
  return linha;
}

function fabricaBarras() {
  const g = new T.Group();
  const geo = new T.BoxGeometry(1.8, 1, 1.8);
  const estiloValor = { altura: 0.8 };
  const estiloRef = { altura: 0.75, cor: "#4b5565", peso: 600 };
  const barras = BARRAS.map((b, i) => {
    const mat = new T.MeshStandardMaterial({ color: b.mdg ? COR.destaque : COR.sdv, roughness: 0.45 });
    const m = new T.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    const x = i * 2.7 + (b.mdg ? 0 : 1.2) - 7.35;
    m.position.set(x, 0, 0);
    const nome = rotulo(b.nome, { altura: 0.7, peso: 600 });
    nome.position.set(x, 0.55, 2.8);
    const etiqueta = rotulo(numero(b.valor, 2), estiloValor);
    etiqueta.position.set(x, 1, 0);
    g.add(m, nome, etiqueta);
    return { v: b.valor, m, etiqueta, atraso: 0.3 + i * 0.16 };
  });
  linhaReferencia(g, 18.6);
  let ref = rotulo(`TR–TR ${numero(REFERENCIA, 2)}`, estiloRef);
  ref.position.set(-7.6, REFERENCIA * ESCALA_F1 + 1.5, 1.2);
  g.add(ref);
  document.addEventListener("maldatagen:idioma", () => {
    barras.forEach((b) => {
      b.etiqueta = trocarRotulo(b.etiqueta, numero(b.v, 2), estiloValor);
    });
    ref = trocarRotulo(ref, `TR–TR ${numero(REFERENCIA, 2)}`, estiloRef);
  });
  return {
    grupo: g,
    cameras: { resultados: { pos: [4, 12, 25], alvo: [1.4, 4.6, 0], lado: 0.29 } },
    atualizar: (t) => atualizarBarras(barras, t),
  };
}

function atualizarBarras(barras, t) {
  barras.forEach((b) => {
    const k = saida(fase(t, b.atraso, 1.5));
    const h = Math.max(b.v * ESCALA_F1 * k, 0.01);
    b.m.scale.y = h;
    b.m.position.y = h / 2;
    b.etiqueta.position.y = h + 0.75;
    b.etiqueta.material.opacity = fase(t, b.atraso + 1.1, 0.5);
  });
}

/* ================= cena: 729 commits (9 x 9 x 9) ================= */

function fabricaCubo() {
  const g = new T.Group();
  const n = 729;
  const inst = caixaInstanciada(n, new T.MeshStandardMaterial({ roughness: 0.5 }));
  g.add(inst);
  const rnd = aleatorio(29);
  const cubos = Array.from({ length: n }, (_, i) => {
    const x = (i % 9) - 4;
    const z = (Math.floor(i / 9) % 9) - 4;
    const y = Math.floor(i / 81);
    inst.setColorAt(i, tmpCor.setHex(COR.destaque).offsetHSL(0, 0, (rnd() - 0.5) * 0.16));
    return { x, y, z, atraso: y * 0.28 + rnd() * 0.6 };
  });
  const e = { g, inst, cubos };
  return {
    grupo: g,
    cameras: { producao: { pos: [16, 20, 26], alvo: [0, 3.6, 0], lado: 0.29 } },
    atualizar: (t) => atualizarCubo(e, t),
  };
}

function atualizarCubo(e, t) {
  e.cubos.forEach((c, i) => {
    const k = quique(fase(t, c.atraso, 0.9));
    const y = c.y + 0.5 + (1 - k) * 22;
    const s = k > 0 ? 0.86 : 0;
    colocar(e.inst, i, P.set(c.x, y, c.z), E.set(s, s, s));
  });
  e.inst.instanceMatrix.needsUpdate = true;
  e.g.rotation.y = estatico ? 0.3 : 0.3 + Math.max(t - 4, 0) * 0.12;
}

/* ================= mundo, câmera e orquestração ================= */

function criarMundo(renderer, leve) {
  const mundo = new T.Scene();
  mundo.background = new T.Color(0xffffff);
  mundo.add(new T.HemisphereLight(0xffffff, 0xd8dee6, 2.1));
  const sol = new T.DirectionalLight(0xffffff, 2.4);
  sol.castShadow = !leve;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 });
  sol.shadow.bias = -0.0005;
  sol.shadow.radius = 4;
  const preenchimento = new T.DirectionalLight(0xffffff, 0.8);
  preenchimento.position.set(30, 20, 40);
  const chao = new T.Mesh(new T.PlaneGeometry(4000, 400), new T.ShadowMaterial({ opacity: 0.08 }));
  chao.rotation.x = -Math.PI / 2;
  chao.position.set(1500, 0, 0);
  chao.receiveShadow = true;
  mundo.add(sol, sol.target, preenchimento, chao);
  renderer.shadowMap.enabled = !leve;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  return { mundo, sol };
}

function iniciar() {
  if (!canvas || !webglDisponivel()) return;
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch (erro) {
    console.info("Cena 3D desligada:", erro.message);
    return;
  }
  /* ?animar=1 força a animação mesmo no software (para inspeção). */
  const leve = renderizadorLeve(renderer) && !new URLSearchParams(location.search).has("animar");
  if (leve) estatico = true;
  renderer.setPixelRatio(leve ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const { mundo, sol } = criarMundo(renderer, leve);
  const camera = new T.PerspectiveCamera(38, 16 / 9, 0.1, 600);
  const cenas = [fabricaMatriz(), fabricaPipeline(), fabricaFolds(), fabricaBarras(), fabricaCubo()];
  const porNome = new Map();
  cenas.forEach((c, i) => {
    c.origem = new T.Vector3(i * ESPACO, 0, 0);
    c.grupo.position.add(c.origem);
    c.grupo.visible = false;
    mundo.add(c.grupo);
    Object.keys(c.cameras).forEach((nome) => porNome.set(nome, c));
  });
  const diretor = criarDiretor({ renderer, mundo, sol, camera, porNome, cenas, leve });
  canvas.addEventListener("webglcontextlost", (ev) => {
    ev.preventDefault();
    raiz.classList.remove("com-3d");
  });
  diretor.comecar();
}

function criarCamera(camera) {
  const cam = { pos: new T.Vector3(0, 40, 80), alvo: new T.Vector3(), lado: 0.29 };
  const tela = { largura: 1, altura: 1, retrato: false };

  function aplicar(de, para, k) {
    cam.pos.lerpVectors(de.pos, para.pos, k);
    cam.alvo.lerpVectors(de.alvo, para.alvo, k);
    cam.pos.y += Math.sin(Math.PI * k) * Math.min(de.pos.distanceTo(para.pos) * 0.1, 18);
    cam.lado = lerp(de.lado, para.lado, k);
  }

  function enquadrar(tempo) {
    const aspecto = tela.largura / tela.altura;
    const fator = tela.retrato ? clamp((1.6 / aspecto) * 0.62, 1, 2.2) * 1.3 : 1.62;
    camera.position.copy(cam.pos).sub(cam.alvo).multiplyScalar(fator).add(cam.alvo);
    const deriva = estatico ? 0 : 1;
    camera.position.x += Math.sin(tempo * 0.21) * 0.4 * deriva;
    camera.position.y += Math.sin(tempo * 0.17) * 0.25 * deriva;
    camera.lookAt(cam.alvo);
    camera.aspect = aspecto;
    const w = tela.largura;
    const h = tela.altura;
    if (tela.retrato) camera.setViewOffset(w, h, 0, -h * 0.26, w, h);
    else camera.setViewOffset(w, h, -w * cam.lado, 0, w, h);
    camera.updateProjectionMatrix();
  }

  const atual = () => ({ pos: cam.pos.clone(), alvo: cam.alvo.clone(), lado: cam.lado });
  return { tela, aplicar, enquadrar, atual };
}

/* Laço de desenho: avança o tempo da cena atual (e da anterior durante o voo) e desenha. */
function criarLaco(ctx) {
  const { estado, cam, voar, renderer, mundo, camera, leve } = ctx;
  const relogio = { ultimo: performance.now(), tempo: 0, primeiro: true };

  /* No WebGL por software a cena é estática: desenha só quando algo muda (slide, tamanho, idioma). */
  let sujo = true;
  ["slide", "tamanho", "idioma"].forEach((nome) => {
    document.addEventListener(`maldatagen:${nome}`, () => {
      sujo = true;
    });
  });

  function passo(dt) {
    if (!estatico) estado.tCena += dt;
    estado.tAnterior += dt;
    voar(dt);
    estado.atual.atualizar(estado.tCena, estado.nome, dt);
    if (estado.voo && estado.anterior && estado.anterior !== estado.atual) {
      estado.anterior.atualizar(estado.tAnterior, estado.nomeAnterior, dt);
    }
    cam.enquadrar(relogio.tempo);
    renderer.render(mundo, camera);
    if (relogio.primeiro) {
      relogio.primeiro = false;
      raiz.classList.add("com-3d");
    }
  }

  function quadro(agora) {
    requestAnimationFrame(quadro);
    const dt = Math.min((agora - relogio.ultimo) / 1000, 0.05);
    relogio.ultimo = agora;
    relogio.tempo += dt;
    if (!estado.atual || document.hidden || (leve && !sujo)) return;
    sujo = false;
    passo(dt);
  }

  return quadro;
}

function criarDiretor(ctx) {
  const { renderer, mundo, sol, camera, porNome, cenas, leve } = ctx;
  const estado = { atual: null, nome: "", anterior: null, nomeAnterior: "", tCena: 0, tAnterior: 0, voo: null };
  const cam = criarCamera(camera);

  function pose(cena, nome) {
    const c = cena.cameras[nome];
    return { pos: new T.Vector3(...c.pos).add(cena.origem), alvo: new T.Vector3(...c.alvo).add(cena.origem), lado: c.lado };
  }

  function ativar(nome) {
    const cena = porNome.get(nome);
    if (!cena) return;
    const destino = pose(cena, nome);
    const mesmaCena = estado.atual === cena;
    if (!mesmaCena) {
      estado.anterior = estado.atual;
      estado.nomeAnterior = estado.nome;
      estado.tAnterior = estado.tCena;
    }
    Object.assign(estado, { atual: cena, nome, tCena: estatico ? quadroFixo || 60 : 0 });
    cenas.forEach((c) => {
      c.grupo.visible = c === cena || c === estado.anterior;
    });
    estado.voo = estatico ? null : { de: cam.atual(), para: destino, t: 0, dur: mesmaCena ? 1.3 : 1.8 };
    if (estatico) cam.aplicar(destino, destino, 1);
    sol.position.copy(cena.origem).add(new T.Vector3(-14, 30, 12));
    sol.target.position.copy(cena.origem);
  }

  function voar(dt) {
    const v = estado.voo;
    if (!v) return;
    v.t += dt;
    const k = suave(clamp(v.t / v.dur));
    cam.aplicar(v.de, v.para, k);
    if (k >= 1) {
      estado.voo = null;
      if (estado.anterior && estado.anterior !== estado.atual) estado.anterior.grupo.visible = false;
    }
  }

  function redimensionar(d) {
    cam.tela.largura = Math.max(d.largura, 1);
    cam.tela.altura = Math.max(d.altura, 1);
    cam.tela.retrato = Boolean(d.retrato);
    renderer.setSize(cam.tela.largura, cam.tela.altura, false);
  }

  const quadro = criarLaco({ estado, cam, voar, renderer, mundo, camera, leve });

  return {
    comecar() {
      const deck = window.MalDataGenDeck || {};
      redimensionar({ largura: deck.largura || window.innerWidth, altura: deck.altura || window.innerHeight, retrato: deck.retrato });
      document.addEventListener("maldatagen:tamanho", (ev) => redimensionar(ev.detail));
      document.addEventListener("maldatagen:slide", (ev) => ativar(ev.detail.cena));
      ativar(deck.cena || "titulo");
      renderer.compile(mundo, camera);
      requestAnimationFrame(quadro);
    },
  };
}

async function preparar() {
  try {
    const espera = new Promise((ok) => {
      setTimeout(ok, 2500);
    });
    await Promise.race([Promise.all([document.fonts.load('700 96px "Archivo"'), document.fonts.load('600 96px "Archivo"')]), espera]);
  } catch (erro) {
    console.info("Fontes da cena 3D não carregadas:", erro.message);
  }
  iniciar();
}

/* A cena 3D começa depois da carga e de um momento ocioso: o texto aparece primeiro. */
function quandoOcioso() {
  const ir = () => {
    if (window.requestIdleCallback) window.requestIdleCallback(preparar, { timeout: 1500 });
    else setTimeout(preparar, 300);
  };
  if (document.readyState === "complete") ir();
  else window.addEventListener("load", ir, { once: true });
}

quandoOcioso();

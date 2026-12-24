/* Mundo 3D: renderizador, luz de estúdio, voos de câmera entre as cenas e laço de quadros.
   Uma única cena fica ativa por slide; cada uma é montada na primeira vez em que é pedida. */
(() => {
  "use strict";

  const T = window.THREE;
  const D = window.Defesa;
  const canvas = document.getElementById("cena3d");
  D.mundo = { pronto: Promise.resolve(), ativar() {}, reenquadrar() {}, redimensionar() {}, adiantar() {} };

  /* Sem WebGL a apresentação continua, só com os textos. */
  const temWebGL = Boolean(T && document.createElement("canvas").getContext("webgl2"));
  if (!temWebGL) {
    document.body.classList.add("sem3d");
    return;
  }

  const { clamp, fase, suave, lerp } = D.curvas;
  const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* ?quadro=8 congela cada passo no instante 8 s, sem voo de câmera (inspeção e impressão). */
  const quadroFixo = Number(new URLSearchParams(location.search).get("quadro")) || 0;
  const estatico = reduzido || quadroFixo > 0;
  const FIM = quadroFixo || 60;
  const ESPACO = 140;

  /* ---------- renderizador e ambiente ---------- */

  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const mundo = new T.Scene();
  mundo.background = new T.Color(0xffffff);
  mundo.fog = new T.Fog(0xffffff, 42, 95);
  const camera = new T.PerspectiveCamera(D.pecas.FOV, 16 / 9, 0.1, 500);

  function estudio() {
    const sala = new T.Scene();
    const paredes = new T.MeshBasicMaterial({ color: 0xccd2d8, side: T.BackSide });
    sala.add(new T.Mesh(new T.BoxGeometry(40, 20, 40), paredes));
    const painel = (w, h, pos, forca) => {
      const m = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({ color: new T.Color(forca, forca, forca) }),
      );
      m.position.set(...pos);
      m.lookAt(0, 0, 0);
      sala.add(m);
    };
    painel(18, 6, [0, 9.8, 0], 3.2);
    painel(5, 12, [-19.8, 3, 0], 2.2);
    painel(5, 12, [19.8, 3, 6], 1.3);
    painel(30, 3, [0, 2, -19.8], 1.1);
    const pm = new T.PMREMGenerator(renderer);
    const tex = pm.fromScene(sala, 0.04).texture;
    pm.dispose();
    return tex;
  }
  mundo.environment = estudio();

  const sol = new T.DirectionalLight(0xffffff, 1.75);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.bias = -0.0004;
  sol.shadow.normalBias = 0.02;
  sol.shadow.radius = 5;
  mundo.add(sol, sol.target, new T.HemisphereLight(0xffffff, 0xe4e8ec, 0.4));

  const chao = new T.Mesh(new T.PlaneGeometry(4000, 400), new T.ShadowMaterial({ opacity: 0.18 }));
  chao.rotation.x = -Math.PI / 2;
  chao.receiveShadow = true;
  mundo.add(chao);

  /* Só aparece durante o voo entre duas cenas. */
  const rastro = D.pecas.rastro(ESPACO);
  rastro.visible = false;
  mundo.add(rastro);

  /* ---------- qualidade adaptativa ---------- */

  const NIVEIS = [
    { razao: 2, sombra: true },
    { razao: 1.5, sombra: true },
    { razao: 1, sombra: true },
    { razao: 0.75, sombra: true },
    { razao: 0.6, sombra: false },
  ];

  function renderizadorLeve() {
    const gl = renderer.getContext();
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const nome = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    return /swiftshader|llvmpipe|software|basic render/i.test(nome);
  }
  const leve = renderizadorLeve();
  const medida = { nivel: leve ? NIVEIS.length - 1 : 0, media: 1 / 60, quadros: 0 };

  function aplicarNivel() {
    const n = NIVEIS[medida.nivel];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, n.razao));
    renderer.setSize(estado.largura, estado.altura, false);
    sol.castShadow = n.sombra;
    medida.quadros = 0;
    medida.media = 1 / 60;
  }

  /* Se os quadros ficam lentos por um segundo e meio, desce um nível de qualidade. */
  function medir(dt) {
    medida.media = lerp(medida.media, dt, 0.05);
    medida.quadros += 1;
    if (medida.quadros > 90 && medida.media > 1 / 32 && medida.nivel < NIVEIS.length - 1) {
      medida.nivel += 1;
      aplicarNivel();
    }
  }

  /* ---------- cenas ---------- */

  const prontas = new Map();

  function obter(nome) {
    if (!D.cenas[nome]) return null;
    if (!prontas.has(nome)) {
      const c = D.cenas[nome]();
      c.origem = 0;
      c.grupo.visible = false;
      mundo.add(c.grupo);
      prontas.set(nome, c);
    }
    return prontas.get(nome);
  }

  const estado = {
    atual: null,
    saindo: null,
    quadroSaindo: null,
    voo: null,
    lado: 0.2,
    desce: 0,
    largura: 16,
    altura: 9,
    area: [0.52, 0.08, 0.98, 0.9],
    t: 0,
    tp: 0,
    tf: 0,
    passo: 0,
    anterior: -1,
    sujo: true,
  };
  const camPos = new T.Vector3(0, 30, 60);
  const camAlvo = new T.Vector3();

  /* Põe a cena no estado final do passo, mede o que ela ocupa e devolve a pose que a enquadra. */
  function pose(c, passo) {
    const v = c.cameras[Math.min(passo, c.cameras.length - 1)];
    c.grupo.position.x = 0;
    c.atualizar(contexto({ t: 60, tp: 60, tf: 60, passo, anterior: -1 }));
    const p = D.enquadrar(c.grupo, v, estado.area, { aspecto: estado.largura / estado.altura, fov: camera.fov });
    c.grupo.position.x = c.origem;
    p.pos.x += c.origem;
    p.alvo.x += c.origem;
    return p;
  }

  /* Largura dividida pela altura da área livre ao lado ou abaixo do texto. */
  function formatoLivre() {
    const [x0, y0, x1, y1] = estado.area;
    return ((x1 - x0) * estado.largura) / ((y1 - y0) * estado.altura);
  }

  /* Contexto que cada cena recebe: tempos e medidores do passo atual. */
  function contexto({ t, tp, tf, passo, anterior }) {
    const formato = formatoLivre();
    return {
      t,
      tp,
      passo,
      retrato: estado.altura > estado.largura,
      formato,
      larga: formato > 1.3,
      desde(p, inicio = 0, dur = 1) {
        if (passo !== p) return passo > p ? 1 : 0;
        return fase(tp, inicio, dur);
      },
      foco(p, dur = 0.7) {
        if (passo === p) return suave(fase(tf, 0, dur));
        return anterior === p ? 1 - suave(fase(tf, 0, dur)) : 0;
      },
    };
  }

  function trocarCena(c, direcao) {
    if (estado.saindo) estado.saindo.grupo.visible = false;
    estado.saindo = estado.atual;
    estado.quadroSaindo = estado.atual ? contexto(estado) : null;
    if (estado.atual) c.origem = estado.atual.origem + ESPACO * direcao;
    c.grupo.position.x = c.origem;
    c.grupo.visible = true;
    rastro.position.x = c.origem - (ESPACO / 2) * direcao;
    rastro.visible = Boolean(estado.saindo);
    estado.atual = c;
    chao.position.x = c.origem;
  }

  /* Depois do voo, traz a cena ativa de volta à origem, para não perder precisão numérica. */
  function recentrar() {
    if (estado.saindo) estado.saindo.grupo.visible = false;
    estado.saindo = null;
    rastro.visible = false;
    const dx = estado.atual.origem;
    if (dx === 0) return;
    estado.atual.origem = 0;
    estado.atual.grupo.position.x = 0;
    chao.position.x = 0;
    camPos.x -= dx;
    camAlvo.x -= dx;
  }

  function ativar(pedido) {
    const c = obter(pedido.cena);
    canvas.classList.toggle("apagada", !c);
    if (!c) return;
    if (estado.voo) terminarVoo();
    estado.area = pedido.area;
    const mudou = c !== estado.atual;
    const primeira = !estado.atual;
    if (mudou) trocarCena(c, pedido.direcao);
    estado.anterior = mudou ? -1 : estado.passo;
    estado.passo = pedido.passo;
    estado.tf = estatico ? FIM : 0;
    estado.tp = estatico || pedido.concluido ? FIM : 0;
    if (pedido.novoSlide) estado.t = estatico ? FIM : 0;
    irPara(pose(c, pedido.passo), duracaoVoo(primeira, mudou));
  }

  function irPara(destino, dur) {
    if (estatico || dur === 0) {
      aplicarPose(destino, 1, destino);
      recentrar();
    } else {
      const de = { pos: camPos.clone(), alvo: camAlvo.clone(), lado: estado.lado, desce: estado.desce };
      estado.voo = { de, para: destino, t: 0, dur };
    }
    estado.sujo = true;
  }

  /* Outro idioma ou outra janela: a mesma cena, sem reiniciar a animação, em novo enquadramento. */
  function reenquadrar(area, dur) {
    if (!estado.atual) return;
    if (estado.voo) terminarVoo();
    estado.area = area;
    irPara(pose(estado.atual, estado.passo), dur);
  }

  function duracaoVoo(primeira, mudou) {
    if (primeira) return 2.4;
    return mudou ? 1.7 : 1.3;
  }

  function aplicarPose(de, k, para) {
    camPos.lerpVectors(de.pos, para.pos, k);
    camAlvo.lerpVectors(de.alvo, para.alvo, k);
    const distancia = de.pos.distanceTo(para.pos);
    if (distancia > 30) camPos.y += Math.sin(Math.PI * k) * Math.min(distancia * 0.12, 16);
    estado.lado = lerp(de.lado, para.lado, k);
    estado.desce = lerp(de.desce, para.desce, k);
  }

  function terminarVoo() {
    const v = estado.voo;
    aplicarPose(v.para, 1, v.para);
    estado.voo = null;
    recentrar();
  }

  function voar(dt) {
    const v = estado.voo;
    if (!v) return;
    v.t += dt;
    const k = clamp(v.t / v.dur);
    aplicarPose(v.de, suave(k), v.para);
    /* Os traços crescem na partida e afinam na chegada. */
    const corpo = Math.max(Math.sin(Math.PI * k), 0.01);
    rastro.scale.set(1, corpo, corpo);
    if (k >= 1) terminarVoo();
  }

  /* ---------- enquadramento ---------- */

  function enquadrar(tempo) {
    const deriva = estatico ? 0 : 1;
    camera.position.copy(camPos);
    camera.position.x += Math.sin(tempo * 0.21) * 0.35 * deriva;
    camera.position.y += Math.sin(tempo * 0.17) * 0.2 * deriva;
    camera.lookAt(camAlvo);
    const { largura: w, altura: h } = estado;
    camera.aspect = w / h;
    camera.setViewOffset(w, h, -w * estado.lado, -h * estado.desce, w, h);
    const distancia = camPos.distanceTo(camAlvo);
    mundo.fog.near = distancia * 1.5 + 14;
    mundo.fog.far = mundo.fog.near + 55;
    iluminar(clamp(distancia * 0.95, 14, 46));
  }

  /* A luz acompanha o alvo em saltos inteiros, para a sombra não tremer durante a deriva. */
  function iluminar(meio) {
    const alcance = Math.ceil(meio / 4) * 4;
    sol.target.position.set(Math.round(camAlvo.x), 0, Math.round(camAlvo.z));
    sol.position.copy(sol.target.position).add(new T.Vector3(-11, 19, 5).multiplyScalar(alcance / 20));
    const c = sol.shadow.camera;
    if (c.right === alcance) return;
    Object.assign(c, { left: -alcance, right: alcance, top: alcance, bottom: -alcance, near: 1, far: alcance * 4 });
    c.updateProjectionMatrix();
  }

  function redimensionar(largura, altura) {
    estado.largura = Math.max(largura, 1);
    estado.altura = Math.max(altura, 1);
    /* Em pé, o palco lógico tem 1000 de largura; a letra dos rótulos cresce no celular e diminui no
       tablet, para ficar sempre perto de 14 px na tela. */
    const emPe = estado.altura > estado.largura;
    if (emPe) D.pecas.ajustarTela(1000, (1000 * estado.altura) / estado.largura, clamp(467 / estado.largura, 0.65, 1.2));
    else D.pecas.ajustarTela(1920, 1080, 1);
    aplicarNivel();
    estado.sujo = true;
  }

  /* ---------- laço ---------- */

  let ultimo = performance.now();
  let tempo = 0;

  function avancarTempos(dt) {
    tempo += dt;
    estado.t += dt;
    estado.tp += dt;
    estado.tf += dt;
    voar(dt);
  }

  function desenhar() {
    estado.atual.atualizar(contexto(estado));
    if (estado.saindo) estado.saindo.atualizar(estado.quadroSaindo);
    enquadrar(tempo);
    renderer.render(mundo, camera);
    estado.sujo = false;
  }

  function quadro(agora) {
    requestAnimationFrame(quadro);
    const passou = (agora - ultimo) / 1000;
    if (leve && passou < 1 / 20) return;
    ultimo = agora;
    if (!estado.atual || document.hidden || canvas.classList.contains("apagada")) return;
    if (estatico) {
      if (estado.sujo) desenhar();
      return;
    }
    avancarTempos(Math.min(passou, 0.05));
    desenhar();
    medir(Math.min(passou, 0.2));
  }

  /* Monta a próxima cena nos momentos livres, para o avanço não engasgar. */
  function adiantar(nome) {
    if (prontas.has(nome) || !D.cenas[nome]) return;
    const quando = window.requestIdleCallback || ((f) => setTimeout(f, 600));
    quando(() => {
      obter(nome);
      renderer.compile(mundo, camera);
    });
  }

  D.idioma.aoMudar(() => {
    estado.sujo = true;
  });

  async function preparar() {
    const fontes = ['700 80px "Space Grotesk"', "700 80px Inter"];
    await Promise.all(fontes.map((f) => document.fonts.load(f, "Aç ρ≈")));
    requestAnimationFrame(quadro);
  }

  const cenaAtual = () => estado.atual && estado.atual.grupo;
  D.mundo = { pronto: preparar(), ativar, reenquadrar, redimensionar, adiantar, camera, cenaAtual };
})();

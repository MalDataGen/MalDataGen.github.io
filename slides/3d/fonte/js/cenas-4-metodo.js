/* Cenas do método: MalDataGen, os três geradores, protocolo, escopo e erros corrigidos. */
(() => {
  "use strict";

  const T = window.THREE;
  const D = window.Defesa;
  const P = D.pecas;
  if (!P) return;
  const { fase, saida, suave, quique, clamp, lerp, aleatorio } = D.curvas;
  const { COR, bloco, malha, grupo, instancias, por, pintar, misturar, plastico, fosco, cena, vista, GERADORES } = P;

  /* Recorte pequeno de uma matriz do deck: 1 linha a cada `pl` e 1 coluna a cada `pc`. */
  const recorte = (m, pl, pc, ate) => m.filter((_, i) => i % pl === 0).map((l) => [...l].filter((_, j) => j % pc === 0 && j < ate).join(""));

  /* ================= MalDataGen: módulos no mesmo barramento ================= */

  D.cenas.maldatagen = () => {
    const c = cena(vista([1.6, 14.5, 14], [0, 0.5, 0.1]));
    const { Real, "WGAN-GP": sint } = D.dados.matrizes;
    const entrada = P.matriz(recorte(Real, 10, 12, 132), { celula: 0.2, altura: 0.22, cor: COR.vermelho });
    const saidaM = P.matriz(recorte(sint, 10, 12, 132), { celula: 0.2, altura: 0.22, cor: COR.azul });
    entrada.position.set(-6.2, 0.35, -0.4);
    saidaM.position.set(6.2, 0.35, -0.4);
    const eixo = P.curva([[-5, 0.62, 0], [0, 0.62, 0], [5, 0.62, 0]]);
    /* Em duas linhas, a etiqueta cabe entre a borda da placa e os módulos. */
    const emDuas = (chave) => () => D.idioma.texto(chave).replace(" ", "\n");
    const rio = P.fluxo(eixo, { n: 20, lado: 0.26, cor: COR.vermelho, corFim: COR.azul });
    c.por(malha(bloco(15.6, 0.35, 8.8, 0.35), plastico(COR.branco)), entrada, saidaM, P.tubo(eixo, 0.12, COR.azulClaro), rio);
    c.por(P.etiqueta(emDuas("3d.real"), { px: 27, pos: [-6.2, 0.4, 1.5], centro: [0.5, 1] }), P.etiqueta(emDuas("3d.sintetico"), { px: 27, pos: [6.2, 0.4, 1.5], centro: [0.5, 1] }));
    const internos = GERADORES.map(([nome, cor], i) => ({ nome, cor, x: (i - 1) * 2.9, z: -2.5, passo: 0 }));
    const externos = ["Copula", "CTGAN", "TVAE"].map((nome, i) => ({ nome, cor: COR.sdv, x: (i - 1) * 2.9, z: 2.5, passo: 1 }));
    [...internos, ...externos].forEach((o, i) => c.anima(encaixar(c, o, i % 3)));
    c.anima((q) => {
      rio.userData.mover(q.t, fase(q.t, 2.2, 1), 0.16);
      saidaM.userData.revelar(q.passo > 0 ? 1 : fase(q.t, 2.8, 4));
    });
    return c;
  };

  function encaixar(c, o, ordem) {
    const m = P.modulo(o.cor, [2.5, 1, 1.9]);
    m.add(P.etiqueta(o.nome, { px: 27, pos: [0, 0.55, 1] }));
    const ramo = P.tubo(P.curva([[o.x, 0.5, o.z * 0.62], [o.x, 0.5, o.z * 0.3], [o.x, 0.5, 0]]), 0.09, o.cor, 16);
    c.por(m, ramo, malha(bloco(2.75, 0.14, 2.3, 0.14), fosco(0xd5ddea), [o.x, 0.35, o.z]));
    return (q) => {
      const k = q.desde(o.passo, 0.4 + ordem * 0.35, 1.1);
      m.visible = k > 0;
      m.position.set(o.x, 0.48 + (1 - quique(k)) * 6, o.z);
      ramo.userData.crescer(q.desde(o.passo, 1.5 + ordem * 0.35, 0.6));
    };
  }

  /* ================= os três geradores ================= */

  /* WGAN-GP: a cada passo do gerador, o crítico dá cinco. */
  function estacaoWGAN() {
    const gerador = malha(bloco(2.7, 2.2, 2.4, 0.26), plastico(COR.wgan), [-3.7, 0, 0.8]);
    const critico = P.detector(COR.tinta, [2.6, 3]);
    critico.position.set(3.6, 0, 0.8);
    const reais = P.matriz(recorte(D.dados.matrizes.Real, 14, 14, 132), { celula: 0.24, altura: 0.24, cor: COR.vermelho });
    reais.position.set(0, 0, -4.2);
    const falso = P.fluxo(P.curva([[-2.5, 1.6, 0.8], [0, 3.5, 0.8], [3.6, 1.4, 0.8]]), { n: 12, lado: 0.3, cor: COR.wgan });
    const real = P.fluxo(P.curva([[0, 0.8, -4.2], [2.2, 3.2, -2.6], [3.6, 1.4, 0.6]]), { n: 9, lado: 0.3, cor: COR.vermelho });
    const lampadas = Array.from({ length: 5 }, (_, i) => malha(new T.SphereGeometry(0.2, 20, 14), fosco(COR.claro).clone(), [3.6 + (i - 2) * 0.6, 0.35, 2.6], false));
    const g = grupo(gerador, critico, reais, falso, real, ...lampadas, malha(bloco(3.4, 0.2, 0.7, 0.1), plastico(COR.branco), [3.6, 0, 2.6]));
    g.add(P.etiqueta("@3d.gerador", { pos: [-3.7, 2.6, 0], centro: [0.5, 0] }), P.etiqueta("@3d.critico", { pos: [3.6, 4.5, 0.8], centro: [0.5, 0] }), P.etiqueta("@3d.real", { pos: [0, 0.5, -5], centro: [0.5, 0] }));
    return { g, anima(q) {
      falso.userData.mover(q.t, 1, 0.22);
      real.userData.mover(q.t, 1, 0.22);
      const ciclo = (q.t * 1.6) % 6;
      lampadas.forEach((l, i) => l.material.color.copy(misturar(COR.claro, COR.vermelho, ciclo > i && ciclo < 5.6 ? 1 : 0)));
      critico.userData.sinal(COR.azul, ciclo < 5 ? 0.5 + 0.5 * Math.sin((ciclo % 1) * Math.PI) : 0);
      const pulso = ciclo >= 5 ? Math.sin((ciclo - 5) * Math.PI) : 0;
      gerador.scale.set(1 + pulso * 0.08, 1 + pulso * 0.14, 1 + pulso * 0.08);
    } };
  }

  function funil(xLargo, xFino, cor) {
    const comp = Math.abs(xLargo - xFino);
    const geo = new T.CylinderGeometry(xFino > xLargo ? 0.75 : 2.1, xFino > xLargo ? 2.1 : 0.75, comp, 4, 1, true).rotateY(Math.PI / 4).rotateZ(-Math.PI / 2);
    const m = malha(geo, P.vidro(cor, 0.34), [(xLargo + xFino) / 2, 2.2, 0], false);
    return m;
  }

  /* VAE: comprime em uma nuvem gaussiana e reconstrói a partir dela. */
  function estacaoVAE() {
    const n = 420;
    const posicoes = P.nuvem(n, 0.62, 21);
    const nuvem = P.pontos(n, 0.3, 0.9);
    const cores = nuvem.geometry.getAttribute("color");
    const c1 = new T.Color(COR.vae);
    for (let i = 0; i < n; i++) cores.setXYZ(i, c1.r, c1.g, c1.b);
    const entra = P.fluxo(P.curva([[-7, 2.2, 0], [-4, 2.2, 0], [-0.9, 2.2, 0]]), { n: 12, lado: 0.34, cor: COR.vermelho });
    const sai = P.fluxo(P.curva([[0.9, 2.2, 0], [4, 2.2, 0], [7, 2.2, 0]]), { n: 12, lado: 0.34, cor: COR.vae });
    const g = grupo(funil(-5.4, -1.9, COR.tinta), funil(5.4, 1.9, COR.vae), nuvem, entra, sai, malha(bloco(12.6, 0.24, 4.6, 0.2), plastico(COR.branco)));
    g.add(P.etiqueta("encoder", { pos: [-3.8, 4.4, 0], centro: [0.5, 0] }), P.etiqueta("decoder", { pos: [3.8, 4.4, 0], centro: [0.5, 0] }), P.etiqueta("μ, σ² → z", { pos: [0, 4.4, 0], centro: [0.5, 0] }));
    return { g, anima(q) {
      entra.userData.mover(q.t, 1, 0.2);
      sai.userData.mover(q.t, 1, 0.2);
      const p = nuvem.geometry.getAttribute("position");
      const giro = q.t * 0.5;
      posicoes.forEach(([x, y, z], i) => {
        const r = 1 + Math.sin(q.t * 1.5 + i) * 0.06;
        p.setXYZ(i, (x * Math.cos(giro) - z * Math.sin(giro)) * r, 2.2 + y * r, (x * Math.sin(giro) + z * Math.cos(giro)) * r);
      });
      p.needsUpdate = true;
    } };
  }

  /* LDM: do ruído à estrutura, em 1.000 passos; o contador mostra o passo atual. */
  function estacaoLDM() {
    const n = 432;
    const ruido = P.nuvem(n, 1.5, 9).map(([x, y, z]) => [x * 1.5, clamp(y + 3, 0.2, 7), z]);
    const ordem = Array.from({ length: n }, (_, i) => [((i % 12) - 5.5) * 0.5, 0.75 + (Math.floor(i / 12) % 9) * 0.5, (Math.floor(i / 108) - 1.5) * 0.5]);
    const inst = instancias(bloco(0.36, 0.36, 0.36, 0.06, 2), fosco(0xffffff), n);
    const marcas = instancias(bloco(0.36, 0.16, 0.7, 0.05), fosco(0xffffff), 20);
    const g = grupo(inst, marcas, malha(bloco(9.6, 0.3, 4.6, 0.24), plastico(COR.branco)));
    g.add(P.etiqueta("@3d.ruido", { pos: [-4.6, 0, 2.5], centro: [0.2, 1] }), P.etiqueta("@3d.dados", { pos: [4.6, 0, 2.5], centro: [0.8, 1] }));
    return { g, anima(q) {
      const ciclo = q.t % 9;
      const k = suave(ciclo < 7.4 ? fase(ciclo, 0.7, 4.6) : 1 - fase(ciclo, 7.4, 1.4));
      P.transitar(inst, ruido, ordem, k);
      for (let i = 0; i < n; i++) pintar(inst, i, misturar(COR.cinza, COR.ldm, k));
      for (let i = 0; i < 20; i++) {
        por(marcas, i, [(i - 9.5) * 0.42, 0.3, 1.9]);
        pintar(marcas, i, k * 20 > i ? COR.ldm : 0xd5ddea);
      }
    } };
  }

  D.cenas.geradores = () => {
    const VAO = 34;
    const poses = [[1.5, 7.4, 17, 1.9], [1.5, 6.2, 17.5, 2.3], [2.4, 6.4, 15.8, 2.6]];
    const c = cena(...poses.map(([x, y, z, alvo], i) => vista([i * VAO + x, y, z], [i * VAO, alvo, 0])));
    c.focos(...[estacaoWGAN(), estacaoVAE(), estacaoLDM()].map((e, i) => {
      e.g.position.x = i * VAO;
      c.por(e.g);
      c.anima((q) => {
        if (q.passo === i) e.anima({ ...q, t: q.tp });
      });
      return e.g;
    }));
    return c;
  };

  /* ================= protocolo de avaliação ================= */

  const LUGAR = { treino: [-3.4, -3.2], sint: [-3.4, 4.2], det: [3.2, 2.6], teste: [3.4, -4.2] };

  /* Quem treina (t) e quem testa (e) em cada passo, a partir do passo 2. */
  const FASES = [null, null, { t: "sint", e: "teste" }, { t: "treino", e: "sint" }, { t: "treino", e: "teste" }];

  function cincoFolds(c) {
    const { Real } = D.dados.matrizes;
    return [0, 1, 2, 3, 4].map((f) => {
      const linhas = Real.filter((_, i) => i % 25 === f * 3).map((l) => [...l].filter((_, j) => j % 9 === 0 && j < 126).join(""));
      const m = P.matriz(linhas, { celula: 0.27, altura: 0.26, cor: COR.vermelho });
      m.scale.z = 0.56;
      c.por(m);
      return m;
    });
  }

  function moverFolds(q, folds) {
    const vez = q.passo === 0 ? Math.floor(q.t / 1.8) % 5 : 4;
    const k = q.passo === 0 ? suave(clamp(Math.sin(((q.t / 1.8) % 1) * Math.PI) * 1.7)) : 1;
    folds.forEach((m, i) => {
      const fila = [LUGAR.treino[0], 0.25, LUGAR.treino[1] + (i - 2) * 1.16];
      const vai = i === vez ? k : 0;
      m.position.set(lerp(fila[0], LUGAR.teste[0], vai), lerp(fila[1], 0.25, vai) + Math.sin(vai * Math.PI) * 2.4, lerp(fila[2], LUGAR.teste[1], vai));
    });
  }

  function arco(de, para, altura) {
    const [x1, z1] = LUGAR[de];
    const [x2, z2] = LUGAR[para];
    return P.curva([[x1, 0.8, z1], [lerp(x1, x2, 0.3), altura, lerp(z1, z2, 0.3)], [lerp(x1, x2, 0.7), altura, lerp(z1, z2, 0.7)], [x2, 1.6, z2]]);
  }

  /* Onde a etiqueta "treina" ou "testa" fica em relação ao meio de cada arco, longe dos outros nomes. */
  const AO_LADO = { treino: [0.6, -1, 0.6], sint: [0.2, -1.2, 0.4], teste: [1.9, 0, 0.4] };

  function rotaProtocolo(c, de, para, cor) {
    const caminho = arco(de, para, de === "teste" ? 3 : 3.6);
    const fio = P.tubo(caminho, 0.07, cor);
    const rio = P.fluxo(caminho, { n: 11, lado: 0.3, cor });
    const pos = caminho.getPointAt(0.5).add(new T.Vector3(...AO_LADO[de])).toArray();
    const treina = P.etiqueta("@3d.treina", { px: 32, cor: "#1240c8", pos });
    const testa = P.etiqueta("@3d.testa", { px: 32, cor: "#1240c8", pos });
    const g = grupo(fio, rio, treina, testa);
    c.por(g);
    return (q, papel, k) => {
      g.visible = k > 0;
      if (!g.visible) return;
      fio.userData.crescer(k);
      rio.userData.mover(q.t, k, papel === "e" ? 0.3 : 0.18);
      treina.visible = papel === "t" && k > 0.6;
      testa.visible = papel === "e" && k > 0.6;
    };
  }

  function seteClassificadores(det) {
    const luzes = Array.from({ length: 7 }, (_, i) => malha(new T.SphereGeometry(0.15, 18, 12), fosco(COR.claro).clone(), [(i - 3) * 0.44, 0.24, 1.05], false));
    det.add(malha(bloco(3.5, 0.18, 0.6, 0.1), plastico(COR.tinta), [0, 0, 1.05]), ...luzes);
    return (t) => luzes.forEach((l, i) => l.material.color.copy(misturar(COR.claro, COR.verde, clamp(Math.sin(t * 2.2 - i * 0.7) * 2))));
  }

  D.cenas.protocolo = () => {
    const c = cena(vista([1.2, 14.5, 14.5], [0, 0.6, 0]));
    const folds = cincoFolds(c);
    const sint = P.matriz(recorte(D.dados.matrizes["WGAN-GP"], 13, 9, 126), { celula: 0.27, altura: 0.26, cor: COR.azul });
    sint.position.set(LUGAR.sint[0], 0.25, LUGAR.sint[1]);
    const det = P.detector(COR.tinta, [3, 3]);
    det.position.set(LUGAR.det[0], 0.25, LUGAR.det[1]);
    det.rotation.y = 0.15;
    const luzes = seteClassificadores(det);
    const gera = P.fluxo(P.curva([[-5.4, 0.8, -1.4], [-6.3, 2.2, 1.2], [-5.4, 0.8, 3.4]]), { n: 10, lado: 0.28, cor: COR.vermelho, corFim: COR.azul });
    c.por(sint, det, gera);
    const nomeSint = P.etiqueta("@3d.sintetico", { pos: [-3.4, 0, 6.3], centro: [0.5, 1] });
    c.por(nomeSint, P.etiqueta("@3d.treinoFolds", { pos: [-3.4, 0.5, -6.4], centro: [0.5, 0] }), P.etiqueta("@3d.testeFold", { pos: [3.4, 0.5, -5.1], centro: [0.5, 0] }));
    const rotas = { treino: rotaProtocolo(c, "treino", "det", COR.vermelho), sint: rotaProtocolo(c, "sint", "det", COR.azul), teste: rotaProtocolo(c, "teste", "det", COR.vermelho) };
    c.anima((q) => {
      moverFolds(q, folds);
      /* A placa sintética entra no segundo passo e o detector, no terceiro. */
      const entra = [q.desde(1, 0, 0.7), q.desde(2, 0, 0.8)].map((k) => Math.max(saida(k), 0.001));
      sint.scale.setScalar(entra[0]);
      nomeSint.material.opacity = clamp(entra[0] * 3 - 2);
      det.scale.setScalar(entra[1]);
      sint.userData.revelar(q.passo === 0 ? 0.0001 : q.desde(1, 0.8, 3.4));
      gera.userData.mover(q.t, q.passo === 1 ? 1 : 0, 0.2);
      const f = FASES[q.passo];
      Object.entries(rotas).forEach(([nome, mover]) => {
        const papel = f && (f.t === nome ? "t" : f.e === nome && "e");
        mover(q, papel, papel ? saida(q.desde(q.passo, papel === "t" ? 0.2 : 1.3, 1)) : 0);
      });
      luzes(q.passo > 1 ? q.t : 0);
      det.userData.sinal(COR.verde, q.passo > 1 ? 0.5 + 0.5 * Math.sin(q.t * 3) : 0);
    });
    return c;
  };

  /* ================= escopo: substituição, não aumento ================= */

  D.cenas.escopo = () => {
    const c = cena(vista([1.4, 8.2, 16.4], [0, 1.5, 0]));
    const azul = P.pilha(64, { cor: COR.azul, tam: 0.6, porLado: 4 });
    azul.position.set(-3.7, 0.35, 0);
    const matFantasma = new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false, roughness: 0.6 });
    const mistura = instancias(P.cubo(0.6), matFantasma, 64, false);
    for (let i = 0; i < 64; i++) {
      por(mistura, i, [((i % 4) - 1.5) * 0.66, Math.floor(i / 16) * 0.66, ((Math.floor(i / 4) % 4) - 1.5) * 0.66]);
      pintar(mistura, i, (i * 7 + Math.floor(i / 4)) % 2 ? COR.vermelho : COR.azul);
    }
    mistura.position.set(3.7, 0.35, 0);
    const bases = [-3.7, 3.7].map((x) => malha(bloco(4.2, 0.35, 4.2, 0.22), plastico(COR.branco), [x, 0, 0]));
    const aro = P.anel(COR.azul, 2.9);
    aro.position.set(-3.7, 0.03, 0);
    c.por(azul, mistura, ...bases, aro);
    c.por(P.etiqueta("@3d.substituicao", { px: 34, pos: [-3.7, 3.3, 0], centro: [0.5, 0] }), P.etiqueta("@3d.aumento", { px: 34, cor: "#4d5d7e", pos: [3.7, 3.3, 0], centro: [0.5, 0] }));
    c.anima((q) => {
      azul.userData.encher(fase(q.t, 0.3, 2.6));
      azul.rotation.y = Math.sin(q.t * 0.4) * 0.15;
      mistura.rotation.y = -Math.sin(q.t * 0.4) * 0.15;
      P.pulsar(aro, fase((q.t + 1) % 4, 0, 1.6), 1.5);
    });
    return c;
  };

  /* ================= dois erros silenciosos ================= */

  /* Alterna entre o estado com erro (0) e o corrigido (1). */
  const conserto = (tp) => {
    const ciclo = tp % 9.5;
    return suave(ciclo < 8 ? fase(ciclo, 3.4, 1.4) : 1 - fase(ciclo, 8.4, 0.9));
  };

  function placasEstado(pos) {
    const com = P.etiqueta("@3d.comErro", { px: 34, cor: "#8f5a00", pos, centro: [0.5, 0] });
    const sem = P.etiqueta("@3d.corrigido", { px: 34, cor: "#00704a", pos, centro: [0.5, 0] });
    return { itens: [com, sem], mostrar(k) {
      com.material.opacity = clamp(1 - k * 2);
      sem.material.opacity = clamp(k * 2 - 1);
    } };
  }

  /* Com o erro, as oito amostras recebem o ruído previsto para a primeira. */
  function estacaoRuido() {
    const [nA, nD] = [8, 12];
    const rnd = aleatorio(5);
    const ruido = Array.from({ length: nA }, () => Array.from({ length: nD }, () => 0.25 + rnd() * 1.9));
    const inst = instancias(P.cubo(0.52, 1), fosco(0xffffff), nA * nD);
    const placa = placasEstado([0, 2.7, -3.4]);
    const g = grupo(inst, malha(bloco(9.4, 0.3, 7, 0.24), plastico(COR.branco)), ...placa.itens, P.etiqueta("@3d.amostra1", { px: 27, pos: [-4.8, 0.5, -2.73], centro: [1, 0.5] }));
    return { g, anima(q) {
      const k = conserto(q.passo === 0 ? q.tp : 6);
      placa.mostrar(k);
      for (let a = 0; a < nA; a++) {
        for (let d = 0; d < nD; d++) {
          const i = a * nD + d;
          const h = lerp(ruido[0][d], ruido[a][d], k) * saida(fase(q.tp + (q.passo ? 9 : 0), 0.2 + a * 0.12, 0.8));
          por(inst, i, [(d - 5.5) * 0.72, 0.3, (a - 3.5) * 0.78], [1, h, 1]);
          pintar(inst, i, misturar(a ? COR.ambar : COR.ldm, COR.ldm, k));
        }
      }
    } };
  }

  /* Com o erro, colunas inteiras ficavam presas em 1. */
  function estacaoColunas() {
    const linhas = recorte(D.dados.matrizes.Real, 9, 6, 150);
    const [nL, nC] = [linhas.length, linhas[0].length];
    const presas = new Set([6, 11, 12, 17, 21]);
    const inst = instancias(P.cubo(0.32, 0.34), fosco(0xffffff), nL * nC);
    const placa = placasEstado([0, 1, -3.5]);
    const g = grupo(inst, malha(bloco(nC * 0.38 + 0.6, 0.3, nL * 0.38 + 0.6, 0.24), plastico(COR.branco)), ...placa.itens);
    return { g, anima(q) {
      const k = conserto(q.passo === 1 ? q.tp : 6);
      placa.mostrar(k);
      linhas.forEach((l, i) => [...l].forEach((v, j) => {
        const presa = presas.has(j);
        const alto = v === "1" ? 1 : 0;
        const n = i * nC + j;
        por(inst, n, [(j - nC / 2 + 0.5) * 0.38, 0.3, (i - nL / 2 + 0.5) * 0.38], presa ? [1, lerp(1.9, alto, k), lerp(1, alto, k)] : alto);
        pintar(inst, n, presa ? misturar(COR.ambar, COR.vermelho, k) : COR.vermelho);
      }));
    } };
  }

  D.cenas.erros = () => {
    const c = cena(vista([1.8, 9.4, 13.4], [0, 0.9, 0]), vista([31.8, 9.8, 13.2], [30, 0.6, 0]));
    c.focos(...[estacaoRuido(), estacaoColunas()].map((e, i) => {
      e.g.position.x = i * 30;
      c.por(e.g);
      c.anima((q) => {
        if (Math.min(q.passo, 1) === i || q.tp < 1.5) e.anima(q);
      });
      return e.g;
    }));
    return c;
  };
})();

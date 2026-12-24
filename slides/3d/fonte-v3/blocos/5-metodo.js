/* Cenas dos slides 24 a 29: a plataforma, as três famílias, os datasets, o protocolo e os dois erros. */
(() => {
  "use strict";

  const T = window.THREE;
  const D = window.Defesa;
  const P = D.pecas;
  if (!P) return;
  const { fase, saida, suave, elastico, quique, clamp, lerp, aleatorio } = D.curvas;
  const { COR, bloco, malha, grupo, instancias, por, pintar, misturar, plastico, fosco, cena, vista } = P;
  const { estacaoSolta: placa, nomeNoChao: nome } = P;
  const { Real, "WGAN-GP": Sintetica } = D.dados.mapa;

  /* Recorte de um mapa do slide 37: uma linha a cada `pl` e uma coluna a cada `pc`, até a coluna `ate`. */
  const recorte = (m, pl, pc, ate) => m.filter((_, i) => i % pl === 0).map((l) => [...l].filter((_, j) => j % pc === 0 && j < ate).join(""));

  /* ================= seis geradores na mesma plataforma ================= */

  /* Cada módulo desce no seu encaixe e se liga ao barramento central. */
  function encaixar(c, o, i) {
    const passo = i < 3 ? 0 : 1;
    const [x, z] = [((i % 3) - 1) * 2.8, passo ? 2.6 : -2.6];
    const m = P.modulo(o.cor, [2.5, 1.15, 1.9]);
    m.add(P.pintura(o.nome, { corpo: 0.62, cabe: 2.3, pos: [0, 0.58, 1.03] }));
    const ramo = P.tubo(P.curva([[x, 0.5, z * 0.62], [x, 0.5, z * 0.3], [x, 0.5, 0]]), 0.09, o.cor, 16);
    c.por(m, ramo, malha(bloco(2.7, 0.14, 2.3, 0.14), fosco(0xd5dce2), [x, 0.35, z]));
    return (q) => {
      const k = q.desde(passo, 0.4 + (i % 3) * 0.35, 1.1);
      m.visible = k > 0;
      m.position.set(x, 0.48 + (1 - quique(k)) * 6, z);
      ramo.userData.crescer(q.desde(passo, 1.5 + (i % 3) * 0.35, 0.6));
    };
  }

  D.cenas.geradores = () => {
    const c = cena(vista([1.4, 14, 13], [0, 0.5, 0]));
    const entrada = P.matriz(recorte(Real, 4, 12, 132), { celula: 0.2, altura: 0.22, cor: COR.tinta });
    const saidaM = P.matriz(recorte(Sintetica, 4, 12, 132), { celula: 0.2, altura: 0.22, cor: COR.azul });
    entrada.position.set(-5.9, 0.35, 0);
    saidaM.position.set(5.9, 0.35, 0);
    const eixo = P.curva([[-4.7, 0.62, 0], [0, 0.62, 0], [4.7, 0.62, 0]]);
    const rio = P.fluxo(eixo, { n: 20, lado: 0.26, cor: COR.tinta, corFim: COR.azul });
    c.por(malha(bloco(14.8, 0.35, 8.8, 0.35), plastico(COR.branco)), entrada, saidaM, P.tubo(eixo, 0.12, COR.azulClaro), rio);
    c.por(nome("@3d.real", -5.4, 4.5), nome("@3d.sintetico", 5, 4.5));
    P.GERADORES.forEach((o, i) => c.anima(encaixar(c, o, i)));
    c.anima((q) => {
      rio.userData.mover(q.t, q.passo ? 1 : fase(q.t, 2.2, 1), 0.16);
      saidaM.userData.revelar(q.passo ? 1 : fase(q.t, 2.8, 4));
    });
    return c;
  };

  /* ================= três caminhos ================= */

  /* WGAN-GP: a amostra do gerador e a real chegam ao crítico, que ora acende para uma, ora para a outra. */
  function caminhoWGAN() {
    const gerador = grupo(malha(bloco(3, 2.3, 2.4, 0.24), plastico(COR.wgan)), P.pintura("@3d.gerador", { corpo: 0.58, cabe: 2.7, pos: [0, 1.15, 1.34] }));
    gerador.position.set(-3.9, 0, 1.6);
    const critico = P.detector(COR.tinta, [2.8, 3]);
    critico.position.set(3.7, 0, 1.6);
    const reais = P.matriz(recorte(Real, 8, 10, 132), { celula: 0.24, altura: 0.24, cor: COR.tinta });
    reais.position.set(-0.4, 0, -4);
    const ruido = P.pontos(90, 0.3, 0.9);
    const nuvem = P.nuvem(90, 0.5, 5);
    const falso = P.fluxo(P.curva([[-2.6, 1.6, 1.6], [0, 3.4, 1.6], [3.7, 1.4, 1.6]]), { n: 12, lado: 0.32, cor: COR.wgan });
    const real = P.fluxo(P.curva([[0, 0.8, -4], [2.3, 3.2, -2.2], [3.7, 1.4, 1.4]]), { n: 10, lado: 0.32, cor: COR.tinta });
    const tinta = new T.Color(COR.cinza);
    nuvem.forEach(([x, y, z], i) => {
      ruido.geometry.getAttribute("position").setXYZ(i, x * 1.4 - 3.9, y * 0.8 + 3.6, z + 1.6);
      ruido.geometry.getAttribute("color").setXYZ(i, tinta.r, tinta.g, tinta.b);
    });
    return {
      g: grupo(gerador, critico, reais, ruido, falso, real, P.etiqueta("@3d.ruido", { pos: [-3.9, 5, 1.6], centro: [0.5, 0] }),
        P.etiqueta("@3d.critico", { pos: [3.7, 4.6, 1.6], centro: [0.5, 0] }), P.etiqueta("@3d.real", { pos: [-0.4, 0.5, -5.9], centro: [0.5, 0] })),
      olhar: [[1.4, 9, 15], [0, 1.6, 0]],
      anima(_, q) {
        falso.userData.mover(q.t, 1, 0.22);
        real.userData.mover(q.t, 1, 0.22);
        const vez = Math.floor(q.t / 1.4) % 2;
        critico.userData.sinal(vez ? COR.wgan : COR.tinta, Math.sin(((q.t / 1.4) % 1) * Math.PI));
        const pulso = 1 + Math.max(Math.sin(q.t * 2.2), 0) * 0.05;
        gerador.scale.set(pulso, pulso, pulso);
      },
    };
  }

  function funil(de, ate, cor) {
    const afina = Math.abs(ate) < Math.abs(de);
    const geo = new T.CylinderGeometry(afina ? 0.75 : 2.1, afina ? 2.1 : 0.75, Math.abs(ate - de), 4, 1, true).rotateY(Math.PI / 4).rotateZ(-Math.PI / 2);
    return malha(geo, P.vidro(cor, 0.36), [(de + ate) / 2, 2.4, 0], false);
  }

  /* VAE: a amostra se comprime em uma nuvem de pontos e é refeita a partir dela. */
  function caminhoVAE() {
    const n = 420;
    const casas = P.nuvem(n, 0.58, 21);
    const nuvem = P.pontos(n, 0.3, 0.9);
    const verde = new T.Color(COR.vae);
    for (let i = 0; i < n; i++) nuvem.geometry.getAttribute("color").setXYZ(i, verde.r, verde.g, verde.b);
    const entra = P.fluxo(P.curva([[-6.4, 2.4, 0], [-4, 2.4, 0], [-0.9, 2.4, 0]]), { n: 12, lado: 0.36, cor: COR.tinta });
    const sai = P.fluxo(P.curva([[0.9, 2.4, 0], [4, 2.4, 0], [6.4, 2.4, 0]]), { n: 12, lado: 0.36, cor: COR.vae });
    const topo = (chave, x) => P.etiqueta(chave, { pos: [x, 4.7, 0], centro: [0.5, 0] });
    return {
      g: grupo(placa(12, 4.6), funil(-5, -1.8, COR.tinta), funil(1.8, 5, COR.vae), nuvem, entra, sai,
        topo("@3d.codificador", -3.7), topo("@3d.decodificador", 3.7), nome("@3d.latente", 0, 2.4)),
      olhar: [[1.4, 7, 16], [0, 2.3, 0]],
      anima(_, q) {
        entra.userData.mover(q.t, 1, 0.2);
        sai.userData.mover(q.t, 1, 0.2);
        const p = nuvem.geometry.getAttribute("position");
        const [cos, sen] = [Math.cos(q.t * 0.5), Math.sin(q.t * 0.5)];
        casas.forEach(([x, y, z], i) => {
          const r = 1 + Math.sin(q.t * 1.5 + i) * 0.06;
          p.setXYZ(i, (x * cos - z * sen) * r, 2.4 + y * r, (x * sen + z * cos) * r);
        });
        p.needsUpdate = true;
      },
    };
  }

  /* LDM: o ruído vira uma amostra organizada; cada uma das 20 marcas vale 50 dos 1.000 passos. */
  function caminhoLDM() {
    const n = 432;
    const solto = P.nuvem(n, 1.45, 9).map(([x, y, z]) => [x * 1.5, clamp(y + 3.2, 0.7, 7), z * 0.9]);
    const ordem = Array.from({ length: n }, (_, i) => [((i % 12) - 5.5) * 0.5, 0.75 + (Math.floor(i / 12) % 9) * 0.5, (Math.floor(i / 108) - 1.5) * 0.5 - 0.4]);
    const inst = instancias(bloco(0.36, 0.36, 0.36, 0.06, 1), fosco(0xffffff), n);
    const marcas = instancias(bloco(0.36, 0.16, 0.7, 0.05, 2), fosco(0xffffff), 20);
    return {
      g: grupo(placa(9.6, 5), inst, marcas, nome("@3d.ruido", -3.9, 2.6), nome("@3d.milPassos", 0, 2.6), nome("@3d.amostra", 3.8, 2.6)),
      olhar: [[2, 6.6, 15], [0, 2.8, 0]],
      anima(_, q) {
        const ciclo = q.tp >= 60 ? 6 : q.tp % 9;
        const k = suave(ciclo < 7.4 ? fase(ciclo, 0.7, 4.6) : 1 - fase(ciclo, 7.4, 1.4));
        P.transitar(inst, solto, ordem, k);
        for (let i = 0; i < n; i++) pintar(inst, i, misturar(COR.cinza, COR.ldm, k));
        for (let i = 0; i < 20; i++) {
          por(marcas, i, [(i - 9.5) * 0.42, 0.3, 1.9]);
          pintar(marcas, i, k * 20 > i ? COR.ldm : 0xd5dce2);
        }
      },
    };
  }

  D.cenas.caminhos = () => P.estacoes(caminhoWGAN(), caminhoVAE(), caminhoLDM());

  /* ================= os oito datasets, em escala ================= */

  /* Lugar de cada dataset, do maior ao menor: duas colunas de quatro ou, em área larga, quatro de dois. */
  const EM_PE = [[-1, -7.8], [1, -7.8], [-1, -0.9], [1, -0.9], [-1, 3.2], [1, 3.2], [-1, 7.1], [1, 7.1]];
  const DEITADO = [[-1, -7.8], [1, -7.8], [-3, -7.8], [3, -7.8], [-3, -3], [-1, -3], [1, -3], [3, -3]];

  const AFASTA = 3.2;

  /* Duas torres por dataset, na escala das contagens: vermelho é malware e cinza, benigno. */
  function torresDatasets() {
    const escala = 7.6 / 86574;
    const { datasets } = D.dados;
    const maior = (i) => Math.max(datasets[i].malware, datasets[i].benignos);
    const fila = datasets.map((_, i) => i).sort((a, b) => maior(b) - maior(a));
    const pares = fila.map((i) => {
      const d = datasets[i];
      const barras = [[d.malware, COR.vermelho, -0.55], [d.benignos, COR.cinza, 0.55]].map(([v, cor, x]) => {
        const b = P.barra({ h: v * escala, cor, w: 0.95, d: 0.95 });
        b.position.x = x;
        return b;
      });
      return { g: grupo(...barras, P.rotulo(P.CURTOS[i], { px: 30, emPe: 26, pos: [0, 0, 0.6], centro: [0.5, 1] })), barras };
    });
    /* O primeiro da fila é o AndroCrawl, que fica sozinho no último passo. */
    const [andro] = pares;
    const classes = [["@3d.malware", 10170, -0.55], ["@3d.benignos", 86574, 0.55]].map(([chave, v, x]) => (
      P.etiqueta(chave, { pos: [x * 1.4, v * escala + 0.15, 0], centro: [0.5, 0] })));
    andro.g.add(...classes);
    const aro = P.anel(COR.azul, 1.9);
    aro.position.set(-AFASTA, 0.04, -7.8);
    return {
      extremo: andro.g, g: grupo(...pares.map((p) => p.g), aro),
      anima(q) {
        classes.forEach((r) => {
          r.material.opacity = q.foco(3);
        });
        pares.forEach((p, k) => {
          const [x, z] = (q.larga ? DEITADO : EM_PE)[k];
          /* Em área muito larga, as torres se afastam para os nomes não se tocarem. */
          p.g.position.set(x * AFASTA * (q.larga ? clamp(q.formato / 1.6, 1, 1.5) : 1), 0, z);
          const longe = k ? q.foco(3) : 0;
          p.g.visible = longe < 0.98 && q.foco(0) + q.foco(3) > 0.01;
          p.barras.forEach((b, j) => b.userData.subir(saida(fase(q.t, 0.3 + k * 0.14 + j * 0.1, 1.3)) * (1 - longe)));
        });
        P.pulsar(aro, q.passo === 3 ? (q.tp * 0.5) % 1 : 0, 1.4);
      },
    };
  }

  /* Uma régua por dataset, com o número de características em escala (os valores estão na tabela ao
     lado); na frente dela, a versão reduzida. */
  function reguasCaracteristicas() {
    const escala = 6.6 / 6002;
    const barra = (n, cor, z) => {
      const comp = Math.max(n * escala, 0.1);
      return malha(new T.BoxGeometry(comp, 0.5, 0.5).translate(comp / 2, 0.25, 0), plastico(cor), [0, 0, z]);
    };
    const reguas = D.dados.datasets.map((d, i) => {
      const inteira = barra(d.caracteristicas, i === 3 ? COR.tinta : COR.cinza, 0);
      const curta = barra(d.reduzidas, COR.azul, 0.55);
      const titulo = P.rotulo(P.CURTOS[i], { px: 32, emPe: 24, centro: [0, 0.5], pos: [Math.max(d.caracteristicas * escala, 0.1) + 0.2, 0.3, 0.2] });
      const g = grupo(inteira, curta, titulo);
      return { g, inteira, curta, titulo };
    });
    const legenda = nome("@3d.reduzidas", -0.6, 12);
    const g = grupo(...reguas.map((r) => r.g), legenda);
    return {
      g,
      anima(q) {
        P.mostrar(g, q.foco(1));
        /* Uma coluna de oito réguas ao lado da tabela; embaixo dela, em área larga, duas de quatro. */
        legenda.position.z = q.larga ? 6 : 12;
        reguas.forEach((r, i) => {
          if (q.larga) r.g.position.set(i < 4 ? -10 : 2.4, 0, ((i % 4) - 1.5) * 3);
          else r.g.position.set(-4, 0, (i - 3.5) * 3);
          const k = saida(q.desde(1, 0.4 + i * 0.1, 1.4));
          r.inteira.scale.x = Math.max(k, 0.001);
          r.titulo.material.opacity = clamp(k * 4 - 3);
          r.curta.scale.x = Math.max(saida(q.desde(1, 1.9 + i * 0.06, 0.7)), 0.001);
        });
      },
    };
  }

  /* 10.000 casas, 77 acesas: os 0,77% de valores iguais a 1 no DefenseDroid PRS. */
  function placaDensidade() {
    const g = grupo(malha(bloco(10.8, 0.24, 10.8, 0.2), plastico(COR.branco)));
    const grade = new T.GridHelper(10, 100, 0xc9d2d9, 0xd8dfe4);
    grade.position.y = 0.25;
    const inst = instancias(P.cubo(0.12, 0.5), fosco(COR.azul), 77);
    const rnd = aleatorio(77);
    const casas = new Set();
    while (casas.size < 77) casas.add(Math.floor(rnd() * 10000));
    const pos = [...casas].map((n) => [((n % 100) - 49.5) * 0.1, 0.24, (Math.floor(n / 100) - 49.5) * 0.1]);
    g.add(grade, inst, nome("@3d.casas", 0, 5.5));
    return { g, anima(q) {
      P.mostrar(g, q.foco(2));
      const k = q.desde(2, 0.8, 3);
      pos.forEach((p, i) => por(inst, i, p, [1, elastico(clamp(k * 78 - i)), 1]));
    } };
  }

  D.cenas.datasets = () => {
    const c = cena(vista([1.4, 16, 15], [0, 1, 0]), vista([30.6, 19, 12.5], [30, 0, 0]), vista([61, 12, 12.5], [60, 0, 0.2]),
      vista([-1.1, 6.4, 10.2], [-2.7, 2.6, -7.8]));
    const partes = [torresDatasets(), reguasCaracteristicas(), placaDensidade()];
    partes.forEach((p, i) => {
      p.g.position.x = i * 30;
      c.por(p.g);
      c.anima(p.anima);
    });
    c.focos(...partes.map((p) => p.g), partes[0].extremo);
    return c;
  };

  /* ================= as três formas de treinar e testar ================= */

  const LUGAR = { treino: [-3.6, -3.4], sint: [-3.6, 4], det: [3, 2.6], teste: [3.6, -4.2] };

  /* Quem treina (t) e quem testa (e) em cada passo. */
  const FASES = [{ t: "sint", e: "teste" }, { t: "treino", e: "sint" }, { t: "treino", e: "teste" }];

  /* Onde o nome "treina" ou "testa" fica em relação ao meio de cada arco. */
  const AO_LADO = { treino: [0.6, -1, 0.6], sint: [0.4, -1.3, 0.5], teste: [1.9, 0, 0.4] };

  /* Quatro dobras reais de um lado e a quinta, de teste, do outro. */
  function dobras(quantas, [x, z]) {
    return Array.from({ length: quantas }, (_, i) => {
      const linhas = Real.filter((_, n) => n % 8 === (quantas > 1 ? i : 5)).map((l) => [...l].filter((_, j) => j % 9 === 0 && j < 126).join(""));
      const m = P.matriz(linhas.slice(0, 7), { celula: 0.27, altura: 0.26, cor: COR.tinta });
      m.scale.z = quantas > 1 ? 0.62 : 1;
      m.position.set(x, 0, z + (i - (quantas - 1) / 2) * 1.55);
      return m;
    });
  }

  function arco(de, altura) {
    const [x1, z1] = LUGAR[de];
    const [x2, z2] = LUGAR.det;
    return P.curva([[x1, 0.8, z1], [lerp(x1, x2, 0.3), altura, lerp(z1, z2, 0.3)], [lerp(x1, x2, 0.7), altura, lerp(z1, z2, 0.7)], [x2, 1.6, z2]]);
  }

  function rota(de, cor) {
    const caminho = arco(de, de === "teste" ? 3 : 3.6);
    const fio = P.tubo(caminho, 0.07, cor);
    const rio = P.fluxo(caminho, { n: 11, lado: 0.3, cor });
    const pos = caminho.getPointAt(0.5).add(new T.Vector3(...AO_LADO[de])).toArray();
    const treina = P.etiqueta("@3d.treina", { px: 34, cor: "#00739a", pos });
    const testa = P.etiqueta("@3d.testa", { px: 34, cor: "#00739a", pos });
    const g = grupo(fio, rio, treina, testa);
    return { g, mover(q, papel, k) {
      g.visible = k > 0;
      if (!g.visible) return;
      fio.userData.crescer(k);
      rio.userData.mover(q.t, k, papel === "e" ? 0.3 : 0.18);
      treina.visible = papel === "t" && k > 0.6;
      testa.visible = papel === "e" && k > 0.6;
    } };
  }

  /* Sete luzes no pé do detector: um classificador por luz. */
  function seteLuzes(det) {
    const luzes = Array.from({ length: 7 }, (_, i) => malha(new T.SphereGeometry(0.15, 18, 12), fosco(COR.claro).clone(), [(i - 3) * 0.44, 0.24, 1.05], false));
    det.add(malha(bloco(3.5, 0.18, 0.6, 0.1), plastico(COR.tinta), [0, 0, 1.05]), ...luzes);
    return (t) => luzes.forEach((l, i) => l.material.color.copy(misturar(COR.claro, COR.azul, clamp(Math.sin(t * 2.2 - i * 0.7) * 2))));
  }

  D.cenas.protocolo = () => {
    const c = cena(vista([1.2, 14.5, 14], [0, 0.6, 0]));
    const treino = dobras(4, LUGAR.treino);
    const teste = dobras(1, LUGAR.teste);
    const sint = P.matriz(recorte(Sintetica, 6, 9, 126), { celula: 0.27, altura: 0.26, cor: COR.azul });
    sint.position.set(LUGAR.sint[0], 0, LUGAR.sint[1]);
    sint.scale.z = 0.72;
    const det = P.detector(COR.tinta, [3, 3]);
    det.position.set(LUGAR.det[0], 0, LUGAR.det[1]);
    det.rotation.y = 0.15;
    const piscar = seteLuzes(det);
    const rotas = { treino: rota("treino", COR.tinta), sint: rota("sint", COR.azul), teste: rota("teste", COR.tinta) };
    c.por(...treino, ...teste, sint, det, ...Object.values(rotas).map((r) => r.g));
    c.por(nome("@3d.sintetico", LUGAR.sint[0], 6.7), P.etiqueta("@3d.realTreino", { emPe: 28, pos: [LUGAR.treino[0], 0.4, -6.8], centro: [0.5, 0] }), P.etiqueta("@3d.realTeste", { emPe: 28, pos: [LUGAR.teste[0], 0.4, -5.6], centro: [0.5, 0] }));
    c.anima((q) => {
      const f = FASES[q.passo];
      Object.entries(rotas).forEach(([quem, r]) => {
        const papel = f.t === quem ? "t" : (f.e === quem ? "e" : "");
        r.mover(q, papel, papel ? saida(q.desde(q.passo, papel === "t" ? 0.2 : 1.3, 1)) : 0);
      });
      piscar(q.t);
      det.userData.sinal(COR.azul, 0.5 + 0.5 * Math.sin(q.t * 3));
    });
    return c;
  };

  /* ================= a régua em números ================= */

  /* 16 cenários × 6 geradores × 5 dobras: 480 células, cada uma avaliada por 7 classificadores. */
  function blocoDoProtocolo() {
    const inst = instancias(bloco(0.5, 0.5, 0.5, 0.07, 1), fosco(0xffffff), 480);
    for (let i = 0; i < 480; i++) pintar(inst, i, P.GERADORES[i % 6].cor);
    const juizes = P.fileira(7, 1.5).map((x, i) => {
      const m = P.classificador(i, COR.tinta, 0.42);
      m.position.set(x, 0, 5.2);
      return m;
    });
    const lado = 0.6;
    return {
      g: grupo(placa(10.6, 4.4, 0, -0.4), inst, ...juizes, nome("@3d.dezesseisCenarios", 0, 2), nome("@3d.seteClassificadores", 0, 6),
        P.etiqueta("@3d.cincoDobras", { pos: [-5, 1.9, -0.4], centro: [1, 0.5] }), P.etiqueta("@3d.seisGeradores", { pos: [2.8, 3.6, -0.4], centro: [0.5, 0] })),
      olhar: [[4.6, 10.4, 14], [0, 0.8, 1.6]],
      anima(k, q) {
        for (let i = 0; i < 480; i++) {
          const [ger, cen, dob] = [i % 6, Math.floor(i / 6) % 16, Math.floor(i / 96)];
          const u = saida(k(0.2 + cen * 0.06 + ger * 0.05 + dob * 0.35, 0.7));
          por(inst, i, [(cen - 7.5) * lado, 0.3 + dob * lado + (1 - u) * 4, (ger - 2.5) * lado - 0.4], u > 0.001 ? 1 : 0);
        }
        juizes.forEach((m, i) => {
          m.userData.corpo.rotation.y = q.t * 0.6 + i;
        });
      },
    };
  }

  /* Seis famílias, seis pódios: a ordem dos três geradores do framework nos completos, pela média da família. */
  const FAMILIAS = [["Adroit", [0]], ["AndroCrawl", [1]], ["@3d.closenessDegree", [2, 3]], ["PRS", [4]], ["Drebin-215", [5]], ["@3d.kronoDuas", [6, 7]]];
  const DEGRAUS = [[0, 1.5], [-0.95, 1.05], [0.95, 0.6]];

  function podioFamilia([titulo, quais], x, z) {
    const f1 = (gerador) => quais.reduce((soma, d) => soma + D.dados.f1.completos[gerador][d], 0) / quais.length;
    const tres = P.GERADORES.slice(0, 3).map((o) => ({ ...o, f1: f1(o.nome) })).sort((a, b) => b.f1 - a.f1);
    const g = grupo(malha(bloco(3.2, 0.3, 1.9, 0.14), plastico(COR.branco)),
      P.etiqueta(titulo, { px: 30, emPe: 24, pos: [0, 0.2, 1.05], centro: [0.5, 1] }));
    const pecas = tres.map((o, i) => {
      const [dx, h] = DEGRAUS[i];
      const m = malha(bloco(0.86, h, 1, 0.1), plastico(o.cor), [dx, 0.3, 0]);
      g.add(m, P.pintura(String(i + 1), { corpo: 0.46, pos: [dx, 0.3 + h / 2, 0.57] }));
      return m;
    });
    g.position.set(x, 0, z);
    return { g, pecas };
  }

  function seisPodios() {
    const lugares = [...P.fileira(3, 4.2).map((x) => [x, -4]), ...P.fileira(3, 4.2).map((x) => [x, 1])];
    const podios = FAMILIAS.map((f, i) => podioFamilia(f, ...lugares[i]));
    return {
      g: grupo(...podios.map((p) => p.g)), olhar: [[1.2, 13, 13], [0, 0.8, -1.5]],
      anima: (k) => podios.forEach((p, i) => p.pecas.forEach((m, j) => m.scale.set(1, Math.max(elastico(k(0.2 + i * 0.16 + j * 0.1, 0.8)), 0.001), 1))),
    };
  }

  /* Só dados sintéticos no treino; a mistura com dados reais fica transparente, porque não foi avaliada. */
  function soSinteticos() {
    const azul = P.pilha(64, { cor: COR.azul, tam: 0.6, porLado: 4 });
    azul.position.set(-3.7, 0.3, 0);
    const mistura = instancias(P.cubo(0.6), new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.24, depthWrite: false, roughness: 0.6 }), 64, false);
    for (let i = 0; i < 64; i++) {
      por(mistura, i, [((i % 4) - 1.5) * 0.66, Math.floor(i / 16) * 0.66, ((Math.floor(i / 4) % 4) - 1.5) * 0.66]);
      pintar(mistura, i, (i * 7 + Math.floor(i / 4)) % 2 ? COR.tinta : COR.azul);
    }
    mistura.position.set(3.7, 0.3, 0);
    return {
      g: grupo(placa(4.4, 4.4, -3.7), placa(4.4, 4.4, 3.7), azul, mistura, nome("@3d.substituicao", -3.7, 2.4), nome("@3d.aumento", 3.7, 2.4)),
      olhar: [[1.4, 8.4, 15.5], [0, 1.2, 0]],
      anima(k, q) {
        azul.userData.encher(k(0.3, 2.4));
        azul.rotation.y = Math.sin(q.t * 0.4) * 0.12;
        mistura.rotation.y = -Math.sin(q.t * 0.4) * 0.12;
      },
    };
  }

  D.cenas.regua = () => P.estacoes(blocoDoProtocolo(), seisPodios(), soSinteticos());

  /* ================= dois erros silenciosos ================= */

  /* Alterna entre o estado com erro (0) e o corrigido (1). */
  const conserto = (tp) => {
    const ciclo = tp >= 60 ? 6 : tp % 9.5;
    return suave(ciclo < 8 ? fase(ciclo, 3.4, 1.4) : 1 - fase(ciclo, 8.4, 0.9));
  };

  function placasEstado(pos) {
    const com = P.etiqueta("@3d.comErro", { px: 36, cor: "#8f5200", pos, centro: [0.5, 0] });
    const sem = P.etiqueta("@3d.corrigido", { px: 36, cor: "#00739a", pos, centro: [0.5, 0] });
    return { itens: [com, sem], mostrar(k) {
      com.material.opacity = clamp(1 - k * 2);
      sem.material.opacity = clamp(k * 2 - 1);
    } };
  }

  /* Com o erro, as oito amostras recebem o ruído previsto para a primeira. */
  function ruidoRepetido() {
    const [nA, nD] = [8, 12];
    const rnd = aleatorio(5);
    const ruido = Array.from({ length: nA }, () => Array.from({ length: nD }, () => 0.25 + rnd() * 1.9));
    const inst = instancias(P.cubo(0.52, 1), fosco(0xffffff), nA * nD);
    const estado = placasEstado([0, 2.7, -3.4]);
    return {
      g: grupo(inst, malha(bloco(9.4, 0.3, 7, 0.24), plastico(COR.branco)), ...estado.itens, P.etiqueta("@3d.amostra1", { pos: [-4.8, 0.5, -2.73], centro: [1, 0.5] })),
      olhar: [[1.8, 9.4, 13.4], [0, 0.9, 0]],
      anima(p, q) {
        const k = conserto(q.tp);
        estado.mostrar(k);
        for (let i = 0; i < nA * nD; i++) {
          const [a, d] = [Math.floor(i / nD), i % nD];
          const h = lerp(ruido[0][d], ruido[a][d], k) * saida(p(0.2 + a * 0.12, 0.8));
          por(inst, i, [(d - 5.5) * 0.72, 0.3, (a - 3.5) * 0.78], [1, h, 1]);
          pintar(inst, i, misturar(a ? COR.ouro : COR.ldm, COR.ldm, k));
        }
      },
    };
  }

  /* Colunas inteiras presas em 1. `presas` guarda quais; `k` = 1 devolve os valores certos. */
  function tabelaComDefeito(presas) {
    const linhas = recorte(Real, 5, 6, 150);
    const [nL, nC] = [linhas.length, linhas[0].length];
    const inst = instancias(P.cubo(0.32, 0.34), fosco(0xffffff), nL * nC);
    const g = grupo(inst, malha(bloco(nC * 0.38 + 0.6, 0.3, nL * 0.38 + 0.6, 0.24), plastico(COR.branco)));
    const consertar = (k) => linhas.forEach((l, i) => [...l].forEach((v, j) => {
      const presa = presas.has(j);
      const alto = v === "1" ? 1 : 0;
      const n = i * nC + j;
      por(inst, n, [(j - nC / 2 + 0.5) * 0.38, 0.3, (i - nL / 2 + 0.5) * 0.38], presa ? [1, lerp(1.9, alto, k), lerp(1, alto, k)] : alto);
      pintar(inst, n, presa ? misturar(COR.ouro, COR.azul, k) : COR.azul);
    }));
    return { g, consertar, x: (j) => (j - nC / 2 + 0.5) * 0.38, fundo: (nL * 0.38) / 2 };
  }

  const PRESAS = new Set([6, 11, 12, 17, 21]);

  function colunasPresas() {
    const t = tabelaComDefeito(PRESAS);
    const estado = placasEstado([0, 1, -t.fundo - 0.4]);
    t.g.add(...estado.itens);
    return { g: t.g, olhar: [[1.4, 12, 11.5], [0, 0.4, 0]], anima(_, q) {
      const k = conserto(q.tp);
      estado.mostrar(k);
      t.consertar(k);
    } };
  }

  /* O programa termina sem reclamar; só a lupa sobre os dados mostra as colunas presas. */
  function inspecao() {
    const t = tabelaComDefeito(PRESAS);
    t.consertar(0);
    t.g.position.z = 2;
    const lupa = P.lupa(1.7);
    lupa.rotation.x = -Math.PI / 2 + 0.4;
    const visto = P.visto(COR.azul, 1);
    visto.position.set(-3.4, 1.7, 0.36);
    const quadro = grupo(malha(bloco(9.4, 3.3, 0.4, 0.16), plastico(COR.tinta)), visto, P.pintura("@3d.semMensagem", { corpo: 0.82, cabe: 6.4, pos: [1.1, 1.68, 0.3] }));
    quadro.position.set(0, 0, -t.fundo - 0.4);
    return {
      g: grupo(t.g, quadro, lupa), olhar: [[1.2, 12, 12.5], [0, 0.6, 0.6]],
      anima(k, q) {
        const vai = (Math.sin(q.t * 0.55) + 1) / 2;
        lupa.position.set(lerp(t.x(6), t.x(19), vai), 2.1 + (1 - saida(k(0.2, 1))) * 3, 1.6);
        visto.scale.setScalar(Math.max(elastico(k(0.6, 1)), 0.001));
      },
    };
  }

  D.cenas.erros = () => P.estacoes(ruidoRepetido(), colunasPresas(), inspecao());
})();

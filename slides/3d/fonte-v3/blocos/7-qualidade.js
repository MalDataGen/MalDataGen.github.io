/* Cenas dos slides 36 a 41: o guia por tipo de dado, a distância, a demonstração e as medidas. */
(() => {
  "use strict";

  const T = window.THREE;
  const D = window.Defesa;
  const P = D.pecas;
  if (!P) return;
  const { fase, saida, suave, elastico, clamp, lerp } = D.curvas;
  const { COR, bloco, malha, grupo, instancias, por, pintar, misturar, plastico, fosco, cena, vista } = P;
  const { estacaoSolta: placa, nomeNoChao: nome } = P;

  const { completos, reduzidos } = D.dados.f1;
  const TRES = P.GERADORES.slice(0, 3);
  const corDe = (gerador) => P.GERADORES.find((o) => o.nome === gerador).cor;
  const media = (v) => v.reduce((a, b) => a + b, 0) / v.length;
  const pct = (v) => () => `${D.idioma.numero(v, 1)}%`;
  const comSinal = (v) => () => `${v > 0 ? "+" : ""}${D.idioma.numero(v, 1)}`.replace("-", "−");

  /* ================= um guia por tipo de dado ================= */

  /* À esquerda, o tipo de dado; à direita, o F1 dos três geradores em um dataset dele. */
  function regime(maquete, tabela, dataset, onde) {
    const e = 0.055;
    maquete.scale.setScalar(1.2);
    maquete.position.set(-4, 0, 0);
    const barras = TRES.map((o, i) => {
      const v = tabela[o.nome][dataset];
      const b = P.barra({ h: v * e, cor: o.cor, w: 1.7, d: 1.7 });
      const valor = P.etiqueta(pct(v), { px: 32, emPe: 25, pos: [0, v * e + 0.14, 0.8], centro: [0.5, 0] });
      b.position.set(1.5 + i * 2, 0.3, 0);
      b.add(valor);
      return { b, valor };
    });
    const nomes = TRES.map((o, i) => P.rotulo(o.nome, { px: 30, emPe: 26, pos: [1.5 + i * 2, 0.1, 1.5], centro: [0.5, 1] }));
    return {
      g: grupo(maquete, placa(6.4, 2.8, 3.5), ...barras.map((x) => x.b), ...nomes, P.etiqueta(onde, { px: 32, pos: [3.5, 100 * e + 0.6, -0.8], centro: [0.5, 0] })),
      olhar: [[1.4, 7.4, 15.5], [0, 2, 0]],
      anima(k) {
        barras.forEach((x, i) => {
          const u = saida(k(0.6 + i * 0.2, 1.4));
          x.b.userData.altura(Math.max(tabela[TRES[i].nome][dataset] * e * u, 0.02));
          x.valor.material.opacity = clamp(u * 3 - 2);
        });
      },
    };
  }

  /* Pontos ganhos com a seleção, na média dos oito datasets. */
  const REAL = "TR–TR";
  const ganhoMedio = (gerador) => media(reduzidos[gerador].map((v, i) => (v / reduzidos[REAL][i] - completos[gerador][i] / completos[REAL][i]) * 100));

  function ganhoComSelecao(maquete, peneirar) {
    const e = 0.42;
    maquete.scale.setScalar(1.35);
    maquete.position.set(-4.2, 0, 0);
    const chao = grupo(P.teto(6.6, 2.6, COR.tinta, 0.1));
    chao.position.set(3.4, 2.7, 0);
    const barras = TRES.map((o, i) => {
      const v = ganhoMedio(o.nome);
      const m = malha(new T.BoxGeometry(1.6, 1, 1.6).translate(0, v > 0 ? 0.5 : -0.5, 0), plastico(o.cor), [(i - 1) * 2.1, 0, 0]);
      const valor = P.rotulo(comSinal(v), { px: 38, emPe: 31, pos: [(i - 1) * 2.1, v > 0 ? Math.max(v * e, 0.42) + 0.1 : v * e - 0.08, 0.8], centro: [0.5, v > 0 ? 0 : 1] });
      const titulo = P.rotulo(o.nome, { px: 30, emPe: 26, pos: [(i - 1) * 2.1, v > 0 ? -0.12 : 0.66, 1.3], centro: [0.5, v > 0 ? 1 : 0] });
      chao.add(m, valor, titulo);
      return { m, valor, alto: Math.abs(v) * e };
    });
    return {
      g: grupo(maquete, chao, P.etiqueta("@3d.ganhoPontos", { px: 32, emPe: 28, pos: [3.4, 5.9, -0.8], centro: [0.5, 0] })),
      olhar: [[1.4, 6.6, 15.5], [0, 2.4, 0]],
      anima(k, q) {
        peneirar(q.t);
        barras.forEach((b, i) => {
          const u = saida(k(0.7 + i * 0.25, 1.3));
          b.m.scale.y = Math.max(b.alto * u, 0.02);
          b.valor.material.opacity = clamp(u * 3 - 2);
        });
      },
    };
  }

  D.cenas.guia = () => {
    const r = P.regimes();
    return P.estacoes(regime(r.larga, completos, 2, "Closeness"), regime(r.rala, completos, 4, "PRS"), regime(r.classes, reduzidos, 1, "@3d.androReduzido"),
      ganhoComSelecao(r.peneira, r.peneirar));
  };

  /* ================= os mapas de presença ================= */

  /* Uma placa por origem; à direita da divisória, as características raras, que se erguem. */
  function placaAmostras(origem, cor, chave) {
    const { mapa } = D.dados;
    const m = P.matriz(mapa[origem], { celula: 0.042, altura: 0.1, cor, divisa: mapa.divisa, alturaRara: 0.5 });
    const [larg, prof] = m.userData.medidas;
    const xDivisa = m.userData.x(mapa.divisa);
    const eixo = [["@3d.frequentes", (xDivisa - larg / 2) / 2], ["@3d.raras", (xDivisa + larg / 2) / 2]].map(([texto, x]) => nome(texto, x, prof / 2 + 0.3));
    m.add(malha(new T.BoxGeometry(0.05, 0.7, prof + 0.3), fosco(COR.tinta), [xDivisa, 0.5, 0]), ...eixo,
      P.etiqueta(chave, { px: 36, pos: [-larg / 2 + 1.6, 0.4, -prof / 2 - 0.2], centro: [0.5, 0] }));
    m.userData.eixo = eixo;
    return m;
  }

  D.cenas.distancia = () => {
    const VAO = 18;
    const perto = (i) => vista([i * VAO + 1.6, 11.6, 11.4], [i * VAO, 0.1, 0.4]);
    const c = cena(perto(0), perto(1), perto(2), vista([VAO + 2.5, 24, 22], [VAO, 0, 1]));
    const placas = [placaAmostras("Real", COR.tinta, "@3d.real"), placaAmostras("WGAN-GP", COR.wgan, "WGAN-GP"), placaAmostras("VAE", COR.vae, "VAE")];
    c.por(...placas);
    c.focos(...placas, placas);
    c.anima((q) => placas.forEach((m, i) => {
      const junta = suave(q.desde(3, 0, 1.3));
      m.position.set(lerp(i * VAO, VAO, junta), 0, (i - 1) * 8.2 * junta);
      /* Nos três primeiros passos, só a placa da vez; no último, as três. */
      m.visible = Math.max(q.foco(i), junta) > 0.01;
      m.userData.eixo.forEach((r) => {
        r.material.opacity = 1 - junta;
      });
      if (q.passo < i) m.userData.revelar(0.0001);
      else m.userData.revelar(q.desde(i, 0.5, 2.2), Math.round(saida(q.desde(i, 2.4, 1.2)) * 40) / 40);
    }));
    return c;
  };

  /* ================= por que a distância média engana ================= */

  const RARAS_REAL = [12, 37, 58, 74, 91];
  const RARAS_FIEL = [5, 23, 46, 69, 88];

  /* Cem malwares em uma placa: os que têm a característica ficam altos e com cor. */
  function cemMalwares(cor, marcados) {
    const inst = instancias(P.cubo(0.3), fosco(0xffffff), 100);
    const g = grupo(placa(4.5, 4.5), inst);
    g.userData.acender = (chega, k) => {
      for (let i = 0; i < 100; i++) {
        const u = saida(clamp(chega * 2 - i / 100));
        const alto = marcados.includes(i) ? k : 0;
        por(inst, i, [((i % 10) - 4.5) * 0.42, 0.3, (Math.floor(i / 10) - 4.5) * 0.42], [u, Math.max(u * (1 + alto * 3.4), 0.001), u]);
        pintar(inst, i, misturar(0xd5dce2, cor, alto));
      }
    };
    return g;
  }

  /* O vão entre as placas é a distância esperada, na escala: 0,095 com o gerador fiel e 0,050 com o que ignora. */
  function placasEDistancia() {
    const escala = 58;
    const [fiel, ignora] = [0.095 * escala, 0.05 * escala];
    const real = cemMalwares(COR.tinta, RARAS_REAL);
    const sint = cemMalwares(COR.azul, RARAS_FIEL);
    const borda = -4;
    real.position.x = borda - 2.25;
    const regua = malha(new T.BoxGeometry(1, 0.12, 0.7).translate(0.5, 0, 0), plastico(COR.ouro), [borda, 0.14, 0]);
    /* Contorno do lugar da placa fiel: mostra o quanto a outra avançou e mantém o enquadramento. */
    const lado = (w, d, x, z) => malha(new T.BoxGeometry(w, 0.06, d), fosco(COR.cinza), [borda + fiel + 2.25 + x, 0.03, z], false);
    const marca = grupo(lado(4.5, 0.07, 0, -2.25), lado(4.5, 0.07, 0, 2.25), lado(0.07, 4.5, -2.25, 0), lado(0.07, 4.5, 2.25, 0));
    const valores = [[0.095, fiel], [0.05, ignora]].map(([v, vao]) => P.etiqueta(() => D.idioma.numero(v, 3), { px: 46, pos: [borda + vao / 2, 0.6, 0], centro: [0.5, 0] }));
    const textos = [nome("@3d.fiel", 0.4, 2.45, { emPe: 27 }), nome("@3d.ignoraRara", 0.7, 2.45, { emPe: 27 })];
    sint.add(...textos);
    real.add(nome("@3d.cemReais", -0.6, 2.45, { emPe: 27 }));
    return {
      passos: 3, focos: [real], g: grupo(real, sint, regua, marca, ...valores), olhar: [[1.4, 10, 13], [0, 0.4, 0]],
      anima(k, q) {
        real.userData.acender(q.passo ? 1 : k(0.1, 1.2), saida(q.passo ? 1 : k(1.2, 0.9)));
        const chega = suave(k(0.1, 1.2, 1));
        const perto = suave(k(0.5, 1.3, 2));
        const vao = lerp(fiel, ignora, perto) + (1 - chega) * 9;
        sint.visible = chega > 0;
        sint.position.x = borda + vao + 2.25;
        sint.userData.acender(clamp(chega * 1.6), saida(k(1, 0.8, 1)) * (1 - saida(k(0, 0.6, 2))));
        const mede = saida(k(1.4, 0.8, 1));
        regua.visible = mede > 0;
        regua.scale.x = Math.max(lerp(fiel, ignora, perto) * mede, 0.001);
        marca.visible = perto > 0.02;
        valores[0].material.opacity = mede * (1 - clamp(perto * 3));
        valores[1].material.opacity = clamp(perto * 3 - 2);
        textos[0].material.opacity = 1 - clamp(perto * 3);
        textos[1].material.opacity = clamp(perto * 3 - 2);
      },
    };
  }

  /* A conta para p = 5%: d cresce em linha reta com q, e o ponto mais baixo é nunca produzir. */
  function rampa() {
    const [comp, alt, larg] = [11, 4.4, 2.8];
    const d = (q) => 0.05 * (1 - q) + 0.95 * q;
    const y = (q) => 0.3 + d(q) * alt;
    const perfil = new T.Shape([[0, 0], [comp, 0], [comp, d(1) * alt], [0, d(0) * alt]].map((p) => new T.Vector2(...p)));
    const corpo = malha(new T.ExtrudeGeometry(perfil, { depth: larg, bevelEnabled: false }).translate(-comp / 2, 0, -larg / 2), plastico(COR.azulClaro), [0, 0.3, 0]);
    const x = (q) => (q - 0.5) * comp;
    const bola = malha(new T.SphereGeometry(0.5, 32, 22), plastico(COR.tinta));
    const bandeira = grupo(malha(P.cilindro(0.05, 2.7), fosco(COR.tinta), [x(0.05), y(0.05), -1.1]),
      P.etiqueta("@3d.fielRampa", { px: 34, emPe: 28, pos: [x(0.05), y(0.05) + 2.7, -1.1], centro: [0.5, 0] }));
    const inclina = Math.atan2(0.9 * alt, comp);
    return {
      g: grupo(placa(comp + 0.8, 3.6), corpo, bola, bandeira, nome("@3d.nuncaProduz", x(0) + 1.3, 2), P.etiqueta("@3d.sempreProduz", { px: 34, emPe: 28, pos: [x(1) - 1.2, y(1) + 0.3, -1.2], centro: [0.5, 0] })),
      olhar: [[1.2, 6.6, 15.5], [0, 2, 0]],
      anima(k, q) {
        /* Desce, para no ponto mais baixo e recomeça. */
        const ciclo = q.tp >= 60 ? 5 : q.tp % 7;
        const u = clamp((ciclo - 0.7) / 2.6);
        const pos = 0.94 * (1 - u * u);
        bola.position.set(x(pos) - Math.sin(inclina) * 0.5, y(pos) + Math.cos(inclina) * 0.5, 0.4);
        bola.rotation.z = -(x(pos)) / 0.5;
        bola.scale.setScalar(Math.max(clamp(ciclo * 3) * (1 - clamp((ciclo - 6.6) * 3)), 0.001));
        bandeira.scale.setScalar(Math.max(elastico(k(0.6, 0.9)), 0.001));
      },
    };
  }

  D.cenas.demonstracao = () => P.estacoes(placasEDistancia(), rampa());

  /* ================= acertos de cada medida, de oito ================= */

  /* Medida, acertos nos completos e nos reduzidos e o passo que a destaca. */
  const MEDIDAS = [["MMD", 6, 8, 1], ["@medidas.3.t", 5, 8, 2], ["@3d.ancora", 5, 7, -1], ["C2ST", 4, 5, 3], ["@medidas.1.t", 3, 0, 0]];
  const PINO = 0.74;
  const pinoX = (lado, n) => (lado ? 0.7 : -6.3) + (n + 0.5) * PINO;

  function fileira([chave, nosCompletos, nosReduzidos, passo], i) {
    const alto = (4 - i) * 1.35 + 1.1;
    const g = grupo(malha(bloco(13.6, alto, 1.9, 0.14), plastico(COR.branco)), P.pintura(chave, { corpo: 0.62, cabe: 9, cor: "#1f2328", pos: [0, alto - 0.62, 1.02] }));
    const bolas = instancias(new T.SphereGeometry(0.3, 28, 18), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, clearcoat: 0.6 }), 16);
    /* Escolher ao acaso acertaria 2,7 de 8. */
    const acaso = [0, 1].map((lado) => malha(new T.BoxGeometry(0.07, 0.95, 0.07), fosco(COR.ouro), [pinoX(lado, 2.2), alto + 0.47, 0.35], false));
    g.add(bolas, ...acaso);
    g.position.z = -3.9 + i * 1.9;
    return { g, anima(q) {
      const vez = passo >= 0 ? q.foco(passo) : 0;
      /* No passo do veredito, todas voltam à cor cheia. */
      const fraca = clamp(1 - vez - q.foco(4));
      for (let n = 0; n < 16; n++) {
        const k = elastico(fase(q.t, 0.4 + i * 0.3 + (n % 8) * 0.09, 0.9));
        const ok = n < 8 ? n < nosCompletos : n - 8 < nosReduzidos;
        por(bolas, n, [pinoX(n > 7, n % 8), alto + (ok ? 0.31 * k + 0.05 : 0.02), -0.1], ok ? 0.6 + 0.4 * k : 0.5);
        pintar(bolas, n, ok ? misturar(0xd5dce2, misturar(COR.azul, COR.claro, fraca * 0.75), k) : 0xd5dce2);
      }
    } };
  }

  D.cenas.medidas = () => {
    const c = cena(vista([1.6, 11.4, 17.5], [0, 2, 0.6]));
    MEDIDAS.forEach((linha, i) => {
      const f = fileira(linha, i);
      c.por(f.g);
      c.anima(f.anima);
    });
    const topo = 4 * 1.35 + 2.3;
    c.por(P.etiqueta("@3d.completos", { px: 34, pos: [pinoX(0, 3.5), topo, -4.2], centro: [0.5, 0] }), P.etiqueta("@3d.reduzidos", { px: 34, pos: [pinoX(1, 3.5), topo, -4.2], centro: [0.5, 0] }),
      P.etiqueta("@3d.acaso", { px: 32, cor: "#8f5200", pos: [pinoX(0, 2.2), 0, 4.8], centro: [0.5, 1] }));
    return c;
  };

  /* ================= acertos de cada escolha, de dezesseis ================= */

  const FICHA = 0.36;

  /* Um tubo de vidro com 16 lugares; cada ficha é um cenário em que a escolha acerta. */
  function tuboDeFichas(acertos, cor, x) {
    const vidro = malha(new T.CylinderGeometry(1.02, 1.02, 16 * FICHA + 0.1, 40, 1, true), P.vidro(COR.azulClaro, 0.16), [x, 0.3 + 8 * FICHA, 0], false);
    const fichas = instancias(P.cilindro(0.86, FICHA * 0.86), fosco(0xffffff), Math.max(acertos, 1));
    const total = P.rotulo(String(acertos), { px: 46, pos: [x, 0.42 + 16 * FICHA, 0], centro: [0.5, 0] });
    const g = grupo(vidro, fichas, total, malha(P.cilindro(1.2, 0.3), plastico(COR.branco), [x, 0, 0]));
    return { g, encher(k, fraca = 0) {
      for (let i = 0; i < Math.max(acertos, 1); i++) {
        const u = i < acertos ? clamp(k * (acertos + 3) - i, 0, 3) / 3 : 0;
        por(fichas, i, [x, 0.32 + i * FICHA + (1 - saida(u)) * 3, 0], u > 0 ? 1 : 0);
        pintar(fichas, i, misturar(cor, COR.claro, fraca * 0.8));
      }
      total.material.opacity = clamp(k * 3 - 2) * (1 - fraca * 0.55);
    } };
  }

  const ESCOLHAS = [["C2ST", 15, COR.azul], ["MMD", 14, COR.azul], ["@3d.prevalencia", 12, COR.azul], ["@3d.sempreTvae", 12, COR.tvae], ["@3d.euclidiana", 0, COR.azul]];

  function cincoEscolhas() {
    const xs = P.fileira(5, 2.9);
    const tubos = ESCOLHAS.map(([, acertos, cor], i) => tuboDeFichas(acertos, cor, xs[i]));
    const acaso = P.teto(14.6, 2.6, COR.ouro, 0.2);
    acaso.position.y = 0.32 + 2.7 * FICHA;
    const nomeAcaso = P.etiqueta("@3d.acaso", { px: 32, emPe: 27, cor: "#8f5200", pos: [7.4, 0.32 + 2.7 * FICHA, 1.3], centro: [0.9, 1.3] });
    return {
      passos: 2, olhar: [[1.4, 7.6, 17], [0, 2.8, 0]],
      g: grupo(...tubos.map((t) => t.g), acaso, ...ESCOLHAS.map(([chave], i) => P.rotulo(chave, { px: 32, emPe: 27, pos: [xs[i], 0, 1.4], centro: [0.5, 1] })), nomeAcaso),
      anima(k, q, foco) {
        /* Em pé, a maquete é menor e o nome desceria até o último gerador: ele fica acima do plano. */
        nomeAcaso.center.y = q.retrato ? -0.2 : 1.3;
        /* Passo 0: C2ST e MMD; passo 1: sempre o TVAE. */
        const fraca = (i) => clamp((i < 2 ? 0 : foco(0)) + (i === 3 ? 0 : foco(1)));
        tubos.forEach((t, i) => t.encher(q.passo ? 1 : k(0.2 + i * 0.18, 1.8), fraca(i)));
      },
    };
  }

  /* As duas piores médias saem de cena: descartá-las é a parte fácil da escolha. */
  function faceisDeDescartar() {
    const e = 0.06;
    const ordem = ["TVAE", "VAE", "WGAN-GP", "LDM", "Copula", "CTGAN"];
    const xs = P.fileira(6, 2.25);
    const barras = ordem.map((gerador, i) => {
      const v = media(completos[gerador]);
      const b = P.barra({ h: v * e, cor: corDe(gerador), w: 1.8, d: 1.8 });
      const valor = P.rotulo(pct(v), { px: 34, emPe: 28, pos: [0, v * e + 0.12, 0.6], centro: [0.5, 0] });
      b.position.set(xs[i], 0.3, 0);
      b.add(valor);
      return { b, valor, alto: v * e };
    });
    return {
      g: grupo(placa(14, 3), ...barras.map((x) => x.b), ...ordem.map((gerador, i) => P.rotulo(gerador, { px: 30, emPe: 26, pos: [xs[i], 0.1, 1.6], centro: [0.5, 1] })),
        P.etiqueta("@3d.f1Completos", { px: 32, pos: [0, 100 * e + 0.6, -0.8], centro: [0.5, 0] })),
      olhar: [[1.4, 7, 17], [0, 2.6, 0]],
      anima(k) {
        barras.forEach((x, i) => {
          const u = saida(k(0.2 + i * 0.12, 1.2));
          const sai = i > 3 ? suave(k(2, 1.2)) : 0;
          x.b.userData.altura(Math.max(x.alto * u, 0.02));
          x.b.userData.apagar(sai * 0.8);
          x.b.position.z = sai * -2.6;
          x.valor.material.opacity = clamp(u * 3 - 2) * (1 - sai * 0.5);
        });
      },
    };
  }

  /* O C2ST vai melhor entre os seis geradores; a MMD, entre os três do framework. */
  function doisTestes() {
    const pares = [["MMD", 14, 14], ["C2ST", 9, 15]];
    const tubos = [];
    const g = grupo();
    pares.forEach(([medida, tres, seis], i) => {
      const centro = (i - 0.5) * 7;
      [[tres, "@3d.comTres"], [seis, "@3d.comSeis"]].forEach(([acertos, chave], j) => {
        const x = centro + (j - 0.5) * 2.7;
        const t = tuboDeFichas(acertos, COR.azul, x);
        tubos.push(t);
        g.add(t.g, P.rotulo(chave, { px: 32, pos: [x, 0, 1.4], centro: [0.5, 1] }));
      });
      g.add(P.etiqueta(medida, { px: 40, pos: [centro, 16 * FICHA + 1.7, 0], centro: [0.5, 0] }));
    });
    return { g, olhar: [[1.4, 7, 17], [0, 3, 0]], anima: (k) => tubos.forEach((t, i) => t.encher(k(0.2 + i * 0.25, 1.8))) };
  }

  D.cenas.seis = () => P.estacoes(cincoEscolhas(), faceisDeDescartar(), doisTestes());

  /* ================= TR–TS menos TS–TR ================= */

  const DIFERENCAS = [["LDM", 3.33, 7.21], ["VAE", 0.24, 6.70], ["WGAN-GP", 0.56, -0.10], ["TVAE", -3.44, -2.87]];

  /* Em cada par, a coluna clara é a dos completos e a cheia, a dos reduzidos. */
  function parDeColunas([gerador, ...valores], i) {
    const e = 0.5;
    const g = grupo();
    const cor = corDe(gerador);
    const barras = valores.map((v, j) => {
      const tom = j ? cor : misturar(cor, COR.branco, 0.45).getHex();
      const m = malha(new T.BoxGeometry(1.25, 1, 1.25).translate(0, v > 0 ? 0.5 : -0.5, 0), plastico(tom).clone(), [(j - 0.5) * 1.45, 0, 0]);
      const r = P.rotulo(comSinal(v), { px: 34, emPe: 27, pos: [(j - 0.5) * 1.8, v > 0 ? Math.max(v * e, 0.3) + 0.05 : v * e - 0.05, 0.62], centro: [0.5, v > 0 ? 0 : 1] });
      g.add(m, r);
      return { m, r, alto: Math.abs(v) * e, propria: new T.Color(tom) };
    });
    const claro = new T.Color(COR.claro);
    g.add(P.rotulo(gerador, { px: 34, emPe: 28, pos: [0, i === 3 ? 0.3 : -0.75, 1], centro: [0.5, i === 3 ? 0 : 1] }));
    g.position.x = (i - 1.5) * 3.6;
    return { g, anima(k, foco) {
      /* Acima do zero, o LDM e o VAE; abaixo, o TVAE. */
      const fraca = clamp((i < 2 ? 0 : foco(0)) + (i === 3 ? 0 : foco(1)));
      barras.forEach((b, j) => {
        const u = saida(k(0.4 + i * 0.25 + j * 0.15, 1.3));
        b.m.scale.y = Math.max(b.alto * u, 0.02);
        b.m.material.color.copy(b.propria).lerp(claro, fraca * 0.8);
        b.r.material.opacity = clamp(u * 3 - 2) * (1 - fraca * 0.6);
      });
    } };
  }

  function diferencas() {
    const alto = grupo(P.teto(14.6, 3, COR.tinta, 0.1), P.rotulo("0", { px: 34, pos: [-7.4, 0, 1.5], centro: [1, 0.5] }));
    const pares = DIFERENCAS.map(parDeColunas);
    alto.add(...pares.map((p) => p.g), P.etiqueta("@3d.plausivel", { px: 34, emPe: 28, pos: [4, 3, 0], centro: [0.5, 0.5] }), P.etiqueta("@3d.menosPlausivel", { px: 34, emPe: 28, pos: [4.6, -3.9, 0], centro: [0.5, 0.5] }));
    alto.position.y = 3.6;
    return { passos: 2, g: grupo(alto), olhar: [[1.4, 7.2, 18.2], [0, 3.7, 0]], anima: (k, q, foco) => pares.forEach((p) => p.anima(q.passo ? () => 1 : k, foco)) };
  }

  /* Gangorra: quando as características raras saem de um lado, a diferença pesa do outro. */
  function gangorra() {
    const eixo = 1.9;
    const prancha = grupo(malha(bloco(11.4, 0.26, 2.6, 0.1), plastico(COR.branco)));
    prancha.position.y = eixo;
    const raras = instancias(P.cubo(0.42), plastico(COR.azul), 18);
    const coluna = malha(bloco(1.7, 1, 1.7, 0.12), plastico(COR.ldm), [4, 0.26, 0]);
    prancha.add(raras, coluna);
    const pe = malha(new T.CylinderGeometry(0.01, 1.3, eixo, 4, 1).rotateY(Math.PI / 4).translate(0, eixo / 2, 0), plastico(COR.tinta));
    return {
      g: grupo(prancha, pe, nome("@3d.rarasProduzidas", -3.8, 2.4), nome("@3d.diferenca", 4, 2.4)), olhar: [[1.4, 6.6, 16], [0, 2.2, 0]],
      anima(k, q) {
        const falta = (0.5 - 0.5 * Math.cos(q.t * 0.9)) * k(0.4, 0.8);
        const ficam = 18 - Math.round(falta * 15);
        for (let i = 0; i < 18; i++) por(raras, i, [-4 + ((i % 3) - 1) * 0.5, 0.28 + Math.floor(i / 9) * 0.46, ((Math.floor(i / 3) % 3) - 1) * 0.5], i < ficam ? 1 : 0);
        coluna.scale.y = 0.7 + falta * 2.6;
        prancha.rotation.z = lerp(0.1, -0.1, falta);
      },
    };
  }

  D.cenas.assimetria = () => P.estacoes(diferencas(), gangorra());

  /* A síntese e a conclusão usam de novo estas peças. */
  Object.assign(P, { tuboDeFichas, gangorra, ganhoMedio });
})();

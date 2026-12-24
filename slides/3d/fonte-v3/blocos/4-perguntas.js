/* Cenas dos slides 20 a 23: a bússola, as três questões, as quatro hipóteses e a contribuição. */
(() => {
  "use strict";

  const T = window.THREE;
  const D = window.Defesa;
  const P = D.pecas;
  if (!P) return;
  const { saida, suave, elastico, clamp, lerp, aleatorio } = D.curvas;
  const { COR, bloco, malha, grupo, instancias, por, plastico, fosco } = P;
  const { estacaoSolta: placa, nomeNoChao: nome } = P;
  const TRES = P.GERADORES.slice(0, 3);

  D.cenas.foco = () => P.estacoes(P.bussola());

  /* ================= as três questões ================= */

  /* RQ1: os dados de cada gerador ensinam o mesmo detector, um de cada vez. */
  function quemEnsina() {
    const detector = P.detector(COR.tinta, [3, 3]);
    detector.position.y = 0.3;
    const g = grupo(placa(4.8, 2.6), detector);
    /* Os seis no mesmo lugar em que estavam em volta da bússola. */
    const montes = P.GERADORES.map((o, i) => {
      const a = ((i + 0.5) / 6) * Math.PI * 2 + Math.PI;
      const [x, z] = [Math.sin(a) * 6.4, Math.cos(a) * 6];
      const monte = P.pilha(8, { cor: o.cor, tam: 0.76, porLado: 2 });
      monte.position.set(x, 0.55, z);
      const base = malha(bloco(2.3, 0.55, 2.1, 0.14), plastico(COR.branco), [x, 0, z]);
      const frente = z > 1;
      const rio = P.fluxo(P.curva([[x, 1.9, z], [x * 0.55, 3, z * 0.55], [0, 1.7, 0]]), { n: 9, lado: 0.3, cor: o.cor });
      g.add(base, monte, rio, P.etiqueta(o.nome, { pos: [x, frente ? 0.3 : 2.3, z + (frente ? 1.1 : 0)], centro: [0.5, frente ? 1 : 0] }));
      return { monte, rio };
    });
    return {
      g, olhar: [[1.2, 13, 14], [0, 0.8, 0]],
      anima(k, q) {
        const vez = Math.floor(q.t / 1.9) % 6;
        const forca = Math.sin(((q.t / 1.9) % 1) * Math.PI);
        montes.forEach((m, i) => {
          m.monte.userData.encher(k(0.1 + i * 0.12, 1.1));
          m.rio.userData.mover(q.t, k(0.8, 0.8) * (i === vez ? clamp(forca * 2.4) : 0), 0.5);
        });
        detector.userData.sinal(P.GERADORES[vez].cor, forca * k(0.8, 0.8));
      },
    };
  }

  /* Linhas de zeros e uns com a densidade pedida, sempre as mesmas. */
  function linhasSorteadas(nL, nC, densidade, semente) {
    const rnd = aleatorio(semente);
    return Array.from({ length: nL }, () => Array.from({ length: nC }, () => (rnd() < densidade ? "1" : "0")).join(""));
  }

  /* Uma maquete por tipo de dado: muitas colunas, poucos valores 1, classes desiguais e seleção. */
  function regimes() {
    const larga = P.matriz(linhasSorteadas(9, 30, 0.35, 3), { celula: 0.18, altura: 0.2, cor: COR.tinta });
    const rala = P.matriz(linhasSorteadas(15, 24, 0.035, 8), { celula: 0.2, altura: 0.34, cor: COR.tinta });
    const classes = grupo(
      malha(bloco(1, 0.42, 1, 0.1), plastico(COR.vermelho), [-0.8, 0.3, 0]), malha(bloco(1, 3.4, 1, 0.1), plastico(COR.cinza), [0.8, 0.3, 0]), placa(4.6, 3),
    );
    const peneira = grupo(P.peneira(2.6, 6), placa(4.6, 3));
    peneira.children[0].position.y = 1.5;
    const muitas = instancias(P.cubo(0.26), fosco(COR.cinza), 30);
    const poucas = instancias(P.cubo(0.26), fosco(COR.azul), 3);
    peneira.add(muitas, poucas);
    for (let i = 0; i < 30; i++) por(muitas, i, [((i % 6) - 2.5) * 0.4, 1.55 + (i % 3 ? 0 : 0.27), (Math.floor(i / 6) - 2) * 0.42], 1, i * 1.3);
    const peneirar = (t) => {
      for (let i = 0; i < 3; i++) por(poucas, i, [(i - 1) * 0.8, 1.2 - ((t * 0.35 + i * 0.33) % 1) * 0.9, (i % 2) * 0.5 - 0.2], 1, i);
    };
    return { larga, rala, classes, peneira, peneirar };
  }

  P.regimes = regimes;

  /* RQ2: quatro propriedades dos dados chegam ao gerador. */
  function quatroRegimes() {
    const anel = P.anelGerador(COR.azul, 1.7);
    anel.rotation.x = -Math.PI / 2;
    anel.position.y = 0.4;
    const { larga, rala, classes, peneira, peneirar } = regimes();
    const cantos = [[larga, -4.4, -4, "@3d.muitasColunas"], [rala, 4.4, -4, "@3d.poucosUns"], [classes, -4.4, 4, "@3d.classesDesiguais"], [peneira, 4.4, 4, "@3d.selecao"]];
    const rios = cantos.map(([peca, x, z]) => {
      peca.position.set(x, 0, z);
      return P.fluxo(P.curva([[x * 0.7, 0.9, z * 0.7], [x * 0.4, 2.2, z * 0.4], [0, 0.2, 0]]), { n: 7, lado: 0.26, cor: COR.tinta });
    });
    return {
      g: grupo(anel, ...cantos.map((o) => o[0]), ...rios, ...cantos.map(([, x, z, chave]) => nome(chave, x, z + (z < 0 ? 1.7 : 1.6)))),
      olhar: [[1.2, 13, 14], [0, 0.8, 0]],
      anima(k, q) {
        anel.userData.giro.rotation.z = q.t * 0.4;
        cantos.forEach(([peca], i) => peca.scale.setScalar(Math.max(saida(k(0.2 + i * 0.35, 0.9)), 0.001)));
        rios.forEach((r, i) => r.userData.mover(q.t, k(0.9 + i * 0.35, 0.7), 0.22));
        peneirar(q.t);
      },
    };
  }

  /* RQ3: a balança hesita entre dois jeitos de dizer que um dado sintético é bom. */
  function realOuUtil() {
    const b = P.balanca(3.4, 6);
    const [esq, dir] = b.userData.pratos;
    const gemeos = [[-0.6, COR.tinta], [0.6, COR.azul]].map(([x, cor]) => malha(bloco(0.98, 0.98, 0.98, 0.12), plastico(cor), [x, esq.userData.nivel, 0]));
    const escudo = P.escudo(COR.azul, 0.72);
    escudo.position.set(0, dir.userData.nivel + 0.98, 0);
    esq.add(...gemeos);
    dir.add(escudo);
    return {
      g: grupo(b, P.etiqueta("@3d.parecerReal", { pos: [-3.4, 0.9, 1.4], centro: [0.5, 1] }), P.etiqueta("@3d.serUtil", { pos: [3.4, 0.9, 1.4], centro: [0.5, 1] })),
      olhar: [[1.6, 6.6, 15], [0, 3.2, 0]],
      anima(k, q) {
        b.userData.inclinar(Math.sin(q.t * 0.9) * 0.13 * k(0.3, 1.2));
        escudo.rotation.y = Math.sin(q.t * 0.8) * 0.4;
      },
    };
  }

  D.cenas.rqs = () => P.estacoes(quemEnsina(), quatroRegimes(), realOuUtil());

  /* ================= as quatro hipóteses ================= */

  /* H1: três alturas diferentes, perto do teto e sem tocá-lo. As alturas oscilam porque ainda são um palpite. */
  function pertoDoTeto() {
    const alturas = [5.2, 5.6, 4.7];
    const barras = TRES.map((o, i) => {
      const b = P.barra({ h: alturas[i], cor: o.cor, w: 1.9, d: 1.9 });
      b.position.set((i - 1) * 2.7, 0.3, 0);
      b.add(P.pintura(o.nome, { corpo: 0.5, cabe: 1.75, pos: [0, 0.8, 1.02] }));
      return b;
    });
    const vidro = P.teto(9, 3.8, COR.tinta, 0.16);
    vidro.position.y = 6.6;
    return {
      g: grupo(placa(9, 3.8), ...barras, vidro, P.etiqueta("@3d.real", { pos: [0, 6.7, -1.9], centro: [0.5, 0] })),
      olhar: [[2.2, 7.6, 16], [0, 3.2, 0]],
      anima: (k, q) => barras.forEach((b, i) => {
        const u = saida(k(0.3 + i * 0.25, 1.5));
        b.userData.altura(Math.max(alturas[i] * u + Math.sin(q.t * 1.6 + i * 2) * 0.18 * u, 0.02));
      }),
    };
  }

  /* H2: a ordem de cada pódio é a das médias de F1 medidas no benchmark. */
  const DEGRAUS = [[0, 2.5], [-2, 1.8], [2, 1.1]];
  const PODIOS = [["completos", "@3d.versaoCompleta", -1.4, -3.6], ["reduzidos", "@3d.versaoReduzida", 1.4, 3.4]];

  function lugares(versao) {
    const media = TRES.map((o) => D.dados.f1[versao][o.nome].reduce((a, v) => a + v, 0));
    return media.map((m) => media.filter((v) => v > m).length);
  }

  function ordemMuda() {
    const g = grupo();
    PODIOS.forEach(([, chave, x, z]) => {
      DEGRAUS.forEach(([dx, h], i) => g.add(malha(bloco(1.9, h, 2, 0.12), plastico(COR.branco), [x + dx, 0, z]), P.pintura(String(i + 1), { corpo: 0.7, cor: "#56616b", pos: [x + dx, h - 0.55, z + 1.08] })));
      g.add(nome(chave, x, z + 1.2));
    });
    const [antes, depois] = PODIOS.map(([versao]) => lugares(versao));
    const pecas = TRES.map((o, i) => {
      const m = P.modulo(o.cor, [1.75, 0.95, 1.5]);
      m.add(P.pintura(o.nome, { corpo: 0.46, cabe: 1.6, pos: [0, 0.48, 0.83] }));
      g.add(m);
      return { m, de: DEGRAUS[antes[i]], para: DEGRAUS[depois[i]], i };
    });
    const [[, , x0, z0], [, , x1, z1]] = PODIOS;
    return {
      g, olhar: [[1.4, 10, 15], [0, 1.4, 0]],
      anima(_, q) {
        const vai = suave(clamp(Math.sin((q.tp - 1.4) * 0.7) * 1.8 + 0.4));
        pecas.forEach(({ m, de, para, i }) => {
          const k = clamp(vai + (i - 1) * 0.12 * Math.sin(vai * Math.PI));
          m.position.set(lerp(x0 + de[0], x1 + para[0], k), lerp(de[1], para[1], k) + Math.sin(k * Math.PI) * (1.6 + i * 0.7), lerp(z0, z1, k));
        });
      },
    };
  }

  /* H3: na régua, quem fica mais perto do real não é quem leva o troféu. */
  function pertoOuUtil() {
    const real = P.disco(COR.tinta, 1.05, 0.5);
    real.position.set(-4.2, 0.3, 0);
    const regua = grupo(malha(bloco(8.3, 0.16, 1.1, 0.06), plastico(COR.ouro), [0.7, 0.3, 1.9]));
    for (let i = 0; i < 17; i++) regua.add(malha(new T.BoxGeometry(0.05, 0.02, i % 5 ? 0.3 : 0.55), fosco(COR.tinta), [-3.3 + i * 0.5, 0.47, i % 5 ? 1.52 : 1.64], false));
    const [perto, longe] = [[-0.9, COR.cinza], [3.6, COR.azul]].map(([x, cor]) => {
      const m = P.modulo(cor, [1.9, 1.05, 1.6]);
      m.position.set(x, 0.3, -0.1);
      return m;
    });
    const trofeu = P.trofeu(COR.ouro, 0.9);
    longe.add(trofeu);
    return {
      g: grupo(placa(11, 5.6), real, regua, perto, longe, nome("@3d.real", -4.2, 2.9), nome("@3d.maisProximo", -0.4, 2.9), nome("@3d.maisUtil", 3.6, 2.9)),
      olhar: [[1.4, 9.4, 14], [0, 1.2, 0]],
      anima(k, q) {
        perto.position.y = 0.3 + (1 - saida(k(0.4, 0.8))) * 4;
        longe.position.y = 0.3 + (1 - saida(k(0.8, 0.8))) * 4;
        trofeu.position.y = 1.05 + (1 - saida(k(1.6, 0.9))) * 3;
        trofeu.scale.setScalar(Math.max(0.9 * elastico(k(1.6, 1)), 0.001));
        trofeu.rotation.y = Math.sin(q.t * 0.9) * 0.4;
      },
    };
  }

  /* H4: na estante sintética, cada forma é bem-feita, mas só há três. */
  const FORMAS = [
    () => new T.BoxGeometry(0.85, 0.85, 0.85), () => new T.SphereGeometry(0.5, 32, 20), () => new T.ConeGeometry(0.55, 1, 32),
    () => new T.TorusGeometry(0.38, 0.15, 16, 40), () => new T.OctahedronGeometry(0.6), () => new T.CylinderGeometry(0.42, 0.42, 0.9, 32),
    () => new T.DodecahedronGeometry(0.55), () => new T.TetrahedronGeometry(0.7), () => new T.TorusKnotGeometry(0.32, 0.11, 80, 12),
  ];

  function estante(quais, cor, chave, x) {
    const g = grupo(placa(5, 5), nome(chave, 0, 2.6));
    g.position.x = x;
    const formas = quais.map((f, i) => {
      const m = malha(FORMAS[f](), plastico(cor), [((i % 3) - 1) * 1.5, 1.15, (Math.floor(i / 3) - 1) * 1.5]);
      g.add(m);
      return m;
    });
    return { g, formas };
  }

  function diversoOuRepetido() {
    const a = estante([0, 1, 2, 3, 4, 5, 6, 7, 8], COR.tinta, "@3d.realDiverso", -3.1);
    const b = estante([0, 1, 2, 1, 2, 0, 2, 0, 1], COR.azul, "@3d.sinteticoRepetido", 3.1);
    return {
      g: grupo(a.g, b.g), olhar: [[1.4, 9.4, 15], [0, 0.6, 0]],
      anima: (k, q) => [...a.formas, ...b.formas].forEach((m, i) => {
        m.scale.setScalar(Math.max(elastico(k(0.2 + i * 0.07, 0.9)), 0.001));
        m.rotation.set(0.35, q.t * 0.6 + i, 0);
      }),
    };
  }

  D.cenas.hipoteses = () => P.estacoes(pertoDoTeto(), ordemMuda(), pertoOuUtil(), diversoOuRepetido());

  /* ================= a contribuição: três respostas sobre a base que já existia ================= */

  /* A referência real usa o mesmo número de amostras que a sintética. */
  function mesmaQuantidade() {
    const b = P.balanca(3.4, 6);
    const lotes = b.userData.pratos.map((prato, i) => {
      const l = P.pilha(27, { cor: i ? COR.tinta : COR.azul, tam: 0.56 });
      l.position.y = prato.userData.nivel;
      prato.add(l);
      return l;
    });
    return {
      g: grupo(b, P.etiqueta("@3d.nSintetico", { pos: [-3.4, 0.9, 1.6], centro: [0.5, 1] }), P.etiqueta("@3d.nReal", { pos: [3.4, 0.9, 1.6], centro: [0.5, 1] })),
      olhar: [[1.6, 7, 15.5], [0, 2.9, 0]],
      anima(k, q) {
        lotes.forEach((l, i) => l.userData.encher(k(0.3 + i * 0.4, 2)));
        const pesa = k(0.3, 2) - k(0.7, 2);
        b.userData.inclinar(pesa * 0.5 + Math.sin(q.t * 1.1) * 0.015);
      },
    };
  }

  /* Oito datasets em seis bases: Closeness e Degree têm os mesmos aplicativos, e os dois KronoDroid têm a maioria em comum. */
  const FAMILIAS = [
    [["Adroit"], -4.8, -3.6], [["AndroCrawl"], -1.6, -3.6], [["PRS"], 1.6, -3.6], [["Drebin-215"], 4.8, -3.6],
    [["Closeness", "Degree"], -3.2, 2.6], [["Emulator", "Real Device"], 3.2, 2.6],
  ];

  function seisFamilias() {
    const g = grupo(P.etiqueta("@3d.seisFamilias", { pos: [0, 3.2, -3.6], centro: [0.5, 0] }));
    const vistos = FAMILIAS.map(([nomes, x, z]) => {
      const par = nomes.length > 1;
      const base = grupo(malha(bloco(par ? 6 : 2.8, 0.4, 2.6, 0.16), plastico(COR.branco)));
      nomes.forEach((n, i) => {
        const dx = par ? (i - 0.5) * 3 : 0;
        const d = P.disco(COR.azul, 0.8, 0.34);
        d.position.set(dx, 0.4, -0.1);
        base.add(d, P.etiqueta(n, { px: 30, emPe: 26, pos: [dx, 0.15, 1.3], centro: [0.5, 1] }));
      });
      const v = P.visto(COR.tinta, 1);
      v.position.set(0, 2.4, 0);
      base.add(v);
      base.position.set(x, 0, z);
      g.add(base);
      return v;
    });
    return {
      g, olhar: [[1.2, 14, 13.5], [0, 1, 0]],
      anima: (k, q) => vistos.forEach((v, i) => {
        v.scale.setScalar(Math.max(0.8 * elastico(k(0.5 + i * 0.22, 0.9)), 0.001));
        v.rotation.y = Math.sin(q.t * 0.9 + i) * 0.25;
      }),
    };
  }

  /* A lupa percorre as duas tabelas e para sobre o único 1 que falta na sintética. */
  function porQueFalha() {
    const tabelas = [["0100", "1100", "0101", "1000"], ["0100", "1100", "0100", "1000"]].map((linhas, i) => {
      const t = P.tabelaBits(linhas, { celula: 1.15, cor: i ? COR.azul : COR.tinta });
      t.position.y = 0.3;
      const g = grupo(placa(5.2, 5.2), t, nome(i ? "@3d.sintetico" : "@3d.real", 0, 2.7));
      g.position.x = i ? 3.1 : -3.1;
      return g;
    });
    const lupa = P.lupa(1.05);
    lupa.rotation.x = -Math.PI / 2 + 0.35;
    const alvo = (i) => (i ? 3.1 : -3.1) + 1.5 * 1.15;
    return {
      g: grupo(...tabelas, lupa), olhar: [[1.2, 12, 12.5], [0, 0, 0.2]],
      anima(k, q) {
        const vai = suave(clamp(Math.sin(q.tp * 0.8 - 1.6) * 1.6 + 0.5));
        const chega = saida(k(0.2, 1));
        lupa.position.set(lerp(alvo(0), alvo(1), vai), 1.5 + Math.sin(vai * Math.PI) * 0.8 + (1 - chega) * 3, 0.6);
      },
    };
  }

  D.cenas.novidade = () => P.estacoes(mesmaQuantidade(), seisFamilias(), porQueFalha(), P.ateOTrabalho(8));
})();

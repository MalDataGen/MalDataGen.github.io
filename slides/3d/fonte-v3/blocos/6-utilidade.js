/* Cenas dos slides 30 a 35: F1 por dataset, instabilidade, TVAE, H1 e o ganho com a seleção. */
(() => {
  "use strict";

  const T = window.THREE;
  const D = window.Defesa;
  const P = D.pecas;
  if (!P) return;
  const { fase, saida, suave, elastico, clamp, lerp } = D.curvas;
  const { COR, bloco, malha, grupo, instancias, por, plastico, fosco, cena, vista } = P;
  const { estacaoSolta: placa, nomeNoChao: nome } = P;

  const { completos, reduzidos } = D.dados.f1;
  const REAL = "TR–TR";
  const TRES = P.GERADORES.slice(0, 3);
  const corDe = (gerador) => P.GERADORES.find((o) => o.nome === gerador).cor;
  const pct = (v, casas = 1) => () => `${D.idioma.numero(v, casas)}%`;
  const media = (v) => v.reduce((a, b) => a + b, 0) / v.length;

  /* Índice, entre os três do framework, de quem tem o maior F1 no dataset `i`. */
  function vencedor(tabela, i) {
    const valores = TRES.map((o) => tabela[o.nome][i]);
    return valores.indexOf(Math.max(...valores));
  }

  /* ================= oito datasets: colunas de F1 a partir do zero ================= */

  const ESC = 0.09;

  function grupoDataset(i) {
    const barras = TRES.map((o, j) => {
      const b = P.barra({ h: completos[o.nome][i] * ESC, cor: o.cor, w: 1.06, d: 1.06 });
      b.position.x = (j - 1) * 1.16;
      return { b, de: completos[o.nome][i] * ESC, para: reduzidos[o.nome][i] * ESC };
    });
    const ref = malha(bloco(3.7, 0.1, 1.35, 0.04), plastico(COR.tinta));
    const trofeu = P.trofeu(COR.ouro, 0.62);
    const g = grupo(...barras.map((o) => o.b), ref, trofeu, P.rotulo(P.CURTOS[i], { px: 30, emPe: 25, pos: [0, 0, 0.7], centro: [0.5, 1] }));
    return {
      g, barras, ref, trofeu, refDe: completos[REAL][i] * ESC, refPara: reduzidos[REAL][i] * ESC,
      antes: vencedor(completos, i), depois: vencedor(reduzidos, i),
    };
  }

  /* Passos 0 e 1: completos, sem e com os troféus. Passos 2 e 3: o mesmo nos reduzidos. */
  function animarDataset(o, i) {
    return (q) => {
      const cresce = q.passo === 0 ? saida(fase(q.t, 0.3 + i * 0.12, 1.5)) : 1;
      const troca = suave(q.desde(2, 0.5 + i * 0.12, 1.5));
      const premio = q.foco(1) + q.foco(3);
      const quem = q.passo < 2 ? o.antes : o.depois;
      o.barras.forEach((b, j) => {
        b.b.userData.altura(Math.max(lerp(b.de, b.para, troca) * cresce, 0.01));
        b.b.userData.apagar(j === quem ? 0 : premio * 0.62);
      });
      o.ref.position.y = lerp(o.refDe, o.refPara, troca);
      const u = q.passo % 2 ? elastico(q.desde(q.passo, 0.3 + i * 0.1, 0.9)) : 0;
      o.trofeu.scale.setScalar(Math.max(u, 0.001) * 0.62);
      o.trofeu.position.set((quem - 1) * 1.16, o.ref.position.y + 0.12, 0);
      o.trofeu.rotation.y = q.t * 0.8;
    };
  }

  D.cenas.grade = () => {
    const c = cena(vista([1.5, 8.6, 34], [0, 4.4, 0]));
    const itens = P.CURTOS.map((_, i) => {
      const o = grupoDataset(i);
      c.por(o.g);
      c.anima(animarDataset(o, i));
      return o;
    });
    /* A maior queda do gráfico: o VAE no AndroCrawl reduzido. */
    const queda = P.etiqueta(pct(reduzidos.VAE[1]), { px: 32, pos: [0, reduzidos.VAE[1] * ESC + 0.2, 0.6], centro: [0.5, 0] });
    itens[1].g.add(queda);
    const prateleira = c.por(malha(bloco(19.4, 0.3, 3, 0.2), plastico(COR.branco), [0, 12.4, -3]));
    /* No celular em pé, os oito grupos ficam em dois andares de quatro. */
    c.anima((q) => {
      queda.material.opacity = q.passo === 2 ? q.desde(2, 2.4, 0.6) : 0;
      prateleira.visible = q.retrato;
      itens.forEach((o, i) => {
        if (!q.retrato) o.g.position.set((i - 3.5) * 4.7, 0, 0);
        else if (i < 4) o.g.position.set((i - 1.5) * 4.7, 12.7, -3);
        else o.g.position.set((i - 5.5) * 4.7, 0, 0);
      });
    });
    return c;
  };

  /* ================= WGAN-GP: do menor ao maior F1 ================= */

  /* Características, menor e maior F1 (%) entre os treinos e o texto da faixa. */
  const FAIXAS = [[286, 41.7, 89.8, "@3d.f286"], [29, 93.7, 94.2, "@3d.f29"], [276, 75.4, 87.7, "@3d.f276"], [25, 89.7, 90.5, "@3d.f25"]];
  const LUGARES = [-5.4, -2.1, 2.1, 5.4];

  function faixasDeF1() {
    const e = 0.115;
    const y = (v) => 0.95 + (v - 40) * e;
    const g = grupo();
    [40, 60, 80, 100].forEach((v) => {
      g.add(malha(new T.BoxGeometry(14.8, 0.05, 0.05), fosco(COR.claro), [-0.4, y(v), -1.6], false),
        P.rotulo(String(v), { px: 32, emPe: 27, cor: "#56616b", pos: [-8.1, y(v), -1.6], centro: [1, 0.5] }));
    });
    const faixas = FAIXAS.map(([n, de, ate, texto], i) => {
      const alto = Math.max((ate - de) * e, 0.05);
      const b = P.barra({ h: alto, cor: COR.wgan, w: 1.5, d: 1.5 });
      /* As faixas curtas levam o texto mais alto, para não encostar no da vizinha. */
      const valor = P.etiqueta(texto, { px: 32, emPe: 27, pos: [LUGARES[i], y(ate) + (i % 2 ? 0.95 : 0.16), 0.3], centro: [0.5, 0] });
      b.position.set(LUGARES[i], y(de), 0);
      g.add(b, valor, malha(P.cilindro(0.05, y(de) - 0.9), fosco(COR.cinza), [LUGARES[i], 0.9, 0], false),
        malha(bloco(2.2, 0.95, 2.1, 0.14), plastico(COR.tinta), [LUGARES[i], 0, 0]), P.pintura(String(n), { corpo: 0.66, cabe: 1.9, pos: [LUGARES[i], 0.48, 1.13] }));
      return { b, valor, alto, de, ate };
    });
    g.add(nome("Real Device", -3.75, 1.5), nome("Emulator", 3.75, 1.5));
    return {
      passos: 2, g, olhar: [[1.4, 7, 19], [0, 4, 0]],
      anima(k, q, foco) {
        faixas.forEach((f, i) => {
          const u = saida(k(0.4 + (i % 2) * 0.5, 1.5));
          const meio = (f.de + f.ate) / 2;
          f.b.position.y = y(lerp(meio, f.de, u));
          f.b.userData.altura(Math.max(f.alto * u, 0.02));
          const outro = i < 2 ? foco(1) : foco(0);
          f.b.userData.apagar(outro * 0.72);
          f.valor.material.opacity = clamp(u * 3 - 2) * (1 - outro * 0.6);
        });
      },
    };
  }

  /* Desvio padrão do F1 no Real Device: tudo vem do treino e nada vem da divisão dos dados. */
  function deOndeVem() {
    const alto = 12.55 * 0.42;
    const treino = P.barra({ h: alto, cor: COR.wgan, w: 2.4, d: 2.4 });
    treino.position.set(-2.8, 0.3, 0);
    const zero = malha(P.cilindro(1.3, 0.06), plastico(COR.tinta), [2.8, 0.3, 0]);
    const valores = [[12.55, -2.8, alto + 0.5], [0, 2.8, 0.6]].map(([v, x, h]) => P.etiqueta(() => D.idioma.numero(v, 2), { px: 56, pos: [x, h, 0], centro: [0.5, 0] }));
    return {
      g: grupo(placa(4.4, 4.2, -2.8), placa(4.4, 4.2, 2.8), treino, zero, ...valores, nome("@3d.treino", -2.8, 2.3), nome("@3d.divisao", 2.8, 2.3)),
      olhar: [[1.4, 6.8, 16], [0, 2.6, 0]],
      anima(k) {
        treino.userData.subir(saida(k(0.3, 1.6)));
        valores.forEach((v, i) => {
          v.material.opacity = k(1.4 + i * 0.5, 0.6);
        });
      },
    };
  }

  D.cenas.treino = () => P.estacoes(faixasDeF1(), deOndeVem());

  /* ================= TVAE como referência externa ================= */

  const ORDEM_SDV = [REAL, "TVAE", "VAE", "WGAN-GP", "LDM", "Copula", "CTGAN"];

  function seteMedias() {
    const e = 0.075;
    const barras = ORDEM_SDV.map((gerador, i) => {
      const real = gerador === REAL;
      const v = media(completos[gerador]);
      const b = P.barra({ h: v * e, cor: real ? COR.tinta : corDe(gerador), w: 1.7, d: 1.6, texto: pct(v), px: 28, emPe: 24 });
      b.position.x = (i - 3) * 1.95;
      b.add(P.rotulo(real ? "@3d.reais" : gerador, { px: 28, emPe: 24, pos: [0, 0, 0.85], centro: [0.5, 1] }));
      return b;
    });
    const vidro = P.teto(14, 2.6);
    vidro.position.y = media(completos[REAL]) * e;
    return {
      g: grupo(...barras, vidro), olhar: [[1.6, 7.6, 18.6], [0, 3.2, 0]],
      anima: (k) => barras.forEach((b, i) => b.userData.subir(saida(k(0.3 + i * 0.16, 1.5)))),
    };
  }

  /* Uma esfera por cenário, sempre abaixo do nível do melhor dos três; a altura é simbólica. */
  function sempreAbaixo() {
    const vidro = P.teto(11.4, 5, COR.azul, 0.16);
    vidro.position.y = 4.4;
    const esferas = instancias(new T.SphereGeometry(0.46, 28, 18), plastico(COR.tvae), 16);
    const fios = instancias(new T.CylinderGeometry(0.03, 0.03, 1, 8).translate(0, 0.5, 0), fosco(COR.cinza), 16);
    return {
      g: grupo(esferas, fios, vidro, placa(11.4, 5), P.etiqueta("@3d.melhorDosTres", { pos: [0, 4.5, -2.5], centro: [0.5, 0] }), nome("@3d.tvaeAbaixo", 0, 2.6)),
      olhar: [[1.6, 6.4, 16.2], [0, 2.4, 0]],
      anima(k, q) {
        for (let i = 0; i < 16; i++) {
          const u = elastico(k(0.4 + i * 0.09, 1));
          const y = 0.3 + 2.4 * u + Math.sin(q.t * 1.4 + i) * 0.06;
          const [x, z] = [((i % 8) - 3.5) * 1.32, i < 8 ? -1.1 : 1.1];
          por(esferas, i, [x, y, z], u);
          por(fios, i, [x, 0.3, z], [1, Math.max(y - 0.3, 0.01), 1]);
        }
      },
    };
  }

  /* Nos reduzidos, os dois pratos ficam na mesma altura: não há diferença significativa. */
  function empate() {
    const b = P.balanca(3.4, 5.2);
    const cargas = ["TVAE", "WGAN-GP"].map((gerador, i) => {
      const prato = b.userData.pratos[i];
      const m = P.modulo(corDe(gerador), [2.2, 1.1, 1.5]);
      m.add(P.pintura(gerador, { corpo: 0.5, cabe: 2, pos: [0, 0.55, 0.83] }));
      m.position.y = prato.userData.nivel + 0.08;
      prato.add(m, P.etiqueta(pct(media(reduzidos[gerador]), 2), { px: 34, pos: [0, prato.userData.nivel - 0.25, 0.9], centro: [0.5, 1] }));
      return m;
    });
    return {
      g: grupo(b), olhar: [[1.4, 5.4, 16], [0, 2.8, 0]],
      anima(k, q) {
        const chega = k(0.2, 2.6);
        b.userData.inclinar(Math.sin(chega * 11) * 0.16 * (1 - chega) + Math.sin(q.t * 0.9) * 0.012);
        cargas.forEach((m, i) => m.scale.setScalar(Math.max(elastico(k(0.1 + i * 0.35, 0.8)), 0.001)));
      },
    };
  }

  D.cenas.sdv = () => P.estacoes(seteMedias(), sempreAbaixo(), empate());

  /* ================= H1: a parcela do F1 real ================= */

  const ORDEM_H1 = ["TVAE", "WGAN-GP", "VAE", "LDM"];
  const parcela = (tabela, gerador) => (media(tabela[gerador]) / media(tabela[REAL])) * 100;

  /* Um par por gerador sob o mesmo teto de vidro: os completos e, mais claros, os reduzidos. */
  D.cenas.h1 = () => {
    const e = 0.085;
    const c = cena(vista([1.6, 7.8, 21], [0, 4.2, 0]));
    const pares = ORDEM_H1.map((gerador, i) => {
      const barras = [completos, reduzidos].map((tabela, n) => {
        const v = parcela(tabela, gerador);
        const cor = n ? P.misturar(corDe(gerador), COR.branco, 0.34).getHex() : corDe(gerador);
        const b = P.barra({ h: v * e, cor, w: 1.76, d: 1.7 });
        b.position.x = (n - 0.5) * 1.84;
        return b;
      });
      const g = grupo(...barras, P.rotulo(gerador, { px: 34, emPe: 29, pos: [0, 0, 0.9], centro: [0.5, 1] }));
      g.position.x = (i - 1.5) * 4.4;
      c.por(g);
      return barras;
    });
    const vidro = P.teto(17.8, 2.8);
    vidro.position.y = 100 * e;
    c.por(P.etiqueta("@3d.cadaPar", { px: 32, emPe: 28, pos: [0, -1.8, 0.9], centro: [0.5, 1] }), vidro, P.etiqueta("@3d.tetoReal", { px: 32, pos: [0, 100 * e + 0.12, -1.4], centro: [0.5, 0] }));
    c.anima((q) => pares.forEach((barras, i) => barras.forEach((b, n) => {
      b.userData.subir(saida(fase(q.t, 0.3 + i * 0.22 + n * 0.3, 1.4)));
      /* No passo do teste, só os três do framework nos completos ficam com a cor cheia. */
      b.userData.apagar(n === 0 && i > 0 ? 0 : 0.78 * q.foco(1));
    })));
    return c;
  };

  /* ================= o ganho de cada gerador com a seleção ================= */

  const ORDEM_GANHO = ["WGAN-GP", "TVAE", "LDM", "VAE"];
  const comSinal = (v) => () => `${v > 0 ? "+" : ""}${D.idioma.numero(v, 1)}`.replace("-", "−");
  const E_GANHO = 0.2;
  const TRILHO = 1.05;
  const X_GANHO = (i) => (i - 1.5) * 3.9;

  /* Pontos ganhos em cada dataset: a parcela do real nos reduzidos menos a dos completos. */
  const ganhos = (gerador) => reduzidos[gerador].map((v, i) => (v / reduzidos[REAL][i] - completos[gerador][i] / completos[REAL][i]) * 100);

  /* À esquerda, a coluna da média; à direita, uma haste com os oito datasets como contas de um ábaco. */
  function colunaGanho(gerador, i) {
    const e = E_GANHO;
    const pontos = ganhos(gerador);
    const m = media(pontos);
    const sobe = m > 0;
    const caixa = malha(new T.BoxGeometry(1.9, 1, 1.5).translate(0, sobe ? 0.5 : -0.5, 0), plastico(corDe(gerador)), [-0.65, 0, 0]);
    const valor = P.rotulo(comSinal(m), { px: 38, pos: [-0.65, m * e + (sobe ? 0.05 : -0.05), 0.8], centro: [0.5, sobe ? 0 : 1] });
    const contas = instancias(new T.SphereGeometry(0.25, 24, 16), plastico(COR.tinta), 8);
    const g = grupo(malha(P.cilindro(0.05, 54 * e), fosco(COR.cinza), [TRILHO, -34 * e, 0], false), caixa, valor, contas,
      P.rotulo(gerador, { px: 32, emPe: 27, pos: [0, -35 * e, 0], centro: [0.5, 1] }));
    g.position.x = X_GANHO(i);
    return { g, anima(k) {
      const u = saida(k(0.4 + i * 0.25, 1.4));
      caixa.scale.y = Math.max(Math.abs(m) * e * u, 0.01);
      valor.material.opacity = clamp(u * 3 - 2);
      pontos.forEach((v, n) => {
        por(contas, n, [TRILHO + ((n % 3) - 1) * 0.34, v * e, 0.16 + (n % 2) * 0.34], elastico(k(1.4 + i * 0.25 + n * 0.08, 0.9)));
      });
    } };
  }

  /* Com `veredito`, o chão separa os três do framework, em que a H2 vale, do TVAE, em que não vale. */
  function abaco(veredito) {
    const alto = grupo(P.teto(15.8, 2.4, COR.tinta, 0.08), P.rotulo("0", { px: 34, pos: [-8, 0, 1.2], centro: [1, 0.5] }));
    alto.position.y = 8;
    const colunas = ORDEM_GANHO.map(colunaGanho);
    /* Os dois extremos, ao lado da conta correspondente. */
    const extremo = (d, gerador) => P.etiqueta(() => `${P.CURTOS[d]}\n${comSinal(ganhos(gerador)[d])()}`, {
      px: 30, emPe: 26, pos: [X_GANHO(ORDEM_GANHO.indexOf(gerador)) + TRILHO + 0.45, ganhos(gerador)[d] * E_GANHO, 0.2], centro: [0, 0.5],
    });
    alto.add(...colunas.map((o) => o.g));
    const g = grupo(alto);
    if (!veredito) alto.add(extremo(7, "WGAN-GP"), extremo(1, "VAE"), P.etiqueta("@3d.legendaGanho", { px: 32, emPe: 28, pos: [0, 5.6, 0], centro: [0.5, 0] }));
    const vistos = ORDEM_GANHO.map((gerador, i) => {
      const vale = gerador !== "TVAE";
      const v = P.visto(vale ? COR.azul : COR.cinza, 1.1);
      v.position.set(X_GANHO(i) - 0.4, 2.4, 0.4);
      v.visible = veredito && vale;
      alto.add(v);
      return v;
    });
    return {
      g, olhar: [[1.4, 8.6, 22], [0, 6, 0]],
      anima(k) {
        colunas.forEach((o) => o.anima(veredito ? () => 1 : k));
        vistos.forEach((v, i) => v.scale.setScalar(Math.max(elastico(k(0.5 + i * 0.25, 0.9)), 0.001) * 1.1));
      },
    };
  }

  /* O melhor dos três em cada dataset: a peça da versão completa dá lugar à da reduzida. */
  function quemMuda() {
    const g = grupo();
    const lugares = P.CURTOS.map((curto, i) => {
      const [x, z] = [((i % 4) - 1.5) * 3.2, i < 4 ? -3.3 : 2.4];
      const peca = (j) => {
        const m = P.modulo(TRES[j].cor, [2.3, 1.1, 1.6]);
        m.add(P.pintura(TRES[j].nome, { corpo: 0.52, cabe: 2.1, pos: [0, 0.55, 0.88] }));
        return m;
      };
      const [de, para] = [vencedor(completos, i), vencedor(reduzidos, i)];
      const [antes, depois] = [peca(de), de === para ? null : peca(para)];
      /* Onde o líder muda, uma moldura azul fica embaixo da base. */
      const moldura = malha(bloco(3.1, 0.2, 2.7, 0.18), plastico(COR.azulClaro), [x, 0, z]);
      moldura.visible = false;
      g.add(placa(2.7, 2.3, x, z), antes, nome(curto, x, z + 1.45, { px: 30, emPe: 24 }), moldura);
      if (depois) g.add(depois);
      return { antes, depois, moldura, x, z };
    });
    return {
      g, olhar: [[1.4, 12, 13], [0, 0.4, 0]],
      anima(k) {
        lugares.forEach((o, i) => {
          const cai = saida(k(0.1 + i * 0.07, 0.8));
          const troca = o.depois ? suave(k(1.7 + (i % 4) * 0.35, 1)) : 0;
          o.antes.visible = troca < 1;
          o.antes.position.set(o.x, 0.3 + (1 - cai) * 5 + troca * 2.6, o.z);
          o.antes.scale.setScalar(Math.max(1 - troca, 0.001));
          if (o.depois) {
            o.depois.visible = troca > 0;
            o.depois.position.set(o.x, 0.3 + (1 - elastico(clamp(troca * 1.4 - 0.4))) * 3, o.z);
          }
          o.moldura.visible = Boolean(o.depois) && troca > 0.5;
        });
      },
    };
  }

  D.cenas.ganho = () => P.estacoes(abaco(false), quemMuda(), abaco(true));
})();

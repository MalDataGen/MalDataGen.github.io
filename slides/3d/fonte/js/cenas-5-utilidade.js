/* Cenas de resultado, partes 2 e 3: F1 por dataset, KronoDroid, SDV, H1, ganho e características. */
(() => {
  "use strict";

  const T = window.THREE;
  const D = window.Defesa;
  const P = D.pecas;
  if (!P) return;
  const { fase, saida, suave, elastico, clamp, lerp } = D.curvas;
  const { COR, bloco, malha, grupo, instancias, por, pintar, plastico, fosco, cena, vista, GERADORES } = P;

  const pct = (v) => () => `${D.idioma.numero(v, 1)}%`;
  const NOMES = ["WGAN-GP", "VAE", "LDM"];

  /* ================= oito datasets: barras de F1 a partir do zero ================= */

  const ESC = 0.09;

  function grupoDataset(i) {
    const { completos, reduzidos, dp } = D.dados.f1;
    const barras = NOMES.map((nome, j) => {
      const b = P.barra({ h: completos[nome][i] * ESC, cor: GERADORES[j][1], w: 1.06, d: 1.06 });
      b.position.x = (j - 1) * 1.16;
      const haste = malha(new T.BoxGeometry(0.07, 2 * dp[nome][i] * ESC, 0.07), fosco(COR.tinta), [b.position.x, 0, 0.6]);
      const pontas = [1, -1].map((s) => malha(new T.BoxGeometry(0.36, 0.05, 0.07), fosco(COR.tinta), [0, s * dp[nome][i] * ESC, 0]));
      haste.add(...pontas);
      return { b, haste, de: completos[nome][i] * ESC, para: reduzidos[nome][i] * ESC };
    });
    const ref = malha(bloco(3.7, 0.1, 1.35, 0.04), plastico(COR.tinta));
    const nome = P.rotulo(P.curtos[i], { px: 29, emPe: 25, pos: [0, 0, 0.7], centro: [0.5, 1] });
    const coroa = malha(new T.OctahedronGeometry(0.36), P.metal(COR.ouro));
    const g = grupo(...barras.flatMap((o) => [o.b, o.haste]), ref, nome, coroa);
    return { g, barras, ref, coroa, refDe: completos["TR-TR"][i] * ESC, refPara: reduzidos["TR-TR"][i] * ESC, vence: vencedor(reduzidos, i) === 0 };
  }

  function vencedor(tabela, i) {
    const valores = NOMES.map((n) => tabela[n][i]);
    return valores.indexOf(Math.max(...valores));
  }

  /* Instabilidades citadas no passo das barras de erro: LDM no AndroCrawl; WGAN-GP no PRS e no KronoDroid Real. */
  const INSTAVEIS = new Set(["1,2", "4,0", "7,0"]);

  /* Quanto clarear cada barra: passo 1 destaca VAE e WGAN-GP; passo 3, só as instáveis; passo 5, a WGAN-GP. */
  function clarear(q, i, j) {
    const semLdm = j === 2 ? q.foco(1) : 0;
    const estavel = INSTAVEIS.has(`${i},${j}`) ? 0 : q.foco(3);
    const semWgan = j === 0 ? 0 : q.foco(5);
    return 0.82 * Math.max(semLdm, estavel, semWgan);
  }

  function animarDataset(o, i) {
    return (q) => {
      const cresce = saida(fase(q.t, 0.3 + i * 0.12, 1.5));
      const troca = suave(q.desde(4, 1 + i * 0.12, 1.5));
      o.barras.forEach((b, j) => {
        const h = lerp(b.de, b.para, troca) * (q.passo === 0 ? cresce : 1);
        b.b.userData.altura(h);
        b.b.userData.apagar(clarear(q, i, j));
        const erro = q.passo === 3 ? elastico(q.desde(3, 0.3 + i * 0.06, 0.9)) : 0;
        b.haste.visible = erro > 0;
        b.haste.position.y = h;
        b.haste.scale.set(1, Math.max(erro, 0.001), 1);
      });
      o.ref.position.y = lerp(o.refDe, o.refPara, troca);
      const u = o.vence ? elastico(q.desde(4, 2.8 + i * 0.12, 0.9)) : 0;
      o.coroa.scale.setScalar(Math.max(u, 0.001));
      o.coroa.position.set(-1.16, o.barras[0].para + 0.95, 0);
      o.coroa.rotation.y = q.t * 1.4;
    };
  }

  D.cenas.grade = () => {
    const c = cena(vista([1.5, 8.6, 34], [0, 4.4, 0]));
    const itens = P.curtos.map((_, i) => {
      const o = grupoDataset(i);
      c.por(o.g);
      c.anima(animarDataset(o, i));
      return o;
    });
    const prateleira = c.por(malha(bloco(19.4, 0.3, 3, 0.2), plastico(COR.branco), [0, 11.6, -3]));
    /* No celular em pé, os oito grupos ficam em dois andares de quatro. */
    c.anima((q) => {
      prateleira.visible = q.retrato;
      itens.forEach((o, i) => {
        if (!q.retrato) o.g.position.set((i - 3.5) * 4.7, 0, 0);
        else if (i < 4) o.g.position.set((i - 1.5) * 4.7, 11.9, -3);
        else o.g.position.set((i - 5.5) * 4.7, 0, 0);
      });
    });
    return c;
  };

  /* ================= KronoDroid Real: 29 de 286 atributos ================= */

  function placaSelecao() {
    const inst = instancias(bloco(0.3, 0.2, 0.3, 0.05, 2), fosco(0xffffff), 286);
    const escolhidos = new Set(Array.from({ length: 29 }, (_, i) => (i * 97 + 13) % 286));
    const mover = (k) => {
      for (let i = 0; i < 286; i++) {
        const fica = escolhidos.has(i);
        por(inst, i, [((i % 26) - 12.5) * 0.36, 0.2 + (fica ? k * 0.35 : -k * 0.1), (Math.floor(i / 26) - 5) * 0.36], fica ? 1 : 1 - k * 0.45);
        pintar(inst, i, fica ? P.misturar(0xc9d3e4, COR.azul, k) : 0xd9e0ec);
      }
    };
    return { g: grupo(malha(bloco(9.8, 0.2, 4.4, 0.16), plastico(COR.branco)), inst), mover };
  }

  D.cenas.krono = () => {
    const e = 0.07;
    const c = cena(vista([1.6, 8.8, 17], [0, 2.7, 1.2]));
    const valores = [93.9, 87.6, 89.9];
    const barras = GERADORES.map(([nome, cor], i) => {
      const b = P.barra({ h: valores[i] * e, cor, w: 2, d: 2, texto: pct(valores[i]), px: 34 });
      b.position.x = (i - 1) * 3.1;
      b.add(P.rotulo(nome, { pos: [0, 0, 1.05], centro: [0.5, 1] }));
      return b;
    });
    const vidro = P.teto(9.8, 3);
    vidro.position.y = 95.7 * e;
    const antes = P.barra({ h: 77.2 * e, cor: COR.azulClaro, w: 1.4, d: 1.4, texto: () => D.idioma.texto("3d.completa772").replace(": ", ":\n"), acima: true });
    antes.position.set(-6, 0, 0.3);
    const placa = placaSelecao();
    placa.g.position.z = 5.8;
    c.por(...barras, vidro, antes, placa.g, P.etiqueta("@3d.ref957", { pos: [1.6, 95.7 * e + 0.1, -1.5], centro: [0.5, 0] }), P.etiqueta("@3d.atributos29", { pos: [0, 0.2, 8], centro: [0.5, 0.8] }));
    c.anima((q) => {
      placa.mover(saida(fase(q.t, 0.4, 1.6)));
      barras.forEach((b, i) => {
        b.userData.subir(saida(fase(q.t, 1.2 + i * 0.25, 1.5)));
        b.userData.apagar(i ? 0.8 * q.foco(1) : 0);
      });
      const k = saida(q.desde(1, 0.3, 1.3));
      antes.visible = k > 0;
      antes.userData.subir(k);
    });
    return c;
  };

  /* ================= SDV como referência externa ================= */

  const SDV = [["WGAN-GP", 85.9, COR.wgan], ["VAE", 86.9, COR.vae], ["LDM", 85.1, COR.ldm], ["TVAE", 89.5, COR.sdv], ["Copula", 71.1, COR.sdv], ["CTGAN", 56.4, COR.sdv]];

  /* Dezesseis casos em TR–TS: a esfera do TVAE sempre abaixo do nível do melhor dos três. */
  function estacaoAbaixo() {
    const vidro = P.teto(11.4, 5, COR.azul, 0.16);
    vidro.position.y = 4.4;
    const esferas = instancias(new T.SphereGeometry(0.46, 28, 18), plastico(COR.sdv), 16);
    const fios = instancias(new T.CylinderGeometry(0.03, 0.03, 1, 8).translate(0, 0.5, 0), fosco(COR.cinza), 16);
    const g = grupo(esferas, fios, vidro, malha(bloco(11.4, 0.3, 5, 0.2), plastico(COR.branco)));
    g.add(P.etiqueta("@3d.melhorDosTres", { pos: [0, 4.5, -2.5], centro: [0.5, 0] }), P.etiqueta("@3d.tvae16", { pos: [0, 0.2, 2.6], centro: [0.5, 0.8] }));
    return { g, anima: (q) => {
      for (let i = 0; i < 16; i++) {
        const k = elastico(q.desde(1, 0.5 + i * 0.09, 1));
        const y = 0.3 + 2.4 * k + Math.sin(q.t * 1.4 + i) * 0.06;
        const [x, z] = [((i % 8) - 3.5) * 1.32, i < 8 ? -1.1 : 1.1];
        por(esferas, i, [x, y, z], k);
        por(fios, i, [x, 0.3, z], [1, Math.max(y - 0.3, 0.01), 1]);
      }
    } };
  }

  D.cenas.sdv = () => {
    const e = 0.075;
    const c = cena(vista([1.6, 7.6, 18.6], [0, 2.9, 0]), vista([35.6, 6.4, 16.2], [34, 2.4, 0]));
    const barras = SDV.map(([nome, v, cor], i) => {
      const b = P.barra({ h: v * e, cor, w: 1.8, d: 1.6, texto: pct(v), px: 27, emPe: 24 });
      b.position.x = (i - 2.5) * 2 + (i > 2 ? 0.3 : -0.3);
      b.add(P.rotulo(nome, { px: 27, emPe: 24, pos: [0, 0, 0.85], centro: [0.5, 1] }));
      return b;
    });
    const vidro = P.teto(13.6, 2.6);
    vidro.position.y = 92.5 * e;
    const abaixo = estacaoAbaixo();
    abaixo.g.position.x = 34;
    const comparacao = grupo(...barras, vidro, P.etiqueta("@3d.ref925", { pos: [-3.2, 92.5 * e + 0.1, -1.3], centro: [0.5, 0] }));
    c.por(comparacao, abaixo.g);
    c.focos(comparacao, abaixo.g);
    c.anima((q) => barras.forEach((b, i) => b.userData.subir(saida(fase(q.t, 0.4 + i * 0.2, 1.5)))));
    c.anima(abaixo.anima);
    return c;
  };

  /* ================= RQ1: o que diz H1 ================= */

  function quadroH1(chave, valores, ref) {
    const e = 0.052;
    const cores = [COR.wgan, COR.vae, COR.ldm, COR.sdv];
    const nomes = ["WGAN-GP", "VAE", "LDM", "TVAE"];
    const barras = valores.map(([v, mostra], i) => {
      const b = P.barra({ h: v * e, cor: cores[i], w: 1.75, d: 1.5, texto: mostra ? pct(v) : null, px: 28 });
      b.position.x = (i - 1.5) * 2.05;
      b.add(P.rotulo(nomes[i], { px: 27, pos: [0, 0, 0.8], centro: [0.5, 1] }));
      return b;
    });
    const vidro = P.teto(8.6, 2.4);
    vidro.position.y = ref * e;
    return { g: grupo(...barras, vidro, P.etiqueta(chave, { px: 28, pos: [0, ref * e + 0.1, -1.2], centro: [0.5, 0] })), barras };
  }

  D.cenas.h1 = () => {
    const c = cena(vista([1.8, 9.6, 20], [0, 5.4, 0]));
    const a = quadroH1("@3d.h1Completos", [[85.9, 1], [86.9, 1], [85.1, 1], [89.5, 1]], 92.5);
    const b = quadroH1("@3d.h1Reduzidos", [[89.4, 1], [82.2, 0], [84.9, 1], [89.9, 1]], 91.9);
    /* Dois andares: os completos ficam no alto, atrás dos reduzidos. */
    a.g.position.set(0, 6.6, -2.6);
    b.g.position.set(0, 0, 1.2);
    c.por(a.g, b.g, malha(bloco(9, 6.6, 2.8, 0.2), plastico(COR.branco), [0, 0, -2.6]));
    c.anima((q) => [a, b].forEach((o, k) => o.barras.forEach((x, i) => {
      x.userData.subir(saida(fase(q.t, 0.3 + k * 0.7 + i * 0.15, 1.4)));
      x.userData.apagar(i === 3 ? 0 : 0.75 * q.foco(2));
    })));
    return c;
  };

  /* ================= RQ2: ganho relativo com a seleção ================= */

  const GANHO = [["WGAN-GP", 4.2, COR.wgan], ["VAE", -4.6, COR.vae], ["LDM", 0.4, COR.ldm], ["TVAE", 1, COR.sdv]];
  const pp = (v) => () => `${v > 0 ? "+" : ""}${D.idioma.numero(v, 1)}`;

  const ESCALA_GANHO = 0.22;
  const TRILHO = 0.65;

  function colunaGanho([nome, media, cor], pontos, i) {
    const e = ESCALA_GANHO;
    const sobe = media > 0;
    /* À esquerda, a barra da média; à direita, uma haste com os oito datasets como contas de um ábaco. */
    const haste = malha(P.cilindro(0.04, 54 * e), fosco(COR.cinza), [TRILHO, -34 * e, 0], false);
    const g = grupo(haste, P.rotulo(nome, { px: 29, pos: [0, -35 * e, 0], centro: [0.5, 1] }));
    const caixa = malha(new T.BoxGeometry(1.25, 1, 1.3).translate(0, sobe ? 0.5 : -0.5, 0), plastico(cor), [-0.7, 0, 0]);
    const valor = P.rotulo(pp(media), { px: 34, pos: [-0.7, media * e + (sobe ? 0.05 : -0.05), 0.7], centro: [0.5, sobe ? 0 : 1] });
    const bolas = instancias(new T.SphereGeometry(0.17, 20, 14), plastico(COR.tinta), 8);
    g.add(caixa, valor, bolas);
    return { g, anima(q) {
      const k = saida(fase(q.t, 0.5 + i * 0.25, 1.4));
      caixa.scale.y = Math.max(Math.abs(media) * e * k, 0.01);
      valor.material.opacity = clamp(k * 3 - 2);
      pontos.forEach((v, n) => {
        const u = elastico(fase(q.t, 1.6 + i * 0.25 + n * 0.08, 0.9));
        por(bolas, n, [TRILHO + ((n % 3) - 1) * 0.24, v * e, 0.12 + (n % 2) * 0.24], u);
      });
    } };
  }

  D.cenas.ganho = () => {
    const c = cena(vista([1.4, 9.4, 22], [0, 7, 0]));
    const X = (i) => (i - 1.5) * 3;
    const zero = P.teto(12.2, 2.2, COR.tinta, 0.08);
    const alto = grupo(zero, P.rotulo("0", { pos: [-6.2, 0, 1.1], centro: [1, 0.5] }));
    alto.position.y = 8.4;
    GANHO.forEach((linha, i) => {
      const o = colunaGanho(linha, D.dados.ganho[linha[0]], i);
      o.g.position.x = X(i);
      alto.add(o.g);
      c.anima(o.anima);
    });
    /* Os dois extremos citados no gráfico original, ao lado da conta correspondente. */
    const extremo = (nome, v, i) => P.etiqueta(() => `${nome} ${pp(v)()}`, { px: 28, pos: [X(i) + TRILHO + 0.35, v * ESCALA_GANHO, 0.2], centro: [0, 0.5] });
    alto.add(extremo("Krono Real", 18.5, 0), extremo("AndroCrawl", -32.9, 1));
    c.por(alto, P.rotulo("@3d.legendaGanho", { px: 26, fonte: "mono", cor: "#4d5d7e", pos: [0, 13.3, 0], centro: [0.5, 0] }));
    return c;
  };

  /* ================= características dos dados ================= */

  function estacaoPeneira() {
    const p = P.peneira(5.4, 9);
    p.position.y = 3.2;
    const n = 90;
    const inst = instancias(P.cubo(0.4), fosco(0xffffff), n);
    const pes = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => malha(bloco(0.3, 3, 0.3, 0.08), plastico(COR.tinta), [x * 2.7, 0, z * 2.7]));
    const g = grupo(p, inst, ...pes, malha(bloco(5.4, 0.25, 5.4, 0.2), plastico(COR.branco)));
    return { g, anima(q) {
      for (let i = 0; i < n; i++) {
        const passa = i % 9 === 4;
        const [x, z] = [((i % 10) - 4.5) * 0.5, (Math.floor(i / 10) - 4) * 0.55];
        const chega = saida(q.desde(2, 0.3 + (i % 13) * 0.08, 1));
        const cai = passa ? suave(q.desde(2, 1.8 + (i % 7) * 0.12, 1)) : 0;
        por(inst, i, [x, lerp(9, 3.25, chega) - cai * 3, z], chega > 0 ? 1 : 0, (1 - chega) * 3);
        pintar(inst, i, passa ? COR.azul : COR.cinza);
      }
    } };
  }

  D.cenas.caracteristicas = () => {
    const VAO = 32;
    const c = cena(vista([1.6, 11.6, 12.4], [0, 0, 0.2]), vista([VAO + 1.5, 7, 15], [VAO, 2.6, 0]),
      vista([VAO * 2 + 1.6, 8.6, 14], [VAO * 2, 2.4, 0]), vista([VAO * 3 + 0.6, 19, 12.5], [VAO * 3, 0, 0]));
    const placa = P.placaDensidade();
    const partes = [
      { g: placa, anima: (q) => placa.userData.acender(q.desde(0, 0.6, 2.6)) }, P.estacaoBalanca(1), estacaoPeneira(), P.reguasAtributos(3),
    ];
    partes.forEach((o, i) => {
      o.g.position.x = i * VAO;
      c.por(o.g);
      c.anima((q) => {
        if (Math.abs(q.passo - i) <= 1) o.anima(q);
      });
    });
    c.focos(...partes.map((o) => o.g));
    return c;
  };
})();

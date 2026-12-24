/* Cenas dos slides 42 a 45: a evidência de cada hipótese, os próximos passos e a conclusão. */
(() => {
  "use strict";

  const T = window.THREE;
  const D = window.Defesa;
  const P = D.pecas;
  if (!P) return;
  const { saida, suave, elastico, clamp, lerp } = D.curvas;
  const { COR, bloco, malha, grupo, instancias, por, pintar, plastico, fosco } = P;
  const { estacaoSolta: placa, nomeNoChao: nome } = P;

  const { completos } = D.dados.f1;
  const REAL = "TR–TR";
  const corDe = (gerador) => P.GERADORES.find((o) => o.nome === gerador).cor;
  const media = (v) => v.reduce((a, b) => a + b, 0) / v.length;

  /* ================= a evidência de cada hipótese ================= */

  /* H1: o F1 médio de cada gerador como parcela do F1 dos dados reais, nos completos. */
  function parcelaDoReal() {
    const e = 0.055;
    const parcela = (gerador) => (media(completos[gerador]) / media(completos[REAL])) * 100;
    const lugares = [[REAL, -5.6], ["TVAE", -3.2], ["VAE", 1], ["WGAN-GP", 3.2], ["LDM", 5.4]];
    const barras = lugares.map(([gerador, x], i) => {
      const v = parcela(gerador);
      const b = P.barra({
        h: v * e, cor: i ? corDe(gerador) : COR.tinta, w: 1.8, d: 1.8, px: 36, emPe: 30, acima: true,
        texto: i < 2 ? () => `${D.idioma.numero(Math.round(v), 0)}%` : null,
      });
      b.position.set(x, 0.3, 0);
      b.add(P.rotulo(i ? gerador : "@3d.reais", { px: 32, emPe: 26, pos: [0, -0.2, 1.6], centro: [0.5, 1] }));
      return b;
    });
    const vidro = P.teto(13.6, 2.8);
    vidro.position.y = 0.3 + 100 * e;
    return {
      g: grupo(placa(4.8, 3, -4.4), placa(7, 3, 3.2), vidro, ...barras, P.etiqueta("@3d.tresJuntos", { px: 32, pos: [3.2, 6.9, 0], centro: [0.5, 0] })),
      olhar: [[1.4, 7, 16.5], [0, 2.8, 0]],
      anima: (k) => barras.forEach((b, i) => b.userData.subir(saida(k(0.3 + i * 0.2, 1.4)))),
    };
  }

  /* H2: uma peça por família de datasets; ficam em pé e com cor as em que a seleção traz ganho. */
  function familiasComGanho() {
    const linhas = [["WGAN-GP", 6, "@ganho.1.2", -3.5], ["TVAE", 5, "@ganho.2.2", 3.1]].map(([gerador, ganham, contagem, z]) => {
      const inst = instancias(bloco(1, 1, 1, 0.12), fosco(0xffffff), 6);
      const g = grupo(placa(11.4, 2.4), inst, nome(gerador, -4.4, 1.35), nome(contagem, 4.5, 1.35, { px: 38 }));
      g.position.z = z;
      return { g, inst, ganham, cor: corDe(gerador) };
    });
    return {
      g: grupo(...linhas.map((l) => l.g)), olhar: [[1.4, 11, 13.5], [0, 0.6, 0.2]],
      anima(k) {
        linhas.forEach((l, i) => {
          for (let n = 0; n < 6; n++) {
            const u = n < l.ganham ? elastico(k(0.5 + i * 0.7 + n * 0.12, 0.8)) : 0;
            por(l.inst, n, [(n - 2.5) * 1.7, 0.3, 0], [1, 0.2 + 1.5 * u, 1]);
            pintar(l.inst, n, P.misturar(0xd5dce2, l.cor, clamp(u)));
          }
        });
      },
    };
  }

  /* H3: em quantos dos 16 cenários cada medida aponta o gerador mais útil, entre os três. */
  function acertosDasMedidas() {
    const tubos = [[3, "@3d.euclidiana", -2.4], [14, "MMD", 2.4]].map(([acertos, chave, x]) => ({ t: P.tuboDeFichas(acertos, COR.azul, x), chave, x }));
    return {
      g: grupo(...tubos.map((o) => o.t.g), ...tubos.map(({ chave, x }) => P.rotulo(chave, { px: 34, pos: [x, 0, 1.5], centro: [0.5, 1] }))),
      olhar: [[1.4, 7, 16], [0, 3, 0]], anima: (k) => tubos.forEach((o, i) => o.t.encher(k(0.3 + i * 0.5, 1.8))),
    };
  }

  D.cenas.sintese = () => P.estacoes(parcelaDoReal(), familiasComGanho(), acertosDasMedidas(), P.gangorra());

  /* ================= cinco próximos passos ================= */

  /* Aumento: as amostras reais e as sintéticas se intercalam em um só conjunto de treino. */
  function treinoMisto() {
    const n = 64;
    const inst = instancias(P.cubo(0.6), fosco(0xffffff), n);
    const ehReal = (i) => ((i % 4) + (Math.floor(i / 4) % 4) + Math.floor(i / 16)) % 2 === 0;
    const juntos = Array.from({ length: n }, (_, i) => [((i % 4) - 1.5) * 0.68, 0.3 + Math.floor(i / 16) * 0.66, ((Math.floor(i / 4) % 4) - 1.5) * 0.68]);
    const separados = juntos.map(([x, y, z], i) => [x + (ehReal(i) ? -2.9 : 2.9), y, z]);
    for (let i = 0; i < n; i++) pintar(inst, i, ehReal(i) ? COR.tinta : COR.azul);
    return {
      g: grupo(placa(8.8, 3.8), inst, nome("@3d.juntos", 0, 2.1)), olhar: [[1.4, 6.2, 14], [0, 1.2, 0]],
      anima: (k) => P.transitar(inst, separados, juntos, suave(k(0.7, 1.8))),
    };
  }

  /* Uma execução dá um só valor; com várias sementes, aparece o quanto ele oscila. */
  function variasSementes() {
    const alturas = [3.4, 3.9, 2.9, 3.6, 3.1];
    const barras = alturas.map((h, i) => {
      const b = P.barra({ h, cor: i ? COR.azulClaro : COR.azul, w: 1.4, d: 1.4 });
      b.position.set(i ? 0.6 + i * 1.8 : -4.6, 0.3, 0);
      return b;
    });
    const faixa = malha(new T.BoxGeometry(7.6, 1, 2), P.vidro(COR.azul, 0.14), [5.1, 3.7, 0], false);
    return {
      g: grupo(placa(3, 2.6, -4.6), placa(8.2, 2.6, 5.1), ...barras, faixa, nome("@3d.umaExecucao", -4.6, 1.5), nome("@3d.variasSementes", 5.1, 1.5)),
      olhar: [[1.4, 6.4, 16], [0.4, 2, 0]],
      anima(k) {
        barras.forEach((b, i) => b.userData.subir(saida(k(0.2 + i * 0.4, 1))));
        faixa.scale.y = Math.max(saida(k(2.2, 0.8)), 0.001);
      },
    };
  }

  /* CTGAN e TVAE com um cursor que procura o ajuste; TabDDPM chega para a comparação. */
  function ajustarEIncluir() {
    const modulos = [["CTGAN", COR.outros, -5], ["TVAE", COR.tvae, -1], ["TabDDPM", COR.azul, 4.6]].map(([gerador, cor, x], i) => {
      const m = P.modulo(cor, [3.2, 1.5, 2]);
      m.add(P.pintura(gerador, { corpo: 0.68, cabe: 2.9, cor: i ? "#ffffff" : "#1f2328", pos: [0, 0.75, 1.09] }));
      m.position.set(x, 0.3, -0.6);
      return m;
    });
    const cursores = modulos.slice(0, 2).map((m) => {
      const x = m.position.x;
      const botao = malha(new T.SphereGeometry(0.3, 28, 18), plastico(COR.tinta), [x, 0.55, 1.3]);
      return { x, botao, trilho: malha(bloco(2.8, 0.14, 0.2, 0.05), fosco(COR.cinza), [x, 0.36, 1.3], false) };
    });
    return {
      g: grupo(placa(8.2, 4.4, -3), placa(4.2, 4.4, 4.6), ...modulos, ...cursores.flatMap((c) => [c.trilho, c.botao]), nome("@3d.ajustar", -3, 2.4), nome("@3d.incluir", 4.6, 2.4)),
      olhar: [[1.4, 6.4, 15], [0, 1.2, 0]],
      anima(k, q) {
        cursores.forEach((c, i) => {
          c.botao.position.x = c.x + Math.sin(q.t * 1.1 + i * 1.8) * 1.15 * k(0.3, 0.8);
        });
        const chega = saida(k(0.8, 1.2));
        modulos[2].position.y = 0.3 + (1 - chega) * 4;
        modulos[2].visible = chega > 0;
      },
    };
  }

  /* A seleção passa a acontecer sobre as dobras de treino, sem ver a de teste. */
  function selecaoNasDobras() {
    const xs = P.fileira(5, 2.5);
    const dobras = xs.map((x, i) => malha(bloco(2.1, 0.9, 2.4, 0.12), plastico(i === 4 ? COR.claro : COR.azul), [x, 0.3, 0]));
    const peneira = P.peneira(2.6, 7);
    return {
      g: grupo(placa(13, 3.4), ...dobras, peneira, nome("@3d.dentroDasDobras", xs[1] + 0.6, 2), nome("@3d.foraDaDobra", xs[4], 2)), olhar: [[1.4, 7.4, 15.5], [0, 1.2, 0]],
      anima(k, q) {
        const entra = suave(k(0.4, 1.3));
        /* Vai e volta sobre as quatro dobras de treino. */
        const ida = 0.5 - 0.5 * Math.cos(Math.max(q.t - 1, 0) * 0.7);
        peneira.position.set(lerp(xs[0] - 1, lerp(xs[0], xs[3], ida), entra), lerp(5, 2.1, entra), 0);
        dobras.forEach((d, i) => {
          const perto = i < 4 ? clamp(1 - Math.abs(peneira.position.x - xs[i]) / 1.6) * entra : 0;
          d.scale.y = 1 - perto * 0.45;
        });
      },
    };
  }

  /* A MMD, já testada nos oito datasets (atrás), segue para outros (na frente). */
  function outrosDatasets() {
    const xs = P.fileira(8, 1.75);
    const antigos = xs.map((x) => {
      const d = P.disco(COR.azul, 0.62, 0.3);
      d.position.set(x, 0.3, -1.6);
      return d;
    });
    const novos = P.fileira(5, 2.7).map((x) => {
      const d = P.disco(COR.azulClaro, 0.8, 0.36);
      d.position.set(x, 0.3, 1.8);
      return d;
    });
    const lupa = P.lupa(1.35);
    lupa.add(P.rotulo("MMD", { corpo: 0.72, pos: [0, 0, 0.1] }));
    return {
      g: grupo(placa(14.4, 6.6, 0), ...antigos, ...novos, lupa, nome("@3d.outrosDatasets", 0, 3.5)), olhar: [[1.4, 8.4, 16], [0, 1.4, 0.4]],
      anima(k, q) {
        novos.forEach((d, i) => d.scale.setScalar(Math.max(elastico(k(0.6 + i * 0.18, 0.9)), 0.001)));
        const chega = suave(k(0.4, 1.4));
        lupa.position.set(Math.sin(q.t * 0.6) * 3.6 * chega, lerp(4, 2.7, chega), lerp(-0.6, 3, chega));
      },
    };
  }

  D.cenas.futuro = () => P.estacoes(treinoMisto(), variasSementes(), ajustarEIncluir(), selecaoNasDobras(), outrosDatasets());

  /* ================= conclusão ================= */

  /* Utilidade: o F1 do TVAE ao lado do F1 dos dados reais, nos oito datasets completos. */
  function utilidadeEReferencia() {
    const e = 0.05;
    const xs = P.fileira(8, 1.85);
    const pares = xs.map((x, i) => [[REAL, COR.tinta, -0.4], ["TVAE", COR.tvae, 0.4]].map(([gerador, cor, dx]) => {
      const b = P.barra({ h: completos[gerador][i] * e, cor, w: 0.76, d: 1.3 });
      b.position.set(x + dx, 0.3, 0);
      return b;
    }));
    return {
      g: grupo(placa(15.4, 2.6), ...pares.flat(), P.etiqueta("@3d.real", { px: 34, pos: [-3, 5.6, 0], centro: [0.5, 0] }), P.etiqueta("TVAE", { px: 34, cor: "#8f5200", pos: [3, 5.6, 0], centro: [0.5, 0] })),
      olhar: [[1.4, 7, 17], [0, 2.4, 0]],
      anima: (k) => pares.forEach((par, i) => par.forEach((b, j) => b.userData.subir(saida(k(0.2 + i * 0.1 + j * 0.5, 1.2))))),
    };
  }

  /* Dois pódios: a maior média nos completos e o maior ganho, em pontos, com menos características. */
  function dependeDosDados() {
    const valores = [() => `${D.idioma.numero(media(completos.TVAE), 1)}%`, () => `+${D.idioma.numero(P.ganhoMedio("WGAN-GP"), 1)}`];
    const lados = [["TVAE", "@3d.maiorMedia", -3.6], ["WGAN-GP", "@3d.maiorGanho", 3.6]].map(([gerador, chave, x], i) => {
      const anel = P.anelGerador(corDe(gerador), 1.5);
      anel.position.y = 3.35;
      anel.add(P.rotulo(valores[i], { px: 46, emPe: 38 }));
      const g = grupo(malha(bloco(4.2, 1.3, 2.8, 0.18), plastico(COR.branco)), P.pintura(gerador, { corpo: 0.78, cabe: 3.8, cor: "#1f2328", pos: [0, 0.65, 1.48] }), anel, nome(chave, 0, 1.8));
      g.position.x = x;
      return { g, anel };
    });
    return {
      g: grupo(...lados.map((l) => l.g)), olhar: [[1.4, 5.6, 15.5], [0, 2, 0]],
      anima(k, q) {
        lados.forEach((l, i) => {
          l.anel.scale.setScalar(Math.max(elastico(k(0.3 + i * 0.4, 1)), 0.001));
          l.anel.userData.giro.rotation.z = q.t * 0.35;
        });
      },
    };
  }

  /* Frequência média de cada grupo de 15 características, nos dados reais e nos da WGAN-GP. */
  function comparaDistribuicoes() {
    const [porGrupo, n, e] = [15, 20, 6.4];
    const { mapa } = D.dados;
    const frequencia = (linhas, g) => {
      const uns = linhas.reduce((soma, l) => soma + [...l.slice(g * porGrupo, (g + 1) * porGrupo)].filter((v) => v === "1").length, 0);
      return uns / (linhas.length * porGrupo);
    };
    const xs = P.fileira(n, 0.72);
    const series = [["Real", COR.tinta, -0.15], ["WGAN-GP", COR.wgan, 0.15]].map(([origem, cor, dx]) => ({
      dx, alturas: xs.map((_, g) => frequencia(mapa[origem], g)), inst: instancias(P.cubo(0.28, 1), plastico(cor), n),
    }));
    return {
      g: grupo(placa(15, 2.4), ...series.map((s) => s.inst), P.etiqueta("@3d.real", { px: 34, emPe: 28, pos: [1.2, 3, 0], centro: [0.5, 0] }), P.etiqueta("WGAN-GP", { px: 34, emPe: 28, cor: "#00739a", pos: [5.6, 3, 0], centro: [0.5, 0] }),
        nome("@3d.frequencias", 0, 1.4)),
      olhar: [[1.4, 6.4, 16.5], [0, 2.2, 0]],
      anima(k) {
        series.forEach((s, i) => xs.forEach((x, g) => {
          const u = saida(k(0.3 + i * 0.9 + g * 0.04, 1.1));
          por(s.inst, g, [x + s.dx, 0.3, 0], [1, Math.max(s.alturas[g] * e * u, 0.03), 4]);
        }));
      },
    };
  }

  D.cenas.conclusao = () => P.estacoes(utilidadeEReferencia(), dependeDosDados(), comparaDistribuicoes(), P.ateOTrabalho(P.TRABALHOS.length - 1));
})();

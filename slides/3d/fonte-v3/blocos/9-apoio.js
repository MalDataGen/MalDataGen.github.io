/* Cenas dos slides 52 a 54: acurácia balanceada, MCC, o custo de cada gerador e os controles. */
(() => {
  "use strict";

  const T = window.THREE;
  const D = window.Defesa;
  const P = D.pecas;
  if (!P) return;
  const { fase, saida, suave, clamp, lerp } = D.curvas;
  const { COR, bloco, malha, grupo, instancias, plastico, cena, vista } = P;
  const { estacaoSolta: placa, nomeNoChao: nome } = P;

  const REAL = "TR–TR";
  const corDe = (gerador) => (gerador === REAL ? COR.tinta : P.GERADORES.find((o) => o.nome === gerador).cor);
  const TRES = P.GERADORES.slice(0, 3).map((o) => o.nome);

  /* ================= acurácia balanceada e MCC ================= */

  /* Um par por gerador, com a mesma cor: acurácia balanceada (BA) e MCC. No segundo passo, os completos dão lugar aos reduzidos. */
  D.cenas.metricas = () => {
    const e = 5.6;
    const olhar = vista([1.4, 7.4, 17], [0, 2.8, 0]);
    const c = cena(olhar, olhar);
    const nomes = Object.keys(D.dados.metricas);
    const xs = P.fileira(nomes.length, 3);
    const barras = nomes.flatMap((gerador, i) => ["BA", "MCC"].map((medida, j) => {
      const v = D.dados.metricas[gerador];
      const b = P.barra({ h: v[j] * e, cor: corDe(gerador), w: 1.24, d: 1.3 });
      b.add(P.pintura(medida, { corpo: 0.46, cabe: 1.12, pos: [0, 0.55, 0.74] }));
      b.position.set(xs[i] + (j - 0.5) * 1.32, 0.3, 0);
      c.por(b);
      return { b, de: v[j] * e, para: v[j + 2] * e, ordem: i * 2 + j };
    }));
    const titulos = ["@3d.completos", "@3d.reduzidos"].map((chave) => P.etiqueta(chave, { px: 36, pos: [0, e + 0.9, 0], centro: [0.5, 0] }));
    c.por(placa(15.4, 2.4), ...titulos, ...nomes.map((gerador, i) => P.rotulo(gerador === REAL ? "@3d.reais" : gerador, { px: 30, emPe: 26, pos: [xs[i], 0.1, 1.4], centro: [0.5, 1] })));
    c.anima((q) => {
      const troca = suave(q.desde(1, 0.2, 1.4));
      barras.forEach(({ b, de, para, ordem }) => {
        const cresce = q.passo ? 1 : saida(fase(q.t, 0.3 + ordem * 0.1, 1.3));
        b.userData.altura(Math.max(lerp(de, para, troca) * cresce, 0.02));
      });
      titulos[0].material.opacity = 1 - troca;
      titulos[1].material.opacity = troca;
    });
    return c;
  };

  /* ================= custo ================= */

  /* Um par de colunas por gerador: a mais clara é a dos completos, e a outra, a dos reduzidos. */
  function minutosDeTreino() {
    const e = 0.085;
    const minutos = (v) => () => D.idioma.numero(v, 1);
    const pares = TRES.map((gerador, i) => {
      const g = grupo();
      const barras = D.dados.custo[gerador].map((v, j) => {
        const cor = j ? corDe(gerador) : P.misturar(corDe(gerador), COR.branco, 0.45).getHex();
        const b = P.barra({ h: v * e, cor, w: 1.5, d: 1.6, texto: minutos(v), px: 36, emPe: 30, acima: true });
        b.position.set((j - 0.5) * 2.05, 0.3, 0);
        g.add(b);
        return b;
      });
      g.add(P.rotulo(gerador, { px: 34, emPe: 30, pos: [0, 0.1, 1.6], centro: [0.5, 1] }));
      g.position.x = (i - 1) * 4.9;
      return { g, barras };
    });
    return {
      passos: 3, g: grupo(placa(14.4, 2.8), ...pares.map((p) => p.g), P.etiqueta("@3d.minutos", { px: 32, pos: [-2, 6.4, 0], centro: [0.5, 0] })),
      olhar: [[1.4, 7, 16.5], [0, 2.8, 0]],
      anima(k, q, foco) {
        pares.forEach((p, i) => p.barras.forEach((b, j) => {
          b.userData.subir(q.passo ? 1 : saida(k(0.3 + i * 0.25 + j * 0.2, 1.3)));
          b.userData.apagar(0.72 * (1 - clamp(foco(i))));
        }));
      },
    };
  }

  /* Três pilhas de mil amostras: duas surgem na hora; a do LDM cresce no ritmo de 15 segundos por segundo de cena. */
  function milAmostras() {
    const lado = 10;
    const passo = 0.3;
    const pilhas = TRES.map((gerador, i) => {
      const inst = instancias(P.cubo(0.26), plastico(corDe(gerador)), lado ** 3);
      for (let n = 0; n < lado ** 3; n++) {
        P.por(inst, n, [((n % lado) - 4.5) * passo, 0.3 + Math.floor(n / lado ** 2) * passo, ((Math.floor(n / lado) % lado) - 4.5) * passo]);
      }
      const molde = malha(new T.BoxGeometry(lado * passo, lado * passo, lado * passo).translate(0, 0.3 + (lado * passo) / 2 - 0.02, 0), P.vidro(corDe(gerador), 0.07), [0, 0, 0], false);
      const g = grupo(malha(bloco(3.8, 0.3, 3.8, 0.18), plastico(COR.branco)), inst, molde, P.rotulo(gerador, { px: 34, emPe: 30, pos: [0, 0.1, 2.1], centro: [0.5, 1] }),
        P.etiqueta(i === 2 ? "@3d.noventaA135" : "@3d.menosDeUm", { px: 34, emPe: 28, pos: [0, 3.7, 0], centro: [0.5, 0] }));
      g.position.x = (i - 1) * 4.6;
      return { g, inst };
    });
    return {
      g: grupo(...pilhas.map((p) => p.g), nome("@3d.milAmostras", 0, 4.7)), olhar: [[1.8, 7.6, 16], [0, 1.6, 0.4]],
      anima(k) {
        pilhas.forEach((p, i) => {
          const u = i === 2 ? k(0.6, 7.5) : k(0.6, 0.06);
          p.inst.count = Math.max(Math.round(u * lado ** 3), 1);
        });
      },
    };
  }

  D.cenas.custo = () => P.estacoes(minutosDeTreino(), milAmostras());

  /* ================= piso: o controle trivial e os vetores inéditos ================= */

  /* Médias de F1 lado a lado, com um plano no nível do controle quando ele faz parte da cena. */
  function mediasDeF1(linhas, titulo, piso) {
    const e = 0.06;
    const xs = P.fileira(linhas.length, 2.3);
    const barras = linhas.map(([gerador, v], i) => {
      const cor = gerador === "controle" ? COR.ouro : corDe(gerador);
      const b = P.barra({ h: v * e, cor, w: 1.7, d: 1.7, texto: () => `${D.idioma.numero(v, 1)}%`, px: 32, emPe: 26, acima: true });
      const chave = { controle: "@3d.controle", [REAL]: "@3d.reais" }[gerador] || gerador;
      b.position.set(xs[i], 0.3, 0);
      b.add(P.rotulo(chave, { px: 30, emPe: 26, pos: [0, -0.2, 1.6], centro: [0.5, 1] }));
      return b;
    });
    const g = grupo(placa(linhas.length * 2.3 + 0.6, 3), ...barras, P.etiqueta(titulo, { px: 32, emPe: 26, pos: [0, 100 * e + 1, -0.8], centro: [0.5, 0] }));
    if (piso) {
      const plano = P.teto(linhas.length * 2.3 + 0.4, 2.6, COR.ouro, 0.24);
      plano.position.y = 0.3 + piso * e;
      g.add(plano);
    }
    return {
      passos: piso ? 2 : 1, g, olhar: [[1.4, 7.2, 17.5], [0, 2.9, 0]],
      anima(k, q, foco) {
        barras.forEach((b, i) => {
          b.userData.subir(q.passo && piso ? 1 : saida(k(0.2 + i * 0.16, 1.3)));
          /* No primeiro passo, só o controle fica com a cor cheia. */
          if (piso) b.userData.apagar(linhas[i][0] === "controle" ? 0 : 0.7 * foco(0));
        });
      },
    };
  }

  D.cenas.piso = () => {
    const { medias, controle, ineditos } = D.dados;
    const ordem = [REAL, "TVAE", "VAE", "WGAN-GP", "LDM"];
    const todos = [...ordem.map((n) => [n, medias.completos[n]]), ["controle", controle.completos.media]];
    return P.estacoes(mediasDeF1(todos, "@3d.todosVetores", controle.completos.media), mediasDeF1(ordem.map((n) => [n, ineditos.completos[n]]), "@3d.soIneditos"));
  };
})();

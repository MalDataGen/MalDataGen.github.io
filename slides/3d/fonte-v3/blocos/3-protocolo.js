/* Cenas dos slides 17 a 19: a torre montada por ano, a torre sem uma das peças e o reconhecimento. */
(() => {
  "use strict";

  const D = window.Defesa;
  const P = D.pecas;
  if (!P) return;
  const { saida, elastico, clamp } = D.curvas;
  const { COR, bloco, malha, grupo, instancias, por, pintar, plastico, fosco, cena, vista } = P;

  const ANOS = [...new Set(P.TRABALHOS.map((t) => t.ano))];
  const OLHAR = [[4.4, 6.6, 16], [0, 3.6, 0]];

  /* ================= cada peça entra no ano em que o trabalho foi feito ================= */

  D.cenas.pecas = () => {
    const c = cena(...ANOS.map(() => vista(...OLHAR)));
    const torre = c.por(P.torre());
    const pecas = torre.userData.pecas;
    const casa = pecas.map((p) => p.position.y);
    const ordem = P.TRABALHOS.map((t, n) => n - P.TRABALHOS.findIndex((o) => o.ano === t.ano));
    const placas = ANOS.map((ano, i) => {
      const daqui = P.TRABALHOS.map((t, n) => n).filter((n) => P.TRABALHOS[n].ano === ano);
      const y0 = casa[daqui[0]];
      const y1 = casa[daqui[daqui.length - 1]] + P.PECA.h;
      const barra = malha(bloco(0.16, y1 - y0, 0.16, 0.05), plastico(COR.azul), [-2.9, y0, 1.2]);
      const nome = P.rotulo(ano, { px: 38, cor: "#00739a", pos: [-3.15, (y0 + y1) / 2, 1.2], centro: [1, 0.5] });
      c.por(barra, nome);
      return { barra, nome, i };
    });
    c.anima((q) => {
      torre.userData.montar(P.TRABALHOS.length);
      pecas.forEach((p, n) => {
        const i = ANOS.indexOf(P.TRABALHOS[n].ano);
        const k = saida(q.desde(i, 0.4 + ordem[n] * 0.55, 1.2));
        const lado = n % 2 ? 1 : -1;
        p.visible = k > 0.001;
        p.position.set(lado * (1 - k) * 9, casa[n] + (1 - k) * 2.5 + Math.sin(k * Math.PI) * 0.5, (1 - k) * 4);
        p.rotation.set(0, (1 - k) * lado * 0.9, 0);
      });
      torre.userData.moldar((n) => !pecas[n].visible || Math.abs(pecas[n].position.x) > 0.05);
      placas.forEach((o) => {
        const k = saida(q.desde(o.i, 0.2, 0.8));
        o.barra.visible = k > 0.01;
        o.barra.scale.y = Math.max(k, 0.001);
        o.nome.material.opacity = k;
      });
    });
    return c;
  };

  /* ================= e se um deles faltasse? ================= */

  D.cenas.falta = () => {
    const c = cena(...Array.from({ length: 8 }, () => vista([3, 6.4, 16], [0.8, 3.6, 0])));
    const torre = c.por(P.torre());
    const forca = P.TRABALHOS.map(() => 0);
    c.anima((q) => {
      forca.forEach((_, n) => {
        forca[n] = n < 8 ? q.foco(n, 0.9) : 0;
      });
      torre.userData.tirar(forca);
      /* Com uma peça a menos, a torre não fica firme. */
      const resto = Math.sin(q.t * 1.3) * 0.006;
      torre.userData.pecas.forEach((p, n) => {
        if (n > q.passo) p.rotation.z += resto * (n - q.passo);
      });
    });
    return c;
  };

  /* ================= produção e premiações ================= */

  /* 729 commits formam exatamente um cubo de 9 × 9 × 9. */
  function cuboCommits() {
    const n = 9;
    const inst = instancias(P.cubo(0.33), fosco(0xffffff), n ** 3);
    for (let i = 0; i < n ** 3; i++) pintar(inst, i, [0x00739a, 0x3a92b2, 0x74b1c8][(i * 7) % 3]);
    const erguer = (k) => {
      for (let i = 0; i < n ** 3; i++) {
        const y = Math.floor(i / 81);
        const u = saida(clamp(k * 10 - y));
        por(inst, i, [((i % 9) - 4) * 0.365, y * 0.365 + (1 - u) * 3, ((Math.floor(i / 9) % 9) - 4) * 0.365], u);
      }
    };
    return { g: inst, erguer };
  }

  function caixasRepositorios() {
    const inst = instancias(bloco(0.86, 0.7, 0.86, 0.12, 3), plastico(COR.tinta), 24);
    const erguer = (k) => {
      for (let i = 0; i < 24; i++) {
        const u = elastico(clamp((k * 27 - i) / 3));
        por(inst, i, [((i % 4) - 1.5) * 0.98, Math.floor(i / 12) * 0.78, ((Math.floor(i / 4) % 3) - 1) * 0.98], u);
      }
    };
    return { g: inst, erguer };
  }

  function seisTrofeus() {
    const itens = Array.from({ length: 6 }, (_, i) => {
      const t = P.trofeu([COR.ouro, COR.prata, COR.azulClaro][Math.floor(i / 2)], 0.78);
      t.position.set(((i % 3) - 1) * 1.45, 0, i < 3 ? 0.95 : -0.95);
      return t;
    });
    return { g: grupo(...itens), erguer: (k) => itens.forEach((t, i) => t.scale.setScalar(Math.max(0.78 * elastico(clamp(k * 7 - i)), 0.001))) };
  }

  function montes(c) {
    const folhas = P.folhas(20, 8, [2.3, 3]);
    const partes = [
      { g: folhas, erguer: folhas.userData.cair }, seisTrofeus(), caixasRepositorios(), cuboCommits(),
    ].map((p, i) => {
      /* Na fileira de trás, o nome fica em cima do monte, para não cair sobre os troféus. */
      const lugar = i < 2 ? { pos: [0, 0.2, 2.6], centro: [0.5, 1] } : { pos: [0, i === 2 ? 2.2 : 4, 0], centro: [0.5, 0] };
      const base = grupo(malha(bloco(5.1, 0.4, 4.9, 0.24), plastico(COR.branco)), p.g, P.etiqueta(`@producao.${i + 1}.p`, lugar));
      p.g.position.y += 0.4;
      base.position.set(i % 2 ? 2.9 : -2.9, 0, i < 2 ? 3.7 : -3.4);
      return { ...p, base };
    });
    const g = grupo(...partes.map((p) => p.base));
    c.por(g);
    c.anima((q) => {
      P.mostrar(g, q.foco(0));
      partes.forEach((p, i) => p.erguer(q.desde(0, 0.5 + i * 0.5, 2.4)));
    });
    return g;
  }

  /* Ouro para o melhor da categoria, prata para a menção honrosa, azul para o destaque. */
  const PREMIOS = [
    ["2024", [["medalha", COR.prata], ["medalha", COR.azulClaro], ["trofeu", COR.ouro], ["medalha", COR.azulClaro]]],
    ["2025", [["trofeu", COR.ouro], ["medalha", COR.prata]]],
  ];

  function podio([ano, lista], x) {
    const larg = lista.length * 2.7 + 0.8;
    const pecas = lista.map(([tipo, cor], i) => {
      const o = P[tipo](cor, 1.12);
      o.position.set((i - (lista.length - 1) / 2) * 2.7, 1.5, 0);
      return o;
    });
    const g = grupo(malha(bloco(larg, 1.5, 3, 0.18), plastico(COR.branco)), ...pecas,
      P.pintura(ano, { corpo: 0.86, cor: "#00739a", pos: [0, 0.75, 1.57] }));
    g.position.x = x;
    return { g, pecas };
  }

  D.cenas.producao = () => {
    const c = cena(vista([4, 13.5, 18.5], [0, 1.3, 0.2]), vista([31.2, 5.4, 15], [30, 2, 0]), vista([61.2, 5.4, 13], [60, 2, 0]));
    const g = montes(c);
    const podios = PREMIOS.map((o, i) => podio(o, 30 + i * 30));
    podios.forEach((p, k) => {
      c.por(p.g);
      c.anima((q) => {
        P.mostrar(p.g, q.foco(k + 1));
        p.pecas.forEach((o, i) => {
          o.scale.setScalar(Math.max(1.12 * elastico(q.desde(k + 1, 0.4 + i * 0.25, 1)), 0.001));
          o.rotation.y = Math.sin(q.t * 0.9 + i) * 0.3;
        });
      });
    });
    c.focos(g, podios[0].g, podios[1].g);
    return c;
  };
})();

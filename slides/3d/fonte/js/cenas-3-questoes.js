/* Cenas das questões: bússola, ligação RQ–H, hipóteses, contribuição e divisórias das quatro partes. */
(() => {
  "use strict";

  const T = window.THREE;
  const D = window.Defesa;
  const P = D.pecas;
  if (!P) return;
  const { fase, saida, suave, elastico, clamp, lerp } = D.curvas;
  const { COR, bloco, malha, grupo, plastico, fosco, cena, vista } = P;

  const GERADORES = [["WGAN-GP", COR.wgan], ["VAE", COR.vae], ["LDM", COR.ldm]];

  /* ================= questão central: a bússola indecisa ================= */

  function agulha() {
    const norte = malha(new T.ConeGeometry(0.42, 2.5, 4).rotateX(Math.PI / 2).translate(0, 0, 1.25), plastico(COR.vermelho));
    const sul = malha(new T.ConeGeometry(0.42, 2.5, 4).rotateX(-Math.PI / 2).translate(0, 0, -1.25), plastico(COR.branco));
    const g = grupo(norte, sul, malha(new T.SphereGeometry(0.34, 32, 20), P.metal(COR.ouro)));
    g.scale.set(1, 0.4, 1);
    return g;
  }

  /* A agulha hesita entre os três geradores: qual é útil, e a métrica sabe apontar? */
  D.cenas.bussola = () => {
    const c = cena(vista([1.8, 10.4, 16.2], [0, 1, 0]));
    const angulos = [-1.95, Math.PI, 1.95];
    const ponteiro = agulha();
    ponteiro.position.y = 0.95;
    const marcas = P.instancias(new T.BoxGeometry(0.09, 0.05, 0.42), fosco(COR.tinta), 36);
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      P.por(marcas, i, [Math.sin(a) * 3.05, 0.47, Math.cos(a) * 3.05], i % 9 ? 0.75 : 1.3, a);
    }
    c.por(malha(P.cilindro(3.7, 0.4), P.metal(COR.prata)), malha(P.cilindro(3.4, 0.46), plastico(COR.branco)), marcas, ponteiro);
    const estacoes = GERADORES.map(([nome, cor], i) => {
      const [x, z] = [Math.sin(angulos[i]) * 5.9, Math.cos(angulos[i]) * 5.4];
      const m = P.modulo(cor, [2.1, 1.1, 1.7]);
      m.position.set(x, 0.5, z);
      c.por(malha(P.cilindro(1.8, 0.5, 1.7), plastico(COR.branco), [x, 0, z]), m, P.etiqueta(nome, { pos: [x, 2, z], centro: [0.5, 0] }));
      return m;
    });
    const duvida = c.por(P.rotulo("?", { corpo: 1.9, cor: "#2560ff", pos: [0, 7.4, 0] }));
    c.anima((q) => {
      const ciclo = q.t / 2.2;
      const i = Math.floor(ciclo) % 3;
      const de = [angulos[i], angulos[(i + 1) % 3]];
      if (de[1] < de[0]) de[1] += Math.PI * 2;
      ponteiro.rotation.y = lerp(de[0], de[1], elastico(clamp((ciclo % 1) * 1.5)) * 0.92) + Math.sin(q.t * 5) * 0.05;
      estacoes.forEach((m, k) => {
        m.position.y = 0.5 + (k === (i + 1) % 3 ? Math.sin(clamp((ciclo % 1) * 1.6) * Math.PI) * 0.45 : 0);
      });
      duvida.position.y = 7.4 + Math.sin(q.t * 1.7) * 0.15;
    });
    return c;
  };

  /* ================= questões de pesquisa e hipóteses ================= */

  function no(texto, cor, [x, z], [w, h, d]) {
    const g = grupo(malha(bloco(w, h, d, 0.2), plastico(cor)), P.etiqueta(texto, { px: 36, pos: [0, h * 0.55, d / 2 + 0.1] }));
    g.position.set(x, 0, z);
    return g;
  }

  D.cenas.rqs = () => {
    const c = cena(vista([1, 11.5, 17.5], [0, 0.8, 0.4]));
    const LIGACOES = [[0, 0], [1, 1], [2, 2], [2, 3]];
    const zRq = [-4.2, -0.6, 3.6];
    const zH = [-4.8, -1.6, 1.8, 5];
    const rqs = zRq.map((z, i) => no(`RQ${i + 1}`, COR.azul, [-4, z], [2.8, 1.5, 2]));
    const hs = zH.map((z, i) => no(`H${i + 1}`, i < 2 ? COR.tinta : COR.ambar, [4.4, z], [2.2, 1.2, 1.8]));
    const fios = LIGACOES.map(([a, b]) => {
      const caminho = P.curva([[-2.6, 0.8, zRq[a]], [-0.8, 2.1, lerp(zRq[a], zH[b], 0.3)], [1.6, 2, lerp(zRq[a], zH[b], 0.75)], [3.3, 0.7, zH[b]]]);
      return { a, fio: P.tubo(caminho, 0.1, COR.azul), rio: P.fluxo(caminho, { n: 7, lado: 0.26, cor: COR.azul }) };
    });
    c.por(...rqs, ...hs, ...fios.flatMap((f) => [f.fio, f.rio]));
    c.por(P.rotulo("@3d.antes", { px: 27, fonte: "mono", pos: [4.6, 2.3, -5], centro: [0.5, 0] }), P.rotulo("@3d.exploratorias", { px: 27, fonte: "mono", pos: [4.4, 0, 6.1], centro: [0.5, 1] }));
    const apagaRq = rqs.map((g) => P.apagavel(g));
    const apagaH = hs.map((g) => P.apagavel(g));
    c.anima((q) => {
      rqs.forEach((g, i) => {
        apagaRq[i](0.8 * (1 - q.foco(i)));
        g.position.y = q.foco(i) * 0.35;
      });
      fios.forEach((f, i) => {
        f.fio.userData.crescer(saida(q.desde(f.a, 0.3, 1.1)));
        f.rio.userData.mover(q.t, q.foco(f.a), 0.3);
        apagaH[i](0.85 * (1 - q.foco(f.a)));
      });
    });
    return c;
  };

  /* ---------- H1: chegar perto do teto sem alcançá-lo ---------- */

  function estacaoTeto() {
    const alturas = [5.3, 5.7, 5];
    const barras = GERADORES.map(([nome, cor], i) => {
      const b = P.barra({ h: alturas[i], cor, w: 1.7, d: 1.7 });
      b.position.x = (i - 1) * 2.8;
      b.add(P.rotulo(nome, { pos: [0, 0, 1], centro: [0.5, 1] }));
      return b;
    });
    const vidro = P.teto(9.4, 4.2);
    vidro.position.y = 6.4;
    const g = grupo(...barras, vidro, P.etiqueta("@3d.refReal", { pos: [0, 6.5, -2.1], centro: [0.5, 0] }));
    return { g, anima: (q) => barras.forEach((b, i) => {
      const k = saida(q.desde(0, 0.5 + i * 0.25, 1.8));
      b.userData.altura(alturas[i] * k + Math.sin(q.t * 1.6 + i * 2) * 0.16 * k);
    }) };
  }

  /* ---------- H2: a ordem muda com a versão do dataset (médias de F1 do próprio deck) ---------- */

  function podio(chave, [x, z]) {
    const g = grupo(P.etiqueta(chave, { pos: [0, 0, 1.3], centro: [0.5, 1] }));
    [[0, 2.6, "1"], [-1.75, 1.9, "2"], [1.75, 1.2, "3"]].forEach(([dx, h, n]) => {
      g.add(malha(bloco(1.65, h, 1.9, 0.12), plastico(COR.branco), [dx, 0, 0]));
      g.add(P.rotulo(n, { corpo: 0.66, cor: "#4d5d7e", pos: [dx, h - 0.6, 1.05] }));
    });
    g.position.set(x, 0, z);
    return g;
  }

  /* As duas versões em pódios próprios: a completa atrás, a reduzida na frente. */
  const PODIOS = [[-1.1, -4.2], [1.1, 3.4]];

  function estacaoRanking() {
    const degrau = [[0, 2.6], [-1.75, 1.9], [1.75, 1.2]];
    const ordemCompleta = [1, 0, 2];
    const ordemReduzida = [0, 2, 1];
    const pecas = GERADORES.map(([nome, cor], i) => {
      const m = P.modulo(cor, [1.35, 0.8, 1.2]);
      m.add(P.rotulo(nome, { px: 27, pos: [0, 0.95, 0], centro: [0.5, 0] }));
      return { m, de: degrau[ordemCompleta[i]], para: degrau[ordemReduzida[i]] };
    });
    const g = grupo(podio("@3d.completa", PODIOS[0]), podio("@3d.reduzida", PODIOS[1]), ...pecas.map((p) => p.m));
    return { g, anima: (q) => pecas.forEach((p, i) => {
      const ida = q.passo === 1 ? suave(clamp(Math.sin((q.tp - 1.4) * 0.7) * 1.8 + 0.4)) : 0;
      const k = clamp(ida + (i - 1) * 0.12 * Math.sin(ida * Math.PI));
      const [[x0, z0], [x1, z1]] = PODIOS;
      p.m.position.set(lerp(x0 + p.de[0], x1 + p.para[0], k), lerp(p.de[1], p.para[1], k) + Math.sin(k * Math.PI) * (1.6 + i * 0.7), lerp(z0, z1, k));
    }) };
  }

  /* ---------- H3: menor distância não significa maior utilidade ---------- */

  function estacaoTrilha() {
    const caminho = P.curva([[-5.6, 2.6, 0], [-3.8, 1.3, 0.3], [-1.4, 4.2, 0], [1.2, 2.2, -0.3], [3.2, 3.9, 0], [5.6, 1.6, 0]]);
    const trilho = P.tubo(caminho, 0.13, COR.azul, 160);
    const bola = malha(new T.SphereGeometry(0.45, 36, 24), P.metal(COR.ouro));
    const g = grupo(trilho, bola, P.tubo(P.curva([[-6, 0.1, 2], [6.2, 0.1, 2]]), 0.05, COR.tinta), P.tubo(P.curva([[-6, 0.1, 2], [-6, 5.4, 2]]), 0.05, COR.tinta));
    for (let i = 0; i < 9; i++) {
      const p = caminho.getPointAt(i / 8);
      g.add(malha(P.cilindro(0.06, p.y), P.metal(COR.prata), [p.x, 0, p.z]));
    }
    g.add(P.rotulo("@3d.eixoDistancia", { pos: [6.2, 0, 2.2], centro: [1, 1] }), P.rotulo("@3d.eixoUtilidade", { pos: [-6.2, 5.5, 2], centro: [0, 0] }));
    g.add(P.rotulo("@3d.ilustracao", { px: 26, fonte: "mono", cor: "#4d5d7e", pos: [6.2, 5.5, 2], centro: [1, 0] }));
    return { g, anima(q) {
      trilho.userData.crescer(saida(q.desde(2, 0.3, 1.6)));
      const p = caminho.getPointAt(0.5 - 0.5 * Math.cos(q.t * 0.55));
      bola.position.set(p.x, p.y + 0.56, p.z);
      bola.rotation.z = -p.x * 1.6;
    } };
  }

  /* ---------- H4: plausível, mas repetido ---------- */

  const FORMAS = [
    () => new T.BoxGeometry(0.85, 0.85, 0.85), () => new T.SphereGeometry(0.5, 32, 20), () => new T.ConeGeometry(0.55, 1, 32),
    () => new T.TorusGeometry(0.38, 0.15, 16, 40), () => new T.OctahedronGeometry(0.6), () => new T.CylinderGeometry(0.42, 0.42, 0.9, 32),
    () => new T.DodecahedronGeometry(0.55), () => new T.TetrahedronGeometry(0.7), () => new T.TorusKnotGeometry(0.32, 0.11, 80, 12),
  ];

  function estante(indices, cor, chave, x) {
    const g = grupo(malha(bloco(4.9, 0.4, 4.9, 0.2), plastico(COR.branco)), P.etiqueta(chave, { pos: [0, 0.1, 2.6], centro: [0.5, 0.9] }));
    const pecas = indices.map((f, i) => {
      const m = malha(FORMAS[f](), plastico(cor), [((i % 3) - 1) * 1.5, 1.15, (Math.floor(i / 3) - 1) * 1.5]);
      g.add(m);
      return m;
    });
    g.position.x = x;
    return { g, pecas };
  }

  function estacaoFormas() {
    const a = estante([0, 1, 2, 3, 4, 5, 6, 7, 8], COR.vermelho, "@3d.realDiverso", -3.1);
    const b = estante([0, 1, 2, 1, 2, 0, 2, 0, 1], COR.azul, "@3d.sinteticoRepetido", 3.1);
    return { g: grupo(a.g, b.g), anima: (q) => [...a.pecas, ...b.pecas].forEach((m, i) => {
      m.scale.setScalar(Math.max(elastico(q.desde(3, 0.3 + i * 0.07, 0.9)), 0.001));
      m.rotation.set(0.35, q.t * 0.6 + i, 0);
    }) };
  }

  D.cenas.hipoteses = () => {
    const VAO = 30;
    const estacoes = [estacaoTeto(), estacaoRanking(), estacaoTrilha(), estacaoFormas()];
    const poses = [[2, 7.4, 17.5, 3.2], [1.6, 11.5, 15, 1.4], [1, 6.4, 18.5, 2.4], [1.5, 9.4, 16, 0.9]];
    const c = cena(...poses.map(([x, y, z, alvo], i) => vista([i * VAO + x, y, z], [i * VAO, alvo, 0])));
    estacoes.forEach((e, i) => {
      e.g.position.x = i * VAO;
      c.por(e.g);
      c.anima(e.anima);
    });
    c.focos(...estacoes.map((e) => e.g));
    return c;
  };

  /* ================= contribuição: mesma quantidade nos dois pratos ================= */

  D.cenas.contribuicao = () => {
    const c = cena(vista([1.6, 7.4, 15.5], [0, 2.7, 0]));
    const b = P.balanca(3.4, 6);
    const [esq, dir] = b.userData.pratos;
    const lotes = [[esq, COR.azul], [dir, COR.vermelho]].map(([p, cor]) => {
      const l = P.pilha(27, { cor, tam: 0.56 });
      l.position.y = p.userData.nivel;
      p.add(l);
      return l;
    });
    c.por(b, P.etiqueta("@3d.nSintetico", { px: 34, pos: [-3.4, 0.4, 2.4] }), P.etiqueta("@3d.nReal", { px: 34, pos: [3.4, 0.4, 2.4] }));
    c.anima((q) => {
      lotes.forEach((l, i) => l.userData.encher(fase(q.t, 0.4 + i * 0.5, 2.4)));
      const repouso = -0.09 * elastico(fase(q.t, 2.6, 2.2));
      b.userData.inclinar(repouso + Math.sin(q.t * 1.1) * 0.025);
    });
    return c;
  };

  /* ================= divisórias das quatro partes ================= */

  function parteUtilidade() {
    const g = grupo();
    [2.5, 2.7, 2.35].forEach((h, i) => {
      const b = P.barra({ h, cor: GERADORES[i][1], w: 0.9, d: 0.9 });
      b.position.x = (i - 1) * 1.25;
      g.add(b);
    });
    const vidro = P.teto(4.2, 2.2);
    vidro.position.y = 3.05;
    g.add(vidro);
    return g;
  }

  function parteSelecao() {
    const p = P.peneira(3.2, 7);
    p.position.y = 1.9;
    const cima = P.pilha(36, { cor: COR.cinza, tam: 0.38, porLado: 4 });
    cima.position.y = 2;
    const baixo = P.pilha(5, { cor: COR.azul, tam: 0.38 });
    const pes = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => malha(bloco(0.2, 1.7, 0.2, 0.05), plastico(COR.tinta), [x * 1.6, 0, z * 1.6]));
    return grupo(p, cima, baixo, ...pes);
  }

  function parteQualidade() {
    const { Real, VAE } = D.dados.matrizes;
    const corte = (m) => m.filter((_, i) => i % 7 === 0).map((l) => [...l].filter((_, j) => j % 7 === 0 && j < 130).join(""));
    const a = P.matriz(corte(Real), { celula: 0.15, altura: 0.24, cor: COR.vermelho });
    const b = P.matriz(corte(VAE), { celula: 0.15, altura: 0.24, cor: COR.vae });
    a.position.set(-1.75, 0, 0);
    b.position.set(1.75, 0, 0);
    const regua = malha(bloco(3.5, 0.12, 0.6, 0.06), plastico(COR.ambar), [0, 1.1, 0]);
    return grupo(a, b, regua);
  }

  D.cenas.partes = () => {
    const VAO = 13;
    const c = cena(...[0, 1, 2, 3].map((i) => vista([i * VAO + 1.2, 6.6, 13.6], [i * VAO, 1.9, 0])));
    c.por(P.solto(P.tubo(P.curva([[-14, 0.06, 0.6], [VAO * 1.5, 0.06, 0.6], [VAO * 3 + 14, 0.06, 0.6]]), 0.14, COR.azulClaro, 90)));
    const objetos = [P.doisModulos(), parteUtilidade(), parteSelecao(), parteQualidade()];
    c.focos(...objetos.map((o, i) => {
      const g = grupo(malha(bloco(6, 0.9, 4.8, 0.24), plastico(COR.branco)), o, P.rotulo(String(i + 1), { corpo: 0.62, cor: "#2560ff", pos: [0, 0.48, 2.55] }));
      o.position.y += 0.9;
      g.position.x = i * VAO;
      const apagar = P.apagavel(o);
      const y0 = o.position.y;
      c.por(g);
      c.anima((q) => {
        const foco = q.foco(i);
        apagar(0.85 * (1 - foco));
        o.position.y = y0 + foco * (0.3 + Math.sin(q.t * 1.2) * 0.08);
        o.rotation.y = foco * Math.sin(q.t * 0.5) * 0.22;
      });
      return g;
    }));
    return c;
  };

  Object.assign(P, { GERADORES });
})();

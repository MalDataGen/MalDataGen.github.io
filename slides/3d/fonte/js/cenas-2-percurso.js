/* Cenas do percurso: linha do tempo, números, premiações e a escada das questões. */
(() => {
  "use strict";

  const T = window.THREE;
  const D = window.Defesa;
  const P = D.pecas;
  if (!P) return;
  const { fase, saida, suave, elastico, clamp, lerp } = D.curvas;
  const { COR, bloco, malha, grupo, instancias, por, pintar, plastico, fosco, cena, vista } = P;

  /* ================= linha do tempo ================= */

  function janela() {
    const g = grupo(malha(bloco(3, 0.14, 2, 0.12), plastico(COR.branco)), malha(bloco(3, 0.05, 0.34, 0.06), plastico(COR.tinta), [0, 0.13, -0.82]));
    [COR.vermelho, COR.ambar, COR.verde].forEach((cor, i) => g.add(malha(new T.SphereGeometry(0.07, 12, 8), fosco(cor), [-1.28 + i * 0.22, 0.2, -0.82], false)));
    [1.1, 1.7, 0.8].forEach((w, i) => g.add(malha(bloco(w, 0.06, 0.22, 0.05), plastico(i === 1 ? COR.azul : COR.azulClaro), [-1.25 + w / 2, 0.14, -0.35 + i * 0.42])));
    g.add(malha(bloco(0.7, 0.06, 1.05, 0.05), plastico(COR.azul), [0.95, 0.14, 0.1]));
    const em = grupo(g);
    g.rotation.x = Math.PI / 2 - 0.12;
    g.position.y = 1.5;
    return em;
  }

  function doisModulos() {
    const g = grupo();
    [[COR.wgan, -1, 0], [COR.vae, 1, 0], [COR.ldm, -1, 1.05], [COR.sdv, 1, 1.05]].forEach(([cor, x, y]) => {
      const m = P.modulo(cor, [1.85, 1, 1.5]);
      m.position.set(x, y, 0);
      g.add(m);
    });
    return g;
  }

  function tresLivros() {
    const g = grupo();
    [COR.azul, COR.tinta, COR.ambar].forEach((cor, i) => {
      const l = P.livro(cor, [2.4 - i * 0.2, 0.5, 1.8 - i * 0.12]);
      l.position.y = i * 0.5;
      l.rotation.y = 0.12 - i * 0.16;
      g.add(l);
    });
    return g;
  }

  function duasMedalhas() {
    const a = P.medalha(COR.prata, 0.86);
    const b = P.medalha(COR.azulClaro, 0.86);
    a.position.x = -0.9;
    b.position.x = 0.9;
    return grupo(a, b);
  }

  function papeisTune3() {
    const f = P.folhas(9, 5, [1.7, 2.2]);
    f.position.x = -0.8;
    const g = grupo(f);
    [0.4, 1.0, 1.6].forEach((x, i) => {
      g.add(malha(bloco(0.16, 2.2, 0.16, 0.05), plastico(COR.cinza), [x + 0.3, 0, 0]));
      g.add(malha(bloco(0.46, 0.3, 0.46, 0.1), plastico(COR.azul), [x + 0.3, 0.5 + ((i * 7) % 5) * 0.32, 0]));
    });
    return g;
  }

  function revista() {
    const l = P.livro(COR.azul, [2, 0.34, 2.7]);
    l.rotation.x = Math.PI / 2 - 0.2;
    l.position.set(0, 1.35, 0.3);
    return grupo(l, P.rotulo("JBCS", { corpo: 0.52, cor: "#ffffff", pos: [0, 1.9, 0.75] }));
  }

  function peneiraPequena() {
    const p = P.peneira(2.5, 6);
    p.position.y = 1.4;
    const muitos = P.pilha(27, { cor: COR.cinza, tam: 0.34 });
    muitos.position.y = 1.5;
    const poucos = P.pilha(4, { cor: COR.azul, tam: 0.34, porLado: 2 });
    return grupo(p, muitos, poucos);
  }

  function barrasBenchmark() {
    const g = grupo();
    [COR.wgan, COR.vae, COR.ldm, COR.sdv].forEach((cor, i) => {
      for (let k = 0; k < 2; k++) {
        const b = P.barra({ h: [1.9, 2, 1.8, 2.15][i] - k * 0.25, cor, w: 0.5, d: 0.5 });
        b.position.set((i - 1.5) * 0.75, 0, 0.4 - k * 0.8);
        g.add(b);
      }
    });
    return g;
  }

  function bandeira() {
    const pano = new T.PlaneGeometry(1.7, 1, 12, 4);
    const p = pano.getAttribute("position");
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) + 0.85) * 3) * 0.12);
    pano.computeVertexNormals();
    const mat = plastico(COR.ambar).clone();
    mat.side = T.DoubleSide;
    return grupo(malha(P.cilindro(0.07, 3.2), P.metal(COR.prata)), malha(pano, mat, [0.88, 2.6, 0]),
      malha(bloco(2.4, 0.5, 2, 0.1), plastico(COR.branco)), malha(bloco(1.4, 0.95, 1.6, 0.1), plastico(COR.tinta), [-0.9, 0, 0]));
  }

  const MARCOS = [P.capelo, tresLivros, duasMedalhas, janela, doisModulos, () => P.trofeu(COR.ouro, 1.25), papeisTune3, revista,
    peneiraPequena, barrasBenchmark, bandeira];
  const VAO = 8.6;

  /* A câmera percorre a estrada; cada marco ganha cor quando chega a sua vez. */
  D.cenas.linha = () => {
    const lugar = (i) => [i * VAO, 0, Math.sin(i * 1.15) * 1.3];
    const c = cena(...MARCOS.map((_, i) => {
      const [x, , z] = lugar(i);
      return vista([x + 0.8, 5.6, z + 12.5], [x, 1.7, z]);
    }));
    const pontos = [[-VAO * 1.5, 0.06, 0], ...MARCOS.map((_, i) => lugar(i)).map(([x, , z]) => [x, 0.06, z]), [VAO * 11.5, 0.06, 0]];
    const estrada = P.tubo(P.curva(pontos), 0.16, COR.claro, 240);
    const feita = P.tubo(P.curva(pontos), 0.2, COR.azul, 240);
    c.por(P.solto(estrada), P.solto(feita));
    const marcos = MARCOS.map((criar, i) => montarMarco(criar(), lugar(i), i));
    marcos.forEach((m) => {
      c.por(m.g);
      c.anima(m.anima);
    });
    c.focos(...marcos.map((m) => m.g));
    c.anima((q) => {
      const antes = Math.max(q.passo - 1, 0);
      const k = lerp(antes, q.passo, suave(fase(q.tp, 0.1, 1.2)));
      feita.userData.crescer((k + 1.5) / 13);
    });
    return c;
  };

  function montarMarco(objeto, [x, , z], i) {
    const g = grupo(objeto);
    g.position.y = 0.4;
    const apagar = P.apagavel(g);
    const base = malha(P.cilindro(1.95, 0.4, 1.85), plastico(COR.branco));
    const aro = P.anel(COR.azul, 2);
    const marco = grupo(base, g, aro, P.etiqueta(`@linha.${i + 1}.curto`, { fonte: "mono", pos: [0, 0.1, 2], centro: [0.5, 0.8] }));
    marco.position.set(x, 0, z);
    const anima = (q) => {
      const perto = Math.abs(q.passo - i) <= 2;
      marco.visible = perto;
      if (!perto) return;
      const foco = q.foco(i);
      apagar(i > q.passo ? 0.85 : 0.35 * (1 - foco));
      g.position.y = 0.4 + foco * (0.35 + Math.sin(q.t * 1.3) * 0.07);
      g.rotation.y = foco * Math.sin(q.t * 0.6) * 0.28;
      P.pulsar(aro, q.passo === i ? fase(q.tp, 0.9, 1.2) : 0, 1.9);
    };
    return { g: marco, anima };
  }

  /* ================= trajetória em números ================= */

  function cuboCommits() {
    const n = 9;
    const inst = instancias(P.cubo(0.33), fosco(0xffffff), n ** 3);
    for (let i = 0; i < n ** 3; i++) pintar(inst, i, [0x2560ff, 0x4d7dff, 0x7ea1ff][(i * 7) % 3]);
    /* 729 commits formam exatamente um cubo de 9 × 9 × 9. */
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
    const inst = instancias(bloco(0.86, 0.7, 0.86, 0.12), plastico(COR.azul), 24);
    const erguer = (k) => {
      for (let i = 0; i < 24; i++) {
        const u = elastico(clamp((k * 27 - i) / 3));
        por(inst, i, [((i % 4) - 1.5) * 0.98, Math.floor(i / 12) * 0.78, ((Math.floor(i / 4) % 3) - 1) * 0.98], u);
      }
    };
    return { g: inst, erguer };
  }

  function seteTrofeus() {
    const g = grupo();
    const itens = Array.from({ length: 7 }, (_, i) => {
      const t = P.trofeu(i ? COR.prata : COR.ouro, 0.72);
      const a = (i / 6) * Math.PI * 2;
      if (i) t.position.set(Math.cos(a) * 1.45, 0, Math.sin(a) * 1.45);
      else t.position.y = 0.6;
      g.add(t);
      return t;
    });
    g.add(malha(P.cilindro(0.6, 0.6), plastico(COR.branco)));
    return { g, erguer: (k) => itens.forEach((t, i) => t.scale.setScalar(Math.max(0.72 * elastico(clamp(k * 8 - i)), 0.001))) };
  }

  D.cenas.numeros = () => {
    const c = cena(vista([4, 13.5, 18.5], [0, 1.3, 0.2]));
    const pilhaFolhas = P.folhas(20, 8, [2.3, 3]);
    const partes = [
      { g: pilhaFolhas, erguer: pilhaFolhas.userData.cair, chave: "@numeros.1.p" },
      { ...seteTrofeus(), chave: "@numeros.2.p" },
      { ...caixasRepositorios(), chave: "@numeros.3.p" },
      { ...cuboCommits(), chave: "@numeros.4.p" },
    ];
    partes.forEach((p, i) => {
      /* Na fileira de trás, o nome fica em cima do monte, para não cair sobre os troféus. */
      const lugar = i < 2 ? { pos: [0, 0.2, 2.6] } : { pos: [0, i === 2 ? 2.2 : 4, 0], centro: [0.5, 0] };
      const base = grupo(malha(bloco(5.1, 0.4, 4.9, 0.24), plastico(COR.branco)), p.g, P.etiqueta(p.chave, lugar));
      p.g.position.y += 0.4;
      /* Os montes altos ficam atrás, para não esconder os baixos. */
      base.position.set(i % 2 ? 2.9 : -2.9, 0, i < 2 ? 3.7 : -3.4);
      c.por(base);
      c.anima((q) => p.erguer(fase(q.t, 0.5 + i * 0.5, 2.6)));
    });
    return c;
  };

  /* ================= premiações ================= */

  /* Ouro = melhor da categoria; prata = menção honrosa; azul = destaque. */
  const PREMIOS = {
    2025: [["trofeu", COR.ouro], ["medalha", COR.prata], ["medalha", COR.prata]],
    2024: [["trofeu", COR.ouro], ["medalha", COR.prata], ["medalha", COR.azulClaro], ["medalha", COR.azulClaro]],
  };

  function degrauPremios(ano, alturaBase) {
    const lista = PREMIOS[ano];
    const larg = lista.length * 3 + 0.4;
    const pecas = lista.map(([tipo, cor], i) => {
      const o = P[tipo](cor, 1.12);
      o.position.set((i - (lista.length - 1) / 2) * 3, alturaBase, 0);
      return o;
    });
    const g = grupo(malha(bloco(larg, alturaBase, 3, 0.18), plastico(COR.branco)), ...pecas);
    g.add(P.rotulo(ano, { corpo: 0.72, cor: "#2560ff", pos: [0, alturaBase * 0.52, 1.7] }));
    return { g, pecas, apagar: P.apagavel(g) };
  }

  D.cenas.premios = () => {
    const c = cena(vista([0.6, 6, 15.5], [0, 2.1, 1.8]), vista([0.6, 8.4, 16], [0, 3.4, -1.6]));
    const frente = degrauPremios("2025", 1.3);
    const fundo = degrauPremios("2024", 2.4);
    frente.g.position.z = 2.6;
    fundo.g.position.z = -2;
    c.por(frente.g, fundo.g);
    c.focos(frente.g, fundo.g);
    c.anima((q) => {
      [frente, fundo].forEach((d, k) => {
        const foco = q.foco(k);
        d.apagar(0.8 * (1 - foco));
        /* Na vez de 2024, a fileira da frente se recolhe no chão. */
        if (k === 0) d.g.scale.y = Math.max(1 - q.foco(1), 0.001);
        d.g.visible = d.g.scale.y > 0.02;
        d.pecas.forEach((p, i) => {
          const u = k ? 1 : elastico(fase(q.t, 0.5 + i * 0.3, 1));
          p.scale.setScalar(Math.max(1.12 * u, 0.001));
          p.rotation.y = foco * Math.sin(q.t * 0.9 + i) * 0.4;
        });
      });
    });
    return c;
  };

  /* ================= escada das quatro questões ================= */

  function duplaCGAN() {
    const a = malha(bloco(0.9, 1.1, 0.9, 0.14), plastico(COR.azul), [-0.8, 0, 0]);
    const b = malha(bloco(0.9, 1.1, 0.9, 0.14), plastico(COR.tinta), [0.8, 0, 0]);
    const vai = P.fluxo(P.curva([[-0.8, 1.2, 0], [0, 1.9, 0], [0.8, 1.2, 0]]), { n: 5, lado: 0.17, cor: COR.azul });
    return { g: grupo(a, b, vai), anima: (t) => vai.userData.mover(t, 1, 0.3) };
  }

  function seisDatasets() {
    const inst = instancias(bloco(0.62, 0.62, 0.62, 0.1), plastico(COR.azul), 6);
    return { g: inst, anima: (t) => {
      for (let i = 0; i < 6; i++) por(inst, i, [((i % 3) - 1) * 0.78, 0.04 + Math.sin(t * 1.4 + i) * 0.04, i < 3 ? -0.42 : 0.42]);
    } };
  }

  const parado = (g, escala = 1) => {
    g.scale.setScalar(escala);
    return { g, anima: () => {} };
  };

  /* Questões (passos 0 a 3) e respostas (passos 4 a 8) usam a mesma escada. */
  D.cenas.escada = () => {
    const X = (i) => -4.65 + i * 3.1;
    const topo = (i) => 1.25 + i * 1.05;
    const olhar = (i, dz = 15) => vista([X(i) * 0.45 + 2, topo(i) + 5.4, dz], [X(i) * 0.5, topo(i) * 0.75 + 0.9, 0]);
    const vistas = [0, 1, 2, 3].map((i) => olhar(i, 16));
    const c = cena(...vistas, ...vistas, vista([2, 8.4, 18], [0, 2.8, 0]));
    const objetos = [duplaCGAN(), seisDatasets(), parado(doisModulos(), 0.62), parado(barrasBenchmark(), 0.78)];
    const degraus = objetos.map((o, i) => montarDegrau(c, o, i, X(i), topo(i)));
    const bola = c.por(malha(new T.SphereGeometry(0.42, 40, 24), P.metal(COR.ouro)));
    c.anima((q) => {
      const alvo = q.passo > 3 ? 3 : q.passo;
      const de = q.passo > 3 ? 3 : Math.max(alvo - 1, 0);
      const k = suave(fase(q.tp, 0.2, 0.9));
      bola.position.set(lerp(X(de), X(alvo), k), lerp(topo(de), topo(alvo), k) + 0.42 + Math.sin(k * Math.PI) * 1.8, 1.55);
      degraus.forEach((d) => d(q));
    });
    return c;
  };

  function montarDegrau(c, objeto, i, x, topo) {
    const corpo = malha(bloco(2.95, topo, 4.4, 0.14), plastico(COR.branco), [x, 0, 0]);
    const faixa = malha(new T.BoxGeometry(2.5, 0.05, 0.12), fosco(COR.azul), [x, topo + 0.01, 2.02], false);
    objeto.g.position.set(x, topo, -0.55);
    const apagar = P.apagavel(objeto.g);
    const selo = i === 3 ? meioSelo() : P.visto(COR.verde, 0.95);
    selo.position.set(x, topo + 3.1, -0.4);
    const rotulo = P.rotulo(`@questoes.${i + 1}.id`, { corpo: 0.56, cor: "#2560ff", pos: [x, topo * 0.5, 2.4] });
    c.por(corpo, faixa, objeto.g, selo, rotulo);
    return (q) => {
      const resposta = q.passo >= 4;
      const foco = resposta ? Math.max(q.foco(i + 4), q.passo === 8 ? 1 : 0) : q.foco(i);
      apagar(0.8 * (1 - Math.max(foco, !resposta && i < q.passo ? 0.55 : 0, resposta && i + 4 < q.passo ? 0.55 : 0)));
      objeto.anima(q.t);
      const u = resposta ? elastico(q.desde(i + 4, 0.7, 1.1)) : 0;
      selo.scale.setScalar(Math.max(0.95 * u, 0.001));
      selo.rotation.y = Math.sin(q.t * 1.2 + i) * 0.35;
    };
  }

  /* Metade âmbar: a quarta questão foi respondida em parte. */
  function meioSelo() {
    const disco = malha(new T.TorusGeometry(0.55, 0.09, 16, 48), plastico(COR.ambar));
    const meio = malha(new T.CylinderGeometry(0.5, 0.5, 0.14, 40, 1, false, 0, Math.PI).rotateX(Math.PI / 2), plastico(COR.ambar));
    return grupo(disco, meio);
  }

  Object.assign(P, { doisModulos, barrasBenchmark, meioSelo });
})();

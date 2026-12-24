/* Cenas dos slides 1 a 6: capa, problema, dados, pergunta, questões e linha do tempo. */
(() => {
  "use strict";

  const T = window.THREE;
  const D = window.Defesa;
  const P = D.pecas;
  if (!P) return;
  const { fase, saida, suave, elastico, quique, clamp } = D.curvas;
  const { COR, bloco, malha, grupo, instancias, por, pintar, misturar, plastico, fosco, cena, vista } = P;

  /* ================= capa e encerramento ================= */

  /* Uma linha e uma coluna a cada três do mapa real mostrado no slide 37. */
  const recorte = (linhas) => linhas.filter((_, i) => i % 3 === 0).map((l) => [...l].filter((_, j) => j % 3 === 0 && j < 135).join(""));

  /* Da tabela real (escura) sai um fluxo que atravessa o gerador e monta a sintética (azul). */
  D.cenas.capa = () => {
    const geral = vista([1.5, 9.4, 17.4], [0, 1.9, 0]);
    const c = cena(geral, vista([-1.5, 9.8, 17.8], [0, 1.9, 0]));
    const { Real, "WGAN-GP": sintetica } = D.dados.mapa;
    const real = P.matriz(recorte(Real), { celula: 0.125, altura: 0.2, cor: COR.tinta });
    const falsa = P.matriz(recorte(sintetica), { celula: 0.125, altura: 0.2, cor: COR.azul });
    real.position.set(-3.9, 0, 1.5);
    real.rotation.y = 0.32;
    falsa.position.set(4, 0, -1.5);
    falsa.rotation.y = 0.32;
    const gerador = P.anelGerador();
    gerador.position.set(0.1, 4.1, -0.2);
    gerador.rotation.y = Math.PI / 2 - 0.35;
    c.por(real, falsa, gerador);
    c.por(P.etiqueta("@3d.real", { pos: [-4.7, 0.3, 5] }), P.etiqueta("@3d.sintetico", { pos: [5.1, 0.3, 2.1] }));
    const rios = [-0.55, 0, 0.55].map((dz, i) => {
      const caminho = P.curva([[-3.9 + dz, 0.4, 1.5 + dz * 2], [-2.6, 3.1 + dz * 0.4, 0.9 + dz], [0.1, 4.1 + dz * 0.8, -0.2 + dz * 0.5],
        [2.7, 3.2 + dz * 0.4, -0.9 - dz], [4 - dz, 0.4, -1.5 - dz * 2]]);
      return c.por(P.fluxo(caminho, { n: 20 + i * 3, lado: 0.2, cor: COR.tinta, corFim: COR.azul }));
    });
    c.anima((q) => {
      const fim = q.passo > 0;
      real.userData.revelar(fim ? 1 : fase(q.t, 0.2, 2));
      falsa.userData.revelar(fim ? 1 : fase(q.t, 2.4, 6));
      rios.forEach((r, i) => r.userData.mover(q.t + i * 1.7, fase(q.t, 1, 1.4)));
      gerador.userData.giro.rotation.z = q.t * 0.35;
      gerador.position.y = 4.1 + Math.sin(q.t * 0.8) * 0.08;
    });
    return c;
  };

  /* ================= o problema: quatro estações e uma saída ================= */

  /* Andamento de uma estação: prévia na vista geral e repetição quando chega a sua vez. */
  const andamento = (q, passo, dur) => (q.passo === 0 ? fase(q.t, 0.8, dur) : q.desde(passo, 0.5, dur));

  /* 200 lajotas = 200 dias de consultas para rotular 50 mil aplicativos (250 por dia). */
  function estacaoDias() {
    const dias = P.lajotas(200, 20, { passo: 0.57 });
    dias.position.y = 0.3;
    return {
      g: grupo(malha(bloco(12, 0.3, 6.5, 0.2), plastico(COR.branco)), dias),
      anima: (q) => dias.userData.acender(suave(andamento(q, 1, 4.5))),
    };
  }

  /* Prato da direita: os malwares reais e, no fim, os sintéticos que faltavam. */
  function pratoMisto(reais, total) {
    const inst = instancias(bloco(0.5, 0.5, 0.5, 0.08), fosco(0xffffff), total);
    for (let i = 0; i < total; i++) pintar(inst, i, i < reais ? COR.vermelho : COR.azul);
    inst.userData.encher = (kReal, kSint) => {
      for (let i = 0; i < total; i++) {
        const u = i < reais ? clamp(kReal * (reais + 1) - i) : clamp(kSint * (total - reais + 2) - (i - reais), 0, 2) / 2;
        const alto = Math.floor(i / 9) * 0.54 + (1 - saida(u)) * 4;
        por(inst, i, [((i % 3) - 1) * 0.54, alto, ((Math.floor(i / 3) % 3) - 1) * 0.54], u > 0 ? 1 : 0);
      }
    };
    return inst;
  }

  /* 17 benignos contra 2 malwares: 8,5 para 1, no AndroCrawl. No passo 5, os sintéticos equilibram. */
  function estacaoBalanca() {
    const b = P.balanca(2.9, 5.2);
    const [esq, dir] = b.userData.pratos;
    const benignos = P.pilha(17, { cor: COR.cinza, tam: 0.5 });
    const maus = pratoMisto(2, 17);
    benignos.position.y = esq.userData.nivel;
    maus.position.y = dir.userData.nivel;
    esq.add(benignos);
    dir.add(maus);
    const novos = P.etiqueta("@3d.maisSinteticos", { cor: "#00739a", pos: [2.9, 4.35, 0], centro: [0.5, 0] });
    return {
      g: grupo(b, P.etiqueta("@3d.benignos", { pos: [-2.9, 0.4, 2.2] }), P.etiqueta("@3d.malware", { pos: [2.9, 0.4, 2.2] }), novos),
      anima(q) {
        const k = andamento(q, 2, 4);
        const s = q.desde(5, 0.9, 3.4);
        benignos.userData.encher(clamp(k * 1.8));
        maus.userData.encher(clamp(k * 1.8), s);
        b.userData.inclinar(0.33 * elastico(clamp(k * 1.6 - 0.6)) * (1 - suave(s)));
        novos.material.opacity = q.passo === 5 ? clamp(s * 4 - 1.5) : 0;
      },
    };
  }

  function formasMalware() {
    const mat = plastico(COR.vermelho);
    const espinhos = grupo(malha(new T.IcosahedronGeometry(0.55, 0), mat));
    const eixos = new T.IcosahedronGeometry(1, 0).getAttribute("position");
    for (let i = 0; i < eixos.count; i += 3) {
      const e = malha(new T.ConeGeometry(0.16, 0.6, 10).translate(0, 0.75, 0), mat);
      const centro = new T.Vector3().fromBufferAttribute(eixos, i).normalize();
      e.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), centro);
      espinhos.add(e);
    }
    return [
      malha(new T.BoxGeometry(0.95, 0.95, 0.95), mat), malha(new T.DodecahedronGeometry(0.7), mat),
      malha(new T.OctahedronGeometry(0.85), mat), malha(new T.TorusKnotGeometry(0.42, 0.16, 90, 14), mat), espinhos,
    ];
  }

  /* O dataset guardado perde a cor enquanto o malware muda de forma do lado de fora. */
  function estacaoIdade() {
    const guardados = P.pilha(27, { cor: COR.vermelho, tam: 0.62 });
    guardados.material = guardados.material.clone();
    guardados.position.set(-3.6, 0.35, 0);
    const caixa = malha(new T.BoxGeometry(2.7, 2.7, 2.7), P.vidro(0x9fb4c0, 0.2), [-3.6, 1.7, 0], false);
    const formas = formasMalware();
    formas.forEach((f, i) => f.position.set(-0.6 + i * 1.75, 1.3, Math.sin(i * 1.4) * 0.5));
    return {
      g: grupo(malha(bloco(3.3, 0.35, 3.3, 0.16), plastico(COR.tinta), [-3.6, 0, 0]), guardados, caixa, ...formas,
        P.etiqueta("@3d.dataset", { pos: [-3.6, 3.2, 0], centro: [0.5, 0] }), P.etiqueta("@3d.malware", { pos: [2.9, 2.5, 0], centro: [0.5, 0] })),
      anima(q) {
        const k = andamento(q, 3, 4.5);
        guardados.material.color.copy(misturar(COR.vermelho, COR.cinza, k));
        formas.forEach((f, i) => {
          f.scale.setScalar(Math.max(elastico(clamp(k * 6 - i)), 0.001));
          f.rotation.set(q.t * 0.5 + i, q.t * 0.7 + i, 0);
        });
      },
    };
  }

  /* Dez projetos: sete tombam e o oitavo fica inclinado (70 a 80%). */
  function estacaoProjetos() {
    const ficam = [3, 6];
    const inclinado = 8;
    const torres = Array.from({ length: 10 }, (_, i) => {
      const m = malha(bloco(1.15, 2.3, 1.15, 0.14), plastico(COR.azul).clone());
      const eixo = grupo(m);
      eixo.position.set(((i % 5) - 2) * 2.15, 0, i < 5 ? -1.6 : 1.4);
      eixo.rotation.y = 0.4;
      return { eixo, mat: m.material, fica: ficam.includes(i), meio: i === inclinado, t0: 0.05 + ((i * 7) % 10) * 0.055 };
    });
    return {
      g: grupo(...torres.map((o) => o.eixo)),
      anima(q) {
        const k = andamento(q, 4, 4);
        torres.filter((o) => !o.fica).forEach((o) => {
          const queda = clamp((k - o.t0) / 0.4);
          const u = o.meio ? elastico(queda) * 0.24 : quique(queda);
          o.eixo.rotation.x = u * (Math.PI / 2);
          o.eixo.position.y = u * 0.5;
          o.mat.color.copy(misturar(COR.azul, COR.cinza, o.meio ? queda * 0.5 : u));
        });
      },
    };
  }

  D.cenas.problema = () => {
    const lugares = [[-7.4, -6.4], [7.4, -6.4], [-7.4, 6.2], [7, 8]];
    const perto = ([x, z], dy, dz) => vista([x + 1.5, dy, z + dz], [x, 1.5, z]);
    const c = cena(vista([3, 27, 32], [0, 0, 1.5]), perto(lugares[0], 10, 13), perto(lugares[1], 7, 14), perto(lugares[2], 6.4, 15),
      perto(lugares[3], 8, 14), perto(lugares[1], 6, 14));
    const estacoes = [estacaoDias(), estacaoBalanca(), estacaoIdade(), estacaoProjetos()];
    estacoes.forEach((e, i) => {
      e.g.position.set(lugares[i][0], 0, lugares[i][1]);
      c.por(e.g);
      /* Na vista geral, as quatro estações, ampliadas; depois, só a do passo. */
      c.anima((q) => {
        e.anima(q);
        e.g.scale.setScalar(Math.max(1.25 * q.foco(0), q.foco(i + 1), i === 1 ? q.foco(5) : 0, 0.001));
      });
    });
    c.focos(null, ...estacoes.map((e) => e.g), estacoes[1].g);
    return c;
  };

  /* ================= os dados: 0 ou 1, muitas colunas, quase tudo zero ================= */

  /* Sete aplicativos e nove características, recortados do mapa real, na altura da divisa das raras. */
  function estacaoTabela() {
    const linhas = D.dados.mapa.Real.filter((_, i) => i % 9 === 4).slice(0, 7).map((l) => l.slice(113, 122));
    const tabela = P.tabelaBits(linhas);
    const fones = linhas.map((_, i) => {
      const f = P.celular(COR.azul, 0.5);
      f.position.set(-5.4, 0, (i - 3) * 1);
      f.rotation.y = 0.25;
      return f;
    });
    return grupo(malha(bloco(9.6, 0.2, 7.6, 0.2), plastico(COR.branco), [0, -0.2, 0]), tabela, ...fones,
      P.etiqueta("@3d.aplicativos", { pos: [-5.4, 0, 4], centro: [0.5, 1] }), P.etiqueta("@3d.caracteristicas", { pos: [0, 0, -4.1], centro: [0.5, 0] }));
  }

  /* Uma coluna por dataset, do menor ao maior número de características, em escala. */
  function estacaoColunas() {
    const lista = D.dados.datasets.map((d) => d.caracteristicas).sort((a, b) => a - b);
    const alto = 7.4;
    const barras = lista.map((n, i) => {
      const extremo = i === 0 || i === lista.length - 1;
      const b = P.barra({ h: Math.max((n / 6002) * alto, 0.12), cor: extremo ? COR.azul : COR.azulClaro, w: 1.15, d: 1.15 });
      b.position.x = (i - 3.5) * 1.5;
      if (extremo) {
        const nome = i ? "DefenseDroid\nDegree" : "AndroCrawl";
        b.add(P.rotulo(() => D.idioma.numero(n), { px: 46, pos: [0, (n / 6002) * alto + 0.25, 0], centro: [0.5, 0] }),
          P.rotulo(nome, { px: 32, pos: [i ? -0.6 : 0.4, 0, 0.8], centro: [0.5, 1] }));
      }
      return b;
    });
    return { g: grupo(...barras), anima: (q) => barras.forEach((b, i) => b.userData.altura(Math.max((lista[i] / 6002) * alto, 0.12) * saida(q.desde(1, 0.4 + i * 0.12, 1.4)))) };
  }

  /* 13 × 10 casas: a proporção do DefenseDroid PRS, 1 valor igual a 1 em cada 130. */
  function grade130(acesa) {
    const inst = instancias(bloco(0.66, 0.16, 0.66, 0.06, 1), fosco(0xffffff), 130);
    for (let i = 0; i < 130; i++) {
      por(inst, i, [((i % 13) - 6) * 0.76, 0.2, (Math.floor(i / 13) - 4.5) * 0.76]);
      pintar(inst, i, 0xf1f4f6);
    }
    const g = grupo(malha(bloco(10.5, 0.2, 8.2, 0.2), plastico(COR.branco)), inst);
    const casa = [2 * 0.76, 0.2, -1.5 * 0.76];
    if (acesa) {
      const m = malha(bloco(0.66, 1.9, 0.66, 0.08), plastico(COR.azul), casa);
      g.add(m);
      g.userData.acender = (k) => m.scale.set(1, Math.max(elastico(k), 0.05), 1);
    } else {
      const aro = malha(new T.TorusGeometry(0.62, 0.07, 14, 48).rotateX(Math.PI / 2), plastico(COR.vermelho), [casa[0], 0.42, casa[2]]);
      g.add(aro);
      g.userData.aro = aro;
    }
    return g;
  }

  D.cenas.dados = () => {
    const c = cena(vista([1, 12, 10], [0, 0, 0]), vista([33, 7, 16], [30, 3, 0]), vista([61.5, 10, 11], [60, 0.4, 0]), vista([61, 15, 15], [60, 0.2, 4.6]));
    const tabela = estacaoTabela();
    const colunas = estacaoColunas();
    const real = grade130(true);
    const falsa = grade130(false);
    colunas.g.position.x = 30;
    real.position.x = 60;
    falsa.position.set(60, 0, 10);
    real.add(P.etiqueta("@3d.umEm130", { pos: [0, 0, 4.5], centro: [0.5, 1] }));
    const nomes = grupo(P.etiqueta("@3d.real", { pos: [60, 0.2, 4.6], centro: [0.5, 0.5] }), P.etiqueta("@3d.ignora", { pos: [60, 0.2, 14.6], centro: [0.5, 0.5] }));
    c.por(tabela, colunas.g, real, falsa, nomes);
    c.focos(tabela, colunas.g, real, [real.children[0], real.children[1], real.children[2], falsa, nomes]);
    c.anima((q) => {
      colunas.anima(q);
      real.userData.acender(q.desde(2, 0.9, 1.2));
      P.mostrar(tabela, q.foco(0));
      P.mostrar(colunas.g, q.foco(1));
      falsa.visible = q.passo === 3;
      falsa.position.z = 10 + (1 - saida(q.desde(3, 0, 1.2))) * 9;
      falsa.userData.aro.scale.setScalar(Math.max(elastico(q.desde(3, 1.4, 1)), 0.001) * (1 + Math.sin(q.t * 3) * 0.05));
    });
    return c;
  };

  /* ================= a pergunta ================= */

  /* A mesma fila de aplicativos reais passa por dois detectores: um aprendeu com dados sintéticos, o outro com reais. */
  D.cenas.pergunta = () => {
    const c = cena(vista([1.5, 7.6, 18.5], [0, 2.3, 0]));
    const lados = [
      { x: -3.7, cor: COR.azul, chave: "@3d.treinoSintetico" },
      { x: 3.7, cor: COR.tinta, chave: "@3d.treinoReal" },
    ].map((o) => {
      const det = P.detector(o.cor);
      det.position.set(o.x, 0.3, 1.8);
      const treino = P.pilha(48, { cor: o.cor, tam: 0.46, porLado: 4 });
      treino.position.set(o.x, 0.3, -4);
      const base = malha(bloco(3.2, 0.3, 3.2, 0.16), plastico(COR.branco), [o.x, 0, -4]);
      const rio = P.fluxo(P.curva([[o.x, 1.8, -4], [o.x, 5.6, -2.4], [o.x, 4.2, 1.6]]), { n: 9, lado: 0.26, cor: o.cor });
      c.por(det, base, treino, rio, P.etiqueta(o.chave, { pos: [o.x, 0, 3.6], centro: [0.5, 1], emPe: 28 }));
      return { ...o, det, treino, rio };
    });
    const certo = P.visto(COR.tinta, 1.1);
    certo.position.set(3.7, 6.2, 1.8);
    const duvida = P.duvida([-3.7, 6.2, 1.8], 2);
    c.por(certo, duvida, P.solto(malha(bloco(30, 0.3, 2.2, 0.14), plastico(COR.branco), [0, 0, 1.8])));
    const maus = [1, 4, 5];
    const fila = Array.from({ length: 7 }, (_, i) => c.por(P.solto(P.celular(maus.includes(i) ? COR.vermelho : 0x8fb9c9, 0.85))));
    c.anima((q) => {
      lados.forEach((o) => {
        o.treino.userData.encher(fase(q.t, 0.2, 1.8));
        o.rio.userData.mover(q.t, fase(q.t, 1, 1), 0.28);
      });
      moverFila(q.t, fila, maus, lados);
      certo.scale.setScalar(1.1 * Math.max(elastico(fase(q.t, 2.2, 1.2)), 0.001));
      duvida.position.y = 6.2 + Math.sin(q.t * 2) * 0.18;
    });
    return c;
  };

  function moverFila(t, fila, maus, lados) {
    const alerta = lados.map(() => 0);
    fila.forEach((f, i) => {
      const x = 8.4 - ((t * 0.9 + i * 2.4) % 16.8);
      f.position.set(x, 0.3, 1.8);
      f.scale.setScalar(0.85 * clamp((8.4 - Math.abs(x)) * 2, 0.001, 1));
      lados.forEach((o, j) => {
        if (maus.includes(i)) alerta[j] = Math.max(alerta[j], clamp(1.2 - Math.abs(x - o.x)));
      });
    });
    lados[1].det.userData.sinal(COR.vermelho, alerta[1]);
    lados[0].det.userData.sinal(COR.ouro, alerta[0] * (0.5 + 0.5 * Math.sin(t * 14)));
  }

  /* ================= as quatro questões: uma escada, com um artigo por degrau ================= */

  /* Artigo 1: a cGAN, um gerador que recebe a classe e devolve amostras. */
  function objetoCGAN() {
    const anel = P.anelGerador(COR.azul, 0.85);
    anel.position.y = 1.15;
    const giro = P.fluxo(P.curva([[-1.5, 0.5, 0], [-0.7, 1.15, 0], [0.7, 1.15, 0], [1.5, 0.5, 0]]), { n: 7, lado: 0.17, cor: COR.tinta, corFim: COR.azul });
    anel.rotation.y = Math.PI / 2;
    return { g: grupo(anel, giro), anima: (q) => {
      anel.userData.giro.rotation.z = q.t * 0.5;
      giro.userData.mover(q.t, 1, 0.2);
    } };
  }

  /* Artigo 2: os seis datasets em que a metodologia foi testada. */
  function objetoSeis() {
    const discos = Array.from({ length: 6 }, (_, i) => {
      const m = P.disco(i % 2 ? COR.azulClaro : COR.azul, 0.34, 0.2);
      m.position.set(((i % 3) - 1) * 0.86, 0, i < 3 ? -0.45 : 0.45);
      return m;
    });
    return { g: grupo(...discos), anima: (q) => discos.forEach((m, i) => {
      m.position.y = Math.max(Math.sin(q.t * 1.4 + i * 0.9), 0) * 0.12;
    }) };
  }

  /* Artigo 3: a plataforma, em que os módulos se encaixam. */
  function objetoPlataforma() {
    const modulos = [COR.wgan, COR.vae, COR.ldm].map((cor, i) => {
      const m = P.modulo(cor, [0.74, 0.5, 0.9]);
      m.position.set((i - 1) * 0.86, 0.3, 0);
      return m;
    });
    return { g: grupo(malha(bloco(2.7, 0.3, 1.3, 0.1), plastico(COR.tinta)), ...modulos), anima: (q) => modulos.forEach((m, i) => {
      m.position.y = 0.3 + clamp(Math.sin(q.t * 0.9 - i * 0.8) - 0.55) * 1.1;
    }) };
  }

  /* Artigo 4: seis geradores lado a lado, à espera de quem diga qual é o melhor. */
  function objetoSeisBarras() {
    const altos = [1.5, 1.3, 1.2, 1.7, 0.8, 1];
    const barras = P.GERADORES.map((o, i) => {
      const b = P.barra({ h: altos[i], cor: o.cor, w: 0.34, d: 0.7 });
      b.position.x = (i - 2.5) * 0.43;
      return b;
    });
    return { g: grupo(...barras), anima: (q) => barras.forEach((b, i) => b.userData.altura(altos[i] * (0.9 + 0.1 * Math.sin(q.t * 1.3 + i * 1.1)))) };
  }

  D.cenas.escada = () => {
    const X = (i) => -4.8 + i * 3.2;
    const topo = (i) => 1.1 + i * 0.95;
    const olhar = (i) => vista([X(i) * 0.45 + 2, topo(i) + 5, 16], [X(i) * 0.5, topo(i) * 0.75 + 0.9, 0]);
    const vistas = [0, 1, 2, 3].map(olhar);
    const c = cena(...vistas, ...vistas, vista([2, 8.4, 18], [0, 2.8, 0]));
    const objetos = [objetoCGAN(), objetoSeis(), objetoPlataforma(), objetoSeisBarras()];
    const degraus = objetos.map((o, i) => {
      const pedra = malha(bloco(3.05, topo(i), 3.2, 0.14), plastico(COR.branco), [X(i), 0, 0]);
      const numero = P.pintura(String(i + 1), { corpo: 0.95, cor: "#00739a", pos: [X(i), topo(i) - 0.62, 1.69] });
      const certo = P.visto(COR.azul, 0.72);
      certo.position.set(X(i), topo(i) + 3, 0);
      o.g.position.set(X(i), topo(i), 0);
      const apaga = P.apagavel(o.g);
      c.por(pedra, numero, o.g, certo);
      return { o, certo, apaga, pedra };
    });
    c.anima((q) => {
      const resposta = q.passo > 3;
      degraus.forEach((d, i) => {
        d.o.anima(q);
        const forca = q.passo === 8 ? 1 : q.foco(i + (resposta ? 4 : 0));
        d.apaga(0.72 * (1 - forca));
        d.o.g.scale.setScalar(1.05 + 0.25 * forca);
        d.certo.scale.setScalar(0.72 * Math.max(resposta ? elastico(q.desde(4 + i, 0.7, 1)) : 0, 0.001));
        d.certo.rotation.y = Math.sin(q.t * 0.9 + i) * 0.25;
      });
    });
    return c;
  };

  /* ================= linha do tempo: as nove peças, por ano ================= */

  D.cenas.linha = () => {
    const LUGAR = { 2023: [-3.6, -4.4], 2024: [3.6, -4.4], 2025: [-3.6, 3.6], 2026: [3.6, 3.6] };
    const anos = Object.keys(LUGAR);
    const c = cena(vista([2, 12, 19], [0, 0.8, 0]), ...anos.map((a) => vista([LUGAR[a][0] + 2, 4.6, LUGAR[a][1] + 13], [LUGAR[a][0], 1.4, LUGAR[a][1]])));
    const andar = P.PECA.h + P.PECA.vao;
    const grupos = anos.map((ano, i) => {
      const [x, z] = LUGAR[ano];
      const nomes = P.TRABALHOS.map((t, n) => ({ t, n })).filter(({ t }) => t.ano === ano);
      const pecas = nomes.map(({ n }) => P.peca(n));
      const g = grupo(malha(bloco(5.6, 0.7, 3.4, 0.18), plastico(COR.branco)), P.pintura(ano, { corpo: 0.52, cor: "#1f2328", pos: [0, 0.34, 1.78] }), ...pecas);
      g.position.set(x, 0, z);
      c.por(g);
      return { g, pecas, i };
    });
    const caminho = P.curva([[-3.6, 0.1, -4.4], [0, 0.1, -4.9], [3.6, 0.1, -4.4], [4.2, 0.1, -1.2], [0, 0.1, -0.4], [-4.2, 0.1, 0.4], [-3.6, 0.1, 3.6], [0, 0.1, 4.1], [3.6, 0.1, 3.6]]);
    const trilho = c.por(P.solto(P.tubo(caminho, 0.09, COR.azul, 120)));
    c.focos(null, ...grupos.map((o) => o.g));
    c.anima((q) => {
      trilho.userData.crescer(suave(fase(q.t, 0.3, 3)));
      trilho.visible = q.foco(0) > 0.5;
      grupos.forEach((o) => {
        P.mostrar(o.g, Math.max(q.foco(0), q.foco(o.i + 1)));
        o.pecas.forEach((p, n) => {
          const k = q.passo === 0 ? fase(q.t, 0.5 + o.i * 0.6 + n * 0.25, 0.9) : 1;
          p.visible = k > 0;
          p.position.y = 0.7 + n * andar + (1 - saida(k)) * 4 + q.foco(o.i + 1) * n * 0.05;
        });
      });
    });
    return c;
  };
})();

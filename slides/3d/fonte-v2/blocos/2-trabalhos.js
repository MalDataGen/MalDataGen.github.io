/* Cenas dos slides 7 a 15. Cada trabalho tem três estações (problema, solução e resultado) e, no
   quarto passo, a torre do protocolo recebe a peça que ele deixou. */
(() => {
  "use strict";

  const T = window.THREE;
  const D = window.Defesa;
  const P = D.pecas;
  if (!P) return;
  const { saida, suave, elastico, clamp, aleatorio } = D.curvas;
  const { COR, bloco, malha, grupo, instancias, por, pintar, misturar, plastico, fosco } = P;
  const { estacaoSolta: placa, nomeNoChao: nome } = P;

  /* Problema, solução e resultado, cada um com a sua maquete; por fim, a torre recebe a peça. */
  function trabalho(id, ...estacoes) {
    const n = P.TRABALHOS.findIndex((t) => t.id === id);
    D.cenas[id] = () => P.estacoes(...estacoes.map((criar) => criar()), P.ateOTrabalho(n));
  }

  /* ================= DroidAugmentor ================= */

  function duzentosDias() {
    const dias = P.lajotas(200, 20, { passo: 0.57 });
    dias.position.y = 0.3;
    return { g: grupo(malha(bloco(12, 0.3, 6.5, 0.2), plastico(COR.branco)), dias), olhar: [[1.5, 10, 13], [0, 0, 0]],
      anima: (k) => dias.userData.acender(suave(k(0.4, 3.6))) };
  }

  /* O gerador recebe a classe e devolve amostras que já saem rotuladas. */
  function porClasse() {
    const anel = P.anelGerador(COR.azul, 1.7);
    anel.position.set(0, 3.5, -2);
    const lados = [[-2.9, COR.cinza, "@3d.benignos"], [2.9, COR.vermelho, "@3d.malware"]].map(([x, cor, chave]) => {
      const monte = P.pilha(48, { cor, tam: 0.56, porLado: 4 });
      monte.position.set(x, 0.3, 1.6);
      const rio = P.fluxo(P.curva([[x * 0.1, 3.5, -5], [x * 0.12, 3.5, -2], [x * 0.75, 4.5, 0.2], [x, 2.2, 1.6]]), { n: 12, lado: 0.26, cor: COR.azul, corFim: cor });
      return { monte, rio, base: grupo(placa(3.3, 3.3, x, 1.6), nome(chave, x, 3.5)) };
    });
    return {
      g: grupo(anel, ...lados.flatMap((l) => [l.monte, l.rio, l.base])), olhar: [[1.6, 8, 17], [0, 2.2, 0]],
      anima(k, q) {
        anel.userData.giro.rotation.z = q.t * 0.4;
        lados.forEach((l) => {
          l.monte.userData.encher(k(0.8, 2.6));
          l.rio.userData.mover(q.t, k(0.3, 0.8), 0.24);
        });
      },
    };
  }

  /* 121 cubos de cem amostras: as 12.126 geradas para o Drebin-215. */
  function umDataset() {
    const real = P.disco(COR.tinta, 1.15, 0.6, 3);
    real.position.set(-4.4, 0.3, 0);
    const anel = P.anelGerador(COR.azul, 1.15);
    anel.position.set(-0.9, 2.1, 0);
    anel.rotation.y = Math.PI / 2 - 0.3;
    const monte = P.pilha(121, { cor: COR.azul, tam: 0.58, porLado: 5 });
    monte.position.set(3.4, 0.3, 0);
    const rio = P.fluxo(P.curva([[-4.4, 2.4, 0], [-2.6, 2.7, 0], [-0.9, 2.1, 0], [1, 3.2, 0], [3.4, 3.4, 0]]), { n: 16, lado: 0.24, cor: COR.tinta, corFim: COR.azul });
    return {
      g: grupo(placa(3.2, 3.2, -4.4), placa(4, 4, 3.4), real, anel, monte, rio, nome("Drebin-215", -4.4, 1.9), nome("@3d.amostras12126", 3, 2.3)),
      olhar: [[1.4, 7, 15], [0, 1.6, 0]],
      anima(k, q) {
        anel.userData.giro.rotation.z = q.t * 0.4;
        monte.userData.encher(k(0.6, 3));
        rio.userData.mover(q.t, k(0.2, 0.8), 0.22);
      },
    };
  }

  trabalho("droidaugmentor", duzentosDias, porClasse, umDataset);

  /* ================= cGAN tabular ================= */

  /* Uma paisagem em 16 × 12 pontos: tons vizinhos são parecidos, o contrário de uma tabela de 0 e 1. */
  function paisagem() {
    const [w, h] = [16, 12];
    const inst = instancias(bloco(0.36, 0.2, 0.36, 0.04, 1), fosco(0xffffff), w * h);
    for (let i = 0; i < w * h; i++) {
      const [x, y] = [i % w, Math.floor(i / w)];
      const serra = 6.4 - 2.6 * Math.exp(-((x - 5) ** 2) / 9) - 3.4 * Math.exp(-((x - 11) ** 2) / 7);
      const sol = Math.hypot(x - 2.5, y - 2) < 1.7;
      const tom = sol ? 0.02 : (y > serra ? 0.55 + 0.4 * clamp((y - serra) / 6) : 0.12 + 0.12 * (y / h));
      por(inst, i, [(x - (w - 1) / 2) * 0.36, 0.2, (y - (h - 1) / 2) * 0.36]);
      pintar(inst, i, misturar(0xf2f6f8, COR.azul, tom));
    }
    return grupo(malha(bloco(w * 0.36 + 0.4, 0.2, h * 0.36 + 0.4, 0.12), plastico(COR.tinta)), inst);
  }

  function imagensOuTabelas() {
    const anel = P.anelGerador(COR.azul, 1.5);
    anel.position.set(0, 2.6, -5);
    const foto = paisagem();
    foto.position.set(-3.6, 0, 1);
    const tabela = grupo(malha(bloco(6.2, 0.2, 4.8, 0.12), plastico(COR.branco)), P.tabelaBits(["010000", "000010", "100000", "000100"], { celula: 1 }));
    tabela.children[1].position.y = 0.2;
    tabela.position.set(3.6, 0, 1);
    const setas = [P.seta([-0.9, 0.3, -4], [-3, 0.3, -1.7]), P.seta([0.9, 0.3, -4], [3, 0.3, -1.7], COR.cinza)];
    const duvida = P.duvida([3.6, 2.2, 0.6], 2.2);
    return {
      g: grupo(anel, foto, tabela, ...setas, duvida, nome("@3d.imagens", -3.6, 3.6), nome("@3d.tabelas", 3.6, 3.6)),
      olhar: [[1.2, 12, 14], [0, 0.6, 0]],
      anima(k, q) {
        anel.userData.giro.rotation.z = q.t * 0.4;
        setas.forEach((s, i) => s.userData.crescer(saida(k(0.4 + i * 0.7, 0.9))));
        duvida.position.y = 2.2 + Math.sin(q.t * 2) * 0.12;
      },
    };
  }

  /* Quatro datasets, cada um dividido em cinco dobras: a de teste (azul) muda a cada rodada. */
  function quatroDatasets() {
    const nomes = ["KronoDroid", "Adroit", "Drebin", "Android\nPermissions"];
    const xs = P.fileira(4, 3.1);
    const dobras = instancias(bloco(0.48, 0.34, 0.9, 0.07, 3), fosco(0xffffff), 20);
    xs.forEach((x, i) => {
      for (let j = 0; j < 5; j++) por(dobras, i * 5 + j, [x + (j - 2) * 0.54, 0.3, 0.4]);
    });
    const discos = xs.map((x) => {
      const m = P.disco(COR.tinta, 0.95, 0.46);
      m.position.set(x, 0.3, -2.4);
      return m;
    });
    const avaliadores = P.fileira(4, 3.1).map((x, i) => {
      const m = P.classificador(i + 1, COR.azul, 0.5);
      m.position.set(x, 0.3, 3);
      return m;
    });
    return {
      g: grupo(placa(13.2, 8.2), dobras, ...discos, ...avaliadores, ...xs.map((x, i) => P.etiqueta(nomes[i], { emPe: 25, pos: [x, 2.3, -2.4], centro: [0.5, 0] }))),
      olhar: [[1.6, 10, 14], [0, 0.8, 0]],
      anima(k, q) {
        const vez = Math.floor(q.t / 1.1) % 5;
        for (let i = 0; i < 20; i++) pintar(dobras, i, i % 5 === vez ? COR.azul : 0xcfd6dc);
        discos.forEach((m, i) => m.scale.setScalar(Math.max(elastico(k(0.2 + i * 0.3, 0.9)), 0.001)));
        avaliadores.forEach((m, i) => {
          m.scale.setScalar(Math.max(elastico(k(1.4 + i * 0.25, 0.9)), 0.001));
          m.userData.corpo.rotation.y = q.t * 0.7 + i;
        });
      },
    };
  }

  /* Sem diferença significativa: a balança oscila e volta ao nível. */
  function emEquilibrio() {
    const b = P.balanca(3, 5.2);
    b.userData.pratos.forEach((prato, i) => {
      const monte = P.pilha(27, { cor: i ? COR.azul : COR.tinta, tam: 0.6 });
      monte.position.y = prato.userData.nivel;
      prato.add(monte);
    });
    return {
      g: grupo(b, nome("@3d.real", -3, 2.2), nome("@3d.sintetico", 3, 2.2)), olhar: [[1.4, 6.4, 16], [0, 2.8, 0]],
      anima: (k, q) => b.userData.inclinar(0.28 * (1 - elastico(k(0.3, 2.4))) + Math.sin(q.t * 0.9) * 0.025),
    };
  }

  trabalho("cgan", imagensOuTabelas, quatroDatasets, emEquilibrio);

  /* ================= MalSynGen ================= */

  /* Nove soluções, nove lugares para a validação cruzada, todos vazios. */
  function zeroDeNove() {
    const itens = Array.from({ length: 9 }, (_, i) => {
      const vazio = malha(new T.TorusGeometry(0.5, 0.075, 14, 48), plastico(COR.vermelho), [0, 1.95, 0]);
      const g = grupo(malha(bloco(1.7, 1.1, 1.7, 0.16), plastico(COR.cinza)), vazio);
      g.position.set(((i % 3) - 1) * 2.8, 0.3, (Math.floor(i / 3) - 1) * 2.8);
      return { g, vazio };
    });
    return {
      g: grupo(placa(9, 9), ...itens.map((o) => o.g), nome("@3d.validacaoCruzada", 0, 5)), olhar: [[1.8, 10.5, 14], [0, 1, 0]],
      anima: (k) => itens.forEach((o, i) => o.vazio.scale.setScalar(Math.max(elastico(k(0.5 + i * 0.18, 0.8)), 0.001))),
    };
  }

  /* Duas pistas: em cada uma, o detector aprende com o monte da esquerda e é testado com o da direita. */
  function duasDirecoes() {
    const g = grupo(P.etiqueta("@3d.treino", { pos: [-4.4, 3.4, -3], centro: [0.5, 0] }), P.etiqueta("@3d.teste", { pos: [4.4, 3.4, -3], centro: [0.5, 0] }));
    const pistas = [[COR.azul, COR.tinta, -3], [COR.tinta, COR.azul, 3.2]].map(([treino, teste, z]) => {
      const montes = [[-4.4, treino], [4.4, teste]].map(([x, cor]) => {
        const m = P.pilha(27, { cor, tam: 0.66 });
        m.position.set(x, 0.3, z);
        return m;
      });
      const detector = P.detector(COR.tinta, [2.4, 2.3]);
      detector.position.set(0, 0.3, z);
      const ida = P.fluxo(P.curva([[-3.2, 1.2, z], [-1.6, 1.5, z], [0, 1.3, z]]), { n: 6, lado: 0.26, cor: treino });
      const volta = P.fluxo(P.curva([[3.2, 1.2, z], [1.6, 1.5, z], [0, 1.3, z]]), { n: 6, lado: 0.26, cor: teste });
      g.add(placa(12, 3, 0, z), ...montes, detector, ida, volta);
      return { ida, volta, montes };
    });
    ["TS–TR", "TR–TS"].forEach((sigla, i) => g.add(P.etiqueta(sigla, { px: 36, cor: "#00739a", pos: [-6.2, 1.1, i ? 3.2 : -3], centro: [1, 0.5] })));
    return {
      g, olhar: [[1.4, 10, 15], [0, 1, 0.4]],
      anima: (k, q) => pistas.forEach((p, i) => {
        p.montes.forEach((m, j) => m.userData.encher(k(0.2 + i * 0.5 + j * 0.8, 1.4)));
        p.ida.userData.mover(q.t, k(0.8 + i * 0.5, 0.6), 0.3);
        p.volta.userData.mover(q.t, k(1.8 + i * 0.5, 0.6), 0.3);
      }),
    };
  }

  /* Seis classificadores por duas variantes: doze comparações, doze vistos. */
  function dozeDeDoze() {
    const vistos = [];
    const g = grupo(placa(12.4, 5.4), nome("@3d.seisClassificadores", 0, 3), P.etiqueta("@3d.duasVariantes", { pos: [0, 2, -2.2], centro: [0.5, 0] }));
    for (let i = 0; i < 12; i++) {
      const [x, z] = [((i % 6) - 2.5) * 1.95, i < 6 ? -1.2 : 1.2];
      const v = P.visto(COR.azul, 0.95);
      v.position.set(x, 1.12, z);
      v.rotation.x = -0.35;
      g.add(malha(bloco(1.55, 0.2, 1.8, 0.1), plastico(i < 6 ? COR.azulClaro : COR.claro), [x, 0.3, z]), v);
      vistos.push(v);
    }
    return { g, olhar: [[1.4, 8.6, 12.5], [0, 0.6, 0]], anima: (k) => vistos.forEach((v, i) => v.scale.setScalar(Math.max(0.95 * elastico(k(0.3 + i * 0.16, 0.8)), 0.001))) };
  }

  trabalho("malsyngen", zeroDeNove, duasDirecoes, dozeDeDoze);

  /* ================= hiperparâmetros ================= */

  function quatroHoras() {
    const r = P.relogio(COR.azul);
    return { g: r, olhar: [[2.2, 3.6, 11], [0, 1.9, 0]], anima: (k) => r.userData.girar(4 * suave(k(0.4, 3.2))) };
  }

  /* Mesa de ajuste: três controles para cada um dos dez datasets. */
  function mesaDeAjuste() {
    const xs = P.fileira(10, 1.12);
    const cores = [COR.azul, COR.tinta, COR.ouro];
    const g = grupo(malha(bloco(12, 0.4, 8.4, 0.22), plastico(COR.branco)));
    const trilhos = instancias(new T.BoxGeometry(0.14, 0.06, 2), fosco(0xb9c2ca), 30);
    const botoes = cores.map((cor) => instancias(bloco(0.62, 0.42, 0.42, 0.1, 3), plastico(cor), 10));
    const linha = (j) => (j - 1) * 2.6;
    xs.forEach((x, i) => cores.forEach((_, j) => por(trilhos, j * 10 + i, [x + 0.3, 0.42, linha(j)])));
    g.add(trilhos, ...botoes, nome("@3d.dezDatasets", 0.3, 4.5),
      ...["@3d.dropout", "@3d.camadas", "@3d.epocas"].map((chave, j) => P.etiqueta(chave, { pos: [-5.7, 0.7, linha(j)], centro: [1, 0.5] })));
    return {
      g, olhar: [[1, 11, 11], [-0.6, 0.3, 0]],
      anima: (k, q) => botoes.forEach((b, j) => xs.forEach((x, i) => {
        const alvo = Math.sin(i * 2.1 + j * 1.7 + Math.floor(q.t / 2.6 + i * 0.1) * 1.9) * 0.78;
        const antes = Math.sin(i * 2.1 + j * 1.7 + (Math.floor(q.t / 2.6 + i * 0.1) - 1) * 1.9) * 0.78;
        const u = suave(clamp(((q.t / 2.6 + i * 0.1) % 1) * 2.4));
        por(b, i, [x + 0.3, 0.4, linha(j) + antes + (alvo - antes) * u]);
      })),
    };
  }

  /* A mesma cGAN no Adroit, no pior e no melhor ajuste; altura proporcional ao F1. */
  function piorEMelhor() {
    const alto = (v) => v * 8;
    const barras = [[0.29, COR.cinza, "@3d.piorAjuste", -2.2], [0.82, COR.azul, "@3d.melhorAjuste", 2.2]].map(([v, cor, chave, x]) => {
      const b = P.barra({ h: alto(v), cor, w: 2, d: 2 });
      b.position.set(x, 0.3, 0);
      const valor = P.rotulo(() => D.idioma.numero(v, 2), { px: 54, pos: [x, alto(v) + 0.5, 0], centro: [0.5, 0] });
      return { b, valor, alto: alto(v), base: grupo(placa(3.2, 3.2, x), nome(chave, x, 1.8)) };
    });
    return {
      g: grupo(...barras.flatMap((o) => [o.b, o.valor, o.base])), olhar: [[2, 6, 16], [0, 3.4, 0]],
      anima: (k) => barras.forEach((o, i) => {
        const u = saida(k(0.4 + i * 0.7, 1.4));
        o.b.userData.altura(Math.max(o.alto * u, 0.02));
        o.valor.position.y = o.alto * u + 0.5;
        o.valor.material.opacity = clamp(u * 3 - 1);
      }),
    };
  }

  trabalho("hiperparametros", quatroHoras, mesaDeAjuste, piorEMelhor);

  /* ================= metodologia ================= */

  /* O protocolo como uma laje; os datasets são as colunas que a sustentam. */
  function laje(colunas) {
    const mesa = grupo(malha(bloco(9.4, 1.1, 4.6, 0.2), plastico(COR.azul)));
    mesa.position.y = 2.35;
    return { mesa, g: grupo(placa(10.6, 6), mesa, ...colunas.map(([x, z]) => {
      const m = P.disco(COR.tinta, 0.62, 0.55, 3);
      m.position.set(x, 0.3, z);
      return m;
    })) };
  }

  function baseEstreita() {
    const l = laje([[-0.8, 0.8], [0.8, 0.8]]);
    l.mesa.add(P.pintura("@3d.protocolo", { corpo: 0.72, pos: [0, 0.55, 2.38] }));
    l.g.add(P.etiqueta("KronoDroid", { pos: [0, 0.4, 3.2], centro: [0.5, 1] }));
    return { g: l.g, olhar: [[1.6, 5.4, 15], [0, 1.7, 0]], anima: (k, q) => {
      const v = Math.sin(q.t * 1.5) * 0.075 * k(0.3, 1);
      l.mesa.rotation.z = v;
      l.mesa.position.y = 2.35 + Math.abs(v) * 0.9;
    } };
  }

  function baseLarga() {
    const l = laje([-3.7, 0, 3.7].flatMap((x) => [[x, 1.4], [x, -1.4]]));
    ["@3d.fidelidade", "@3d.utilidade", "@3d.custo"].forEach((chave, i) => l.mesa.add(P.pintura(chave, { corpo: 0.56, cabe: 2.8, pos: [(i - 1) * 3.05, 0.55, 2.38] })));
    const colunas = l.g.children.slice(2);
    return { g: l.g, olhar: [[1.6, 5.4, 15], [0, 1.7, 0]], anima: (k) => {
      colunas.forEach((m, i) => m.scale.set(1, Math.max(saida(k(0.2 + i * 0.22, 0.7)), 0.01), 1));
      l.mesa.position.y = 2.35 + (1 - saida(k(1.5, 1.1))) * 2.6;
    } };
  }

  /* Faixas de valores das métricas, de 0,5 a 1: cinco datasets em cima, o sexto bem abaixo. */
  function cincoDeSeis() {
    const y = (v) => (v - 0.5) * 13;
    const faixas = [[0.75, 0.98, COR.azul, "@3d.faixaAlta", "@3d.cincoDatasets", -2.7], [0.55, 0.61, COR.ouro, "@3d.faixaBaixa", "@3d.permissoes", 2.7]].map(([a, b, cor, valores, quem, x]) => {
      const caixa = malha(bloco(2.6, y(b) - y(a), 2, 0.14), plastico(cor), [x, 0.3 + y(a), 0]);
      const haste = malha(P.cilindro(0.1, y(a)), P.metal(COR.prata), [x, 0.3, 0]);
      const valor = P.rotulo(valores, { px: 40, pos: [x, y(b) + 0.55, 0], centro: [0.5, 0] });
      return { caixa, valor, g: grupo(placa(3.6, 3, x), haste, caixa, valor, nome(quem, x, 1.8)) };
    });
    const duvida = P.duvida([2.7, 5.2, 0], 1.9);
    return {
      g: grupo(...faixas.map((f) => f.g), duvida), olhar: [[1.8, 5.6, 16], [0, 3, 0]],
      anima(k, q) {
        faixas.forEach((f, i) => {
          const u = saida(k(0.4 + i * 0.9, 1));
          f.caixa.scale.y = Math.max(u, 0.001);
          f.valor.material.opacity = clamp(u * 3 - 2);
        });
        duvida.material.opacity = k(2, 0.6);
        duvida.position.y = 5.2 + Math.sin(q.t * 2) * 0.14;
      },
    };
  }

  trabalho("metodologia", baseEstreita, baseLarga, cincoDeSeis);

  /* ================= MalDataGen ================= */

  /* Dez encaixes na mesma base: primeiro só a cGAN; depois, sete geradores próprios e três do SDV. */
  function bancada(cheia) {
    const lugar = (i) => [((i % 5) - 2) * 2.45, i < 5 ? -1.5 : 1.5];
    const g = grupo(malha(bloco(13, 0.6, 6.4, 0.24), plastico(COR.tinta)));
    const vagas = instancias(bloco(1.95, 0.08, 1.95, 0.08, 3), fosco(0x57616b), 10);
    const modulos = Array.from({ length: cheia ? 10 : 1 }, (_, i) => {
      const m = P.modulo(i < 7 ? COR.azul : COR.ouro, [1.9, 1.05, 1.9]);
      const [x, z] = lugar(cheia ? i : 5);
      m.position.set(x, 0.6, z);
      g.add(m);
      return m;
    });
    for (let i = 0; i < 10; i++) por(vagas, i, [lugar(i)[0], 0.58, lugar(i)[1]]);
    g.add(vagas);
    return { g, modulos };
  }

  function umaFamilia() {
    const b = bancada(false);
    b.modulos[0].add(P.pintura("cGAN", { corpo: 0.56, cabe: 1.7, pos: [0, 0.52, 1.02] }));
    return { g: b.g, olhar: [[1.4, 8.6, 14], [0, 0.6, 0]], anima: (k) => {
      b.modulos[0].position.y = 0.6 + (1 - saida(k(0.3, 1))) * 3;
    } };
  }

  function dezGeradores() {
    const b = bancada(true);
    const juizes = P.fileira(7, 1.8).map((x, i) => {
      const m = P.classificador(i, COR.tinta, 0.48);
      m.position.set(x, 0, -5);
      return m;
    });
    b.g.add(...juizes, P.etiqueta("@3d.seteClassificadores", { pos: [0, 2.1, -5], centro: [0.5, 0] }), nome("@3d.seteProprios", -3, 3.5), nome("@3d.tresSdv", 3.6, 3.5));
    return { g: b.g, olhar: [[1.4, 10, 15], [0, 0.8, -0.8]], anima: (k, q) => {
      b.modulos.forEach((m, i) => {
        m.position.y = 0.6 + (1 - saida(k(0.2 + i * 0.16, 0.8))) * 4;
        m.visible = k(0.2 + i * 0.16, 0.8) > 0;
      });
      juizes.forEach((m, i) => {
        m.userData.corpo.rotation.y = q.t * 0.6 + i;
      });
    } };
  }

  /* A régua deitada sobre as duas torres: mesma altura. O artigo relata o empate, sem escala aqui. */
  function empate() {
    const alto = 4.4;
    const barras = [[-2.3, COR.wgan, "WGAN-GP"], [2.3, COR.tvae, "TVAE"]].map(([x, cor, quem]) => {
      const b = P.barra({ h: alto, cor, w: 2, d: 2 });
      b.position.set(x, 0.3, 0);
      b.add(P.pintura(quem, { corpo: 0.5, cabe: 1.8, pos: [0, alto * 0.5, 1.08] }));
      return b;
    });
    const regua = grupo(malha(bloco(8, 0.24, 1.1, 0.08), plastico(COR.ouro)));
    for (let i = 0; i < 17; i++) regua.add(malha(new T.BoxGeometry(0.05, 0.02, i % 4 ? 0.3 : 0.6), fosco(COR.tinta), [-3.8 + i * 0.475, 0.25, i % 4 ? 0.36 : 0.22], false));
    return {
      g: grupo(placa(8.4, 3.6), ...barras, regua, nome("AndroCrawl", 0, 2)), olhar: [[2, 7, 15], [0, 2.5, 0]],
      anima: (k) => {
        barras.forEach((b, i) => b.scale.set(1, Math.max(saida(k(0.3 + i * 0.4, 1.1)), 0.001), 1));
        regua.position.y = alto + 0.3 + (1 - saida(k(1.7, 0.9))) * 3.4;
      },
    };
  }

  trabalho("plataforma", umaFamilia, dezGeradores, empate);

  /* ================= super-métrica ================= */

  function sessentaECinco() {
    const cores = [COR.azul, COR.azulClaro, COR.tinta, COR.cinza, COR.ouro];
    const sorte = aleatorio(65);
    const bolas = Array.from({ length: 65 }, (_, i) => {
      const m = malha(new T.SphereGeometry(0.32 + sorte() * 0.16, 20, 14), plastico(cores[i % 5]));
      m.userData.casa = [(sorte() - 0.5) * 11, 0.9 + sorte() * 5, (sorte() - 0.5) * 5];
      m.userData.fase = sorte() * 6;
      return m;
    });
    return {
      g: grupo(...bolas, nome("@3d.sesentaCinco", 0, 3.4)), olhar: [[1, 5.4, 16], [0, 2.9, 0]],
      anima: (k, q) => bolas.forEach((m, i) => {
        const [x, y, z] = m.userData.casa;
        m.position.set(x + Math.sin(q.t * 0.5 + m.userData.fase) * 0.35, y + Math.cos(q.t * 0.6 + m.userData.fase) * 0.3, z);
        m.scale.setScalar(Math.max(elastico(k(0.1 + i * 0.03, 0.7)), 0.001));
      }),
    };
  }

  function oitoEmUma() {
    const centro = malha(new T.SphereGeometry(1.25, 48, 32), plastico(COR.azul), [0, 3, 0]);
    const g = grupo(centro, P.etiqueta("@nome.supermetrica", { px: 38, pos: [0, -0.3, 0], centro: [0.5, 1] }));
    const oito = Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2 + 0.39;
      const casa = [Math.cos(a) * 4.7, 3 + Math.sin(a) * 2.7, 0];
      const rio = P.fluxo(P.curva([casa, [casa[0] * 0.55, 3 + (casa[1] - 3) * 0.55, 0.5], [0, 3, 0]]), { n: 6, lado: 0.2, cor: COR.tinta, corFim: COR.azul });
      const m = malha(new T.SphereGeometry(0.5, 32, 20), plastico(COR.tinta), casa);
      g.add(rio, m);
      return { rio, m };
    });
    return {
      g, olhar: [[1.6, 4.4, 14], [0, 2.9, 0]],
      anima(k, q) {
        oito.forEach((o, i) => {
          o.m.scale.setScalar(Math.max(elastico(k(0.1 + i * 0.12, 0.8)), 0.001));
          o.rio.userData.mover(q.t + i * 0.3, k(1.1, 0.8), 0.28);
        });
        centro.scale.setScalar((0.25 + 0.75 * saida(k(1.2, 2))) * (1 + Math.sin(q.t * 2.2) * 0.02));
      },
    };
  }

  /* Quanto cada medida varia entre quatro datasets: faixa proporcional ao desvio padrão. */
  function tresVezes() {
    const escala = 58;
    const faixas = [[0.026, COR.azul, "@3d.superMetrica", -2], [0.083, COR.cinza, "@3d.cosseno", 2]].map(([dp, cor, chave, z]) => {
      const meia = dp * escala;
      const faixa = malha(bloco(meia * 2, 0.18, 1.5, 0.08), plastico(cor), [0, 0.3, z]);
      const bola = malha(new T.SphereGeometry(0.46, 36, 24), plastico(cor), [0, 0.95, z]);
      const trilho = malha(new T.BoxGeometry(11.2, 0.05, 0.08), fosco(0xb9c2ca), [0, 0.32, z], false);
      return { meia, bola, faixa, z, g: grupo(trilho, faixa, bola, nome(chave, 0, z + 1.1)) };
    });
    return {
      g: grupo(placa(12, 8.4, 0, 0.3), ...faixas.map((f) => f.g), P.etiqueta("@3d.desvioQuatro", { pos: [0, 1.2, -4], centro: [0.5, 0] })),
      olhar: [[1.4, 9, 13], [0, 0.4, 0]],
      anima: (k, q) => faixas.forEach((f, i) => {
        const u = saida(k(0.3 + i * 0.5, 1.2));
        f.faixa.scale.x = Math.max(u, 0.001);
        f.bola.position.x = Math.sin(q.t * 1.5 + i) * f.meia * u;
        f.bola.rotation.z = -f.bola.position.x / 0.46;
      }),
    };
  }

  trabalho("supermetrica", sessentaECinco, oitoEmUma, tresVezes);

  /* ================= Statistical Ranking ================= */

  /* Tempo de treino: uma barra e outra cinco vezes mais comprida. */
  function cincoVezes() {
    const faixas = [[2.1, COR.azul, "@3d.menosColunas", -3.3], [10.5, COR.cinza, "@3d.maisColunas", 1.7]].map(([w, cor, chave, z]) => {
      const m = malha(bloco(w, 0.9, 1.3, 0.12).translate(w / 2, 0, 0), plastico(cor), [-5.25, 0.3, z]);
      return { m, w, g: grupo(m, P.etiqueta(chave, { pos: [-5.4, 0.2, z + 0.95], centro: [0, 1] })) };
    });
    return {
      g: grupo(placa(11.8, 9, 0, 0.1), ...faixas.map((f) => f.g)), olhar: [[1, 9, 13], [0, 0.4, 0.4]],
      anima: (k) => faixas.forEach((f) => f.m.scale.set(clamp((k(0.3, 3.4) * 10.5) / f.w, 0.001, 1), 1, 1)),
    };
  }

  /* Cada linha é uma característica; fica a que recebe ao menos dois dos três votos. */
  function votos() {
    const tabela = [[1, 1, 1], [0, 1, 0], [1, 0, 1], [0, 0, 0], [0, 1, 1]];
    const xs = [-0.9, 2.3, 5.5];
    const g = grupo(placa(13.6, 9.4, 0.5));
    const linhas = tabela.map((v, i) => {
      const z = (i - 2) * 1.75;
      const fica = v[0] + v[1] + v[2] >= 2;
      const m = malha(bloco(2.7, 0.6, 1.2, 0.12), plastico(COR.cinza).clone(), [-3.9, 0.3, z]);
      const marcas = v.map((sim, j) => {
        const casa = malha(bloco(1.7, 0.14, 1.25, 0.08), plastico(COR.claro), [xs[j], 0.3, z]);
        g.add(casa);
        if (!sim) return null;
        const s = P.visto(COR.azul, 0.85);
        s.position.set(xs[j], 1, z);
        s.rotation.x = -0.45;
        g.add(s);
        return s;
      });
      g.add(m);
      return { m, fica, marcas };
    });
    ["@3d.qui", "@3d.informacao", "@3d.floresta"].forEach((chave, j) => g.add(P.etiqueta(chave, { emPe: 27, pos: [xs[j], j === 1 ? 2.9 : 0.9, -5], centro: [0.5, 0] })));
    return {
      g, olhar: [[1.2, 12, 12.5], [0.5, 0.3, 0]],
      anima: (k) => linhas.forEach((l, i) => {
        l.marcas.forEach((s, j) => s && s.scale.setScalar(Math.max(0.85 * elastico(k(0.3 + i * 0.35 + j * 0.12, 0.6)), 0.001)));
        const u = k(1 + i * 0.35, 0.6);
        l.m.material.color.copy(misturar(COR.cinza, l.fica ? COR.azul : COR.cinza, u));
        l.m.scale.y = l.fica ? 1 + 0.7 * elastico(u) : 1 - 0.6 * u;
      }),
    };
  }

  /* Cem características: ficam dez, e noventa caem pela peneira. */
  function umaEmDez() {
    const ficam = new Set([4, 17, 23, 38, 41, 56, 60, 72, 85, 99]);
    const cubos = instancias(bloco(0.62, 0.62, 0.62, 0.08, 3), fosco(0xffffff), 100);
    const tela = P.peneira(8.6, 11);
    tela.position.y = 2.6;
    return {
      g: grupo(placa(9.6, 9.6), tela, cubos, nome("@3d.umaEmDez", 0, 5.2)), olhar: [[1.4, 10, 13], [0, 1.4, 0]],
      anima(k) {
        for (let i = 0; i < 100; i++) {
          const casa = [((i % 10) - 4.5) * 0.8, (Math.floor(i / 10) - 4.5) * 0.8];
          const u = k(0.5 + ((i * 37) % 100) * 0.018, 0.8);
          const fica = ficam.has(i);
          por(cubos, i, [casa[0], fica ? 2.68 : 2.68 - (2.38 * u * u), casa[1]], fica ? 1 + 0.35 * u : 1 - 0.35 * u);
          pintar(cubos, i, misturar(COR.azulClaro, fica ? COR.azul : 0xd3dae0, u));
        }
      },
    };
  }

  trabalho("ranking", cincoVezes, votos, umaEmDez);

  /* ================= benchmark ================= */

  function agulha() {
    const ponta = (cor, s) => malha(new T.ConeGeometry(0.42, 2.5, 4).rotateX((s * Math.PI) / 2).translate(0, 0, s * 1.25), plastico(cor));
    const g = grupo(ponta(COR.vermelho, 1), ponta(COR.claro, -1), malha(new T.SphereGeometry(0.34, 32, 20), P.metal(COR.ouro)));
    g.scale.set(1, 0.4, 1);
    return g;
  }

  /* A agulha hesita entre os seis geradores. */
  function bussola() {
    const angulos = P.GERADORES.map((_, i) => ((i + 0.5) / 6) * Math.PI * 2 + Math.PI);
    const ponteiro = agulha();
    ponteiro.position.y = 0.95;
    const marcas = instancias(new T.BoxGeometry(0.09, 0.05, 0.42), fosco(COR.tinta), 36);
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      por(marcas, i, [Math.sin(a) * 2.75, 0.47, Math.cos(a) * 2.75], i % 6 ? 0.75 : 1.3, a);
    }
    const g = grupo(malha(P.cilindro(3.4, 0.4), P.metal(COR.prata)), malha(P.cilindro(3.1, 0.46), plastico(COR.branco)), marcas, ponteiro);
    const modulos = P.GERADORES.map((o, i) => {
      const [x, z] = [Math.sin(angulos[i]) * 6, Math.cos(angulos[i]) * 5.4];
      const m = P.modulo(o.cor, [2, 1.05, 1.6]);
      m.position.set(x, 0.4, z);
      const frente = z > 1;
      g.add(malha(P.cilindro(1.6, 0.4, 1.5), plastico(COR.branco), [x, 0, z]), m,
        P.etiqueta(o.nome, { pos: [x, frente ? 0.3 : 1.95, z + (frente ? 1.6 : 0)], centro: [0.5, frente ? 1 : 0] }));
      return m;
    });
    const duvida = P.duvida([0, 7.7, 0], 1.7);
    g.add(duvida);
    const ordem = [0, 3, 1, 5, 2, 4];
    return {
      g, olhar: [[1.4, 11, 15], [0, 0.8, 0]],
      anima(_, q) {
        const ciclo = q.t / 2;
        const i = Math.floor(ciclo) % 6;
        const [de, para] = [angulos[ordem[i]], angulos[ordem[(i + 1) % 6]]];
        const volta = ((para - de + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        ponteiro.rotation.y = de + volta * elastico(clamp((ciclo % 1) * 1.5)) + Math.sin(q.t * 5) * 0.04;
        modulos.forEach((m, n) => {
          m.position.y = 0.4 + (n === ordem[(i + 1) % 6] ? Math.sin(clamp((ciclo % 1) * 1.6) * Math.PI) * 0.4 : 0);
        });
        duvida.position.y = 7.7 + Math.sin(q.t * 1.7) * 0.15;
      },
    };
  }

  /* 6 geradores × 8 datasets × 2 versões: 96 blocos. */
  function noventaESeis() {
    const inst = instancias(bloco(0.94, 0.94, 0.94, 0.12, 2), fosco(0xffffff), 96);
    for (let i = 0; i < 96; i++) pintar(inst, i, P.GERADORES[i % 6].cor);
    return {
      g: grupo(placa(8.4, 10.2), inst, nome("@3d.seisGeradores", 0, 5.4), P.etiqueta("@3d.oitoDatasets", { pos: [4.5, 0.3, 0], centro: [0, 0.8] }),
        P.etiqueta("@3d.duasVersoes", { pos: [-3.6, 2.8, 4], centro: [1, 0] })),
      olhar: [[7, 9.5, 14], [0, 1, 0]],
      anima(k) {
        for (let i = 0; i < 96; i++) {
          const casa = [((i % 6) - 2.5) * 1.12, Math.floor(i / 48), ((Math.floor(i / 6) % 8) - 3.5) * 1.12];
          const u = saida(k(0.2 + (Math.floor(i / 6) % 8) * 0.18 + (i % 6) * 0.06 + casa[1] * 0.9, 0.7));
          por(inst, i, [casa[0], 0.3 + casa[1] * 1.12 + (1 - u) * 4, casa[2]], u > 0.001 ? 1 : 0);
        }
      },
    };
  }

  /* O melhor gerador quase encosta no teto, que é o F1 obtido com dados reais. */
  function sobOTeto() {
    const alto = 6;
    const b = P.barra({ h: alto * 0.97, cor: COR.tvae, w: 2.2, d: 2.2 });
    b.position.y = 0.3;
    const tampa = P.teto(6, 4.4, COR.tinta, 0.16);
    tampa.position.y = 0.3 + alto;
    const valor = P.pintura("≈ 97%", { corpo: 0.72, cabe: 2, pos: [0, alto * 0.76 + 0.3, 1.18] });
    return {
      g: grupo(placa(6, 4.4), b, tampa, valor, P.etiqueta("@3d.cemReal", { pos: [0, alto + 0.6, 0], centro: [0.5, 0] }), nome("@3d.melhorGerador", 0, 2.4)),
      olhar: [[3, 10.5, 15], [0, 3.2, 0]],
      anima(k) {
        const u = saida(k(0.4, 1.8));
        b.userData.altura(Math.max(alto * 0.97 * u, 0.02));
        valor.material.opacity = clamp(u * 5 - 4);
      },
    };
  }

  trabalho("benchmark", bussola, noventaESeis, sobOTeto);

  Object.assign(P, { bussola, noventaESeis });
})();

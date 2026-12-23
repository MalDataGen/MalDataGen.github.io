/* Cenas de abertura: capa, motivação, datasets e a pergunta do trabalho. */
(() => {
  "use strict";

  const T = window.THREE;
  const D = window.Defesa;
  const P = D.pecas;
  if (!P) return;
  const { fase, saida, suave, elastico, quique, aleatorio, clamp } = D.curvas;
  const { COR, bloco, malha, grupo, instancias, por, pintar, misturar, plastico, fosco, cena, vista } = P;

  /* ================= capa e encerramento ================= */

  /* Amostra uma linha a cada três e uma coluna a cada três da matriz real mostrada no deck. */
  function recorte(linhas) {
    return linhas.filter((_, i) => i % 3 === 0).map((l) => [...l].filter((_, j) => j % 3 === 0 && j < 132).join(""));
  }

  function anelGerador() {
    const aro = malha(new T.TorusGeometry(1.5, 0.2, 24, 80), P.metal(COR.prata));
    const fino = malha(new T.TorusGeometry(1.5, 0.07, 16, 80), new T.MeshBasicMaterial({ color: COR.azul }), [0, 0, 0.2], false);
    const nos = instancias(bloco(0.34, 0.34, 0.34, 0.06), plastico(COR.azul), 6);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      por(nos, i, [Math.cos(a) * 1.5, Math.sin(a) * 1.5 - 0.17, 0]);
    }
    const giro = grupo(aro, fino, nos);
    const g = grupo(giro);
    g.userData.giro = giro;
    return g;
  }

  /* Da matriz real (vermelha) sai um fluxo que atravessa o gerador e monta a sintética (azul). */
  D.cenas.capa = () => {
    const geral = vista([1.5, 9.4, 17.4], [0, 1.9, 0]);
    const c = cena(geral, vista([-1.5, 9.8, 17.8], [0, 1.9, 0]));
    const { Real, "WGAN-GP": sintetica } = D.dados.matrizes;
    const real = P.matriz(recorte(Real), { celula: 0.125, altura: 0.2, cor: COR.vermelho });
    const falsa = P.matriz(recorte(sintetica), { celula: 0.125, altura: 0.2, cor: COR.azul });
    real.position.set(-3.9, 0, 1.5);
    real.rotation.y = 0.32;
    falsa.position.set(4, 0, -1.5);
    falsa.rotation.y = 0.32;
    const gerador = anelGerador();
    gerador.position.set(0.1, 4.1, -0.2);
    gerador.rotation.y = Math.PI / 2 - 0.35;
    c.por(real, falsa, gerador);
    c.por(P.etiqueta("@3d.real", { pos: [-4.7, 0.3, 5] }), P.etiqueta("@3d.sintetico", { pos: [5.1, 0.3, 2.1] }));
    const rios = [-0.55, 0, 0.55].map((dz, i) => {
      const caminho = P.curva([[-3.9 + dz, 0.4, 1.5 + dz * 2], [-2.6, 3.1 + dz * 0.4, 0.9 + dz], [0.1, 4.1 + dz * 0.8, -0.2 + dz * 0.5],
        [2.7, 3.2 + dz * 0.4, -0.9 - dz], [4 - dz, 0.4, -1.5 - dz * 2]]);
      return c.por(P.fluxo(caminho, { n: 20 + i * 3, lado: 0.2, cor: COR.vermelho, corFim: COR.azul }));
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

  /* ================= motivação: quatro estações ================= */

  /* Andamento de uma estação: prévia na vista geral e repetição quando chega a sua vez. */
  const andamento = (q, passo, dur) => (q.passo === 0 ? fase(q.t, 0.8, dur) : q.desde(passo, 0.5, dur));

  /* 200 lajotas = 200 dias de consultas para rotular 50.000 amostras (250 por dia). */
  function estacaoDias() {
    const inst = instancias(bloco(0.47, 0.16, 0.47, 0.08, 2), fosco(0xffffff), 200);
    const g = grupo(malha(bloco(12, 0.3, 6.4, 0.2), plastico(COR.branco)), inst);
    const mover = (k) => {
      const dia = k * 208;
      for (let i = 0; i < 200; i++) {
        const u = clamp((dia - i) / 8);
        const pulo = Math.sin(u * Math.PI) * 0.5;
        por(inst, i, [((i % 20) - 9.5) * 0.56, 0.3 + pulo, (Math.floor(i / 20) - 4.5) * 0.58], [1, 1 + u * 0.8, 1]);
        pintar(inst, i, misturar(0xdde4ef, COR.azul, u));
      }
    };
    return { g, anima: (q) => mover(suave(andamento(q, 1, 4.5))) };
  }

  /* 17 benignos contra 2 maliciosos: a proporção de 8,5 para 1 do AndroCrawl. */
  function estacaoBalanca(passo = 2) {
    const b = P.balanca(2.9, 5.2);
    const [esq, dir] = b.userData.pratos;
    const benignos = P.pilha(17, { cor: COR.cinza, tam: 0.5 });
    const maus = P.pilha(2, { cor: COR.vermelho, tam: 0.5 });
    benignos.position.y = esq.userData.nivel;
    maus.position.set(0.2, dir.userData.nivel, 0.5);
    esq.add(benignos);
    dir.add(maus);
    return {
      g: grupo(b, P.etiqueta("@3d.benignos", { pos: [-2.9, 0.4, 2.2] }), P.etiqueta("@3d.malware", { pos: [2.9, 0.4, 2.2] })),
      anima(q) {
        const k = andamento(q, passo, 4);
        benignos.userData.encher(clamp(k * 1.8));
        maus.userData.encher(clamp(k * 1.8));
        b.userData.inclinar(0.33 * elastico(clamp(k * 1.6 - 0.6)));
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
    const caixa = malha(new T.BoxGeometry(2.7, 2.7, 2.7), P.vidro(0x8fa6cc, 0.2), [-3.6, 1.7, 0], false);
    const formas = formasMalware();
    formas.forEach((f, i) => f.position.set(-0.6 + i * 1.75, 1.3, Math.sin(i * 1.4) * 0.5));
    const g = grupo(malha(bloco(3.3, 0.35, 3.3, 0.16), plastico(COR.tinta), [-3.6, 0, 0]), guardados, caixa, ...formas,
      P.etiqueta("@3d.dataset", { pos: [-3.6, 3.2, 0], centro: [0.5, 0] }), P.etiqueta("@3d.malware", { pos: [2.9, 2.5, 0], centro: [0.5, 0] }));
    return {
      g,
      anima(q) {
        const k = andamento(q, 3, 4.5);
        guardados.material.color.copy(misturar(COR.vermelho, 0xc3cad6, k));
        formas.forEach((f, i) => {
          f.scale.setScalar(Math.max(elastico(clamp(k * 6 - i)), 0.001));
          f.rotation.set(q.t * 0.5 + i, q.t * 0.7 + i, 0);
        });
      },
    };
  }

  /* Dez projetos: oito tombam (80%, Gartner 2022). */
  function estacaoProjetos() {
    const ficam = [3, 6];
    const torres = Array.from({ length: 10 }, (_, i) => {
      const m = malha(bloco(1.15, 2.3, 1.15, 0.14), plastico(COR.azul).clone());
      const eixo = grupo(m);
      eixo.position.set(((i % 5) - 2) * 2.15, 0, i < 5 ? -1.6 : 1.4);
      eixo.rotation.y = 0.4;
      return { eixo, mat: m.material, fica: ficam.includes(i), t0: 0.05 + ((i * 7) % 10) * 0.055 };
    });
    return {
      g: grupo(...torres.map((o) => o.eixo)),
      anima(q) {
        const k = andamento(q, 4, 4);
        torres.filter((o) => !o.fica).forEach((o) => {
          const u = quique(clamp((k - o.t0) / 0.4));
          o.eixo.rotation.x = u * (Math.PI / 2);
          o.eixo.position.y = u * 0.5;
          o.mat.color.copy(misturar(COR.azul, 0xc3cad6, u));
        });
      },
    };
  }

  D.cenas.motivacao = () => {
    const lugares = [[-7.2, -8], [7.6, -8], [-7.4, 6.6], [6.6, 10.4]];
    const perto = ([x, z], dy = 9, dz = 14) => vista([x + 1.5, dy, z + dz], [x, 1.5, z]);
    const c = cena(vista([3, 33, 32], [0, 0, 1.5]), perto(lugares[0], 10, 13), perto(lugares[1], 7, 14), perto(lugares[2], 6.4, 15), perto(lugares[3], 8, 14));
    const estacoes = [estacaoDias(), estacaoBalanca(), estacaoIdade(), estacaoProjetos()];
    estacoes.forEach((e, i) => {
      e.g.position.set(lugares[i][0], 0, lugares[i][1]);
      c.por(e.g);
      /* Na vista geral, as quatro estações, ampliadas; depois, só a do passo. */
      c.anima((q) => {
        e.anima(q);
        e.g.scale.setScalar(Math.max(1.3 * q.foco(0), q.foco(i + 1), 0.001));
      });
    });
    c.focos(null, ...estacoes.map((e) => e.g));
    return c;
  };

  /* ================= datasets ================= */

  const CURTOS = ["Adroit", "AndroCrawl", "DD Closeness", "DD Degree", "DD PRS", "Drebin-215", "Krono Emul.", "Krono Real"];

  /* Lugar de cada dataset, do maior ao menor: duas colunas de quatro ou, se a área livre for
     larga, quatro de dois. O primeiro, o AndroCrawl, não muda de lugar. */
  const EM_PE = [[-1, -7.8], [1, -7.8], [-1, -0.7], [1, -0.7], [-1, 2.6], [1, 2.6], [-1, 5.7], [1, 5.7]];
  const DEITADO = [[-1, -7.8], [1, -7.8], [-3, -7.8], [3, -7.8], [-3, -3], [-1, -3], [1, -3], [3, -3]];

  /* Duas torres por dataset, na escala das contagens: vermelho = malware, cinza = benignos.
     Os datasets maiores ficam atrás, para não esconder os menores. */
  function torresDatasets() {
    const escala = 7.6 / 86574;
    const { datasets } = D.dados;
    const maior = (i) => Math.max(datasets[i].malware, datasets[i].benignos);
    const fila = datasets.map((_, i) => i).sort((a, b) => maior(b) - maior(a));
    const pares = fila.map((i) => {
      const d = datasets[i];
      const mau = P.barra({ h: d.malware * escala, cor: COR.vermelho, w: 0.95, d: 0.95 });
      const bom = P.barra({ h: d.benignos * escala, cor: COR.cinza, w: 0.95, d: 0.95 });
      mau.position.x = -0.55;
      bom.position.x = 0.55;
      const nome = P.rotulo(CURTOS[i], { px: 27, emPe: 25, pos: [0, 0, 0.6], centro: [0.5, 1] });
      return { g: grupo(mau, bom, nome), barras: [mau, bom] };
    });
    /* O primeiro da fila é o AndroCrawl; no último passo ele fica sozinho, com as classes nomeadas. */
    const classes = [["@3d.malware", 10170, -0.55], ["@3d.benignos", 86574, 0.55]].map(([chave, n, x]) => (
      P.etiqueta(chave, { pos: [x * 1.4, n * escala + 0.15, 0], centro: [0.5, 0] })));
    pares[0].g.add(...classes);
    const aro = P.anel(COR.azul, 1.9);
    aro.position.set(-2.15, 0.04, -7.8);
    const legenda = P.rotulo(() => D.idioma.texto("3d.legendaClasses").replace(" · ", "\n"), { px: 26, fonte: "mono", centro: [0.5, 1] });
    return {
      extremo: pares[0].g,
      g: grupo(...pares.map((p) => p.g), aro, legenda),
      anima(q) {
        classes.forEach((r) => {
          r.material.opacity = q.foco(3);
        });
        legenda.position.z = q.larga ? -0.7 : 8;
        pares.forEach((p, k) => {
          const [x, z] = (q.larga ? DEITADO : EM_PE)[k];
          p.g.position.set(x * 2.15, 0, z);
          const longe = k ? q.foco(3) : 0;
          p.g.visible = longe < 0.98;
          p.barras.forEach((b, j) => b.userData.subir(saida(fase(q.t, 0.3 + k * 0.14 + j * 0.1, 1.3)) * (1 - longe)));
        });
        P.pulsar(aro, q.passo === 3 ? (q.tp * 0.5) % 1 : 0, 1.4);
      },
    };
  }

  /* Uma régua por dataset, com o número de atributos em escala. */
  function reguasAtributos(passo = 1) {
    const escala = 7.4 / 6002;
    const reguas = D.dados.datasets.map((d, i) => {
      const comp = Math.max(d.atributos * escala, 0.12);
      const m = malha(new T.BoxGeometry(comp, 0.5, 0.5).translate(comp / 2, 0.25, 0), plastico(i === 3 ? COR.azul : COR.azulClaro));
      const nome = P.rotulo(CURTOS[i], { px: 27, centro: [1, 0.5], pos: [-0.05, 0.3, 0] });
      const valor = P.rotulo(() => D.idioma.numero(d.atributos), { px: 32, centro: [0, 0.5], pos: [comp + 0.1, 0.3, 0] });
      const g = grupo(m, nome, valor);
      g.position.set(-3.8, 0, (i - 3.5) * 2.7);
      return { g, m, valor };
    });
    return {
      g: grupo(...reguas.map((r) => r.g)),
      anima: (q) => reguas.forEach((r, i) => {
        const k = saida(q.desde(passo, 0.4 + i * 0.1, 1.4));
        r.m.scale.x = Math.max(k, 0.001);
        r.valor.material.opacity = clamp(k * 4 - 3);
      }),
    };
  }

  /* 10.000 casas, 77 acesas: os 0,77% de valores iguais a 1 no DefenseDroid PRS. */
  function placaDensidade() {
    const g = grupo(malha(bloco(10.8, 0.24, 10.8, 0.2), plastico(COR.branco)));
    const grade = new T.GridHelper(10, 100, 0xcfd8e6, 0xdde3ee);
    grade.position.y = 0.25;
    const inst = instancias(P.cubo(0.12, 0.5), fosco(COR.vermelho), 77);
    const rnd = aleatorio(77);
    const casas = new Set();
    while (casas.size < 77) casas.add(Math.floor(rnd() * 10000));
    const pos = [...casas].map((n) => [((n % 100) - 49.5) * 0.1, 0.24, (Math.floor(n / 100) - 49.5) * 0.1]);
    g.add(grade, inst, P.etiqueta("@3d.casas", { pos: [0, 0.1, 5.5], centro: [0.5, 0.8] }));
    g.userData.acender = (k) => pos.forEach((p, i) => por(inst, i, p, [1, elastico(clamp(k * 78 - i)), 1]));
    g.userData.acender(1);
    return g;
  }

  D.cenas.datasets = () => {
    const c = cena(vista([1.4, 16, 15], [0, 1, 0]), vista([30.6, 19, 12.5], [30, 0, 0]), vista([61, 12, 12.5], [60, 0, 0.2]),
      vista([-0.3, 6.4, 10.2], [-1.9, 2.6, -7.8]));
    const a = torresDatasets();
    const b = reguasAtributos();
    b.g.position.x = 30;
    const placa = placaDensidade();
    placa.position.x = 60;
    c.por(a.g, b.g, placa);
    c.focos(a.g, b.g, placa, a.extremo);
    c.anima(a.anima);
    c.anima(b.anima);
    c.anima((q) => placa.userData.acender(q.desde(2, 0.8, 3)));
    return c;
  };

  /* ================= a pergunta ================= */

  /* A mesma fila de celulares reais passa por dois detectores: um aprendeu com dados reais, o outro com sintéticos. */
  D.cenas.pergunta = () => {
    const c = cena(vista([1.5, 7.6, 18.5], [0, 2.3, 0]));
    const lados = [
      { x: -3.6, cor: COR.azul, chave: "@3d.treinoSintetico" },
      { x: 3.6, cor: COR.vermelho, chave: "@3d.treinoReal" },
    ].map((o) => {
      const det = P.detector(o.cor);
      det.position.set(o.x, 0.3, 1.8);
      const treino = P.pilha(48, { cor: o.cor, tam: 0.46, porLado: 4 });
      treino.position.set(o.x, 0.3, -4);
      const base = malha(bloco(3.2, 0.3, 3.2, 0.16), plastico(COR.branco), [o.x, 0, -4]);
      const rio = P.fluxo(P.curva([[o.x, 1.8, -4], [o.x, 5.6, -2.4], [o.x, 4.2, 1.6]]), { n: 9, lado: 0.26, cor: o.cor });
      c.por(det, base, treino, rio, P.etiqueta(o.chave, { pos: [o.x, 0.6, -2] }));
      return { ...o, det, treino, rio };
    });
    const certo = P.visto(COR.verde, 1.1);
    certo.position.set(3.6, 6.2, 1.8);
    const duvida = P.rotulo("?", { corpo: 2, cor: "#2560ff", pos: [-3.6, 6.2, 1.8] });
    c.por(certo, duvida, P.solto(malha(bloco(30, 0.3, 2.2, 0.14), plastico(COR.tinta), [0, 0, 1.8])));
    const maus = [1, 4, 5];
    const fila = Array.from({ length: 7 }, (_, i) => c.por(P.solto(P.celular(maus.includes(i) ? COR.vermelho : COR.verde, 0.85))));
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
    lados[0].det.userData.sinal(COR.ambar, alerta[0] * (0.5 + 0.5 * Math.sin(t * 14)));
  }

  Object.assign(P, { curtos: CURTOS, estacaoBalanca, reguasAtributos, placaDensidade });
})();

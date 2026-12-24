/* Peças desta pesquisa: os nove trabalhos como blocos de encaixe, o protocolo em torre, geradores e datasets. */
(() => {
  "use strict";

  const T = window.THREE;
  const D = window.Defesa;
  const P = D.pecas;
  if (!P) return;
  const { clamp, lerp, saida, suave } = D.curvas;
  const { COR, bloco, cubo, malha, grupo, plastico, fosco, vidro } = P;

  const TRABALHOS = D.dados.trabalhos;
  const GERADORES = [
    { nome: "WGAN-GP", cor: COR.wgan }, { nome: "VAE", cor: COR.vae }, { nome: "LDM", cor: COR.ldm },
    { nome: "TVAE", cor: COR.tvae }, { nome: "CTGAN", cor: COR.outros }, { nome: "Copula", cor: COR.outros },
  ];
  const CURTOS = ["Adroit", "AndroCrawl", "Closeness", "Degree", "PRS", "Drebin-215", "Emulator", "Real Device"];

  /* ---------- os nove trabalhos ---------- */

  const PECA = { w: 4.6, h: 0.72, d: 2.3, vao: 0.05 };

  /* Um trabalho: azul cheio para os quatro artigos, azul claro para os de apoio. Os pinos mostram que
     outra peça se encaixa em cima; só a última, o benchmark, não os tem. */
  function peca(n) {
    const t = TRABALHOS[n];
    const material = plastico(t.artigo ? COR.azul : COR.azulClaro);
    const cor = t.artigo ? "#ffffff" : "#1f2328";
    const frente = PECA.d / 2 + 0.07;
    const g = grupo(malha(bloco(PECA.w, PECA.h, PECA.d, 0.14), material));
    if (n < TRABALHOS.length - 1) {
      [-1.2, 1.2].forEach((x) => g.add(malha(P.cilindro(0.34, 0.15), material, [x, PECA.h, 0])));
    }
    const folga = t.artigo ? 0.75 : 0;
    g.add(P.pintura(`@nome.${t.id}`, { corpo: 0.42, cor, cabe: PECA.w - 0.5 - folga, pos: [folga / 2, PECA.h / 2, frente] }));
    if (t.artigo) g.add(P.pintura(t.artigo, { corpo: 0.5, cor, pos: [-PECA.w / 2 + 0.5, PECA.h / 2, frente] }));
    return g;
  }

  /* O protocolo: as nove peças empilhadas na ordem dos trabalhos, com o molde do que ainda falta. */
  function torre() {
    const andar = PECA.h + PECA.vao;
    const altura = (n) => 0.3 + n * andar;
    const pecas = TRABALHOS.map((_, n) => peca(n));
    const moldes = TRABALHOS.map((_, n) => {
      const m = malha(new T.BoxGeometry(PECA.w - 0.1, PECA.h - 0.1, PECA.d - 0.1), vidro(COR.azul, 0.07), [0, altura(n) + PECA.h / 2, 0], false);
      m.receiveShadow = false;
      return m;
    });
    const g = grupo(malha(bloco(6, 0.3, 3.6, 0.18), plastico(COR.branco)), ...moldes, ...pecas);
    /* As `quantas` primeiras no lugar; a última delas desce conforme `k`. */
    g.userData.montar = (quantas, k = 1) => pecas.forEach((p, n) => {
      const u = n < quantas - 1 ? 1 : (n === quantas - 1 ? k : 0);
      p.visible = u > 0;
      p.position.set(0, altura(n) + (1 - saida(u)) * 3.4, 0);
      p.rotation.set(0, (1 - saida(u)) * 0.5, 0);
      moldes[n].visible = u < 1;
    });
    /* Tira as peças conforme `ks`: a de cada falta sai para o lado, e as de cima perdem o apoio. */
    g.userData.tirar = (ks) => pecas.forEach((p, n) => {
      const abaixo = ks.slice(0, n).reduce((a, k) => a + k, 0);
      const k = ks[n];
      p.visible = true;
      moldes[n].visible = k > 0.02;
      p.position.set(k * 3.3 - Math.sin(abaixo * 0.09) * altura(n) * 0.35, altura(n) - abaixo * 0.06, k * 1.5);
      p.rotation.set(0, k * -0.35, abaixo * 0.055);
    });
    g.userData.pecas = pecas;
    /* Mostra o molde das peças em que `falta(n)` é verdadeiro. */
    g.userData.moldar = (falta) => moldes.forEach((m, n) => {
      m.visible = falta(n);
    });
    g.userData.montar(TRABALHOS.length);
    return g;
  }

  /* ---------- geradores e datasets ---------- */

  /* Anel por onde os dados reais passam e saem sintéticos. */
  function anelGerador(cor = COR.azul, raio = 1.5) {
    const aro = malha(new T.TorusGeometry(raio, raio * 0.13, 24, 80), P.metal(COR.prata));
    const nos = P.instancias(bloco(raio * 0.23, raio * 0.23, raio * 0.23, 0.05, 2), plastico(cor), 6);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      P.por(nos, i, [Math.cos(a) * raio, Math.sin(a) * raio - raio * 0.115, 0]);
    }
    const giro = grupo(aro, malha(new T.TorusGeometry(raio, raio * 0.05, 16, 80), P.luz(cor), [0, 0, raio * 0.13], false), nos);
    const g = grupo(giro);
    g.userData.giro = giro;
    return g;
  }

  /* Dataset: três discos empilhados, o desenho usual de um banco de dados. */
  function disco(cor, raio = 0.7, altura = 0.34, n = 3) {
    const mat = plastico(cor);
    const g = grupo();
    for (let i = 0; i < n; i++) g.add(malha(P.cilindro(raio, altura), mat, [0, i * altura * 1.22, 0]));
    g.userData.alto = n * altura * 1.22;
    return g;
  }

  /* Classificador: poliedro em um pedestal. Sete formas, uma por algoritmo. */
  function classificador(n, cor = COR.tinta, raio = 0.42) {
    const formas = [
      () => new T.TetrahedronGeometry(raio * 1.25), () => new T.BoxGeometry(raio * 1.5, raio * 1.5, raio * 1.5),
      () => new T.OctahedronGeometry(raio * 1.15), () => new T.IcosahedronGeometry(raio), () => new T.DodecahedronGeometry(raio),
      () => new T.ConeGeometry(raio, raio * 1.9, 6), () => new T.SphereGeometry(raio, 32, 20),
    ];
    const corpo = malha(formas[n % 7](), plastico(cor), [0, raio * 1.35 + 0.25, 0]);
    const g = grupo(malha(P.cilindro(raio * 1.2, 0.2), plastico(COR.branco)), corpo);
    g.userData.corpo = corpo;
    return g;
  }

  /* Tabela de zeros e uns com os algarismos pintados; `linhas` são textos como "0100". */
  function tabelaBits(linhas, { celula = 1, cor = COR.azul } = {}) {
    const casas = linhas.flatMap((l, i) => [...l].map((v, j) => ({ v, i, j })));
    const placa = P.instancias(bloco(celula * 0.9, 0.16, celula * 0.9, 0.08, 1), fosco(0xffffff), casas.length);
    const g = grupo(placa);
    const lugar = ({ i, j }) => [(j - (linhas[0].length - 1) / 2) * celula, (i - (linhas.length - 1) / 2) * celula];
    casas.forEach((c, n) => {
      const [x, z] = lugar(c);
      P.por(placa, n, [x, 0, z], [1, c.v === "1" ? 2.6 : 1, 1]);
      P.pintar(placa, n, c.v === "1" ? cor : 0xeef1f4);
    });
    ["0", "1"].forEach((v) => {
      const molde = P.pintura(v, { corpo: celula * 0.62, cor: v === "1" ? "#ffffff" : "#56616b" });
      const geo = molde.geometry.clone().scale(molde.scale.x, molde.scale.y, 1).rotateX(-Math.PI / 2);
      const daVez = casas.filter((c) => c.v === v);
      const inst = P.instancias(geo, molde.material, Math.max(daVez.length, 1), false);
      inst.receiveShadow = false;
      daVez.forEach((c, n) => {
        const [x, z] = lugar(c);
        P.por(inst, n, [x, v === "1" ? 0.45 : 0.175, z]);
      });
      g.add(inst);
    });
    g.userData.medidas = [linhas[0].length * celula, linhas.length * celula];
    return g;
  }

  /* Seta curta e chata sobre o chão, de `de` a `para`. */
  function seta(de, para, cor = COR.azul, largura = 0.28) {
    const a = new T.Vector3(...de);
    const b = new T.Vector3(...para);
    const comp = a.distanceTo(b);
    const g = grupo(
      malha(new T.BoxGeometry(largura, 0.12, 1).translate(0, 0, 0.5), plastico(cor)),
      malha(new T.CylinderGeometry(largura * 1.5, largura * 1.5, 0.12, 3).rotateY(Math.PI / 2 + Math.PI).scale(1, 1, 1), plastico(cor)),
    );
    g.position.copy(a);
    g.lookAt(b);
    g.userData.crescer = (k) => {
      const u = Math.max(comp * k, 0.001);
      g.visible = k > 0.01;
      g.children[0].scale.z = Math.max(u - largura * 1.2, 0.001);
      g.children[1].position.z = u - largura * 0.9;
    };
    g.userData.crescer(1);
    return g;
  }

  /* Interrogação em pé, para o que ainda não se sabe. */
  const duvida = (pos, corpo = 1.6, cor = "#00739a") => P.rotulo("?", { corpo, cor, pos });

  /* Fileira de blocos iguais que se acendem um a um: `acender(k)` de 0 a 1. */
  function lajotas(n, colunas, { lado = 0.47, passo = 0.56, cor = COR.azul, apagada = 0xe3e8ec, alta = 0.8 } = {}) {
    const inst = P.instancias(bloco(lado, 0.16, lado, 0.06, 1), fosco(0xffffff), n);
    const linhas = Math.ceil(n / colunas);
    inst.userData.acender = (k) => {
      const frente = k * (n + 8);
      for (let i = 0; i < n; i++) {
        const u = clamp((frente - i) / 8);
        P.por(inst, i, [((i % colunas) - (colunas - 1) / 2) * passo, Math.sin(u * Math.PI) * 0.5, (Math.floor(i / colunas) - (linhas - 1) / 2) * passo], [1, 1 + u * alta, 1]);
        P.pintar(inst, i, P.misturar(apagada, cor, u));
      }
    };
    inst.userData.acender(1);
    return inst;
  }

  /* Mostra um grupo conforme a força do passo: cresce ao entrar e some ao sair. */
  function mostrar(g, k) {
    g.visible = k > 0.002;
    g.scale.setScalar(Math.max(suave(clamp(k)), 0.001) * (g.userData.escala || 1));
  }

  /* Lupa: aro em pé no plano xy, com o cabo para a direita e para baixo. */
  function lupa(raio = 1.4, cor = COR.tinta) {
    const cabo = malha(new T.CylinderGeometry(raio * 0.11, raio * 0.15, raio * 1.5, 24).translate(0, -raio * 1.78, 0), plastico(cor));
    cabo.rotation.z = Math.PI / 4;
    return grupo(
      malha(new T.TorusGeometry(raio, raio * 0.1, 20, 64), plastico(cor)),
      malha(new T.CylinderGeometry(raio, raio, 0.05, 48).rotateX(Math.PI / 2), vidro(COR.azulClaro, 0.22), [0, 0, 0], false), cabo,
    );
  }

  /* ---------- cenas em estações ---------- */

  const VAO = 36;

  /* Uma estação por passo, longe das outras: só a do passo aparece. Cada uma traz
     { g, olhar: [posição, alvo], anima(k, q, foco) }, em que k(início, duração, n) é o avanço desde o
     seu passo `n`. Com `passos`, a mesma estação serve a vários, e foco(n) diz qual deles está ativo;
     `focos` diz o que enquadrar em cada um, quando não é a estação inteira. */
  function estacoes(...partes) {
    const ao = ([x, y, z], i) => [x + i * VAO, y, z];
    /* Um lugar por passo, com o número da estação dele. */
    const lugares = partes.flatMap((p, i) => Array(p.passos || 1).fill(i));
    const c = P.cena(...lugares.map((i) => P.vista(ao(partes[i].olhar[0], i), ao(partes[i].olhar[1], i))));
    partes.forEach((p, i) => {
      p.g.position.x = i * VAO;
      c.por(p.g);
    });
    c.focos(...lugares.map((i, n) => (partes[i].focos || [])[n - lugares.indexOf(i)] || partes[i].g));
    c.anima((q) => partes.forEach((p, i) => {
      const inicio = lugares.indexOf(i);
      const foco = (n) => q.foco(inicio + n);
      mostrar(p.g, lugares.reduce((soma, dona, n) => soma + (dona === i ? q.foco(n) : 0), 0));
      if (p.g.visible) p.anima((ini, dur, n = 0) => q.desde(inicio + n, ini, dur), q, foco);
    }));
    return c;
  }

  /* Base branca e nome na borda da frente dela. */
  const estacaoSolta = (w, d, x = 0, z = 0) => malha(bloco(w, 0.3, d, 0.18), plastico(COR.branco), [x, 0, z]);
  const nomeNoChao = (chave, x, z, opcoes) => P.etiqueta(chave, { pos: [x, 0.1, z], centro: [0.5, 1], ...opcoes });

  /* A torre com as peças dos trabalhos até o de número `n`, que chega por último. */
  function ateOTrabalho(n) {
    const g = torre();
    return { g, olhar: [[3.4, 6.4, 16], [0, 3.4, 0]], anima: (k) => g.userData.montar(n + 1, k(0.6, 1.3)) };
  }

  /* Relógio de mesa: `girar(horas)` põe os ponteiros na hora pedida. */
  function relogio(cor = COR.azul) {
    const ponteiro = (comp, larg, z) => {
      const m = malha(new T.BoxGeometry(larg, comp, 0.08).translate(0, comp / 2, 0), plastico(COR.tinta), [0, 2, z]);
      return m;
    };
    const minutos = ponteiro(1.2, 0.12, 0.34);
    const horas = ponteiro(0.8, 0.17, 0.26);
    const marcas = P.instancias(cubo(0.12, 0.26), fosco(COR.tinta), 12);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      P.por(marcas, i, [Math.sin(a) * 1.42, 2 + Math.cos(a) * 1.42, 0.2], [1, i % 3 ? 0.6 : 1, 1], [0, 0, -a]);
    }
    const setor = new T.Mesh(new T.CircleGeometry(1.3, 64, Math.PI / 2, 0.001), P.luz(cor, 0.32));
    setor.position.set(0, 2, 0.215);
    const g = grupo(
      malha(new T.CylinderGeometry(1.8, 1.8, 0.3, 64).rotateX(Math.PI / 2), plastico(cor), [0, 2, 0]),
      malha(new T.CylinderGeometry(1.62, 1.62, 0.08, 64).rotateX(Math.PI / 2), plastico(COR.branco), [0, 2, 0.16]),
      malha(bloco(2, 0.24, 1, 0.1), plastico(COR.tinta)), setor, marcas, horas, minutos,
      malha(new T.SphereGeometry(0.14, 20, 14), plastico(COR.tinta), [0, 2, 0.36]),
    );
    g.userData.girar = (h) => {
      horas.rotation.z = -(h / 12) * Math.PI * 2;
      minutos.rotation.z = -(h % 1) * Math.PI * 2;
      setor.geometry.dispose();
      const angulo = Math.max((h / 12) * Math.PI * 2, 0.001);
      setor.geometry = new T.CircleGeometry(1.3, 64, Math.PI / 2 - angulo, angulo);
    };
    g.userData.girar(4);
    return g;
  }

  /* Posições de uma fileira centrada: `n` lugares a cada `passo`. */
  const fileira = (n, passo) => Array.from({ length: n }, (_, i) => lerp(0, (n - 1) * passo, n > 1 ? i / (n - 1) : 0) - ((n - 1) * passo) / 2);

  Object.assign(P, {
    TRABALHOS, GERADORES, CURTOS, PECA, peca, torre, anelGerador, disco, classificador, tabelaBits, seta, duvida, lajotas,
    mostrar, relogio, fileira, lupa, estacoes, estacaoSolta, nomeNoChao, ateOTrabalho,
  });
})();

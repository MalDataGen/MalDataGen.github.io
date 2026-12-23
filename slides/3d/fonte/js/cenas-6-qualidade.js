/* Cenas da parte 4 e do fechamento: distância, insight, métricas, assimetria, síntese, futuro e conclusão. */
(() => {
  "use strict";

  const T = window.THREE;
  const D = window.Defesa;
  const P = D.pecas;
  if (!P) return;
  const { fase, saida, suave, elastico, clamp, lerp, aleatorio } = D.curvas;
  const { COR, bloco, malha, grupo, instancias, por, pintar, misturar, plastico, fosco, cena, vista, GERADORES } = P;

  /* ================= as matrizes reais do deck ================= */

  /* Cada placa: 150 amostras maliciosas × 231 atributos; à direita da divisa, os raros (< 5%). */
  function placaAmostras(nome, cor, chave) {
    const { matrizes } = D.dados;
    const m = P.matriz(matrizes[nome], { celula: 0.05, altura: 0.1, cor, divisa: matrizes.divisa, alturaRara: 0.5 });
    const [, prof] = m.userData.medidas;
    const xDivisa = m.userData.x(matrizes.divisa);
    m.add(malha(new T.BoxGeometry(0.05, 0.7, prof + 0.3), fosco(COR.tinta), [xDivisa, 0.5, 0]));
    const eixo = [["@3d.frequentes", -2.3], ["@3d.raros", 3.4]].map(([texto, dx]) => P.etiqueta(texto, { pos: [xDivisa + dx, 0.1, prof / 2 + 0.3], centro: [0.5, 0.8] }));
    m.add(P.etiqueta(chave, { px: 34, pos: [xDivisa - 2.3, 0.4, -prof / 2 - 0.2], centro: [0.5, 0] }), ...eixo);
    m.userData.eixo = eixo;
    return m;
  }

  D.cenas.distancia = () => {
    const VAO = 16;
    const perto = (i) => vista([i * VAO + 1.6, 11.6, 11.4], [i * VAO, 0.1, 0.4]);
    const c = cena(perto(0), perto(1), perto(2), vista([VAO + 2.5, 24, 22], [VAO, 0, 1]));
    const placas = [placaAmostras("Real", COR.vermelho, "@3d.real"), placaAmostras("WGAN-GP", COR.wgan, "WGAN-GP"), placaAmostras("VAE", COR.vae, "VAE")];
    c.por(...placas);
    c.focos(...placas, placas);
    c.anima((q) => placas.forEach((m, i) => {
      const junta = suave(q.desde(3, 0, 1.3));
      m.position.set(lerp(i * VAO, VAO, junta), 0, (i - 1) * 11.4 * junta);
      /* Nos três primeiros passos, só a placa da vez; no último, as três. */
      m.visible = Math.max(q.foco(i), junta) > 0.01;
      m.userData.eixo.forEach((r) => {
        r.material.opacity = 1 - junta;
      });
      if (q.passo < i) m.userData.revelar(0.0001);
      else m.userData.revelar(q.desde(i, 0.5, 2.2), Math.round(saida(q.desde(i, 2.4, 1.2)) * 40) / 40);
    }));
    return c;
  };

  /* ================= insight: quem não produz os raros parece mais perto ================= */

  function placaConceito(cor, raros, semente) {
    const rnd = aleatorio(semente);
    const linhas = Array.from({ length: 12 }, () => Array.from({ length: 18 }, (_, j) => (rnd() < (j < 7 ? 0.82 - j * 0.06 : raros) ? "1" : "0")).join(""));
    return P.matriz(linhas, { celula: 0.27, altura: 0.27, cor, divisa: 7, alturaRara: 0.6 });
  }

  function regua(de, para, chave, centro) {
    const a = new T.Vector3(...de);
    const b = new T.Vector3(...para);
    const comp = a.distanceTo(b);
    const m = malha(new T.BoxGeometry(comp, 0.1, 0.5).translate(comp / 2, 0, 0), plastico(COR.ambar));
    m.position.copy(a);
    m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    const meio = a.clone().lerp(b, 0.5);
    const r = P.etiqueta(chave, { pos: [meio.x, 0.6, meio.z], centro });
    return { itens: [m, r], medir(k) {
      m.scale.x = Math.max(k, 0.001);
      r.material.opacity = clamp(k * 4 - 3);
    } };
  }

  D.cenas.insight = () => {
    const c = cena(vista([1.6, 12.5, 15], [0, 0.4, 0.4]));
    const real = placaConceito(COR.vermelho, 0.08, 4);
    const semRaros = placaConceito(COR.azul, 0, 12);
    const comRaros = placaConceito(COR.vae, 0.11, 31);
    real.position.set(-1.4, 0, -4.4);
    semRaros.position.set(-3.6, 0, 1.4);
    comRaros.position.set(4, 0, 4.2);
    const curta = regua([-2.4, 0.5, -2.6], [-3.2, 0.5, -0.4], "@3d.maisPerto", [1.15, 0.5]);
    const longa = regua([-0.2, 0.5, -2.6], [3.4, 0.5, 2.4], "@3d.maisLonge", [-0.15, 0.5]);
    c.por(real, semRaros, comRaros, ...curta.itens, ...longa.itens);
    c.por(P.etiqueta("@3d.real", { pos: [-1.4, 0.5, -6.3], centro: [0.5, 0] }), P.etiqueta("@3d.semRaros", { pos: [-3.6, 0, 3.1], centro: [0.5, 0.8] }), P.etiqueta("@3d.comRaros", { pos: [4, 0, 5.9], centro: [0.5, 0.8] }));
    c.por(P.rotulo("@3d.ilustracao", { px: 26, fonte: "mono", cor: "#4d5d7e", pos: [6.4, 0.5, -6.3], centro: [1, 0] }));
    c.anima((q) => {
      const ergue = saida(fase(q.t, 1.6, 1.2)) * (0.8 + 0.2 * Math.sin(q.t * 2));
      [real, semRaros, comRaros].forEach((m, i) => m.userData.revelar(fase(q.t, 0.2 + i * 0.35, 1.4), ergue));
      curta.medir(saida(fase(q.t, 2.4, 0.8)));
      longa.medir(saida(fase(q.t, 3, 1.4)));
    });
    return c;
  };

  /* ================= acertos de cada métrica, de oito ================= */

  const METRICAS = [["metricas.ancora", 5, 7], ["metricas.prevalencia", 5, 8], ["metricas.mmd", 6, 8], ["metricas.distancia", 3, 0]];
  const PASSO_PINO = 0.72;
  const pinoX = (bloco2, n) => (bloco2 ? 0.75 : -6.15) + (n + 0.5) * PASSO_PINO;

  /* Escolher ao acaso acertaria 2,7 de 8: um marco âmbar em cada grupo de bolas da fileira. */
  function marcosDoAcaso(alto) {
    const mat = fosco(COR.ambar);
    return [false, true].flatMap((b) => [
      malha(new T.BoxGeometry(0.06, 0.9, 0.06), mat, [pinoX(b, 2.2), alto + 0.45, 0.3], false),
      malha(new T.BoxGeometry(0.06, 0.02, 0.76), mat, [pinoX(b, 2.2), alto + 0.01, 0.68], false),
      malha(new T.BoxGeometry(0.06, alto, 0.02), mat, [pinoX(b, 2.2), alto / 2, 1.06], false),
    ]);
  }

  function fileiraMetrica([chave, completos, reduzidos], i) {
    const alto = (3 - i) * 1.45 + 1.05;
    const g = grupo(malha(bloco(13.4, alto, 2.1, 0.14), plastico(COR.branco)), P.rotulo(`@${chave}`, { pos: [0, alto - 0.62, 1.12] }), ...marcosDoAcaso(alto));
    const bolas = instancias(new T.SphereGeometry(0.29, 28, 18), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, clearcoat: 0.6 }), 16);
    g.add(bolas);
    g.position.z = -3.3 + i * 2.1;
    const acertou = (n) => (n < 8 ? n < completos : n - 8 < reduzidos);
    return { g, anima(q) {
      const fraca = clamp((i === 3 ? 0 : q.foco(1)) + (i === 1 || i === 2 ? 0 : q.foco(2)));
      for (let n = 0; n < 16; n++) {
        const k = elastico(fase(q.t, 0.4 + i * 0.35 + (n % 8) * 0.1, 0.9));
        const ok = acertou(n);
        const viva = misturar(i === 3 ? COR.ambar : COR.azul, COR.claro, fraca * 0.8);
        por(bolas, n, [pinoX(n > 7, n % 8), alto + (ok ? 0.3 * k + 0.06 : 0.02), -0.15], ok ? 0.6 + 0.4 * k : 0.55);
        pintar(bolas, n, ok ? misturar(0xd5ddea, viva, k) : 0xd5ddea);
      }
    } };
  }

  D.cenas.metricas = () => {
    const c = cena(vista([1.6, 10.4, 17.5], [0, 2, 0.6]));
    METRICAS.forEach((linha, i) => {
      const f = fileiraMetrica(linha, i);
      c.por(f.g);
      c.anima(f.anima);
    });
    c.por(P.etiqueta("@3d.completos", { px: 32, pos: [-3.2, 6.6, -3.6], centro: [0.5, 0] }), P.etiqueta("@3d.reduzidos", { px: 32, pos: [3.6, 6.6, -3.6], centro: [0.5, 0] }));
    c.por(P.etiqueta("@3d.acaso", { px: 28, cor: "#8f5a00", pos: [pinoX(false, 2.2), 0, 4.5], centro: [0.5, 0.8] }));
    return c;
  };

  /* ================= assimetria Δ = TR–TS − TS–TR ================= */

  const DELTAS = [[0.6, -0.1], [0.2, 6.7], [3.3, 7.2], [-3.4, -2.9]];

  function parDelta([nome, cor], valores, i) {
    const e = 0.5;
    const g = grupo();
    const barras = valores.map((v, j) => {
      const clara = new T.Color(cor).lerp(new T.Color(0xffffff), 0.5).getHex();
      const m = malha(new T.BoxGeometry(1.15, 1, 1.15).translate(0, v > 0 ? 0.5 : -0.5, 0), plastico(j ? cor : clara).clone(), [(j - 0.5) * 1.34, 0, 0]);
      const texto = () => `${v > 0 ? "+" : ""}${D.idioma.numero(v, 1)}`;
      const r = P.rotulo(texto, { emPe: 26, pos: [(j - 0.5) * 1.34, v > 0 ? Math.max(v * e, 0.3) + 0.05 : v * e - 0.05, 0.58], centro: [0.5, v > 0 ? 0 : 1] });
      g.add(m, r);
      return { m, r, alto: Math.abs(v) * e };
    });
    g.add(P.rotulo(nome, { pos: [0, i === 3 ? 0.3 : -1.15, 1], centro: [0.5, i === 3 ? 0 : 1] }));
    const apagar = P.apagavel(g);
    return { g, anima(q) {
      apagar(i === 2 ? 0 : 0.8 * q.foco(1));
      barras.forEach((b, j) => {
        const k = saida(fase(q.t, 0.4 + i * 0.25 + j * 0.15, 1.3));
        b.m.scale.y = Math.max(b.alto * k, 0.02);
        b.r.material.opacity = clamp(k * 3 - 2);
      });
    } };
  }

  D.cenas.assimetria = () => {
    const c = cena(vista([1.4, 7.2, 18.2], [0, 3.7, 0]));
    const alto = grupo(P.teto(13.4, 3, COR.tinta, 0.1));
    alto.position.y = 3.6;
    [...GERADORES, ["TVAE", COR.sdv]].forEach((par, i) => {
      const o = parDelta(par, DELTAS[i], i);
      o.g.position.x = (i - 1.5) * 3.3;
      alto.add(o.g);
      c.anima(o.anima);
    });
    alto.add(P.etiqueta("@3d.poucoDiverso", { px: 36, cor: "#1240c8", pos: [-5, 3, 0] }), P.etiqueta("@3d.menosPlausivel", { px: 36, cor: "#8f5a00", pos: [-5, -3, 0] }));
    c.por(alto, P.rotulo("@3d.legendaDelta", { px: 26, fonte: "mono", cor: "#4d5d7e", pos: [0, 0, 1], centro: [0.5, 1] }));
    return c;
  };

  /* ================= síntese das hipóteses ================= */

  D.cenas.sintese = () => {
    const X = (i) => (i % 2 ? 2.5 : -2.5);
    const ESTANTE = 4.9;
    const c = cena(...[0, 1, 2, 3].map((i) => vista([X(i) * 0.6 + 0.8, 8.4, 17], [0, 3, 0])));
    c.por(malha(bloco(9.4, ESTANTE, 3.6, 0.2), plastico(COR.branco), [0, 0, -3.4]));
    [0, 1, 2, 3].forEach((i) => {
      const selo = i < 2 ? P.meioSelo() : P.visto(COR.verde, 1);
      /* H1 e H2 no alto da estante; H3 e H4 na frente, no chão. */
      const alto = 1.5;
      const base = grupo(malha(P.cilindro(1.5, alto, 1.4), plastico(COR.branco)), P.rotulo(`H${i + 1}`, { corpo: 0.72, cor: "#2560ff", pos: [0, alto * 0.5, 1.5] }));
      base.position.set(X(i), i < 2 ? ESTANTE : 0, i < 2 ? -3.4 : 1.4);
      base.add(selo);
      const apagar = P.apagavel(selo);
      c.por(base);
      c.anima((q) => {
        const foco = q.foco(i);
        const visto = q.passo > i ? 0.35 : 1;
        apagar(0.85 * (1 - foco) * visto);
        selo.scale.setScalar(1.15 + foco * 0.65);
        selo.position.y = alto + 1.35 + foco * 0.2 + Math.sin(q.t * 1.3 + i) * 0.06;
        selo.rotation.y = foco * Math.sin(q.t * 1.1) * 0.4;
      });
    });
    return c;
  };

  /* ================= trabalhos futuros: o caminho continua ================= */

  function alvo() {
    const g = grupo();
    [1.05, 0.7, 0.35].forEach((r, i) => g.add(malha(new T.CylinderGeometry(r, r, 0.14 + i * 0.06, 48).rotateX(Math.PI / 2), plastico(i % 2 ? COR.branco : COR.azul), [0, 1.2, 0])));
    return g;
  }

  function moeda() {
    const m = malha(new T.CylinderGeometry(0.85, 0.85, 0.16, 56).rotateX(Math.PI / 2), P.metal(COR.ouro), [0, 1.1, 0]);
    return grupo(m, P.rotulo("0 | 1", { corpo: 0.44, pos: [0, 1.1, 0.4], sobre: false }));
  }

  function misto() {
    const inst = instancias(P.cubo(0.42), fosco(0xffffff), 27);
    for (let i = 0; i < 27; i++) {
      por(inst, i, [((i % 3) - 1) * 0.47, Math.floor(i / 9) * 0.47, ((Math.floor(i / 3) % 3) - 1) * 0.47]);
      pintar(inst, i, i % 2 ? COR.vermelho : COR.azul);
    }
    return inst;
  }

  function sementes() {
    return grupo(...[-0.75, 0, 0.75].map((x, i) => {
      const m = malha(bloco(0.62, 0.62, 0.62, 0.12), plastico(i === 1 ? COR.azul : COR.azulClaro), [x, 0.05, i === 1 ? 0.4 : -0.2]);
      m.rotation.y = 0.5 + i;
      return m;
    }));
  }

  function novosModulos() {
    return grupo(...[COR.sdv, COR.vae, COR.verde].map((cor, i) => {
      const m = P.modulo(cor, [1.5, 0.62, 1.1]);
      m.position.y = i * 0.66;
      m.rotation.y = i * 0.12;
      return m;
    }));
  }

  /* Em que fração do comprimento o caminho passa mais perto do ponto. */
  function fracaoMaisPerto(caminho, [x, , z]) {
    const n = 320;
    const longe = Array.from({ length: n + 1 }, (_, i) => {
      const p = caminho.getPointAt(i / n);
      return Math.hypot(p.x - x, p.z - z);
    });
    return longe.indexOf(Math.min(...longe)) / n;
  }

  D.cenas.futuro = () => {
    const c = cena(vista([2.6, 11.5, 13], [0.2, 0.8, -1]), vista([2.6, 11.5, -0.2], [0.2, 0.8, -14.2]));
    /* Em zigue-zague, para nenhuma pedra esconder a seguinte. */
    const lugar = (i) => [[-1.7, 2.3, -1.7, 1.9, -2.1, 1.9][i], 0, 3.4 - i * 4.4];
    const p = P.peneira(1.9, 5);
    p.position.y = 0.9;
    const objetos = [misto(), grupo(p), sementes(), novosModulos(), moeda(), alvo()];
    const caminho = P.curva([[0, 0.05, 10], ...objetos.map((_, i) => lugar(i)).map(([x, , z]) => [x, 0.05, z]), [0, 0.05, -46]]);
    const estrada = P.tubo(caminho, 0.13, COR.azulClaro, 160);
    c.por(P.solto(estrada));
    /* No celular em pé, o texto fica acima da maquete: a estrada só liga as pedras do passo. */
    const marcos = objetos.map((_, i) => fracaoMaisPerto(caminho, lugar(i)));
    c.anima((q) => {
      const [de, ate] = [q.foco(0) > 0.01 ? 0 : 3, q.foco(1) > 0.01 ? 5 : 2];
      if (q.retrato) estrada.userData.crescer(marcos[ate], marcos[de]);
      else estrada.userData.crescer(1);
    });
    const pedras = objetos.map((o, i) => {
      const dentro = grupo(o);
      dentro.position.y = 0.35;
      const apagar = P.apagavel(dentro);
      /* O número fica do lado oposto ao do trecho da estrada que chega à pedra. */
      const direita = i === 0 || i % 2 === 1;
      const pedra = grupo(malha(P.cilindro(1.75, 0.35, 1.65), plastico(COR.branco)), dentro, P.rotulo(String(i + 1), { px: 46, cor: "#2560ff", pos: [direita ? 1.5 : -1.5, 0.1, 1.5], centro: [direita ? 0 : 1, 0.8] }));
      pedra.position.set(...lugar(i));
      c.por(pedra);
      c.anima((q) => {
        /* Só as três pedras do passo ficam no caminho. */
        const vez = i < 3 ? 0 : 1;
        pedra.scale.setScalar(Math.max(q.foco(vez), 0.001));
        const aceso = elastico(q.desde(vez, 0.5 + (i % 3) * 0.45, 1));
        apagar(0.85 * (1 - clamp(aceso)));
        dentro.scale.setScalar(0.85 + aceso * 0.25);
        dentro.rotation.y = Math.sin(q.t * 0.7 + i) * 0.35 * clamp(aceso);
      });
      return pedra;
    });
    c.focos(pedras.slice(0, 3), pedras.slice(3));
    return c;
  };

  /* ================= conclusão: comparar distribuições ================= */

  /* Prevalência média de cada bloco de 6 atributos, na matriz real e na da WGAN-GP. */
  function prevalencia(linhas, blocos) {
    return Array.from({ length: blocos }, (_, b) => {
      const uns = linhas.reduce((s, l) => s + [...l.slice(b * 6, b * 6 + 6)].filter((v) => v === "1").length, 0);
      return uns / (linhas.length * 6);
    });
  }

  D.cenas.conclusao = () => {
    const c = cena(vista([2, 7.6, 17.4], [0, 2.5, 0]));
    const { Real, "WGAN-GP": sint } = D.dados.matrizes;
    const n = 20;
    const [a, b] = [prevalencia(Real, n), prevalencia(sint, n)];
    const reais = instancias(P.cubo(0.27, 1), plastico(COR.vermelho), n);
    const geradas = instancias(P.cubo(0.27, 1), plastico(COR.azul), n);
    c.por(reais, geradas, malha(bloco(14, 0.3, 2.6, 0.2), plastico(COR.branco)));
    c.por(P.etiqueta("@3d.real", { px: 36, emPe: 32, cor: "#b3261e", pos: [0.8, 7, 0] }), P.etiqueta("WGAN-GP", { px: 36, emPe: 32, cor: "#1240c8", pos: [5.2, 7, 0] }));
    c.por(P.rotulo("@3d.legendaPrevalencia", { px: 26, fonte: "mono", cor: "#4d5d7e", pos: [0, 0, 1.5], centro: [0.5, 1] }));
    c.anima((q) => {
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 0.67;
        const k1 = saida(fase(q.t, 0.3 + i * 0.05, 1.2));
        const k2 = elastico(fase(q.t, 1.7 + i * 0.07, 1.4));
        por(reais, i, [x - 0.14, 0.3, 0], [1, Math.max(a[i] * 8 * k1, 0.02), 4]);
        por(geradas, i, [x + 0.14, 0.3, 0], [1, Math.max(b[i] * 8 * k2, 0.02), 4]);
      }
    });
    return c;
  };
})();

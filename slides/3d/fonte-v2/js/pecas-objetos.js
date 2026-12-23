/* Objetos das maquetes: troféu, balança, matriz de bits, barra, detector, celular e outros. */
(() => {
  "use strict";

  const T = window.THREE;
  const D = window.Defesa;
  const P = D.pecas;
  if (!P) return;
  const { clamp, lerp, aleatorio, saida } = D.curvas;
  const { COR, plastico, fosco, metal, vidro, luz, bloco, cubo, malha, grupo, instancias, por, pintar } = P;

  const cilindro = (r, h, r2 = r) => new T.CylinderGeometry(r2, r, h, 48).translate(0, h / 2, 0);

  /* Permite clarear um grupo inteiro: 0 mostra as cores próprias e 1 deixa a peça quase branca. */
  function apagavel(g) {
    const pecas = [];
    const claro = new T.Color(COR.claro);
    g.traverse((o) => {
      if (!o.material || o.isSprite || !o.material.color) return;
      /* As superfícies claras, com luz própria, já são quase brancas. */
      if (o.material.emissive && o.material.emissive.getHex()) return;
      o.material = o.material.clone();
      pecas.push({ mat: o.material, cor: o.material.color.clone(), inst: o.isInstancedMesh ? o : null });
    });
    let ultimo = -1;
    return (k) => {
      if (Math.abs(k - ultimo) < 0.002) return;
      ultimo = k;
      pecas.forEach((p) => p.mat.color.copy(p.cor).lerp(claro, k));
    };
  }

  /* ---------- prêmios e papéis ---------- */

  function trofeu(cor = COR.ouro, escala = 1) {
    const perfil = [
      [0, 0], [0.42, 0], [0.42, 0.1], [0.15, 0.2], [0.11, 0.62], [0.28, 0.78], [0.62, 1.12], [0.72, 1.78],
      [0.65, 1.78], [0.55, 1.16], [0, 0.94],
    ].map((p) => new T.Vector2(...p));
    const material = metal(cor);
    const taca = malha(new T.LatheGeometry(perfil, 48), material, [0, 0.34, 0]);
    const asa = new T.TorusGeometry(0.3, 0.055, 12, 32);
    const g = grupo(
      malha(bloco(1.1, 0.34, 1.1, 0.08), plastico(COR.tinta)), taca,
      malha(asa, material, [0.8, 1.76, 0]), malha(asa, material, [-0.8, 1.76, 0]),
    );
    g.scale.setScalar(escala);
    return g;
  }

  function medalha(cor, escala = 1) {
    const disco = malha(new T.CylinderGeometry(0.78, 0.78, 0.16, 56).rotateX(Math.PI / 2), metal(cor), [0, 1.2, 0]);
    const miolo = malha(new T.TorusGeometry(0.56, 0.05, 12, 48), metal(cor), [0, 1.2, 0.09]);
    const fita = (x, giro) => {
      const m = malha(new T.BoxGeometry(0.36, 1.25, 0.06), plastico(COR.azul), [x, 2.35, -0.04]);
      m.rotation.z = giro;
      return m;
    };
    const g = grupo(malha(bloco(1.3, 0.3, 0.8, 0.08), plastico(COR.tinta)), disco, miolo, fita(-0.26, 0.28), fita(0.26, -0.28));
    g.scale.setScalar(escala);
    return g;
  }

  /* Pilha de folhas: `cair(k)` faz as folhas chegarem uma a uma. */
  function folhas(n, semente = 3, [w, d] = [2.2, 3]) {
    const inst = instancias(bloco(w, 0.07, d, 0.05), fosco(0xfbfcfd), n);
    const rnd = aleatorio(semente);
    const giros = Array.from({ length: n }, () => (rnd() - 0.5) * 0.16);
    inst.userData.cair = (k) => {
      for (let i = 0; i < n; i++) {
        const u = clamp(k * (n + 4) - i, 0, 4) / 4;
        por(inst, i, [0, i * 0.12 + (1 - saida(u)) * 5, 0], u > 0 ? 1 : 0, giros[i] + (1 - u) * 1.5);
        pintar(inst, i, i % 3 === 1 ? 0xdcebf1 : 0xffffff);
      }
    };
    inst.userData.cair(1);
    return inst;
  }

  function livro(cor, [w, h, d] = [2, 0.42, 2.7]) {
    return grupo(
      malha(bloco(w, 0.08, d, 0.06), plastico(cor)),
      malha(new T.BoxGeometry(w - 0.16, h - 0.16, d - 0.16), fosco(0xfbfcfd), [0.04, h / 2, 0]),
      malha(bloco(w, 0.08, d, 0.06), plastico(cor), [0, h - 0.08, 0]),
      malha(new T.BoxGeometry(0.08, h - 0.06, d - 0.06), plastico(cor), [-w / 2 + 0.05, h / 2, 0]),
    );
  }

  function capelo() {
    const tampo = malha(bloco(2.6, 0.12, 2.6, 0.06), plastico(COR.tinta), [0, 1.05, 0]);
    tampo.rotation.y = Math.PI / 4;
    const borla = malha(new T.CylinderGeometry(0.1, 0.16, 0.6, 16), plastico(COR.ouro), [1.72, 0.55, 0]);
    const cordao = malha(new T.BoxGeometry(1.75, 0.04, 0.05), plastico(COR.ouro), [0.86, 1.2, 0]);
    return grupo(malha(cilindro(0.95, 0.75, 1.02), plastico(COR.tinta), [0, 0.35, 0]), tampo, cordao, borla,
      malha(new T.SphereGeometry(0.1, 16, 12), plastico(COR.ouro), [0, 1.22, 0]));
  }

  /* ---------- aparelhos ---------- */

  /* Celular em pé; a tela muda de cor por `userData.tela`. */
  function celular(cor = COR.azul, escala = 1) {
    const tela = new T.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 0.35, roughness: 0.3 });
    const corpo = malha(bloco(1.02, 0.17, 2, 0.16), plastico(0x1a2335));
    const vidroTela = malha(bloco(0.88, 0.03, 1.78, 0.1), tela, [0, 0.165, 0], false);
    const deitado = grupo(corpo, vidroTela);
    deitado.rotation.x = Math.PI / 2;
    deitado.position.set(0, 1, 0);
    const g = grupo(deitado);
    g.scale.setScalar(escala);
    g.userData.tela = (nova) => {
      tela.color.set(nova);
      tela.emissive.set(nova);
    };
    return g;
  }

  function formaEscudo() {
    const s = new T.Shape();
    s.moveTo(0, 1.25);
    s.bezierCurveTo(0.4, 1.02, 0.8, 0.95, 1.05, 0.95);
    s.bezierCurveTo(1.1, -0.1, 0.75, -0.85, 0, -1.25);
    s.bezierCurveTo(-0.75, -0.85, -1.1, -0.1, -1.05, 0.95);
    s.bezierCurveTo(-0.8, 0.95, -0.4, 1.02, 0, 1.25);
    return s;
  }

  function escudo(cor, escala = 1) {
    const geo = new T.ExtrudeGeometry(formaEscudo(), {
      depth: 0.22, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 4, curveSegments: 20,
    });
    const m = malha(geo.translate(0, 0, -0.11), plastico(cor));
    m.scale.setScalar(escala);
    return m;
  }

  /* Sinal de certo, em pé, centrado na origem. */
  function visto(cor = COR.azul, escala = 1) {
    const s = new T.Shape();
    [[-0.62, 0.02], [-0.42, 0.24], [-0.16, -0.04], [0.44, 0.58], [0.64, 0.36], [-0.16, -0.44]]
      .forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p)));
    const geo = new T.ExtrudeGeometry(s, {
      depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 2,
    });
    const m = malha(geo.translate(0, 0, -0.08), plastico(cor));
    m.scale.setScalar(escala);
    return m;
  }

  /* Detector: arco com escudo; `sinal(cor, força)` acende a lâmpada. */
  function detector(cor, [w, h] = [3, 3.4]) {
    const lampada = luz(COR.claro);
    const brilho = P.halo(COR.azul, 2.4, 0);
    const esfera = new T.Mesh(new T.SphereGeometry(0.2, 24, 16), lampada);
    esfera.position.set(0, h + 0.75, 0);
    brilho.position.copy(esfera.position);
    const e = escudo(cor, 0.55);
    e.position.set(0, h + 0.1, 0.42);
    const g = grupo(
      malha(bloco(0.42, h, 0.8, 0.12), plastico(COR.branco), [-w / 2, 0, 0]),
      malha(bloco(0.42, h, 0.8, 0.12), plastico(COR.branco), [w / 2, 0, 0]),
      malha(bloco(w + 0.42, 0.55, 0.8, 0.14), plastico(COR.branco), [0, h - 0.2, 0]),
      malha(bloco(w - 0.6, 0.06, 0.12, 0.02), fosco(cor), [0, h - 0.26, 0.3]), e, esfera, brilho,
    );
    g.userData.sinal = (novaCor, forca) => {
      lampada.color.copy(P.misturar(COR.claro, novaCor, forca));
      brilho.material.color.set(novaCor);
      brilho.material.opacity = 0.7 * forca;
    };
    return g;
  }

  /* ---------- balança ---------- */

  function prato() {
    const g = grupo(malha(cilindro(1.5, 0.12, 1.6), metal(COR.prata), [0, -2.4, 0]));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      const fio = P.tubo(P.curva([[0, 0, 0], [Math.cos(a) * 0.72, -1.2, Math.sin(a) * 0.72], [Math.cos(a) * 1.45, -2.3, Math.sin(a) * 1.45]]), 0.02, COR.cinza, 8);
      g.add(fio);
    }
    g.userData.nivel = -2.28;
    return g;
  }

  /* `inclinar(a)`: ângulo positivo desce o prato da esquerda. */
  function balanca(braco = 3.1, alturaMastro = 5) {
    const travessa = grupo(malha(new T.BoxGeometry(braco * 2 + 0.3, 0.2, 0.3), metal(COR.prata)));
    travessa.position.y = alturaMastro;
    const pratos = [prato(), prato()];
    const g = grupo(
      malha(cilindro(1.5, 0.3, 1.35), plastico(COR.tinta)), malha(cilindro(0.16, alturaMastro, 0.12), metal(COR.prata)),
      malha(new T.SphereGeometry(0.28, 24, 16), metal(COR.ouro), [0, alturaMastro + 0.05, 0]), travessa, ...pratos,
    );
    g.userData.pratos = pratos;
    g.userData.inclinar = (a) => {
      travessa.rotation.z = a;
      pratos.forEach((p, i) => {
        const s = i ? 1 : -1;
        p.position.set(s * braco * Math.cos(a), alturaMastro + s * braco * Math.sin(a), 0);
      });
    };
    g.userData.inclinar(0);
    return g;
  }

  /* Cubos empilhados em camadas de `lado` × `lado`, centrados na origem. */
  function pilha(n, { cor, tam = 0.42, porLado = 3, folga = 1.08 }) {
    const inst = instancias(bloco(tam, tam, tam, tam * 0.16), plastico(cor), n);
    const passo = tam * folga;
    const meio = ((porLado - 1) * passo) / 2;
    inst.userData.encher = (k) => {
      for (let i = 0; i < n; i++) {
        const u = clamp(k * (n + 3) - i, 0, 3) / 3;
        const andar = Math.floor(i / porLado ** 2);
        const pos = [(i % porLado) * passo - meio, andar * passo + (1 - saida(u)) * 4, (Math.floor(i / porLado) % porLado) * passo - meio];
        por(inst, i, pos, u > 0 ? 1 : 0);
      }
    };
    inst.userData.encher(1);
    return inst;
  }

  /* ---------- matriz de bits ---------- */

  /* Placa com um cubo por valor 1. Opções: celula, cheio (fração ocupada), altura, cor, corRara e alturaRara (a partir da coluna `divisa`). */
  function matriz(linhas, opcoes) {
    const o = { celula: 0.16, altura: 0.16, cheio: 0.84, cor: COR.tinta, divisa: Infinity, corRara: null, alturaRara: 0, ...opcoes };
    const nL = linhas.length;
    const nC = linhas[0].length;
    const uns = [];
    linhas.forEach((l, i) => [...l].forEach((v, j) => {
      if (v === "1") uns.push([i, j]);
    }));
    const inst = instancias(cubo(o.celula * o.cheio, o.altura), fosco(0xffffff), Math.max(uns.length, 1));
    const g = grupo(malha(bloco(nC * o.celula + 0.4, 0.2, nL * o.celula + 0.4, 0.12), plastico(COR.branco)), inst);
    const rara = o.corRara === null ? o.cor : o.corRara;
    uns.forEach(([, j], i) => pintar(inst, i, j >= o.divisa ? rara : o.cor));
    let ultimo = -1;
    /* Os cubos sobem em onda, da primeira à última coluna; `raras` ergue só os atributos raros. */
    g.userData.revelar = (k, raras = 0) => {
      if (k + raras * 7 === ultimo) return;
      ultimo = k + raras * 7;
      uns.forEach(([i, j], n) => {
        const u = saida(clamp(k * 1.5 - (j / nC) * 0.35 - (i / nL) * 0.15));
        const cresce = j >= o.divisa ? 1 + raras * (o.alturaRara / o.altura) : 1;
        por(inst, n, [(j - nC / 2 + 0.5) * o.celula, 0.2, (i - nL / 2 + 0.5) * o.celula], [u, u * cresce, u]);
      });
    };
    g.userData.revelar(1);
    g.userData.x = (coluna) => (coluna - nC / 2) * o.celula;
    g.userData.medidas = [nC * o.celula, nL * o.celula];
    return g;
  }

  /* ---------- barras e tetos ---------- */

  /* Barra com o valor na frente ou, com `acima`, sobre ela. `subir(k)` cresce do chão; `apagar(k)` clareia. */
  function barra({ h, cor, w = 1, d = 1, texto = null, px = 30, emPe = px, acima = false }) {
    const mat = plastico(cor).clone();
    const m = malha(bloco(w, h, d, Math.min(w, d) * 0.1), mat);
    const g = grupo(m);
    const lugar = acima ? { folga: 0.12, z: 0, centro: [0.5, 0] } : { folga: -0.2, z: d / 2 + 0.05, centro: [0.5, 1] };
    const alto = texto === null ? null : P.etiqueta(texto, { px, emPe, pos: [0, 0, lugar.z], centro: lugar.centro });
    if (alto) g.add(alto);
    const propria = new T.Color(cor);
    const claro = new T.Color(COR.claro);
    const dados = g.userData;
    dados.altura = (v) => {
      m.scale.y = Math.max(v / h, 0.001);
      if (alto) alto.position.y = v + lugar.folga;
    };
    dados.subir = (k) => {
      dados.altura(h * k);
      if (alto) alto.material.opacity = clamp(k * 3 - 2);
    };
    dados.apagar = (k) => mat.color.copy(propria).lerp(claro, k);
    dados.subir(1);
    return g;
  }

  /* Placa de vidro que marca uma referência; o contorno desenha o nível. */
  function teto(w, d, cor = COR.tinta, opacidade = 0.13) {
    const borda = (bw, bd, x, z) => malha(new T.BoxGeometry(bw, 0.05, bd), fosco(cor), [x, 0, z], false);
    return grupo(
      malha(new T.BoxGeometry(w, 0.03, d), vidro(cor, opacidade), [0, 0, 0], false),
      borda(w, 0.05, 0, -d / 2), borda(w, 0.05, 0, d / 2), borda(0.05, d, -w / 2, 0), borda(0.05, d, w / 2, 0),
    );
  }

  /* ---------- seleção e blocos ---------- */

  /* Peneira: moldura com grade; `n` fios em cada direção. */
  function peneira(w = 5, n = 8) {
    const g = grupo();
    const lado = plastico(COR.tinta);
    [[0, -w / 2, w + 0.3, 0.3], [0, w / 2, w + 0.3, 0.3], [-w / 2, 0, 0.3, w + 0.3], [w / 2, 0, 0.3, w + 0.3]]
      .forEach(([x, z, lw, ld]) => g.add(malha(bloco(lw, 0.5, ld, 0.08), lado, [x, -0.25, z])));
    const fio = instancias(new T.BoxGeometry(w, 0.05, 0.05), metal(COR.prata), n * 2);
    for (let i = 0; i < n; i++) {
      const p = -w / 2 + ((i + 0.5) * w) / n;
      por(fio, i, [0, 0, p]);
      por(fio, i + n, [p, 0, 0], 1, Math.PI / 2);
    }
    g.add(fio);
    return g;
  }

  /* Módulo encaixável do framework: bloco com pino e etiqueta. */
  function modulo(cor, [w, h, d] = [2, 1, 1.6]) {
    return grupo(
      malha(bloco(w, h, d, 0.16), plastico(cor)),
      malha(cilindro(0.22, 0.16), plastico(cor), [-w * 0.24, h, 0]), malha(cilindro(0.22, 0.16), plastico(cor), [w * 0.24, h, 0]),
    );
  }

  /* Forma gaussiana repetível: n posições em torno da origem. */
  function nuvem(n, raio, semente) {
    const rnd = aleatorio(semente);
    const normal = () => Math.sqrt(-2 * Math.log(rnd() + 1e-6)) * Math.cos(2 * Math.PI * rnd());
    return Array.from({ length: n }, () => [normal() * raio, normal() * raio, normal() * raio]);
  }

  /* Move `inst` de um conjunto de posições a outro; `k` vai de 0 a 1. */
  function transitar(inst, de, para, k, escala = 1) {
    de.forEach((a, i) => por(inst, i, a.map((v, e) => lerp(v, para[i][e], k)), escala));
  }

  /* Traços de dados entre duas cenas vizinhas, a `vao` de distância: a câmera passa por eles no voo.
     As pontas ficam livres, para nenhum traço aparecer com a câmera parada. */
  function rastro(vao) {
    const n = 170;
    const rnd = aleatorio(77);
    const inst = instancias(new T.BoxGeometry(1, 1, 1), fosco(0xffffff), n, false);
    const cores = [COR.azul, COR.azulClaro, COR.azul, COR.tinta, COR.azulClaro];
    for (let i = 0; i < n; i++) {
      const grosso = 0.1 + rnd() * 0.16;
      por(inst, i, [(rnd() - 0.5) * (vao - 52), 0.4 + rnd() * 6, rnd() * 20 - 13], [1.5 + rnd() * 5.5, grosso, grosso]);
      pintar(inst, i, cores[i % cores.length]);
    }
    return inst;
  }

  Object.assign(P, {
    cilindro, apagavel, trofeu, medalha, folhas, livro, capelo, celular, escudo, visto, detector, balanca, pilha,
    matriz, barra, teto, peneira, modulo, nuvem, transitar, rastro,
  });
})();

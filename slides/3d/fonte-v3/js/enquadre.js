/* Enquadramento automático: calcula a distância e o deslocamento da câmera que fazem a maquete
   caber na área livre do slide, em qualquer idioma e formato de tela. */
(() => {
  "use strict";

  const T = window.THREE;
  const D = window.Defesa;
  if (!T) return;

  const CANTOS = Array.from({ length: 8 }, (_, i) => [i & 1, (i >> 1) & 1, (i >> 2) & 1]);
  const MUITAS = 400;
  const SUMIDO = 0.02;
  const SEM_FOLGA = [0, 0, 0, 0];
  const LONGE = 400;

  function juntarCaixa(caixa, matriz, pontos) {
    CANTOS.forEach(([x, y, z]) => {
      const p = new T.Vector3(x ? caixa.max.x : caixa.min.x, y ? caixa.max.y : caixa.min.y, z ? caixa.max.z : caixa.min.z);
      pontos.push({ p: p.applyMatrix4(matriz), folga: SEM_FOLGA, fixo: false });
    });
  }

  /* O rótulo sempre olha para a câmera: um ponto com folga à esquerda, à direita, embaixo e em cima.
     Nos de tamanho fixo, a folga é uma fração da tela, e não uma medida do mundo. */
  function juntarRotulo(s, pontos) {
    const { x: w, y: h } = new T.Vector3().setFromMatrixScale(s.matrixWorld);
    const folga = [s.center.x * w, (1 - s.center.x) * w, s.center.y * h, (1 - s.center.y) * h];
    pontos.push({ p: new T.Vector3().setFromMatrixPosition(s.matrixWorld), folga, fixo: s.userData.fixo });
  }

  function juntarInstancias(m, pontos) {
    if (m.count > MUITAS) {
      m.computeBoundingBox();
      juntarCaixa(m.boundingBox, m.matrixWorld, pontos);
      return;
    }
    const uma = new T.Matrix4();
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, uma);
      if (uma.getMaxScaleOnAxis() > SUMIDO) juntarCaixa(m.geometry.boundingBox, uma.premultiply(m.matrixWorld), pontos);
    }
  }

  function juntarMalha(obj, pontos) {
    if (!obj.geometry.boundingBox || obj.isPoints) obj.geometry.computeBoundingBox();
    if (obj.isInstancedMesh) juntarInstancias(obj, pontos);
    else juntarCaixa(obj.geometry.boundingBox, obj.matrixWorld, pontos);
  }

  /* Percorre a maquete; peças marcadas como soltas (estradas, anéis, brilhos) não contam. */
  function juntar(obj, pontos) {
    if (!obj.visible || obj.userData.solto || obj.matrixWorld.getMaxScaleOnAxis() < SUMIDO) return;
    if (obj.isSprite) {
      if (obj.material.opacity > SUMIDO) juntarRotulo(obj, pontos);
    } else if (obj.isMesh || obj.isPoints) juntarMalha(obj, pontos);
    obj.children.forEach((f) => juntar(f, pontos));
  }

  function eixosDaCamera(pos, alvo) {
    const recuo = pos.clone().sub(alvo).normalize();
    const direita = new T.Vector3(0, 1, 0).cross(recuo).normalize();
    return { recuo, direita, cima: recuo.clone().cross(direita) };
  }

  /* Retângulo que a maquete ocupa na tela, de −1 a 1, com a câmera à distância `s` do alvo. */
  function retangulo(locais, s, { tangente, aspecto }) {
    const r = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
    locais.forEach(({ a, b, c, folga, fixo }) => {
      const f = 1 / (Math.max(s - c, 0.01) * tangente);
      const [esq, dir, baixo, cima] = folga.map((v) => v * (fixo ? 1 / tangente : f));
      r.x0 = Math.min(r.x0, (a * f - esq) / aspecto);
      r.x1 = Math.max(r.x1, (a * f + dir) / aspecto);
      r.y0 = Math.min(r.y0, b * f - baixo);
      r.y1 = Math.max(r.y1, b * f + cima);
    });
    return r;
  }

  /* Menor distância em que a maquete cabe na área livre. */
  function menorDistancia(locais, livre, lente) {
    let perto = Math.max(...locais.map((l) => l.c)) + 0.5;
    let longe = LONGE;
    for (let i = 0; i < 40; i++) {
      const meio = (perto + longe) / 2;
      const r = retangulo(locais, meio, lente);
      if (r.x1 - r.x0 > livre.larg || r.y1 - r.y0 > livre.alt) perto = meio;
      else longe = meio;
    }
    return longe;
  }

  /* `area` = [esquerda, topo, direita, base] em frações da tela; devolve a pose da câmera. */
  D.enquadrar = (grupo, vista, area, { aspecto, fov }) => {
    const alvo = new T.Vector3(...vista.alvo);
    const eixos = eixosDaCamera(new T.Vector3(...vista.pos), alvo);
    const pontos = [];
    grupo.updateMatrixWorld(true);
    [vista.foco || grupo].flat().forEach((o) => juntar(o, pontos));
    let locais = pontos.map(({ p, folga, fixo }) => {
      p.sub(alvo);
      return { a: p.dot(eixos.direita), b: p.dot(eixos.cima), c: p.dot(eixos.recuo), folga, fixo };
    });
    const lente = { tangente: Math.tan((fov * Math.PI) / 360), aspecto };
    const livre = { larg: (area[2] - area[0]) * 2, alt: (area[3] - area[1]) * 2 };
    let longe = menorDistancia(locais, livre, lente);
    /* Se nem no limite coube, a culpa é de um rótulo de tamanho fixo: contam só as peças. */
    if (longe > LONGE * 0.99) {
      locais = locais.filter((l) => !l.fixo);
      longe = menorDistancia(locais, livre, lente);
    }
    const r = retangulo(locais, longe, lente);
    return {
      pos: alvo.clone().addScaledVector(eixos.recuo, longe),
      alvo,
      lado: (area[0] + area[2] - 1 - (r.x0 + r.x1) / 2) / 2,
      desce: ((r.y0 + r.y1) / 2 - (1 - area[1] - area[3])) / 2,
    };
  };
})();

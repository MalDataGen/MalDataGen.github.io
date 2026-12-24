/* Palco: escala, passos, idiomas, navegação, índice, notas do apresentador e contadores. */
(() => {
  "use strict";

  const D = window.Defesa;
  const { clamp } = D.curvas;
  /* Mesma chave e mesmos valores da página ../../apresentacao/, para a escolha valer nas duas. */
  const CHAVE_IDIOMA = "maldatagen-apres-idioma";
  const VALIDOS = { pt: "pt", "pt-br": "pt", en: "en", es: "es" };
  const achar = (id) => document.getElementById(id);

  const palco = achar("palco");
  const canvas = achar("cena3d");
  const veu = achar("veu");
  const numero = achar("numero");
  const notas = achar("notas");
  const ajuda = achar("ajuda");
  const indice = achar("indice");
  const cortina = achar("cortina");
  const controles = achar("controles");
  const slides = [...palco.querySelectorAll(".slide")];
  const parado = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    || new URLSearchParams(location.search).has("quadro");

  const onde = { slide: -1, passo: 0 };
  let digitado = "";
  let inicio = 0;
  let ocioso = 0;

  const totalPassos = (i) => Number(slides[i].dataset.passos || 1);

  /* ---------- escala do palco lógico ---------- */

  /* Deitado: 1920 × 1080. Em pé (celular): 1000 de largura e altura conforme a tela. */
  function medidas(w, h) {
    if (h <= w * 1.1) return { retrato: false, larg: 1920, alt: 1080 };
    return { retrato: true, larg: 1000, alt: clamp((h / w) * 1000, 1560, 2300) };
  }

  function ajustar() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const m = medidas(w, h);
    const s = Math.min(w / m.larg, h / m.alt);
    const ox = (w - m.larg * s) / 2;
    const oy = (h - m.alt * s) / 2;
    document.body.classList.toggle("retrato", m.retrato);
    document.body.classList.toggle("tablet", m.retrato && w >= 600);
    Object.assign(palco.style, {
      width: `${m.larg}px`,
      height: `${m.alt}px`,
      transform: `translate(${ox}px, ${oy}px) scale(${s})`,
    });
    const caixa = { left: `${ox}px`, top: `${oy}px`, width: `${m.larg * s}px`, height: `${m.alt * s}px` };
    Object.assign(canvas.style, caixa);
    Object.assign(veu.style, caixa);
    D.mundo.redimensionar(m.larg * s, m.alt * s);
    remedir(0);
  }

  /* ---------- área livre para a cena 3D ---------- */

  const areas = new Map();
  const recolhido = ".item:not(.aberto) .item__corpo";

  /* Até onde vai o conteúdo do slide, em frações do palco. O cabeçalho ocupa a largura toda: ele só
     conta na altura, e a cena começa abaixo dele, ao lado do texto. */
  function limites(slide) {
    const p = palco.getBoundingClientRect();
    const faixa = document.createRange();
    const nos = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
    const caixas = [...slide.querySelectorAll("img")].map((el) => el.getBoundingClientRect());
    const topo = slide.querySelector(".cabeca");
    while (nos.nextNode()) {
      const pai = nos.currentNode.parentElement;
      if (nos.currentNode.data.trim() && !pai.closest(recolhido) && !pai.closest(".cabeca, .oculto")) {
        faixa.selectNodeContents(nos.currentNode);
        caixas.push(faixa.getBoundingClientRect());
      }
    }
    const cabeca = topo ? topo.getBoundingClientRect().bottom : p.top;
    const direita = Math.max(p.left, ...caixas.map((c) => c.right));
    const base = Math.max(cabeca, ...caixas.map((c) => c.bottom));
    return [(direita - p.left) / p.width, (base - p.top) / p.height, (cabeca - p.top) / p.height];
  }

  /* Percorre todos os passos sem animação, para a câmera não depender do passo em que se está. */
  function medirSlide(i) {
    const slide = slides[i];
    palco.classList.add("medindo");
    const todos = Array.from({ length: totalPassos(i) }, (_, passo) => {
      aplicarPasso(slide, passo, true);
      return limites(slide);
    });
    aplicarPasso(slide, i === onde.slide ? onde.passo : 0, true);
    void slide.offsetWidth;
    palco.classList.remove("medindo");
    const [direita, base, cabeca] = [0, 1, 2].map((n) => Math.max(...todos.map((m) => m[n])));
    return { direita, base, cabeca };
  }

  /* Ao lado do texto; no celular em pé e nos gráficos largos, embaixo dele. */
  function areaLivre(i) {
    if (!areas.has(i)) areas.set(i, medirSlide(i));
    const { direita, base, cabeca } = areas.get(i);
    const retrato = document.body.classList.contains("retrato");
    const embaixo = retrato || slides[i].dataset.veu === "baixo";
    /* A cena termina acima da barra de controles, para nenhum rótulo ficar atrás dela. */
    const chao = retrato ? 0.93 : 0.905;
    veu.className = embaixo ? "veu veu--baixo" : "veu";
    veu.style.setProperty("--borda", `${(embaixo ? base : direita) * 100}%`);
    if (embaixo) return [0.045, base + 0.025, 0.955, chao];
    return [Math.max(direita + 0.025, 0.44), Math.max(cabeca + 0.02, 0.07), 0.98, chao];
  }

  function remedir(duracao) {
    areas.clear();
    if (onde.slide >= 0) D.mundo.reenquadrar(areaLivre(onde.slide), duracao);
  }

  /* ---------- contadores ---------- */

  function contar(el) {
    const final = el.textContent;
    const lido = D.idioma.lerNumero(final);
    if (!lido || parado) return;
    const antes = final.slice(0, lido.inicio);
    const depois = final.slice(lido.fim);
    const t0 = performance.now() + 350;
    el.dataset.final = final;
    const passo = (agora) => {
      if (el.dataset.final !== final) return;
      const k = clamp((agora - t0) / 1500);
      if (k >= 1 || !el.closest(".ativo")) {
        el.textContent = final;
        delete el.dataset.final;
        return;
      }
      el.textContent = antes + D.idioma.numero(lido.valor * (1 - (1 - k) ** 4), lido.casas) + depois;
      requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }

  /* ---------- passos ---------- */

  const visivel = (el, passo) => {
    if (el.dataset.desde) return passo >= Number(el.dataset.desde);
    return el.dataset.passo.split(" ").includes(String(passo));
  };

  /* Mostra só o que pertence ao passo e devolve os contadores que acabaram de aparecer. */
  function aplicarPasso(slide, passo, novoSlide) {
    const novos = novoSlide ? [...slide.querySelectorAll(".conta")] : [];
    slide.querySelectorAll("[data-passo], [data-desde]").forEach((el) => {
      const mostra = visivel(el, passo);
      if (mostra && el.hidden && !novoSlide) novos.push(...el.querySelectorAll(".conta"));
      el.hidden = !mostra;
    });
    slide.querySelectorAll("[data-item]").forEach((el) => {
      const abre = Number(el.dataset.item) === passo;
      if (abre && !el.classList.contains("aberto") && !novoSlide) novos.push(...el.querySelectorAll(".conta"));
      el.classList.toggle("aberto", abre);
      el.classList.toggle("visto", Number(el.dataset.item) < passo);
    });
    return novos.filter((el) => !el.closest("[hidden]") && !el.closest("[data-item]:not(.aberto)"));
  }

  function reiniciarAnimacoes(slide) {
    slide.classList.remove("ativo");
    // Força o navegador a recalcular o estilo para reiniciar as animações CSS.
    void slide.offsetWidth;
    slide.classList.add("ativo");
  }

  function trocarSlide(novo) {
    if (onde.slide >= 0) {
      slides[onde.slide].classList.remove("ativo");
      slides[onde.slide].inert = true;
    }
    slides[novo].inert = false;
    reiniciarAnimacoes(slides[novo]);
  }

  /* Ao voltar, a maquete já aparece com a animação do passo terminada. */
  function voltando(novo, passo) {
    if (novo === onde.slide) return passo < onde.passo;
    return novo < onde.slide && passo > 0;
  }

  /* Vai a um slide e passo; `passo` negativo significa o último passo. */
  function irPara(slidePedido, passoPedido = 0) {
    const novo = clamp(slidePedido, 0, slides.length - 1);
    const ultimo = totalPassos(novo) - 1;
    const passo = passoPedido < 0 ? ultimo : clamp(passoPedido, 0, ultimo);
    if (novo === onde.slide && passo === onde.passo) return;
    const novoSlide = novo !== onde.slide;
    const direcao = novo >= onde.slide ? 1 : -1;
    const concluido = voltando(novo, passo);
    if (novoSlide) trocarSlide(novo);
    Object.assign(onde, { slide: novo, passo });
    const { cena, base } = slides[novo].dataset;
    aplicarPasso(slides[novo], passo, novoSlide).forEach(contar);
    D.mundo.ativar({ cena, passo: Number(base || 0) + passo, direcao, novoSlide, concluido, area: areaLivre(novo) });
    if (slides[novo + 1]) D.mundo.adiantar(slides[novo + 1].dataset.cena);
    atualizarApoio();
  }

  function andar(sentido) {
    if (!inicio) inicio = performance.now();
    const proximo = onde.passo + sentido;
    const cabe = proximo >= 0 && proximo < totalPassos(onde.slide);
    if (cabe) irPara(onde.slide, proximo);
    else if (slides[onde.slide + sentido]) irPara(onde.slide + sentido, sentido > 0 ? 0 : -1);
  }

  /* ---------- numeração, notas e índice ---------- */

  function atualizarApoio() {
    const passos = totalPassos(onde.slide);
    const pagina = String(onde.slide + 1);
    numero.textContent = passos > 1 ? `${pagina} · ${onde.passo + 1}/${passos}` : pagina;
    history.replaceState(null, "", `#${onde.slide + 1}${onde.passo ? `.${onde.passo + 1}` : ""}`);
    achar("notas-fala").textContent = D.idioma.texto(`${slides[onde.slide].id}.nota`, true);
    atualizarRelogio();
    const noInicio = onde.slide === 0 && onde.passo === 0;
    const noFim = onde.slide === slides.length - 1 && onde.passo === passos - 1;
    controles.querySelectorAll('[data-acao="inicio"], [data-acao="anterior"]').forEach((b) => {
      b.disabled = noInicio;
    });
    controles.querySelectorAll('[data-acao="fim"], [data-acao="proximo"]').forEach((b) => {
      b.disabled = noFim;
    });
    indice.querySelectorAll("button").forEach((b, i) => b.classList.toggle("atual", i === onde.slide));
  }

  function atualizarRelogio() {
    const seg = inicio ? Math.floor((performance.now() - inicio) / 1000) : 0;
    const mm = String(Math.floor(seg / 60)).padStart(2, "0");
    const ss = String(seg % 60).padStart(2, "0");
    achar("notas-meta").textContent = `${onde.slide + 1}/${slides.length} · ${mm}:${ss}`;
  }

  function montarIndice() {
    const lista = indice.querySelector("ol");
    lista.replaceChildren(...slides.map((s, i) => {
      const item = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.slide = String(i);
      b.textContent = D.idioma.texto(`${s.id}.indice`, true);
      item.append(b);
      return item;
    }));
  }

  /* ---------- idioma ---------- */

  function idiomaInicial() {
    let pedido = new URLSearchParams(location.search).get("lang");
    try {
      pedido = pedido || localStorage.getItem(CHAVE_IDIOMA);
    } catch (erro) {
      console.info("Preferência de idioma indisponível:", erro.name);
    }
    return VALIDOS[String(pedido).toLowerCase()] || "pt";
  }

  function mudarIdioma(id) {
    D.idioma.definir(id);
    controles.querySelectorAll("[data-idioma]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.idioma === id));
    });
    montarIndice();
    remedir(0.9);
    if (onde.slide >= 0) atualizarApoio();
    try {
      localStorage.setItem(CHAVE_IDIOMA, id === "pt" ? "pt-BR" : id);
    } catch (erro) {
      console.info("Preferência de idioma não foi salva:", erro.name);
    }
  }

  function proximoIdioma() {
    const { lista } = D.idioma;
    mudarIdioma(lista[(lista.indexOf(D.idioma.atual()) + 1) % lista.length]);
  }

  /* ---------- comandos ---------- */

  function telaCheia() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch((erro) => console.warn("Tela cheia:", erro.message));
  }

  function alternarIndice() {
    const abre = indice.hidden;
    indice.hidden = !abre;
    if (abre) indice.querySelectorAll("button")[onde.slide].focus();
  }

  const ACOES = {
    inicio: () => irPara(0),
    anterior: () => andar(-1),
    proximo: () => andar(1),
    fim: () => irPara(slides.length - 1, -1),
    indice: alternarIndice,
    telaCheia,
  };

  const ATALHOS = {
    ArrowRight: () => andar(1),
    PageDown: () => andar(1),
    " ": () => andar(1),
    ArrowLeft: () => andar(-1),
    PageUp: () => andar(-1),
    ArrowDown: () => irPara(onde.slide + 1),
    ArrowUp: () => irPara(onde.slide - 1),
    Home: ACOES.inicio,
    End: ACOES.fim,
    n: () => notas.classList.toggle("aberta"),
    f: telaCheia,
    b: () => cortina.classList.toggle("fechada"),
    l: proximoIdioma,
    i: alternarIndice,
    "?": () => ajuda.classList.toggle("aberta"),
    Escape: fecharCamadas,
  };

  function fecharCamadas() {
    indice.hidden = true;
    ajuda.classList.remove("aberta");
    notas.classList.remove("aberta");
    cortina.classList.remove("fechada");
  }

  function irAoDigitado() {
    const pedido = Number(digitado);
    digitado = "";
    if (pedido >= 1) irPara(pedido - 1);
  }

  const atalhoDe = ({ key }) => ATALHOS[key.length === 1 ? key.toLowerCase() : key];

  function tecla(ev) {
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
    if (!indice.hidden && ["Enter", " ", "Tab"].includes(ev.key)) return;
    if (/^\d$/.test(ev.key)) {
      digitado += ev.key;
      return;
    }
    if (ev.key === "Enter" && digitado) {
      irAoDigitado();
      return;
    }
    const acao = atalhoDe(ev);
    if (!acao) return;
    ev.preventDefault();
    digitado = "";
    acao();
  }

  function clique(ev) {
    const b = ev.target.closest("button");
    if (b && b.dataset.acao) ACOES[b.dataset.acao]();
    else if (b && b.dataset.idioma) mudarIdioma(b.dataset.idioma);
    else if (b && b.dataset.slide) {
      indice.hidden = true;
      irPara(Number(b.dataset.slide));
    } else if (!ev.target.closest("a, .indice, .notas, .ajuda")) andar(1);
    if (b) b.blur();
  }

  function toque() {
    let x0 = null;
    window.addEventListener("touchstart", (ev) => {
      x0 = ev.touches[0].clientX;
    }, { passive: true });
    window.addEventListener("touchend", (ev) => {
      if (x0 === null) return;
      const dx = ev.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) andar(dx < 0 ? 1 : -1);
      x0 = null;
    });
  }

  function cursorOcioso() {
    document.body.classList.remove("ocioso");
    clearTimeout(ocioso);
    ocioso = setTimeout(() => document.body.classList.add("ocioso"), 2500);
  }

  /* ---------- início ---------- */

  function irAoEndereco() {
    const [slide, passo] = location.hash.slice(1).split(".").map(Number);
    if (slide >= 1) irPara(slide - 1, passo >= 1 ? passo - 1 : 0);
    else if (onde.slide < 0) irPara(0);
  }

  function ligarEventos() {
    window.addEventListener("resize", ajustar);
    window.addEventListener("keydown", tecla);
    window.addEventListener("click", clique);
    window.addEventListener("contextmenu", (ev) => {
      ev.preventDefault();
      andar(-1);
    });
    window.addEventListener("mousemove", cursorOcioso);
    window.addEventListener("hashchange", irAoEndereco);
    document.addEventListener("fullscreenchange", () => {
      const b = controles.querySelector('[data-acao="telaCheia"]');
      b.setAttribute("aria-pressed", String(Boolean(document.fullscreenElement)));
    });
    toque();
    setInterval(atualizarRelogio, 1000);
  }

  async function iniciar() {
    slides.forEach((s) => {
      s.inert = true;
    });
    mudarIdioma(idiomaInicial());
    ajustar();
    ligarEventos();
    try {
      await document.fonts.ready;
      await D.mundo.pronto;
    } catch (erro) {
      console.error("Falha ao preparar a cena 3D:", erro);
    }
    irAoEndereco();
    cursorOcioso();
    achar("carregando").classList.add("pronto");
    document.documentElement.dataset.pronto = "sim";
  }

  iniciar();
})();

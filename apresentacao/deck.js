/* Palco da apresentação: escala, navegação (teclado, clique, toque), contador, progresso,
   endereço por slide (#3), tela cheia (F) e troca de idioma (PT, EN, ES). */
(() => {
  "use strict";

  const PAISAGEM = { largura: 1920, altura: 1080 };
  const RETRATO = { largura: 1000, altura: 1780 };
  const CHAVE_IDIOMA = "maldatagen-apres-idioma";
  const IDIOMAS = ["pt-BR", "en", "es"];

  const raiz = document.documentElement;
  const palco = document.getElementById("palco");
  const canvas = document.getElementById("cena3d");
  const veu = document.getElementById("veu");
  const contador = document.getElementById("contador");
  const progresso = document.getElementById("progresso");
  const slides = [...palco.querySelectorAll(".slide")];
  const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const textos = window.MalDataGenTextos || {};
  const original = new Map();

  /* Estado público: a cena 3D (módulo carregado depois) lê daqui ao iniciar. */
  const estado = { indice: -1, cena: "", largura: 1, altura: 1, retrato: false, idioma: "pt-BR" };
  window.MalDataGenDeck = estado;

  function avisar(nome, detalhe) {
    document.dispatchEvent(new CustomEvent(`maldatagen:${nome}`, { detail: detalhe }));
  }

  /* ---------- escala do palco ---------- */

  function ajustar() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const retrato = w / h < 0.9;
    const base = retrato ? RETRATO : PAISAGEM;
    raiz.classList.toggle("retrato", retrato);
    const s = Math.min(w / base.largura, h / base.altura);
    const ox = (w - base.largura * s) / 2;
    const oy = (h - base.altura * s) / 2;
    palco.style.width = `${base.largura}px`;
    palco.style.height = `${base.altura}px`;
    palco.style.transform = `translate(${ox}px, ${oy}px) scale(${s})`;
    const caixa = {
      left: `${ox}px`,
      top: `${oy}px`,
      width: `${base.largura * s}px`,
      height: `${base.altura * s}px`,
    };
    Object.assign(canvas.style, caixa);
    Object.assign(veu.style, caixa);
    Object.assign(estado, { largura: base.largura * s, altura: base.altura * s, retrato });
    avisar("tamanho", { largura: estado.largura, altura: estado.altura, retrato });
  }

  /* ---------- números ---------- */

  function formatar(valor, casas) {
    return new Intl.NumberFormat(estado.idioma, {
      minimumFractionDigits: casas,
      maximumFractionDigits: casas,
    }).format(valor);
  }

  function contar(el) {
    const alvo = Number(el.dataset.contar);
    if (reduzido) {
      el.textContent = formatar(alvo, 0);
      return;
    }
    const t0 = performance.now();
    const passo = (agora) => {
      if (!el.closest(".ativo")) return;
      const k = Math.min(Math.max((agora - t0 - 400) / 1800, 0), 1);
      el.textContent = formatar(alvo * (1 - (1 - k) ** 4), 0);
      if (k < 1) requestAnimationFrame(passo);
    };
    el.textContent = formatar(0, 0);
    requestAnimationFrame(passo);
  }

  /* ---------- idioma ---------- */

  function guardarOriginais() {
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      original.set(el.dataset.i18n, el.textContent);
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      original.set(`aria:${el.dataset.i18nAria}`, el.getAttribute("aria-label"));
    });
    original.set("titulo-doc", document.title);
    const meta = document.querySelector('meta[name="description"]');
    original.set("descricao", meta.content);
  }

  function texto(chave, curto) {
    const traducao = textos[chave] && textos[chave][curto];
    return traducao || original.get(chave) || "";
  }

  function traduzir(curto) {
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = curto === "pt" ? original.get(el.dataset.i18n) : texto(el.dataset.i18n, curto);
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const chave = el.dataset.i18nAria;
      const valor = curto === "pt" ? original.get(`aria:${chave}`) : texto(chave, curto);
      el.setAttribute("aria-label", valor || original.get(`aria:${chave}`));
    });
    document.title = curto === "pt" ? original.get("titulo-doc") : texto("titulo-doc", curto);
    const meta = document.querySelector('meta[name="description"]');
    meta.content = curto === "pt" ? original.get("descricao") : texto("descricao", curto);
    document.querySelectorAll("[data-num]").forEach((el) => {
      el.textContent = formatar(Number(el.dataset.num), Number(el.dataset.dec || 0));
    });
    document.querySelectorAll("[data-contar]").forEach((el) => {
      el.textContent = formatar(Number(el.dataset.contar), 0);
    });
  }

  function mudarIdioma(lang, guardar) {
    const idioma = IDIOMAS.includes(lang) ? lang : "pt-BR";
    estado.idioma = idioma;
    raiz.lang = idioma;
    traduzir(idioma.slice(0, 2));
    document.querySelectorAll(".idioma").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.lang === idioma));
    });
    if (guardar) {
      try {
        localStorage.setItem(CHAVE_IDIOMA, idioma);
      } catch (erro) {
        console.info("Idioma não guardado:", erro.name);
      }
      const url = new URL(location.href);
      if (idioma === "pt-BR") url.searchParams.delete("lang");
      else url.searchParams.set("lang", idioma);
      history.replaceState(null, "", url);
    }
    avisar("idioma", { idioma });
  }

  /* ---------- navegação ---------- */

  function reiniciarAnimacoes(slide) {
    slide.classList.remove("ativo");
    // Força o recálculo de estilo para reiniciar as animações CSS ao voltar a um slide.
    void slide.offsetWidth;
    slide.classList.add("ativo");
  }

  function irPara(indice) {
    const novo = Math.min(Math.max(indice, 0), slides.length - 1);
    if (Number.isNaN(novo) || novo === estado.indice) return;
    if (estado.indice >= 0) {
      raiz.classList.remove("imediato");
      slides[estado.indice].classList.remove("ativo");
      slides[estado.indice].inert = true;
    }
    estado.indice = novo;
    const slide = slides[novo];
    slide.inert = false;
    reiniciarAnimacoes(slide);
    slide.querySelectorAll("[data-contar]").forEach(contar);
    contador.textContent = `${novo + 1} / ${slides.length}`;
    progresso.style.width = `${((novo + 1) / slides.length) * 100}%`;
    history.replaceState(null, "", `${location.pathname}${location.search}#${novo + 1}`);
    raiz.classList.toggle("denso", slide.hasAttribute("data-denso"));
    estado.cena = slide.dataset.cena;
    avisar("slide", { indice: novo, cena: estado.cena });
  }

  const avancar = (passo) => irPara(estado.indice + passo);

  function telaCheia() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (raiz.requestFullscreen) {
      raiz.requestFullscreen().catch(() => {});
    }
  }

  const ATALHOS = {
    ArrowRight: () => avancar(1),
    ArrowDown: () => avancar(1),
    PageDown: () => avancar(1),
    " ": () => avancar(1),
    Enter: () => avancar(1),
    ArrowLeft: () => avancar(-1),
    ArrowUp: () => avancar(-1),
    PageUp: () => avancar(-1),
    Backspace: () => avancar(-1),
    Home: () => irPara(0),
    End: () => irPara(slides.length - 1),
    f: telaCheia,
  };

  function tecla(ev) {
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
    const emControle = ev.target.closest && ev.target.closest("a, button");
    if (emControle && (ev.key === " " || ev.key === "Enter")) return;
    const acao = ATALHOS[ev.key.length === 1 ? ev.key.toLowerCase() : ev.key];
    if (!acao) return;
    ev.preventDefault();
    acao();
  }

  function clique(ev) {
    if (ev.button !== 0 || ev.target.closest("a, button, .idiomas, .controles")) return;
    if (window.getSelection && String(window.getSelection())) return;
    avancar(ev.clientX < window.innerWidth * 0.25 ? -1 : 1);
  }

  function toque() {
    let x0 = null;
    let y0 = null;
    window.addEventListener(
      "touchstart",
      (ev) => {
        x0 = ev.touches[0].clientX;
        y0 = ev.touches[0].clientY;
      },
      { passive: true },
    );
    window.addEventListener("touchend", (ev) => {
      if (x0 === null) return;
      const dx = ev.changedTouches[0].clientX - x0;
      const dy = ev.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) avancar(dx < 0 ? 1 : -1);
      x0 = null;
    });
  }

  function lerHash() {
    const n = Number.parseInt(location.hash.slice(1), 10);
    return Number.isInteger(n) && n >= 1 ? n - 1 : 0;
  }

  /* ---------- início ---------- */

  function ligarControles() {
    document.getElementById("anterior").addEventListener("click", () => avancar(-1));
    document.getElementById("proximo").addEventListener("click", () => avancar(1));
    document.getElementById("tela-cheia").addEventListener("click", telaCheia);
    document.querySelectorAll(".idioma").forEach((b) => {
      b.addEventListener("click", () => mudarIdioma(b.dataset.lang, true));
    });
  }

  function iniciar() {
    slides.forEach((s) => {
      s.inert = true;
      s.querySelectorAll(".r").forEach((el, i) => el.style.setProperty("--i", String(i)));
    });
    guardarOriginais();
    ligarControles();
    ajustar();
    window.addEventListener("resize", ajustar);
    window.addEventListener("keydown", tecla);
    window.addEventListener("click", clique);
    window.addEventListener("hashchange", () => irPara(lerHash()));
    toque();
    mudarIdioma(raiz.lang, false);
    irPara(lerHash());
  }

  iniciar();
})();

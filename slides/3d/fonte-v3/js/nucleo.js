/* Núcleo da apresentação: curvas de animação, textos nos três idiomas e formatação de números. */
(() => {
  "use strict";

  const D = { cenas: {} };
  window.Defesa = D;

  /* ---------- curvas de animação ---------- */

  const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
  const fase = (t, inicio, dur) => clamp((t - inicio) / dur);
  const saida = (k) => 1 - (1 - k) ** 3;
  const suave = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2);
  const lerp = (a, b, k) => a + (b - a) * k;

  function elastico(k) {
    if (k <= 0 || k >= 1) return clamp(k);
    return 2 ** (-10 * k) * Math.sin(((k * 10 - 0.75) * 2 * Math.PI) / 3) + 1;
  }

  function quique(k) {
    const n = 7.5625;
    const d = 2.75;
    if (k < 1 / d) return n * k * k;
    if (k < 2 / d) return n * (k - 1.5 / d) ** 2 + 0.75;
    if (k < 2.5 / d) return n * (k - 2.25 / d) ** 2 + 0.9375;
    return n * (k - 2.625 / d) ** 2 + 0.984375;
  }

  /* Gerador pseudoaleatório com semente: a mesma cena sai igual em toda execução. */
  function aleatorio(semente) {
    let a = semente >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  D.curvas = { clamp, fase, saida, suave, lerp, elastico, quique, aleatorio };

  /* ---------- dados e textos ---------- */

  const lerJson = (id) => JSON.parse(document.getElementById(id).textContent);
  D.dados = lerJson("json-dados");
  const textos = lerJson("json-textos");

  const LOCAIS = { pt: "pt-BR", en: "en", es: "es" };
  const SEPARADORES = { pt: [".", ","], en: [",", "."], es: [".", ","] };
  const ouvintes = [];
  let atual = "pt";

  /* Texto de uma chave no idioma atual, sem as marcas de destaque quando `limpo`. */
  function texto(chave, limpo = false) {
    const linha = textos[chave];
    if (!linha) return chave;
    return limpo ? linha[atual].replace(/[*^]/g, "").replace(/\|/g, " ") : linha[atual];
  }

  function numero(valor, dec = 0) {
    const [milhar, decimal] = SEPARADORES[atual];
    const [inteiro, fracao] = Math.abs(valor).toFixed(dec).split(".");
    const agrupado = inteiro.replace(/\B(?=(\d{3})+$)/g, milhar);
    return (valor < 0 ? "−" : "") + agrupado + (fracao ? decimal + fracao : "");
  }

  /* Converte em número o primeiro valor escrito em um texto; devolve null se não houver. */
  function lerNumero(frase) {
    const achado = /\d[\d.,]*\d|\d/.exec(frase);
    if (!achado) return null;
    const [milhar, decimal] = SEPARADORES[atual];
    const puro = achado[0].split(milhar).join("").replace(decimal, ".");
    const casas = puro.includes(".") ? puro.split(".")[1].length : 0;
    return { valor: Number(puro), casas, inicio: achado.index, fim: achado.index + achado[0].length };
  }

  /* *assim* vira destaque azul e ^assim^ vira destaque vermelho, sempre como texto puro. */
  function marcar(destino, frase) {
    frase.split(/(\*[^*]+\*|\^[^^]+\^)/).forEach((pedaco) => {
      if (!/^[*^].+[*^]$/.test(pedaco)) {
        destino.append(pedaco);
        return;
      }
      const el = document.createElement("span");
      el.className = pedaco[0] === "^" ? "destaque destaque--red" : "destaque";
      el.textContent = pedaco.slice(1, -1);
      destino.append(el);
    });
  }

  /* Preenche um elemento; a barra vertical separa as linhas reveladas uma a uma nas manchetes. */
  function preencher(el, frase) {
    const linhas = frase.split("|");
    el.replaceChildren();
    if (linhas.length === 1) {
      marcar(el, frase);
      return;
    }
    linhas.forEach((linha, i) => {
      const fora = document.createElement("span");
      const dentro = document.createElement("span");
      fora.className = "linha-revela";
      fora.style.setProperty("--i", String(i + 1));
      marcar(dentro, linha);
      fora.append(dentro, " ");
      el.append(fora);
    });
  }

  function traduzirPagina() {
    document.documentElement.lang = LOCAIS[atual];
    document.querySelectorAll("[data-i18n]").forEach((el) => preencher(el, texto(el.dataset.i18n)));
    document.querySelectorAll("[data-i18n-rotulo]").forEach((el) => {
      const frase = texto(el.dataset.i18nRotulo, true);
      el.setAttribute("aria-label", frase);
      if (el.matches("button")) el.title = frase;
    });
    document.querySelectorAll("[data-i18n-alt]").forEach((el) => {
      el.alt = texto(el.dataset.i18nAlt, true);
    });
    document.querySelectorAll("[data-num]").forEach((el) => {
      el.textContent = numero(Number(el.dataset.num), Number(el.dataset.dec || 0)) + (el.dataset.sufixo || "");
    });
    document.title = texto("pagina.titulo", true);
  }

  function definir(id) {
    if (!LOCAIS[id]) return;
    atual = id;
    traduzirPagina();
    ouvintes.forEach((f) => f(id));
  }

  D.idioma = {
    lista: Object.keys(LOCAIS),
    atual: () => atual,
    aoMudar: (f) => ouvintes.push(f),
    definir,
    texto,
    numero,
    lerNumero,
  };
})();

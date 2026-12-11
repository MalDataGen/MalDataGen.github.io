/* Marca que há JavaScript e aplica cedo o idioma pedido, antes da primeira pintura. */
(() => {
  "use strict";
  const raiz = document.documentElement;
  raiz.classList.add("js", "imediato");
  const fontes = document.createElement("link");
  fontes.rel = "stylesheet";
  fontes.href =
    "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..800&family=IBM+Plex+Mono:wght@400;600&display=swap";
  document.head.append(fontes);
  const validos = { pt: "pt-BR", "pt-br": "pt-BR", en: "en", es: "es" };
  let pedido = new URLSearchParams(location.search).get("lang");
  if (!pedido) {
    try {
      pedido = localStorage.getItem("maldatagen-apres-idioma");
    } catch (erro) {
      pedido = null;
      console.info("Sem acesso ao localStorage:", erro.name);
    }
  }
  const lang = validos[String(pedido || "").toLowerCase()];
  if (lang) raiz.lang = lang;
})();

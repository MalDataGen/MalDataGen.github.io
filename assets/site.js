// Interações do site: demonstração de bits, dicas do gráfico, linha do tempo e mapa.
// O conteúdo funciona sem JavaScript; este arquivo só acrescenta interatividade.
// Os textos da interface seguem o idioma da página (atributo lang do <html>).
(() => {
  "use strict";

  const LINGUA = (document.documentElement.lang || "pt-BR").slice(0, 2);
  const TEXTOS = {
    pt: { local: "pt-BR", de: "de", marco: "Marco" },
    en: { local: "en-US", de: "of", marco: "Milestone" },
    es: { local: "es-ES", de: "de", marco: "Hito" },
  };
  const T = TEXTOS[LINGUA] || TEXTOS.pt;

  const COR = {
    bit: "#c2261f",
    apagado: "#e3e7ec",
    fundo: "#ffffff",
    separador: "#172033",
  };

  const N_FREQUENTES = 12;
  const N_RARAS = 36;
  const N_LINHAS = 25;
  const CELULA_L = 5;
  const CELULA_A = 8;

  // Gerador pseudoaleatório com semente fixa (mulberry32): a matriz é sempre a mesma.
  const criaSorteio = (semente) => {
    let s = semente >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  const criaPrevalencias = (sorteio) => {
    const frequentes = Array.from({ length: N_FREQUENTES }, () => 0.3 + sorteio() * 0.45);
    const raras = Array.from({ length: N_RARAS }, () => 0.04 + sorteio() * 0.1);
    frequentes.sort((a, b) => b - a);
    raras.sort((a, b) => b - a);
    return frequentes.concat(raras);
  };

  const criaUniformes = (sorteio) =>
    Array.from({ length: N_LINHAS }, () =>
      Array.from({ length: N_FREQUENTES + N_RARAS }, () => sorteio()),
    );

  const amostra = (uniformes, probs) =>
    uniformes
      .map((linha) => linha.map((u, j) => (u < probs[j] ? 1 : 0)))
      .sort((a, b) => b.reduce((x, y) => x + y, 0) - a.reduce((x, y) => x + y, 0));

  const probsGerador = (prev, fator) =>
    prev.map((p, j) => (j < N_FREQUENTES ? p : p * fator));

  // Distância de Hamming esperada entre uma amostra real e uma gerada.
  const distanciaEsperada = (prev, probs) =>
    prev.reduce((soma, p, j) => soma + p * (1 - probs[j]) + probs[j] * (1 - p), 0);

  const rarasPresentes = (matriz) => {
    let total = 0;
    for (let j = N_FREQUENTES; j < N_FREQUENTES + N_RARAS; j += 1) {
      if (matriz.some((linha) => linha[j] === 1)) {
        total += 1;
      }
    }
    return total;
  };

  const desenha = (canvas, matriz) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }
    ctx.fillStyle = COR.fundo;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    matriz.forEach((linha, i) => {
      linha.forEach((bit, j) => {
        ctx.fillStyle = bit ? COR.bit : COR.apagado;
        ctx.fillRect(j * CELULA_L, i * CELULA_A, CELULA_L - 1, CELULA_A - 1);
      });
    });
    ctx.strokeStyle = COR.separador;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(N_FREQUENTES * CELULA_L - 0.5, 0);
    ctx.lineTo(N_FREQUENTES * CELULA_L - 0.5, canvas.height);
    ctx.stroke();
    ctx.setLineDash([]);
  };

  const formata = (valor) =>
    valor.toLocaleString(T.local, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const iniciaDemo = () => {
    const telaReal = document.getElementById("matriz-real");
    const telaGerada = document.getElementById("matriz-sintetica");
    const controle = document.getElementById("controle-raras");
    const saidaDist = document.getElementById("leitura-distancia");
    const saidaCob = document.getElementById("leitura-cobertura");
    if (!telaReal || !telaGerada || !controle || !saidaDist || !saidaCob) {
      return;
    }
    const sorteio = criaSorteio(20261211);
    const prev = criaPrevalencias(sorteio);
    const real = amostra(criaUniformes(sorteio), prev);
    const uniformesGerador = criaUniformes(sorteio);
    desenha(telaReal, real);

    const atualiza = () => {
      const fator = Number(controle.value) / 100;
      const probs = probsGerador(prev, fator);
      const gerada = amostra(uniformesGerador, probs);
      desenha(telaGerada, gerada);
      saidaDist.textContent = formata(distanciaEsperada(prev, probs));
      saidaCob.textContent = `${rarasPresentes(gerada)} ${T.de} ${N_RARAS}`;
    };
    controle.addEventListener("input", atualiza);
    atualiza();
  };

  // Dicas do gráfico de pontos: aparecem com mouse e com foco do teclado.
  const iniciaDicas = () => {
    let aberta = null;
    const fecha = () => {
      if (aberta) {
        aberta.remove();
        aberta = null;
      }
    };
    const abre = (marca) => {
      fecha();
      const dica = document.createElement("span");
      dica.className = "dica";
      dica.setAttribute("aria-hidden", "true");
      dica.textContent = marca.dataset.dica || "";
      dica.style.left = marca.style.left;
      marca.parentElement.appendChild(dica);
      aberta = dica;
    };
    document.querySelectorAll(".pontos__marca").forEach((marca) => {
      marca.addEventListener("mouseenter", () => abre(marca));
      marca.addEventListener("focus", () => abre(marca));
      marca.addEventListener("mouseleave", fecha);
      marca.addEventListener("blur", fecha);
    });
    document.addEventListener("keydown", (evento) => {
      if (evento.key === "Escape") {
        fecha();
      }
    });
  };

  // Mapa: acende os itens ligados ao item sob o mouse ou o foco.
  const ligacoesDe = (no, todos) => {
    const id = no.dataset.no;
    const proprias = (no.dataset.ligacoes || "").split(" ").filter(Boolean);
    const reversas = todos
      .filter((outro) => (outro.dataset.ligacoes || "").split(" ").includes(id))
      .map((outro) => outro.dataset.no);
    return new Set(proprias.concat(reversas));
  };

  const limpaFoco = (mapa, todos) => {
    mapa.classList.remove("esta-focado");
    todos.forEach((no) => no.classList.remove("e-foco", "e-ligado"));
  };

  const focaNo = (mapa, todos, no) => {
    const ligados = ligacoesDe(no, todos);
    limpaFoco(mapa, todos);
    mapa.classList.add("esta-focado");
    no.classList.add("e-foco");
    todos.forEach((outro) => {
      if (ligados.has(outro.dataset.no)) {
        outro.classList.add("e-ligado");
      }
    });
  };

  const passaNoFiltro = (no, filtro) => {
    const ePaper = no.classList.contains("no--paper");
    const regras = {
      tudo: true,
      paper: ePaper,
      repo: !ePaper,
      primeiro: no.dataset.primeiro === "sim",
      codigo: !ePaper && !no.classList.contains("no--sem-codigo"),
    };
    return Boolean(regras[filtro]);
  };

  const iniciaMapa = () => {
    const mapa = document.getElementById("mapa-grade");
    if (!mapa) {
      return;
    }
    const todos = Array.from(mapa.querySelectorAll(".no"));
    const aoEntrar = (evento) => {
      const no = evento.target.closest(".no");
      if (no) {
        focaNo(mapa, todos, no);
      }
    };
    mapa.addEventListener("mouseover", aoEntrar);
    mapa.addEventListener("focusin", aoEntrar);
    mapa.addEventListener("mouseleave", () => limpaFoco(mapa, todos));
    mapa.addEventListener("focusout", () => limpaFoco(mapa, todos));

    const botoes = Array.from(document.querySelectorAll("[data-filtro]"));
    botoes.forEach((botao) => {
      botao.addEventListener("click", () => {
        const filtro = botao.dataset.filtro;
        botoes.forEach((b) => b.setAttribute("aria-pressed", String(b === botao)));
        todos.forEach((no) => {
          no.parentElement.hidden = !passaNoFiltro(no, filtro);
        });
      });
    });
  };

  // Chama avanca(+1 ou -1) quando o dedo desliza mais de 60 px para um dos lados.
  const ligaToque = (painel, avanca) => {
    if (!painel) {
      return;
    }
    let x0 = null;
    painel.addEventListener("touchstart", (e) => {
      x0 = e.touches[0].clientX;
    }, { passive: true });
    painel.addEventListener("touchend", (e) => {
      if (x0 === null) {
        return;
      }
      const dx = e.changedTouches[0].clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 60) {
        avanca(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  };

  // Linha do tempo horizontal: o trilho escolhe o marco mostrado no painel.
  const iniciaLinha = () => {
    const raiz = document.querySelector("[data-tl]");
    if (!raiz) {
      return;
    }
    const marcos = Array.from(raiz.querySelectorAll(".marco"));
    const nos = Array.from(raiz.querySelectorAll(".tl__no"));
    const passos = Array.from(raiz.querySelectorAll("[data-tl-passo]"));
    const contagem = raiz.querySelector(".tl__contagem");
    if (!marcos.length || nos.length !== marcos.length) {
      return;
    }
    let atual = 0;

    const mostra = (indice, rolar) => {
      atual = Math.max(0, Math.min(marcos.length - 1, indice));
      marcos.forEach((m, i) => m.classList.toggle("e-atual", i === atual));
      nos.forEach((no, i) => {
        if (i === atual) {
          no.setAttribute("aria-current", "step");
        } else {
          no.removeAttribute("aria-current");
        }
      });
      passos.forEach((b) => {
        const passo = Number(b.dataset.tlPasso);
        b.disabled = (passo < 0 && atual === 0) || (passo > 0 && atual === marcos.length - 1);
      });
      if (contagem) {
        contagem.textContent = `${T.marco} ${atual + 1} ${T.de} ${marcos.length}`;
      }
      if (rolar) {
        nos[atual].scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
      }
    };

    raiz.classList.add("tl--ativa");
    const inicial = marcos.findIndex((m) => `#${m.id}` === window.location.hash);
    mostra(inicial >= 0 ? inicial : 0, false);

    nos.forEach((no, i) => {
      no.addEventListener("click", (evento) => {
        evento.preventDefault();
        mostra(i, true);
      });
      no.addEventListener("keydown", (evento) => {
        const mapa = { ArrowRight: 1, ArrowLeft: -1, Home: -marcos.length, End: marcos.length };
        if (evento.key in mapa) {
          evento.preventDefault();
          mostra(atual + mapa[evento.key], true);
          nos[atual].focus();
        }
      });
    });
    passos.forEach((botao) => {
      botao.addEventListener("click", () => mostra(atual + Number(botao.dataset.tlPasso), true));
    });

    // Deslizar o painel para os lados troca de marco (telas de toque).
    ligaToque(raiz.querySelector(".linha"), (sentido) => mostra(atual + sentido, true));
  };

  iniciaDemo();
  iniciaDicas();
  iniciaLinha();
  iniciaMapa();
})();

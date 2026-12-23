// Interações do site: demonstração de bits, dicas do gráfico, linha do tempo e mapa.
// O conteúdo funciona sem JavaScript; este arquivo só acrescenta interatividade.
// Os textos da interface seguem o idioma da página (atributo lang do <html>).
(() => {
  "use strict";

  const LINGUA = (document.documentElement.lang || "pt-BR").slice(0, 2);
  const TEXTOS = {
    pt: { local: "pt-BR", de: "de", trabalho: "Trabalho" },
    en: { local: "en-US", de: "of", trabalho: "Work" },
    es: { local: "es-ES", de: "de", trabalho: "Trabajo" },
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
      dica.style.left = marca.dataset.x || marca.style.left;
      marca.parentElement.appendChild(dica);
      // Perto da borda da tela, a dica anda o necessário para caber inteira.
      const caixa = dica.getBoundingClientRect();
      const limite = document.documentElement.clientWidth - 8;
      const desvio = Math.max(8 - caixa.left, Math.min(0, limite - caixa.right));
      dica.style.marginLeft = `${desvio}px`;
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

  // Linha do tempo. Em telas largas, o mapa escolhe o trabalho mostrado no painel; nas
  // estreitas, a lista é a própria linha do tempo, e cada trabalho se abre no lugar.
  const PREFIXO = "trabalho-";

  const idDoEndereco = (endereco) => {
    const corte = endereco.indexOf(`#${PREFIXO}`);
    return corte < 0 ? "" : endereco.slice(corte + PREFIXO.length + 1);
  };

  // Acende, no mapa, as ligações do trabalho e os trabalhos da outra ponta.
  const realcaLigacoes = (rota, id, classe) => {
    const vizinhos = new Set([id]);
    rota.querySelectorAll("[data-para]").forEach((elo) => {
      const liga = elo.dataset.de === id || elo.dataset.para === id;
      elo.classList.toggle(classe, liga);
      if (liga) {
        vizinhos.add(elo.dataset.de).add(elo.dataset.para);
      }
    });
    return vizinhos;
  };

  const ligaRealce = (rota, paradas) => {
    const aoEntrar = (evento) => {
      const parada = evento.target.closest("[data-parada]");
      const semTeclado = evento.type === "focusin" && !evento.target.matches(":focus-visible");
      if (!parada || semTeclado) {
        return;
      }
      const vizinhos = realcaLigacoes(rota, parada.dataset.parada, "e-ligado");
      paradas.forEach((p) => p.classList.toggle("e-ligado", vizinhos.has(p.dataset.parada)));
      rota.classList.add("esta-focada");
    };
    const aoSair = () => rota.classList.remove("esta-focada");
    rota.addEventListener("mouseover", aoEntrar);
    rota.addEventListener("focusin", aoEntrar);
    rota.addEventListener("mouseout", aoSair);
    rota.addEventListener("focusout", aoSair);
  };

  const criaLinha = (raiz) => {
    const rota = raiz.querySelector(".rota");
    const paradas = Array.from(raiz.querySelectorAll("[data-parada]"));
    const trabalhos = Array.from(raiz.querySelectorAll("[data-trabalho]"));
    const passos = Array.from(raiz.querySelectorAll("[data-passo]"));
    const contagem = raiz.querySelector(".lt__contagem");
    const ultimo = trabalhos.length - 1;
    const linha = { rota, paradas, passos, atual: 0 };

    linha.indice = (id) => trabalhos.findIndex((t) => t.dataset.trabalho === id);

    linha.mostra = (indice) => {
      linha.atual = Math.max(0, Math.min(ultimo, indice));
      const id = trabalhos[linha.atual].dataset.trabalho;
      trabalhos.forEach((t, i) => t.classList.toggle("e-atual", i === linha.atual));
      paradas.forEach((p) => {
        if (p.dataset.parada === id) {
          p.setAttribute("aria-current", "step");
        } else {
          p.removeAttribute("aria-current");
        }
      });
      realcaLigacoes(rota, id, "e-atual");
      passos.forEach((b) => {
        b.disabled = linha.atual === (Number(b.dataset.passo) < 0 ? 0 : ultimo);
      });
      contagem.textContent = `${T.trabalho} ${linha.atual + 1} ${T.de} ${ultimo + 1}`;
      return id;
    };

    // No mapa, todos os painéis ficam abertos e só o atual aparece; na lista, só o pedido.
    linha.arruma = (larga) => {
      const pedido = linha.indice(idDoEndereco(window.location.hash));
      raiz.classList.toggle("lt--mapa", larga);
      trabalhos.forEach((t, i) => {
        t.querySelector("details").open = larga || i === pedido;
      });
      linha.mostra(pedido >= 0 ? pedido : linha.atual);
    };
    return linha;
  };

  const iniciaLinha = () => {
    const raiz = document.querySelector("[data-lt]");
    if (!raiz) {
      return;
    }
    const linha = criaLinha(raiz);
    const larga = window.matchMedia("(min-width: 1080px)");
    linha.arruma(larga.matches);
    // Ao imprimir, o papel é mais estreito que a tela: os painéis continuam abertos.
    larga.addEventListener("change", () => {
      if (!window.matchMedia("print").matches) {
        linha.arruma(larga.matches);
      }
    });
    window.addEventListener("hashchange", () => {
      if (idDoEndereco(window.location.hash)) {
        linha.arruma(larga.matches);
      }
    });
    ligaRealce(linha.rota, linha.paradas);

    const vai = (indice) => {
      window.history.replaceState(null, "", `#${PREFIXO}${linha.mostra(indice)}`);
    };

    // Links para um trabalho: dentro da linha, trocam o painel sem rolar a página.
    document.addEventListener("click", (evento) => {
      const link = evento.target.closest(`a[href^="#${PREFIXO}"]`);
      if (!link || !larga.matches) {
        return;
      }
      const id = idDoEndereco(link.hash);
      if (!raiz.contains(link)) {
        linha.mostra(linha.indice(id));
        return;
      }
      evento.preventDefault();
      vai(linha.indice(id));
      if (!link.dataset.parada) {
        document.getElementById(`${PREFIXO}${id}-titulo`).focus({ preventScroll: true });
      }
    });

    linha.rota.addEventListener("keydown", (evento) => {
      const destinos = {
        ArrowRight: linha.atual + 1,
        ArrowLeft: linha.atual - 1,
        Home: 0,
        End: linha.paradas.length - 1,
      };
      if (evento.key in destinos) {
        evento.preventDefault();
        vai(destinos[evento.key]);
        linha.paradas[linha.atual].focus();
      }
    });
    linha.passos.forEach((botao) => {
      botao.addEventListener("click", () => vai(linha.atual + Number(botao.dataset.passo)));
    });
  };

  iniciaDemo();
  iniciaDicas();
  iniciaLinha();
  iniciaMapa();
})();

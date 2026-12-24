"""Monta a apresentação 3D em um único arquivo HTML que abre sem internet.

Lê `pagina.html`, os blocos da pasta `blocos/` (cada um com slides, textos nos três
idiomas e cenas), os dados (`dados.json`), o estilo, as fontes, as imagens e os
scripts, e grava `../v3.html` com tudo embutido.

Uso: python3 monta.py [--saida CAMINHO]
"""

from __future__ import annotations

import argparse
import base64
import html
import json
import re
from collections import Counter
from collections.abc import Callable
from pathlib import Path
from typing import Any

PASTA = Path(__file__).resolve().parent
BLOCOS = PASTA / "blocos"
IDIOMAS = ("pt", "en", "es")
TRAVESSAO = "\u2014"
NBSP = "\u00a0"
JUNTADOR = "\u2060"
TIPOS = {
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".woff2": "font/woff2",
}

Textos = dict[str, dict[str, str]]
Dados = dict[str, Any]
Opcoes = dict[str, str]

# Trechos que não podem quebrar no fim da linha: "p = 0,87", "8,5 para 1", "7 de 8".
# As letras gregas, o sinal de menos e a meia-risca abaixo são intencionais: aparecem
# assim nos textos dos slides.
JUNTOS = (
    re.compile(r"(?<=[\wρτλΔσ²]) (?=[=<>≈≥] )"),  # noqa: RUF001
    re.compile(r"(?<=[=<>≈≥]) (?=[\d−-])"),  # noqa: RUF001
    re.compile(r"(?<=\d) (?=(?:de|of|a|to|:|→|para|out of) ?\d)"),
    re.compile(
        r"(?<=\d\s(?:de|of)) (?=\d)|(?<=\d\s[a:→]) (?=\d)|(?<=\d\sto) (?=\d)"
        r"|(?<=\d\spara) (?=\d)"
    ),
    re.compile(r"(?<=\d) (?=(?:p\.p\.|pp|pontos|points|puntos|dias|days|días|mil)\b)"),
    re.compile(r"(?:(?<=Artigo)|(?<=Article)|(?<=Artículo)) (?=\d)"),
    re.compile(r"(?<=TS–TR) (?=(?:e|y|and) TR–)"),  # noqa: RUF001
    re.compile(r"(?:(?<=TS–TR\s[ey])|(?<=TS–TR\sand)) (?=TR–)"),  # noqa: RUF001
)
# Hífen ou meia-risca no meio de um termo, como em "cross-attention" e "TS-TR".
TERMO = re.compile(r"(?<=[^\W_])([-–])(?=[^\W_])")  # noqa: RUF001
NUMERO = re.compile(r"\d[\d.,]*\d|\d")
# Metade da última casa das médias, com folga para a conta em ponto flutuante.
MARGEM_DA_MEDIA = 0.0051


class MontagemError(Exception):
    """Texto, dado ou arquivo ausente ou inválido nas fontes da apresentação."""


# ---------- textos ----------


def proteger(frase: str) -> str:
    """Impede a quebra de linha em valores ("p = 0,87") e termos ("cross-attention")."""
    for padrao in JUNTOS:
        frase = padrao.sub(NBSP, frase)
    return TERMO.sub(rf"{JUNTADOR}\1{JUNTADOR}", frase)


def numero_em_ingles(frase: str) -> str:
    """Troca os separadores dos números: "12.126" vira "12,126", "0,77", "0.77"."""
    troca = str.maketrans(".,", ",.")
    return NUMERO.sub(lambda achado: achado[0].translate(troca), frase)


def ler_chave(cabeca: str, linhas: list[tuple[int, str]]) -> tuple[str, list[str]]:
    """Separa uma chave e as suas três frases, que saem do início de `linhas`.

    Args:
        cabeca: Linha da chave, com o valor único depois de " = ", se houver.
        linhas: Linhas seguintes do arquivo, com o número de cada uma.

    Returns:
        A chave e as frases em português, inglês e espanhol.

    Raises:
        MontagemError: Se a linha não for uma chave, faltar idioma ou houver travessão.
    """
    if not cabeca.startswith("@"):
        raise MontagemError(f"esperava uma chave, veio: {cabeca[:40]}")
    chave, igual, valor = (p.strip() for p in cabeca[1:].partition(" = "))
    if igual:
        frases = [valor, numero_em_ingles(valor), valor]
    else:
        frases = [linha for _, linha in linhas[:3]]
        if len(frases) < 3 or any(s.startswith("@") for s in frases):
            raise MontagemError(f"{chave} precisa de três idiomas")
        del linhas[:3]
    if any(TRAVESSAO in frase for frase in frases):
        raise MontagemError(f"travessão em {chave}")
    return chave, frases


def ler_textos(caminho: Path) -> Textos:
    """Lê um arquivo de textos e confere se está completo.

    Cada chave ocupa uma linha iniciada por `@`, seguida de três linhas: português,
    inglês e espanhol. `@chave = valor` vale para os três idiomas, com o formato dos
    números trocado no inglês. Linhas em branco ou iniciadas por `#` são ignoradas.

    Args:
        caminho: Arquivo de um bloco da apresentação.

    Returns:
        Dicionário de chave para os textos em cada idioma.

    Raises:
        MontagemError: Se faltar tradução, houver chave repetida ou travessão.
    """
    textos: Textos = {}
    linhas = [
        (numero, linha.strip())
        for numero, linha in enumerate(caminho.read_text("utf-8").splitlines(), 1)
        if linha.strip() and not linha.startswith("#")
    ]
    while linhas:
        numero, cabeca = linhas.pop(0)
        try:
            chave, frases = ler_chave(cabeca, linhas)
            if chave in textos:
                raise MontagemError(f"chave repetida: {chave}")
        except MontagemError as erro:
            raise MontagemError(f"{caminho.name}:{numero}: {erro}") from erro
        textos[chave] = dict(zip(IDIOMAS, map(proteger, frases), strict=True))
    return textos


def juntar_textos(pasta: Path) -> Textos:
    """Reúne os textos de todos os blocos e acusa chave repetida entre eles."""
    todos: Textos = {}
    for caminho in sorted(pasta.glob("*.txt")):
        novos = ler_textos(caminho)
        repetidas = sorted(todos.keys() & novos.keys())
        if repetidas:
            raise MontagemError(
                f"{caminho.name}: chaves repetidas: {', '.join(repetidas)}"
            )
        todos.update(novos)
    return todos


def numeros_divergentes(textos: Textos) -> list[str]:
    """Chaves em que os números do inglês ou do espanhol não batem com o português."""

    def contar(frase: str) -> Counter[str]:
        return Counter(NUMERO.findall(frase.replace(JUNTADOR, "")))

    return [
        chave
        for chave, frases in textos.items()
        if contar(numero_em_ingles(frases["pt"])) != contar(frases["en"])
        or contar(frases["pt"]) != contar(frases["es"])
    ]


def buscar(textos: Textos, chave: str) -> str:
    """Devolve o texto em português de uma chave ou acusa a chave ausente."""
    if chave not in textos:
        raise MontagemError(f"chave sem texto: {chave}")
    return textos[chave]["pt"]


def marcar(frase: str) -> str:
    """Converte `*azul*` e `^vermelho^` em HTML, com o restante escapado."""
    seguro = html.escape(frase, quote=False)
    seguro = re.sub(r"\*([^*]+)\*", r'<span class="destaque">\1</span>', seguro)
    vermelho = r'<span class="destaque destaque--red">\1</span>'
    return re.sub(r"\^([^^]+)\^", vermelho, seguro)


def em_html(frase: str) -> str:
    """Aplica o destaque e separa em linhas reveladas os textos com `|`."""
    linhas = frase.split("|")
    if len(linhas) == 1:
        return marcar(frase)
    molde = '<span class="linha-revela" style="--i:{i}"><span>{texto}</span> </span>'
    return "".join(
        molde.format(i=i, texto=marcar(linha)) for i, linha in enumerate(linhas, 1)
    )


# ---------- trechos gerados ----------


def elemento(textos: Textos, chave: str, classe: str, marca: str = "p") -> str:
    """Elemento traduzível, ou nada quando a chave não existe."""
    if chave not in textos:
        return ""
    return f'<{marca} class="{classe}" data-i18n="{chave}"></{marca}>'


def trilha(atual: int, marcos: list[dict[str, str]]) -> str:
    """Faixa dos nove trabalhos por ano, com o atual destacado."""
    itens = []
    ano = ""
    for n, marco in enumerate(marcos, 1):
        if marco["ano"] != ano:
            ano = marco["ano"]
            itens.append(f'<li class="trilha__ano">{ano}</li>')
        classes = ["trilha__marco"]
        if marco["artigo"]:
            classes.append("trilha__marco--artigo")
        if n <= atual:
            classes.append("trilha__marco--feito")
        corrente = ""
        if n == atual:
            classes.append("trilha__marco--atual")
            corrente = ' aria-current="step"'
        nome = f'<span class="oculto" data-i18n="nome.{marco["id"]}"></span>'
        itens.append(
            f'<li class="{" ".join(classes)}"{corrente}>{marco["artigo"]}{nome}</li>'
        )
    return f'<ol class="trilha r">{"".join(itens)}</ol>'


def cabeca(textos: Textos, slide: str, faixa: str = "", chamada: str = "") -> str:
    """Chamada curta e título do slide, em uma faixa de largura inteira.

    Args:
        textos: Todos os textos da apresentação.
        slide: Identificador do slide.
        faixa: HTML que vem antes da chamada, como a trilha dos trabalhos.
        chamada: Prefixo da chamada, quando vários slides dividem a mesma.
    """
    return (
        f'<header class="cabeca">{faixa}'
        + elemento(textos, f"{chamada or slide}.chamada", "chamada r")
        + f'<h2 class="titulo r" style="--i:1" id="t-{slide}"'
        f' data-i18n="{slide}.titulo"></h2></header>'
    )


def acordeao(textos: Textos, prefixo: str, total: int, opcoes: Opcoes) -> str:
    """Lista em que cada passo abre um item; `topo` reaproveita os títulos de outra."""
    base = int(opcoes.get("base", "0"))
    topo = opcoes.get("topo", prefixo)
    parciais = opcoes.get("parte", "").split(",")
    itens = []
    for n in range(1, total + 1):
        item = f"{prefixo}.{n}"
        cor = "status--parte" if str(n) in parciais else "status--sim"
        titulos = (
            elemento(textos, f"{topo}.{n}.id", "item__id", "b")
            + elemento(
                textos,
                f"{item}.t" if f"{item}.t" in textos else f"{topo}.{n}.t",
                "item__t",
                "span",
            )
            + elemento(textos, f"{item}.v", "item__v", "strong")
            + elemento(textos, f"{item}.status", f"item__status {cor}", "span")
        )
        corpo = elemento(textos, f"{item}.n", "item__n conta") + "".join(
            elemento(textos, f"{item}.{x}", "item__p") for x in "pqs"
        )
        itens.append(
            f'<li class="item" data-item="{base + n - 1}">'
            f'<p class="item__topo">{titulos}</p>'
            f'<div class="item__corpo"><div class="item__dentro">{corpo}</div></div>'
            "</li>"
        )
    classe = f"itens itens--{opcoes['classe']}" if "classe" in opcoes else "itens"
    return f'<ol class="{classe} r" style="--i:2">{"".join(itens)}</ol>'


def fatos(prefixo: str, total: int, opcoes: Opcoes) -> str:
    """Números com a explicação ao lado; cada passo acende um deles."""
    base = int(opcoes.get("base", "0"))
    itens = "".join(
        f'<div class="r" style="--i:{n + 1}" data-item="{base + n - 1}">'
        f'<dt class="conta" data-i18n="{prefixo}.{n}.n"></dt>'
        f'<dd data-i18n="{prefixo}.{n}.p"></dd></div>'
        for n in range(1, total + 1)
    )
    largura = f' style="--valor:{opcoes["valor"]}px"' if "valor" in opcoes else ""
    return f'<dl class="numeros numeros--lista"{largura}>{itens}</dl>'


def contraste(prefixo: str, total: int, marcos: list[dict[str, str]]) -> str:
    """Um painel por passo: o que se perde sem o trabalho e o que ele garante."""
    paineis = []
    for n in range(1, total + 1):
        partes = "".join(
            f'<p class="contraste__rotulo contraste__rotulo--{lado}"'
            f' data-i18n="{prefixo}.{lado}"></p>'
            f'<p class="contraste__texto" data-i18n="{prefixo}.{n}.{chave}"></p>'
            for lado, chave in (("sem", "p"), ("com", "q"))
        )
        paineis.append(
            f'<div class="contraste" data-passo="{n - 1}">'
            f'<h3 class="contraste__nome" data-i18n="nome.{marcos[n - 1]["id"]}"></h3>'
            f"{partes}</div>"
        )
    return "\n    ".join(paineis)


def trabalhos(textos: Textos, dados: Dados) -> str:
    """Um slide por trabalho da linha do tempo, todos com o mesmo roteiro."""
    secoes = []
    for n, marco in enumerate(dados["trabalhos"], 1):
        slide = marco["id"]
        itens = acordeao(textos, slide, 4, {"topo": "trabalho", "classe": "valor"})
        secoes.append(
            f'<section class="slide" id="{slide}" data-cena="{slide}" data-passos="4"'
            f' aria-labelledby="t-{slide}">\n'
            f"    {cabeca(textos, slide, trilha(n, dados['trabalhos']))}\n"
            f"    {itens}\n  </section>"
        )
    return "\n\n  ".join(secoes)


def lista_passos(prefixo: str, inicio: int, fim: int, opcoes: Opcoes) -> str:
    """Itens com título e explicação; com `passo`, só aparecem naquele passo."""
    passo = f' data-passo="{opcoes["passo"]}"' if "passo" in opcoes else ""
    itens = "".join(
        f'<li class="r" style="--i:{n - inicio + 2}">'
        f'<b data-i18n="{prefixo}.{n}.t"></b>'
        f'<span data-i18n="{prefixo}.{n}.p"></span></li>'
        for n in range(inicio, fim + 1)
    )
    classe = opcoes.get("classe", "pares").replace("+", " ")
    return f'<ul class="{classe}"{passo}>{itens}</ul>'


def celula(valor: float, casas: int = 0, sufixo: str = "", extra: str = "") -> str:
    """Célula numérica que o script reescreve no formato de cada idioma."""
    texto = f"{valor:,.{casas}f}".translate(str.maketrans(",.", ".,")) + sufixo
    atributos = f'data-num="{valor}"'
    if casas:
        atributos += f' data-dec="{casas}"'
    if sufixo:
        atributos += f' data-sufixo="{sufixo}"'
    return f"<td {atributos}{extra}>{texto}</td>"


def tabela_datasets(dados: Dados) -> str:
    """Tabela dos oito datasets; os destaques seguem os passos do slide."""
    rotulos = "".join(
        f'<th scope="col" data-i18n="datasets.c{n}"></th>' for n in range(1, 7)
    )
    passo_da_celula = {
        ("DefenseDroid Degree", "caracteristicas"): 1,
        ("DefenseDroid Degree", "reduzidas"): 1,
        ("DefenseDroid PRS", "densidade"): 2,
        ("AndroCrawl", "malware"): 3,
        ("AndroCrawl", "benignos"): 3,
    }
    linhas = []
    for linha in dados["datasets"]:
        nome = str(linha["nome"])
        celulas = []
        for campo in ("caracteristicas", "reduzidas", "malware", "benignos"):
            passo = passo_da_celula.get((nome, campo))
            extra = f' data-item="{passo}"' if passo else ""
            celulas.append(celula(int(linha[campo]), extra=extra))
        passo = passo_da_celula.get((nome, "densidade"))
        extra = f' data-item="{passo}"' if passo else ""
        celulas.append(celula(float(linha["densidade"]), 2, "%", extra))
        linhas.append(f'<tr><th scope="row">{nome}</th>{"".join(celulas)}</tr>')
    return (
        '<table class="tabela tabela--datasets r" style="--i:2"><thead><tr>'
        f"{rotulos}</tr></thead><tbody>{''.join(linhas)}</tbody></table>"
    )


def medias_oficiais(dados: Dados, versao: str) -> list[float]:
    """Médias publicadas de cada gerador, conferidas contra os valores por dataset.

    Elas foram calculadas antes do arredondamento de cada dataset; por isso, podem
    diferir em um centésimo da média dos valores da tabela.

    Raises:
        MontagemError: Se uma média não corresponder aos valores da tabela.
    """
    medias: dict[str, float] = dados["medias"][versao]
    for gerador, valores in dados["f1"][versao].items():
        calculada = sum(valores) / len(valores)
        if abs(calculada - medias[gerador]) > MARGEM_DA_MEDIA:
            raise MontagemError(
                f"média de {gerador} ({versao}): {medias[gerador]}, "
                f"mas os datasets dão {calculada:.3f}"
            )
    return [medias[g] for g in dados["f1"][versao]]


def tabela_f1(dados: Dados, versao: str) -> str:
    """F1 de cada gerador por dataset, com o melhor de cada linha em destaque.

    A última coluna é o controle trivial, uma referência que não disputa o destaque.
    """
    valores: dict[str, list[float]] = dados["f1"][versao]
    geradores = list(valores)
    controle: dict[str, Any] = dados["controle"][versao]
    if abs(sum(controle["f1"]) / len(controle["f1"]) - controle["media"]) > MARGEM_DA_MEDIA:
        raise MontagemError(f"média do controle ({versao}) não confere")
    nomes = [str(d["nome"]) for d in dados["datasets"]]
    colunas = "".join(f'<th scope="col">{g}</th>' for g in geradores)
    colunas += '<th scope="col" data-i18n="tabela.controle"></th>'
    linhas = []
    for i, nome in enumerate(nomes):
        melhor = max(valores[g][i] for g in geradores[:-1])
        celulas = "".join(
            celula(
                valores[g][i],
                2,
                extra=' class="melhor"' if valores[g][i] == melhor else "",
            )
            for g in geradores
        ) + celula(controle["f1"][i], 2)
        linhas.append(f'<tr><th scope="row">{nome}</th>{celulas}</tr>')
    medias = medias_oficiais(dados, versao)
    celulas = "".join(
        celula(m, 2, extra=' class="melhor"' if m == max(medias[:-1]) else "")
        for m in medias
    ) + celula(controle["media"], 2)
    linhas.append(
        '<tr class="tabela__media"><th scope="row" data-i18n="tabela.media"></th>'
        f"{celulas}</tr>"
    )
    return (
        '<table class="tabela tabela--f1 r" style="--i:2"><thead><tr>'
        f'<th scope="col" data-i18n="tabela.dataset"></th>{colunas}</tr></thead>'
        f"<tbody>{''.join(linhas)}</tbody></table>"
    )


def tabela_metricas(dados: Dados) -> str:
    """Acurácia balanceada e MCC dos dados reais e de cada gerador."""
    valores: dict[str, list[float]] = dados["metricas"]
    rotulos = "".join(
        f'<th scope="col" data-i18n="metricas.c{n}"></th>' for n in range(1, 6)
    )
    linhas = []
    for nome, numeros in valores.items():
        real = nome == "TR–TR"  # noqa: RUF001
        titulo = ' data-i18n="f1.real">' if real else f">{nome}"
        celulas = "".join(celula(v, 3) for v in numeros)
        linhas.append(f'<tr><th scope="row"{titulo}</th>{celulas}</tr>')
    return (
        '<table class="tabela tabela--metricas r" style="--i:2"><thead><tr>'
        f"{rotulos}</tr></thead><tbody>{''.join(linhas)}</tbody></table>"
    )


def tabela(textos: Textos, prefixo: str, medidas: tuple[int, int], op: Opcoes) -> str:
    """Tabela de textos: `prefixo.cN` no cabeçalho e `prefixo.LINHA.COLUNA` no corpo.

    Args:
        textos: Todos os textos da apresentação.
        prefixo: Início das chaves da tabela.
        medidas: Número de colunas e de linhas.
        op: `nome` é a coluna que dá nome à linha; `num`, as colunas de números;
            `ano`, a do ano; `forte`, as linhas em destaque; `classe`, os arranjos
            próprios, separados por `+`.
    """
    colunas, linhas = medidas
    nome = int(op.get("nome", "1"))
    numeros = op.get("num", "").split(",")
    fortes = op.get("forte", "").split(",")

    def classe(n: int) -> str:
        papeis = {op.get("ano", ""): "ano", str(nome): "nome"}
        papel = "num" if str(n) in numeros else papeis.get(str(n), "")
        return f' class="{papel}"' if papel else ""

    topo = "".join(
        f'<th scope="col"{classe(n)} data-i18n="{prefixo}.c{n}"></th>'
        for n in range(1, colunas + 1)
    )
    corpo = []
    for i in range(1, linhas + 1):
        celulas = []
        for n in range(1, colunas + 1):
            marca = 'th scope="row"' if n == nome else "td"
            rotulo = (
                f'<span class="so-retrato" data-i18n="{prefixo}.c{n}"></span>'
                if n != nome
                else ""
            )
            buscar(textos, f"{prefixo}.{i}.{n}")
            celulas.append(
                f"<{marca}{classe(n)}>{rotulo}"
                f'<span data-i18n="{prefixo}.{i}.{n}"></span></{marca[:2]}>'
            )
        forte = ' class="forte"' if str(i) in fortes else ""
        corpo.append(f"<tr{forte}>{''.join(celulas)}</tr>")
    extra = "".join(f" tabela--{c}" for c in op.get("classe", "").split("+") if c)
    return (
        f'<table class="tabela tabela--textos{extra} r" style="--i:2"><thead><tr>'
        f"{topo}</tr></thead><tbody>{''.join(corpo)}</tbody></table>"
    )


def lista_ajuda(total: int) -> str:
    """Pares de tecla e ação do painel de ajuda."""
    return "".join(
        f'<dt data-i18n="ui.a{n}"></dt><dd data-i18n="ui.b{n}"></dd>'
        for n in range(1, total + 1)
    )


def incluir_blocos(tipo: str) -> str:
    """Slides ou marcas de script de todos os blocos, na ordem do nome dos arquivos."""
    arquivos = sorted(BLOCOS.glob(f"*.{tipo}"))
    if tipo == "js":
        return "\n".join(f'<script src="blocos/{a.name}"></script>' for a in arquivos)
    return "\n\n".join(a.read_text("utf-8").strip("\n") for a in arquivos)


def expandir(pagina: str, textos: Textos, dados: Dados) -> str:
    """Troca cada comentário `<!-- nome argumentos -->` pelo trecho gerado."""

    def trocar(achado: re.Match[str]) -> str:
        nome, *resto = achado[1].split()
        op = dict(p.split("=", 1) for p in resto if "=" in p)
        livres = [p for p in resto if "=" not in p]
        geradores: dict[str, Callable[[], str]] = {
            "cabeca": lambda: cabeca(textos, livres[0], chamada=op.get("chamada", "")),
            "acordeao": lambda: acordeao(textos, livres[0], int(livres[1]), op),
            "fatos": lambda: fatos(livres[0], int(livres[1]), op),
            "contraste": lambda: contraste(
                livres[0], int(livres[1]), dados["trabalhos"]
            ),
            "trabalhos": lambda: trabalhos(textos, dados),
            "pares": lambda: lista_passos(
                livres[0], int(livres[1]), int(livres[2]), op
            ),
            "tabela": lambda: tabela(
                textos, livres[0], (int(livres[1]), int(livres[2])), op
            ),
            "tabela-datasets": lambda: tabela_datasets(dados),
            "tabela-f1": lambda: tabela_f1(dados, livres[0]),
            "tabela-metricas": lambda: tabela_metricas(dados),
            "ajuda": lambda: lista_ajuda(int(livres[0])),
        }
        if nome not in geradores:
            raise MontagemError(f"trecho desconhecido: {achado[0]}")
        return geradores[nome]()

    pagina = pagina.replace("<!-- slides -->", incluir_blocos("html"))
    pagina = pagina.replace("<!-- cenas -->", incluir_blocos("js"))
    return re.sub(r"<!-- (.+?) -->", trocar, pagina)


# ---------- página final ----------


def preencher(pagina: str, textos: Textos) -> str:
    """Escreve o texto em português em todo elemento com `data-i18n`."""

    def texto(achado: re.Match[str]) -> str:
        return achado[1] + em_html(buscar(textos, achado[2]))

    def rotulo(achado: re.Match[str]) -> str:
        frase = html.escape(re.sub(r"[*^]", "", buscar(textos, achado[2])))
        atributo = "alt" if achado[1] == "alt" else "aria-label"
        dica = f' title="{frase}"' if achado[1] == "rotulo" else ""
        return f'{achado[0]} {atributo}="{frase}"{dica}'

    pagina = re.sub(r'data-i18n-(alt|rotulo)="([^"]+)"', rotulo, pagina)
    return re.sub(r'(<[a-z0-9]+\b[^>]*\bdata-i18n="([^"]+)"[^>]*>)', texto, pagina)


def ler_arquivo(caminho: Path) -> bytes:
    """Lê um arquivo das fontes e explica qual falta, se for o caso."""
    try:
        return caminho.read_bytes()
    except FileNotFoundError as erro:
        raise MontagemError(f"arquivo ausente: {caminho}") from erro


def em_data_uri(caminho: Path) -> str:
    """Conteúdo de uma imagem ou fonte como `data:`."""
    conteudo = base64.b64encode(ler_arquivo(caminho)).decode("ascii")
    return f"data:{TIPOS[caminho.suffix]};base64,{conteudo}"


def json_para_script(valor: object) -> str:
    """JSON compacto que não fecha a marca `<script>` por acidente."""
    compacto = json.dumps(valor, ensure_ascii=False, separators=(",", ":"))
    return compacto.replace("</", "<\\/")


def embutir(pagina: str, textos: Textos, dados: Dados) -> str:
    """Coloca estilo, fontes, imagens, dados e scripts dentro da página."""
    estilo = ler_arquivo(PASTA / "estilo.css").decode("utf-8")
    estilo = re.sub(
        r'url\("([^"]+)"\)', lambda a: f'url("{em_data_uri(PASTA / a[1])}")', estilo
    )
    pagina = pagina.replace(
        '<link rel="stylesheet" href="estilo.css">', f"<style>\n{estilo}</style>"
    )
    pagina = re.sub(
        r'src="(imagens/[^"]+)"', lambda a: f'src="{em_data_uri(PASTA / a[1])}"', pagina
    )
    pagina = pagina.replace(' src="dados.json">', f">{json_para_script(dados)}")
    pagina = pagina.replace(' src="textos.json">', f">{json_para_script(textos)}")

    def script(achado: re.Match[str]) -> str:
        codigo = ler_arquivo(PASTA / achado[1]).decode("utf-8")
        # Biblioteca de terceiros, já minificada: fora da análise estática.
        antes = "/* eslint-disable */\n" if achado[1].startswith("terceiros/") else ""
        codigo = codigo.replace("</script", r"<\/script")
        return f"<script>\n{antes}{codigo}\n"

    return re.sub(r'<script src="([^"]+)">', script, pagina)


def chaves_dos_scripts() -> tuple[set[str], list[re.Pattern[str]]]:
    """Chaves citadas nos scripts: as literais e os moldes com trechos variáveis."""
    fixas: set[str] = set()
    moldes: list[re.Pattern[str]] = []
    for caminho in sorted([*PASTA.glob("js/*.js"), *BLOCOS.glob("*.js")]):
        codigo = caminho.read_text(encoding="utf-8")
        achados = re.findall(r'"@?(3d\.[\w.]+)"|"@([\w.]+)"', codigo)
        fixas.update(a or b for a, b in achados)
        for molde in re.findall(r"`@?([\w.]*\$\{[^`]+)`", codigo):
            partes = [re.escape(p) for p in re.split(r"\$\{[^}]*\}", molde)]
            if any(len(p) > 1 for p in partes):
                moldes.append(re.compile("[^.]+(?:[.][^.]+)*".join(partes)))
    return fixas, moldes


def conferir_chaves(pagina: str, textos: Textos) -> list[str]:
    """Acusa chave citada e ausente; devolve as que ninguém usa.

    Raises:
        MontagemError: Se um script ou slide citar uma chave que não existe.
    """
    fixas, moldes = chaves_dos_scripts()
    slides = re.findall(r'<section class="slide[^"]*" id="([^"]+)"', pagina)
    fixas.update(f"{s}.{fim}" for s in slides for fim in ("nota", "indice"))
    citadas = fixas | set(re.findall(r'data-i18n(?:-\w+)?="([^"]+)"', pagina))
    ausentes = sorted(citadas - set(textos))
    if ausentes:
        raise MontagemError(f"chaves sem texto: {', '.join(ausentes)}")
    return [
        chave
        for chave in textos
        if chave not in citadas and not any(m.fullmatch(chave) for m in moldes)
    ]


def montar() -> tuple[str, list[str]]:
    """Devolve a página pronta e os avisos sobre os textos."""
    textos = juntar_textos(BLOCOS)
    dados = json.loads(ler_arquivo(PASTA / "dados.json"))
    pagina = ler_arquivo(PASTA / "pagina.html").decode("utf-8")
    pagina = expandir(pagina, textos, dados)
    avisos = [f"texto sem uso: {c}" for c in conferir_chaves(pagina, textos)]
    avisos += [f"números diferentes: {c}" for c in numeros_divergentes(textos)]
    pagina = embutir(preencher(pagina, textos), textos, dados)
    if TRAVESSAO in pagina:
        raise MontagemError("há travessão na página montada")
    return pagina, avisos


def main() -> int:
    """Ponto de entrada da linha de comando."""
    analisador = argparse.ArgumentParser(description="Monta a apresentação 3D.")
    analisador.add_argument(
        "--saida",
        type=Path,
        default=PASTA.parent / "v3.html",
        help="arquivo HTML a gravar (padrão: ../v3.html)",
    )
    saida: Path = analisador.parse_args().saida
    try:
        pagina, avisos = montar()
    except MontagemError as erro:
        print(f"Erro: {erro}")
        return 1
    parcial = saida.with_suffix(".part")
    parcial.write_text(pagina, encoding="utf-8")
    parcial.replace(saida)
    print("\n".join([*avisos, f"{saida}: {saida.stat().st_size / 1e6:.2f} MB"]))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

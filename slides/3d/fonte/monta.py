"""Monta a apresentação 3D em um único arquivo HTML que abre sem internet.

Lê `pagina.html`, os textos nos três idiomas (`textos.tsv`), os dados (`dados.json`),
o estilo, as fontes, as imagens e os scripts, e grava `../index.html` com tudo
embutido.

Uso: python3 monta.py [--saida CAMINHO]
"""

from __future__ import annotations

import argparse
import base64
import html
import json
import re
from pathlib import Path

PASTA = Path(__file__).resolve().parent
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

# Trechos que não podem quebrar no fim da linha: "p = 0,87", "8,5 : 1", "7 de 8".
# As letras gregas, o sinal de menos e a meia-risca abaixo são intencionais: aparecem
# assim nos textos dos slides.
JUNTOS = (
    re.compile(r"(?<=[\wρτλΔσ²]) (?=[=<>≈] )"),  # noqa: RUF001
    re.compile(r"(?<=[=<>≈]) (?=[\d−-])"),  # noqa: RUF001
    re.compile(r"(?<=\d) (?=(?:de|of|a|to|:|→) ?\d)"),
    re.compile(r"(?<=\d\s(?:de|of)) (?=\d)|(?<=\d\s[a:→]) (?=\d)|(?<=\d\sto) (?=\d)"),
    re.compile(r"(?<=\d) (?=(?:p\.p\.|pp|dias|days|días)\b)"),
)
# Hífen ou meia-risca no meio de um termo, como em "cross-attention".
TERMO = re.compile(r"(?<=[^\W_])([-–])(?=[^\W_])")  # noqa: RUF001


class MontagemError(Exception):
    """Texto, dado ou arquivo ausente ou inválido nas fontes da apresentação."""


def proteger(frase: str) -> str:
    """Impede a quebra de linha em valores ("p = 0,87") e termos ("cross-attention")."""
    for padrao in JUNTOS:
        frase = padrao.sub(NBSP, frase)
    return TERMO.sub(rf"{JUNTADOR}\1{JUNTADOR}", frase)


def ler_textos(caminho: Path) -> Textos:
    """Lê a tabela `chave, pt, en, es` e confere se está completa.

    Args:
        caminho: Arquivo TSV com cabeçalho.

    Returns:
        Dicionário de chave para os textos em cada idioma.

    Raises:
        MontagemError: Se houver linha incompleta, chave repetida ou travessão.
    """
    textos: Textos = {}
    linhas = caminho.read_text(encoding="utf-8").splitlines()
    for numero, linha in enumerate(linhas[1:], start=2):
        campos = linha.split("\t")
        if len(campos) != 1 + len(IDIOMAS) or not all(c.strip() for c in campos):
            raise MontagemError(f"{caminho.name}:{numero}: linha incompleta")
        chave, *frases = campos
        if chave in textos:
            raise MontagemError(f"{caminho.name}:{numero}: chave repetida: {chave}")
        if TRAVESSAO in linha:
            raise MontagemError(f"{caminho.name}:{numero}: travessão em {chave}")
        textos[chave] = dict(zip(IDIOMAS, map(proteger, frases), strict=True))
    return textos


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


def paragrafo(textos: Textos, chave: str, classe: str, marca: str = "p") -> str:
    """Elemento traduzível, ou nada quando a chave não existe."""
    if chave not in textos:
        return ""
    return f'<{marca} class="{classe}" data-i18n="{chave}"></{marca}>'


def acordeao(textos: Textos, prefixo: str, total: int, opcoes: dict[str, str]) -> str:
    """Lista em que cada passo abre um item; `topo` reaproveita os títulos de outra."""
    base = int(opcoes.get("base", "0"))
    topo = opcoes.get("topo", prefixo)
    parciais = opcoes.get("parte", "").split(",")
    itens = []
    for n in range(1, total + 1):
        item = f"{prefixo}.{n}"
        cor = "status--parte" if str(n) in parciais else "status--sim"
        cabeca = (
            paragrafo(textos, f"{topo}.{n}.id", "item__id", "b")
            + paragrafo(textos, f"{topo}.{n}.t", "item__t", "span")
            + paragrafo(textos, f"{item}.status", f"item__status {cor}", "span")
        )
        corpo = (
            paragrafo(textos, f"{item}.tag", "item__tag")
            + paragrafo(textos, f"{item}.n", "item__n conta")
            + paragrafo(textos, f"{item}.p", "item__p")
        )
        itens.append(
            f'<li class="item" data-item="{base + n - 1}">'
            f'<p class="item__topo">{cabeca}</p>'
            f'<div class="item__corpo"><div class="item__dentro">{corpo}</div></div>'
            "</li>"
        )
    return '<ol class="itens r" style="--i:2">' + "".join(itens) + "</ol>"


def percurso(textos: Textos, prefixo: str, total: int) -> str:
    """Um bloco por marco da linha do tempo, cada um visível no seu passo."""
    blocos = []
    for n in range(1, total + 1):
        chaves = [f"{prefixo}.{n}.{letra}" for letra in "abc"]
        itens = "".join(
            f'<li class="r" style="--i:{i}" data-i18n="{chave}"></li>'
            for i, chave in enumerate(chaves, 2)
            if chave in textos
        )
        blocos.append(
            f'<div class="percurso" data-passo="{n - 1}">'
            f'<p class="marco__data r" data-i18n="{prefixo}.{n}.data"></p>'
            f'<h3 class="marco__t r" style="--i:1" data-i18n="{prefixo}.{n}.t"></h3>'
            f'<ul class="lista">{itens}</ul></div>'
        )
    return "".join(blocos)


def lista_premios(inicio: int, fim: int) -> str:
    """Prêmios de um ano: título em destaque e trabalho premiado."""
    itens = "".join(
        f'<li class="r" style="--i:{n - inicio + 2}"><b data-i18n="premios.{n}.t"></b>'
        f'<span data-i18n="premios.{n}.p"></span></li>'
        for n in range(inicio, fim + 1)
    )
    return f'<ul class="premios">{itens}</ul>'


def lista_passos(prefixo: str, inicio: int, fim: int, passo: int) -> str:
    """Itens numerados, do `inicio` ao `fim`, mostrados em um passo do slide."""
    itens = "".join(
        f'<li class="r" style="--i:{n - inicio + 2}" data-n="{n}">'
        f'<b data-i18n="{prefixo}.{n}.t"></b>'
        f'<span data-i18n="{prefixo}.{n}.p"></span></li>'
        for n in range(inicio, fim + 1)
    )
    return f'<ol class="passos" data-passo="{passo}">{itens}</ol>'


def celula(valor: float, casas: int = 0, sufixo: str = "", extra: str = "") -> str:
    """Célula numérica que o script reescreve no formato de cada idioma."""
    texto = f"{valor:,.{casas}f}".translate(str.maketrans(",.", ".,")) + sufixo
    atributos = f'data-num="{valor}"'
    if casas:
        atributos += f' data-dec="{casas}"'
    if sufixo:
        atributos += f' data-sufixo="{sufixo}"'
    return f"<td {atributos}{extra}>{texto}</td>"


def tabela_datasets(dados: dict[str, list[dict[str, float | str]]]) -> str:
    """Tabela dos oito datasets; os destaques seguem os passos do slide."""
    largo = ' class="so-largo"'
    rotulos = "".join(
        f'<th scope="col"{largo if n == 5 else ""} data-i18n="datasets.c{n}"></th>'
        for n in range(1, 7)
    )
    passo_da_celula = {("DefenseDroid Degree", "atributos"): 1}
    passo_da_celula["DefenseDroid PRS", "densidade"] = 2
    passo_da_celula["AndroCrawl", "malware"] = 3
    passo_da_celula["AndroCrawl", "benignos"] = 3
    linhas = []
    for linha in dados["datasets"]:
        nome = str(linha["nome"])
        total = int(linha["malware"]) + int(linha["benignos"])
        celulas = []
        for campo in ("atributos", "malware", "benignos"):
            passo = passo_da_celula.get((nome, campo))
            extra = f' data-item="{passo}"' if passo else ""
            celulas.append(celula(int(linha[campo]), extra=extra))
        celulas.append(celula(total, extra=largo))
        passo = passo_da_celula.get((nome, "densidade"))
        extra = f' data-item="{passo}"' if passo else ""
        celulas.append(celula(float(linha["densidade"]), 2, "%", extra))
        linhas.append(f'<tr><th scope="row">{nome}</th>{"".join(celulas)}</tr>')
    return (
        '<table class="tabela r" style="--i:2"><thead><tr>'
        f"{rotulos}</tr></thead><tbody>{''.join(linhas)}</tbody></table>"
    )


def lista_ajuda(total: int) -> str:
    """Pares de tecla e ação do painel de ajuda."""
    return "".join(
        f'<dt data-i18n="ui.a{n}"></dt><dd data-i18n="ui.b{n}"></dd>'
        for n in range(1, total + 1)
    )


def expandir(pagina: str, textos: Textos, dados: dict[str, list]) -> str:
    """Troca cada comentário `<!-- nome argumentos -->` pelo trecho gerado."""

    def trocar(achado: re.Match[str]) -> str:
        nome, *resto = achado[1].split()
        opcoes = dict(p.split("=", 1) for p in resto if "=" in p)
        livres = [p for p in resto if "=" not in p]
        geradores = {
            "acordeao": lambda: acordeao(textos, livres[0], int(livres[1]), opcoes),
            "percurso": lambda: percurso(textos, livres[0], int(livres[1])),
            "premios": lambda: lista_premios(int(livres[0]), int(livres[1])),
            "passos": lambda: lista_passos(livres[0], *map(int, livres[1:])),
            "tabela-datasets": lambda: tabela_datasets(dados),
            "ajuda": lambda: lista_ajuda(int(livres[0])),
        }
        if nome not in geradores:
            raise MontagemError(f"trecho desconhecido: {achado[0]}")
        return geradores[nome]()

    return re.sub(r"<!-- (.+?) -->", trocar, pagina)


def preencher(pagina: str, textos: Textos) -> str:
    """Escreve o texto em português em todo elemento com `data-i18n`."""

    def texto(achado: re.Match[str]) -> str:
        return achado[1] + em_html(buscar(textos, achado[2]))

    def rotulo(achado: re.Match[str]) -> str:
        frase = html.escape(re.sub(r"[*^]", "", buscar(textos, achado[2])))
        atributo = "alt" if achado[1] == "alt" else "aria-label"
        dica = f' title="{frase}"' if achado[1] == "rotulo" else ""
        return f'{achado[0]} {atributo}="{frase}"{dica}'

    pagina = pagina.replace(' alt="">\n      <ul>', ">\n      <ul>")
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


def embutir(pagina: str, textos: Textos, dados: dict[str, list]) -> str:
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
    pagina = pagina.replace(' src="textos.tsv">', f">{json_para_script(textos)}")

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
    for caminho in sorted((PASTA / "js").glob("*.js")):
        codigo = caminho.read_text(encoding="utf-8")
        fixas.update(re.findall(r'"@?((?:3d|numeros|metricas)\.[\w.]+)"', codigo))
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
    slides = re.findall(r'<section class="slide" id="([^"]+)"', pagina)
    fixas.update(f"{s}.{fim}" for s in slides for fim in ("nota", "indice"))
    ausentes = sorted(fixas - set(textos))
    if ausentes:
        raise MontagemError(f"chaves sem texto: {', '.join(ausentes)}")
    citadas = fixas | set(re.findall(r'data-i18n(?:-\w+)?="([^"]+)"', pagina))
    return [
        chave
        for chave in textos
        if chave not in citadas and not any(m.fullmatch(chave) for m in moldes)
    ]


def montar() -> tuple[str, list[str]]:
    """Devolve a página pronta e a lista de textos sem uso."""
    textos = ler_textos(PASTA / "textos.tsv")
    dados = json.loads(ler_arquivo(PASTA / "dados.json"))
    pagina = ler_arquivo(PASTA / "pagina.html").decode("utf-8")
    pagina = expandir(pagina, textos, dados)
    sem_uso = conferir_chaves(pagina, textos)
    pagina = embutir(preencher(pagina, textos), textos, dados)
    if TRAVESSAO in pagina:
        raise MontagemError("há travessão na página montada")
    return pagina, sem_uso


def main() -> int:
    """Ponto de entrada da linha de comando."""
    analisador = argparse.ArgumentParser(description="Monta a apresentação 3D.")
    analisador.add_argument(
        "--saida",
        type=Path,
        default=PASTA.parent / "index.html",
        help="arquivo HTML a gravar (padrão: ../index.html)",
    )
    saida: Path = analisador.parse_args().saida
    try:
        pagina, sem_uso = montar()
    except MontagemError as erro:
        print(f"Erro: {erro}")
        return 1
    parcial = saida.with_suffix(".part")
    parcial.write_text(pagina, encoding="utf-8")
    parcial.replace(saida)
    if sem_uso:
        print("Textos sem uso:", ", ".join(sem_uso))
    print(f"{saida}: {saida.stat().st_size / 1e6:.2f} MB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

# Apresentação 3D, versão 2: fontes e montagem

O arquivo `../v2.html` é gerado a partir desta pasta e traz tudo embutido (textos, fontes, imagens, dados e scripts), por isso abre com dois cliques, sem internet e sem servidor. Não o edite à mão: altere os arquivos daqui e monte de novo.

```bash
python3 monta.py
```

Basta o Python 3.10 ou mais novo, sem nenhuma dependência. O montador recusa chave de texto ausente ou repetida, tradução faltando, travessão e média que não corresponde aos valores da tabela; e avisa sobre textos sem uso e sobre números diferentes entre os idiomas.

A versão 1 continua em `../v1.html`, com as fontes em `../fonte/`.

## O que há em cada arquivo

| Arquivo | Conteúdo |
|---|---|
| `blocos/N-nome.html` | Estrutura dos slides de um bloco. Os comentários, como `<!-- cabeca ID -->` e `<!-- acordeao ID 4 -->`, viram trechos de página na montagem. |
| `blocos/N-nome.txt` | Textos do bloco em português, inglês e espanhol, inclusive as notas do apresentador. |
| `blocos/N-nome.js` | Maquetes 3D do bloco, uma por slide. |
| `pagina.html` | Molde da página, com os controles, o índice e a ajuda. |
| `estilo.css` | Aparência. O palco mede 1920 × 1080 e é escalado para a tela; em pé, tem 1000 de largura. |
| `dados.json` | Números usados nas tabelas e nas maquetes: trabalhos, datasets, F1 por dataset, médias, acurácia balanceada, MCC, custo e recortes das matrizes de características. |
| `js/` | `nucleo` (idiomas e curvas de animação), `palco` (navegação), `mundo` (cena 3D e voos de câmera), `enquadre` (câmera automática) e `pecas-*` (objetos usados em várias maquetes). |
| `imagens/` | Logos e QR Code. |
| `terceiros/` | Fontes, biblioteca three.js e as respectivas licenças, em `licencas/`. |

## Blocos e slides

| Bloco | Slides | Assunto |
|---|---|---|
| 1 | 1 a 6 | Capa, problema, dados, pergunta e linha de pesquisa |
| 2 | 7 a 15 | Os nove trabalhos, cada um com problema, solução, resultado e contribuição |
| 3 | 16 a 19 | Síntese, peças do protocolo, o que falta e produção |
| 4 | 20 a 23 | Artigo 4: foco, perguntas, hipóteses e novidade |
| 5 | 24 a 29 | Geradores, datasets, protocolo e cuidados do método |
| 6 | 30 a 35 | RQ1 e RQ2: utilidade nos completos e nos reduzidos |
| 7 | 36 a 41 | Guia de escolha e RQ3: medidas de qualidade |
| 8 | 42 a 46 | Síntese, respostas, limitações, conclusão e agradecimento |
| 9 | 47 a 53 | Slides de apoio |

## Formato dos textos

Cada chave ocupa quatro linhas: a chave, o português, o inglês e o espanhol. Quando o texto é o mesmo nos três idiomas, basta uma linha, e o separador dos números é trocado no inglês.

```text
@dados.titulo
Título em português
Title in English
Título en español
@tabela.3.2 = 6.002
```

`*trecho*` sai em azul, `^trecho^` em vermelho, e a barra vertical separa as linhas de uma manchete ou de um rótulo da maquete. Linhas iniciadas por `#` são comentários. Todo slide precisa das chaves `ID.nota` (fala do apresentador) e `ID.indice` (nome no índice).

## Endereços úteis

- `v2.html?lang=en` abre em inglês (`pt`, `en` ou `es`).
- `v2.html#27.3` abre no slide 27, passo 3.
- `v2.html?quadro=8#27.3` congela a animação no segundo 8, para capturas de tela.

## Teclado

Setas, espaço e PageUp/PageDown percorrem os passos; as setas para cima e para baixo pulam o slide inteiro; número e Enter vão direto a um slide; `I` abre o índice, `N` as notas, `L` troca o idioma, `F` a tela cheia, `B` escurece a tela e `?` mostra a ajuda.

## Licenças de terceiros

- Inter e Space Grotesk: SIL Open Font License 1.1 (versões reduzidas aos caracteres latinos).
- three.js r158: MIT.

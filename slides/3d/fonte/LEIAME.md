# Apresentação 3D: fontes e montagem

O arquivo `../index.html` é gerado a partir desta pasta e traz tudo embutido (textos, fontes, imagens, dados e scripts), por isso abre com dois cliques, sem internet e sem servidor. Não o edite à mão: altere os arquivos daqui e monte de novo.

```bash
python3 monta.py
```

Basta o Python 3.10 ou mais novo, sem nenhuma dependência. O montador recusa chave de texto ausente ou repetida, tradução faltando e travessão, e avisa sobre textos sem uso.

## O que há em cada arquivo

| Arquivo | Conteúdo |
|---|---|
| `textos.tsv` | Todos os textos em português, inglês e espanhol, inclusive as notas do apresentador. `*trecho*` sai em azul, `^trecho^` em vermelho, e a barra vertical separa as linhas de uma manchete. |
| `pagina.html` | Molde com a estrutura dos 37 slides. Só funciona depois de montado. |
| `estilo.css` | Aparência. O palco mede 1920 × 1080 e é escalado para a tela; no celular em pé, tem 1000 de largura. |
| `dados.json` | Números usados nas maquetes: datasets, F1 por dataset, ganho relativo e recortes das matrizes de atributos. |
| `js/` | `nucleo` (idiomas e curvas de animação), `palco` (navegação), `mundo` (cena 3D e voos de câmera), `enquadre` (câmera automática), `pecas-*` (objetos) e `cenas-*` (uma maquete por slide). |
| `imagens/` | Logos e QR Code. |
| `terceiros/` | Fontes, biblioteca three.js e as respectivas licenças, em `licencas/`. |

## Endereços úteis

- `index.html?lang=en` abre em inglês (`pt`, `en` ou `es`).
- `index.html#20.3` abre no slide 20, passo 3.
- `index.html?quadro=8#20.3` congela a animação no segundo 8, para capturas de tela.

## Licenças de terceiros

- Inter, Space Grotesk e JetBrains Mono: SIL Open Font License 1.1 (versões reduzidas aos caracteres latinos).
- three.js r158: MIT.

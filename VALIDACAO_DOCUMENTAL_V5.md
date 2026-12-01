# Validação documental da V5

Esta entrega mantém os modelos da V4. Não houve modificação de template, fonte, margem ou configuração de impressão. Os testes de entrada foram repetidos com dados fictícios.

| Artefato | Evidência executada no navegador | Validação restante |
|---|---|---|
| SINAN sífilis adquirida | Páginas do modelo, resultados explícitos, continuação sob demanda e cancelamento ao trocar o paciente durante a exportação. | Revisão visual de todos os campos desta rodada e conferência física. |
| Outras fichas SINAN | Geração com contagem de páginas para as outras quinze variantes cobertas pela suíte. | Preenchimento representativo de todos os campos, versões oficiais e inspeção visual integral. |
| Ficha Rosa | PDF digital da suíte, teste da indicação de nome extenso e modo de calibração. | Sobreimpressão A4 em impressora da UBS e registro de deslocamento e escala. |
| IVCF-20 e ERSM | PDFs digitais de uma e duas páginas respectivamente e leitura automatizada. | Conferência do texto e das marcas por página com amostras de limites e revisão física. |
| Laudos de testes rápidos, pedido e prescrição | Identidade municipal, tratamento de resultado inválido e pedido fictício reproduzidos nos testes. | Revisão de todos os cenários com datas, nomes e endereços longos e conferência física. |
| Encaminhamentos e demais documentos de pré-natal | Inventário inicial de fluxos. | Renderizar, inspecionar e documentar evidência para cada modelo. |

As suítes de referência são `tests/refatoracao-browser.test.cjs`, `tests/fluxo-browser.test.cjs` e `tests/exames-browser.test.cjs`. Os testes de geração e leitura não equivalem a inspeção visual página a página. O [guia de homologação](GUIA_HOMOLOGACAO_UBS.md) contém o roteiro de impressão.

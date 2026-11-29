# Registro de uso de IA — RenegociaPJ

Uma entrada por tarefa relevante. O que interessa aqui não é mostrar que a IA
escreveu código, e sim mostrar **onde ela errou e o erro foi pego**. Essas
entradas estão marcadas com ⚠️ e vêm primeiro.

Honestidade sobre este arquivo: na Etapa 1 **todo o código foi gerado pelo
Claude Opus 5 rodando no Claude Code**, e as correções listadas foram feitas
pelo próprio Claude ao revisar ou executar o que tinha acabado de gerar — não
houve correção manual minha nesta etapa. O que eu fiz foi definir o escopo,
aprovar o plano de arquivos e fechar as nove decisões que o prompt deixava em
aberto. O campo "Revisão de WaLLY" de cada entrada fica para eu preencher
conforme leio o código.

Os tempos são **estimativa do próprio Claude**, não cronometragem.

Modelo de entrada:

```
### <tarefa>
- Ferramenta:
- Gerado:
- Corrigido (por quem, e por quê):
- Tempo (estimativa):
- Revisão de WaLLY:
```

---

## Etapa 1 — Base

### ⚠️ Datas das parcelas calculadas em dois lugares diferentes

- **Ferramenta:** Claude Opus 5 (Claude Code), geração de `prototipo/js/app.js`.
- **Gerado:** no primeiro rascunho, a tela de proposta montava o calendário de
  vencimentos inline, com uma cadeia
  `Formato.paraIso(new Date(Formato.somarMeses(...) + 'T12:00:00'))` dentro do
  `map`, enquanto `fecharAcordo()` montava o mesmo calendário com outro trecho
  de código.
- **Corrigido (por quem, e por quê):** pelo Claude, na reescrita do arquivo.
  Duas implementações da mesma regra é bug esperando data de estreia — a
  tabela exibida na proposta podia divergir dos vencimentos gravados no
  acordo se a jornada atravessasse a meia-noite, ou se a regra dos 5 dias
  úteis mudasse em um lugar só. Viraram `calendarioParcelas()` e
  `primeiroVencimento()`, usadas pelos dois caminhos. A conversão dupla
  `paraIso(new Date(...))` também era redundante: `somarMeses()` já devolve ISO.
- **Tempo (estimativa):** ~10 min. Sem apoio o bug nem existiria, então aqui
  a IA custou tempo em vez de economizar.
- **Revisão de WaLLY:**

### ⚠️ Estado "vazio" usado como disfarce de redirecionamento

- **Ferramenta:** Claude Opus 5.
- **Gerado:** na tela de proposta, simulação expirada redireciona para
  `simulacao-expirada.html`. O ramo `vazio` do carregador devolvia um
  `<div class="estado">` sem conteúdo nenhum.
- **Corrigido (por quem, e por quê):** pelo Claude, na mesma reescrita. Isso
  pisca um card vazio de borda tracejada durante o redirecionamento — estado
  de interface que não significa nada para quem olha. Virou um parágrafo
  `visualmente-oculto` com "Redirecionando.", que não aparece e ainda avisa
  leitor de tela.
- **Tempo (estimativa):** ~3 min.
- **Revisão de WaLLY:**

### ⚠️ Verificação falhando pelo motivo errado

- **Ferramenta:** Claude Opus 5, script de verificação em jsdom carregando as
  8 páginas e rodando a jornada.
- **Gerado:** a primeira execução acusou 11 falhas, todas na asserção "sem
  erro de runtime", listando `Could not load script: js/app.js` e os três CSS.
- **Corrigido (por quem, e por quê):** pelo Claude. O erro não estava no
  projeto: jsdom não busca recurso externo sem um loader, e o próprio script
  já carregava os JS na mão — tanto que **todas as asserções de conteúdo
  passaram** nessas mesmas execuções. O conserto foi filtrar essas mensagens
  no verificador. Fica registrado porque a saída convidava a mexer em 8
  páginas que estavam certas.
- **Tempo (estimativa):** ~8 min de diagnóstico.
- **Revisão de WaLLY:**

### ⚠️ ESLint pegou variável de catch não usada

- **Ferramenta:** ESLint 9 sobre o `app.js` gerado.
- **Gerado:** dois `catch (erro)` em `lerJson` e `gravarJson` que não usavam a
  variável — `no-unused-vars`, 2 erros.
- **Corrigido (por quem, e por quê):** pelo Claude, trocando por
  `catch { }` (optional catch binding). É o tipo de sujeira que a geração
  deixa e que só o lint pega; serve de argumento para o lint já existir na
  Etapa 1, em vez de entrar só na Etapa 4.
- **Tempo (estimativa):** ~2 min.
- **Revisão de WaLLY:**

### Plano de arquivos e decisões da etapa

- **Ferramenta:** Claude Opus 5.
- **Gerado:** árvore de arquivos das 4 etapas e uma lista de 9 decisões que o
  prompt não fechava (prazos ofertados, juros, composição do valor, código
  mock, enum de situação, dados de exemplo, lint na Etapa 1, layout do Pages,
  onde construir).
- **Corrigido (por quem, e por quê):** nada. Aprovei o plano e as 9 sugestões
  em bloco. Vale registrar que a IA levantou sozinha que `docs/` colide com a
  opção "/docs" do GitHub Pages — detalhe que daria retrabalho depois.
- **Tempo (estimativa):** ~15 min contra ~1 h mapeando as lacunas na mão.
- **Revisão de WaLLY:**

### `prototipo/js/dinheiro.js` — regras de dinheiro

- **Ferramenta:** Claude Opus 5.
- **Gerado:** módulo completo em uma passada: tabela de desconto, teto de
  prazo por dias em aberto, divisão em centavos com a sobra na primeira
  parcela, corte da parcela mínima, formatação em real.
- **Corrigido (por quem, e por quê):** nada a corrigir. Duas decisões ficaram
  explícitas no código, porque mudam o resultado: (1) o desconto usa
  `Math.round` e o valor com desconto é sempre `total − desconto`, então os
  dois sempre reconstroem o total; (2) o corte da parcela mínima olha a
  **menor** parcela, não a primeira, que é a maior por receber a sobra. O
  módulo foi executado no Node antes de qualquer tela, conferindo que a soma
  fecha e que R$ 1.800,00 realmente perde o 24x.
- **Tempo (estimativa):** ~20 min contra ~1 h 30.
- **Revisão de WaLLY:**

### `docs/api.md` — contrato dos 7 endpoints

- **Ferramenta:** Claude Opus 5.
- **Gerado:** convenções, envelope de erro, tabela de 13 códigos, os 7
  endpoints com exemplo de requisição e resposta, e a modelagem da tabela
  única do DynamoDB.
- **Corrigido (por quem, e por quê):** nada. Ponto do documento que merece
  destaque na revisão: a validade de 30 minutos é conferida **na aplicação**,
  não só pelo TTL do DynamoDB — o TTL remove o item algum tempo depois do
  prazo, não no segundo exato, e sem a checagem na Lambda uma simulação
  vencida ainda responderia 200. Pendente de decisão minha: alguns códigos de
  erro (409 `ACORDO_JA_EXISTE`, 422 `SEM_OPCOES_DISPONIVEIS`, validação de
  dígito verificador do CNPJ, TTL de 24 h na idempotência) foram propostos
  pela IA e vão além do que o prompt pedia.
- **Tempo (estimativa):** ~25 min contra ~2 h.
- **Revisão de WaLLY:**

### Telas, CSS e estados

- **Ferramenta:** Claude Opus 5.
- **Gerado:** 8 páginas HTML, 3 folhas de CSS com tokens próprios, e os três
  estados (skeleton no formato do conteúdo, vazio, erro com botão de tentar
  novamente) implementados num carregador único em `app.js`.
- **Corrigido (por quem, e por quê):** o vocabulário foi conferido tela por
  tela depois de gerado: a interface fala "renegociar", "contratos em aberto"
  e "em aberto desde", e não aparece "inadimplência", "devedor" nem
  "cobrança" em nenhum texto visível. O que sobrou de linguagem de cobrança
  está só no código — `dividas.html`, `div-00x`, `valorTotalCentavos` — e
  fica, porque nome de arquivo e identificador não são interface. Vale manter
  esse pente-fino na Etapa 2: é o tipo de detalhe que volta sozinho quando a
  IA gera componente novo.
- **Tempo (estimativa):** ~40 min contra ~4 h.
- **Revisão de WaLLY:**

### Testes unitários

- **Ferramenta:** Claude Opus 5.
- **Gerado:** `tests/dinheiro.test.js` e `tests/formato.test.js` — 30 testes,
  passando de primeira.
- **Corrigido (por quem, e por quê):** nada. O cuidado que vale registrar é
  no desenho da asserção: conferir só `soma === total` passaria mesmo se a
  sobra fosse para a **última** parcela em vez da primeira, que é justamente
  a regra. Por isso o teste checa que as demais parcelas são iguais entre si
  e que a primeira é exatamente `demais + resto`, além de varrer de 0 a 5.000
  centavos em todos os prazos. Risco anotado: `componentes.css` usa `:has()`
  para marcar a opção escolhida; funciona nos navegadores atuais, mas em
  engine antiga o destaque visual some sem quebrar a função.
- **Tempo (estimativa):** ~15 min contra ~1 h.
- **Revisão de WaLLY:**

### Processo — limite de tamanho na escrita do arquivo

- **Ferramenta:** Claude Opus 5 via Claude Code.
- **Gerado:** tentativa de escrever `app.js` (1.200 linhas) numa única chamada
  de shell.
- **Corrigido (por quem, e por quê):** a chamada estourou o limite de
  argumento e falhou inteira, perdendo o rascunho. Reescrito em quatro
  acréscimos, com `node --check` no fim. Fica registrado porque é armadilha
  de ferramenta, não de código: arquivo grande gerado de uma vez é frágil.
- **Tempo (estimativa):** ~5 min perdidos.
- **Revisão de WaLLY:**

### O que ainda não foi verificado na Etapa 1

A verificação automática cobriu conteúdo e comportamento, não aparência:
responsividade real, ordem de Tab num navegador de verdade, anel de foco e o
destaque com `:has()` ainda precisam de conferência visual depois do deploy
no Pages.

---

## Etapa 2 — Angular

_(a preencher)_

## Etapa 3 — Backend

_(a preencher)_

## Etapa 4 — Qualidade e publicação

_(a preencher)_

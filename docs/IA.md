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

### ⚠️ `(ngSubmit)` num `<form>` sem FormsModule: o aceite nunca disparava

- **Ferramenta:** Claude Opus 5 (Claude Code), geração de
  `features/proposta/proposta.html` e `.ts`.
- **Gerado:** o formulário de aceite da proposta usava
  `<form (ngSubmit)="fechar(simulacao)">`, igual aos outros formulários do
  projeto.
- **Corrigido (por quem, e por quê):** pelo Claude, depois que o teste de
  jornada em navegador falhou em "bloqueia sem marcar o aceite". O componente
  `Proposta` não importa `FormsModule` nem `ReactiveFormsModule` — sem a
  diretiva `NgForm` aplicada ao `<form>`, `ngSubmit` não existe, e o Angular
  trata a ligação como um evento de DOM chamado "ngSubmit", que nunca é
  emitido. O botão "Aceitar proposta" simplesmente não fazia nada, **sem erro
  no console e sem erro de compilação**: `strictTemplates` não reclama de
  binding de evento desconhecido. Trocado por `(submit)` nativo com
  `preventDefault()`. Os outros formulários estavam certos: a entrada usa
  `[formGroup]` (ReactiveFormsModule) e a simulação importa `FormsModule`.
- **Por que isso é o tipo de bug que escapa:** lint passou, build passou,
  os 60 testes unitários passaram. Só a jornada em navegador pegou. É o
  argumento concreto para o Cypress da Etapa 4.
- **Tempo (estimativa):** ~15 min entre o sintoma e a causa.
- **Revisão de WaLLY:**

### ⚠️ CNPJ da demonstração tinha dígito verificador inválido

- **Ferramenta:** Claude Opus 5.
- **Gerado:** na Etapa 1 o Claude inventou o CNPJ fictício
  `12.345.678/0001-90` e usou no mock, no `api.md` e nos testes.
- **Corrigido (por quem, e por quê):** pelo Claude, ao conferir o algoritmo do
  dígito verificador antes de implementar a validação de CNPJ na Etapa 2: os
  DVs corretos para aquela base são **95**, não 90. Enquanto o mock era texto
  estático não fazia diferença; com a validação ligada, o CNPJ da própria
  demonstração seria rejeitado no login. Trocado para
  `12.345.678/0001-95` no mock, no contrato e nos testes, e o teste de
  validação agora usa o `-90` como caso **inválido**.
- **Tempo (estimativa):** ~10 min, incluindo a conferência do cálculo.
- **Revisão de WaLLY:**

### ⚠️ Interface em português sem acentuação nenhuma

- **Ferramenta:** Claude Opus 5.
- **Gerado:** todos os templates e mensagens saíram sem acento ("condicao",
  "Voce", "nao", "codigo"), porque a geração foi feita por heredoc de shell e
  o Claude evitou caracteres acentuados por precaução.
- **Corrigido (por quem, e por quê):** pelo Claude, ao olhar a primeira
  captura de tela. Num portfólio em português isso é a primeira coisa que um
  avaliador nota. A correção foi feita por script, só nos nós de texto do
  HTML e em literais de interface no TypeScript — e **quebrou o build na
  primeira tentativa**: o script também acentuou os identificadores dentro de
  `@if (carga.dados(); as simulacao)`, porque a proteção de `{{ ... }}` não
  cobria os blocos de controle de fluxo. `NG5002: "as" expression must be a
valid JavaScript identifier`. Os três pontos quebrados foram localizados por
  `grep` e revertidos por um segundo script.
- **Tempo (estimativa):** ~25 min, dos quais 10 consertando o próprio
  conserto.
- **Revisão de WaLLY:**

### ⚠️ Alvos de toque menores que 44px no celular

- **Ferramenta:** Claude Opus 5, script de verificação visual em Chrome
  headless.
- **Gerado:** `.botao--texto` com 36px e o botão "Sair" do cabeçalho com 32px
  de altura.
- **Corrigido (por quem, e por quê):** pelo Claude. 44px é o mínimo
  recomendado para toque; abaixo disso o dedo erra. Resolvido com
  `@media (pointer: coarse)`, para não engordar o cabeçalho no desktop. O
  próprio teste também estava errado: media query de ponteiro só liga quando
  o navegador emula toque, então o `setViewport` passou a usar
  `isMobile: true, hasTouch: true` — sem isso o teste "passaria" sem testar
  nada.
- **Tempo (estimativa):** ~12 min.
- **Revisão de WaLLY:**

### npm falhando em silêncio no diretório de trabalho

- **Ferramenta:** npm 10 sobre o sistema de arquivos montado do ambiente.
- **Gerado:** `npm install` no diretório de trabalho montado rodou por
  dezenas de minutos (o `ps` mostrou 19:54 de ELAPSED numa checagem e ainda
  continuou) e terminou sem erro visível **sem ter aplicado nada**: o
  `package.json` continuava com Karma e `node_modules/.bin` estava vazio.
- **Corrigido (por quem, e por quê):** pelo Claude, movendo o projeto para
  disco local, onde a mesma instalação levou segundos. Duas lições, e a
  segunda é sobre o próprio Claude: (1) a causa provável é o sistema de
  arquivos montado não suportar bem as renomeações atômicas do npm —
  provável, não comprovado; (2) o comando tinha sido escrito como
  `npm install … | tail -8; echo "exit=$?"`, então o `exit=0` impresso era do
  `tail`, não do npm. O que pegou o problema foi conferir o `package.json`
  depois, e nem era o código de saída certo que estava sendo olhado.
- **Tempo (estimativa):** meia hora longa perdida.
- **Revisão de WaLLY:**

### Escolha de versão: Angular 20 em vez de 17

- **Ferramenta:** Claude Opus 5, consultando `npm view` em vez da memória.
- **Gerado:** o prompt pedia "Angular 17+". A verificação mostrou que o
  `jest-preset-angular` atual exige `@angular/core >=20 <23`; com Angular 17
  seria preciso usar uma versão antiga do preset. Angular 20 aceita Node
  `^20.19 || ^22.12 || >=24` e atende o "17+".
- **Corrigido (por quem, e por quê):** nada a corrigir — a decisão foi
  trazida a mim e aprovada antes de criar o projeto. O método funcionou para
  Angular, Node e Jest, lidos do registro npm em vez de afirmados de memória.
  Não funcionou para tudo: veja a entrada seguinte, onde dependências
  entraram sem o mesmo cuidado.
- **Tempo (estimativa):** ~5 min de consulta.
- **Revisão de WaLLY:**

### Backend simulado como HttpInterceptor

- **Ferramenta:** Claude Opus 5.
- **Gerado:** `core/mock/mock-backend.interceptor.ts` respondendo os 7
  endpoints com os status e o envelope de erro do `api.md`, incluindo 403,
  410, `Idempotency-Key` e validação do prazo contra a simulação salva.
- **Corrigido (por quem, e por quê):** nada. A decisão de arquitetura que vale
  registrar: um service devolvendo array seria mais simples, mas o
  `AuthGuard`, a injeção do Bearer e o tratamento de 401 nunca executariam no
  desenvolvimento — ficariam sem exercício até a Etapa 3. Como interceptor, a
  troca para a Lambda é tirar um provider e mudar uma constante.
- **Tempo (estimativa):** ~35 min contra ~2 h.
- **Revisão de WaLLY:**

### Componentes não recalculam dinheiro

- **Ferramenta:** Claude Opus 5.
- **Gerado:** as telas renderizam as `opcoes` que `POST /simulacoes` devolveu.
  `parcelasDaOpcao()` reconstrói a lista de parcelas a partir dos dois valores
  da resposta (primeira e demais), em vez de refazer a divisão.
- **Corrigido (por quem, e por quê):** nada, mas é a regra 5 aplicada ao
  frontend: se a tela recalculasse, haveria duas fontes de verdade e elas
  divergiriam no dia em que a tabela de desconto mudasse. O protótipo da
  Etapa 1 calculava no cliente porque não havia backend; esse pedaço
  deliberadamente **não** foi portado.
- **Tempo (estimativa):** ~10 min de decisão.
- **Revisão de WaLLY:**

### ⚠️ Dependências instaladas sem conferir a faixa de versão

- **Ferramenta:** Claude Opus 5.
- **Gerado:** `@eslint/js@^10` foi instalado ao lado de `eslint@^9`. O npm
  resolveu para 10.0.1, cujo peer é `eslint ^10` — conflito latente que não
  quebrou nada na hora.
- **Corrigido (por quem, e por quê):** pelo Claude, quando a instalação
  seguinte falhou com `ERESOLVE / Conflicting peer dependency:
eslint@10.16.0` e apontou o culpado. Repinado para `@eslint/js@^9`. Na
  mesma leva faltou `jest-environment-jsdom`, que o Jest não entrega junto
  desde a versão 28 — o Jest recusou rodar com "Test environment
  jest-environment-jsdom cannot be found". As duas são o contraponto honesto
  à entrada anterior: a compatibilidade do Angular foi conferida no registro
  npm, a das ferramentas de teste não foi.
- **Tempo (estimativa):** ~10 min entre os dois tropeços.
- **Revisão de WaLLY:**

### ⚠️ Asserção que passava com a tela errada

- **Ferramenta:** Claude Opus 5, script de jornada em navegador.
- **Gerado:** a asserção "CNPJ formatado no topo" procurava
  `12.345.678/0001-95` no texto da página. Numa execução em que o login nem
  tinha acontecido, ela **passou mesmo assim** — a tela de entrada mostra
  esse CNPJ na caixa de instruções.
- **Corrigido (por quem, e por quê):** pelo Claude, ao notar que ela passava
  enquanto as vizinhas falhavam. Quem denunciou foi a asserção de rota
  (`pagina.url().endsWith('/contratos')`), que estava no mesmo bloco e
  falhou — asserção de texto é frouxa, asserção de rota não. Falso positivo
  em teste é pior que teste faltando: dá confiança sem cobertura.
- **Tempo (estimativa):** ~8 min.
- **Revisão de WaLLY:**

### Verificação da etapa

- **Ferramenta:** Claude Opus 5 — Jest, ESLint, Prettier, `ng build` e dois
  scripts em Chrome headless (jornada e checagem visual).
- **Gerado:** 60 testes Jest (regras de dinheiro, máscaras, os 7 endpoints
  pelo HttpClient e teste de componente do money-input), 36 asserções no
  script de jornada em navegador e outras 11 no script de checagem visual
  (responsividade em 375/768/1280, anel de foco, navegação por Tab e alvos
  de toque).
- **Corrigido (por quem, e por quê):** além dos bugs acima, o primeiro
  verificador tentou rodar o bundle em jsdom e não funcionou: o Angular 20
  emite `<script type="module">` e o jsdom não executa módulos ES. Trocado por
  Chrome headless, que já estava disponível no ambiente.
- **Tempo (estimativa):** ~50 min.
- **Revisão de WaLLY:**

## Etapa 3 — Backend

_(a preencher)_

## Etapa 4 — Qualidade e publicação

_(a preencher)_

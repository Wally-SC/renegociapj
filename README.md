# RenegociaPJ

Simulador da jornada de renegociação de crédito PJ em canais digitais: a
empresa consulta seus contratos em aberto, simula parcelamento com desconto,
aceita uma proposta e acompanha o acordo.

Projeto de portfólio. **Todos os dados são fictícios** e nada aqui representa
uma instituição financeira real.

🔗 **Demonstração:** <https://wally-sc.github.io/renegociapj/>

## A jornada

| Etapa | Tela       | O que acontece                                                     |
| ----- | ---------- | ------------------------------------------------------------------ |
| 1     | Consultar  | lista dos contratos em aberto, com saldo atualizado e prazo máximo |
| 2     | Simular    | opções de parcelamento; quanto menor o prazo, maior o desconto     |
| 3     | Aceitar    | resumo da proposta, calendário de parcelas e aceite                |
| 4     | Acompanhar | acordos fechados e situação de cada parcela                        |

Telas de apoio: entrada por CNPJ + código, composição do valor do contrato,
simulação expirada e uma vitrine dos três estados de carregamento.

## Regras que o projeto garante

- **Dinheiro em centavos inteiros** em toda a stack. A soma das parcelas fecha
  com o total ao centavo; a sobra do arredondamento vai na primeira parcela.
- **Desconto por prazo:** 1x = 40%, 6x = 25%, 12x = 15%, 24x = 0%. Sem juros.
- **Parcela mínima de R$ 100,00** — prazos abaixo disso saem da lista.
- **Prazo máximo 24x**, ou 12x quando o contrato está em aberto há mais de
  360 dias.
- **Simulação válida por 30 minutos.** Expirada, a jornada cai em uma tela
  própria que leva de volta à simulação.
- **`POST /acordos` é idempotente** pelo header `Idempotency-Key`, e valida o
  prazo escolhido contra a simulação salva — nunca confia no valor da tela.

O contrato completo da API está em [`docs/api.md`](docs/api.md).

## Stack

| Camada     | Tecnologia                                                                                                    |
| ---------- | ------------------------------------------------------------------------------------------------------------- |
| Frontend   | Angular 17+ — standalone components, signals, Reactive Forms, lazy loading. CSS próprio, sem biblioteca de UI |
| Backend    | uma AWS Lambda em Python 3.12 por Function URL, roteando por path                                             |
| Banco      | DynamoDB on-demand, tabela única, TTL na simulação                                                            |
| Infra      | AWS SAM                                                                                                       |
| Hospedagem | GitHub Pages                                                                                                  |
| CI/CD      | GitHub Actions                                                                                                |
| Testes     | Jest (unitário e de componente) e Cypress (e2e)                                                               |

## Estrutura

```
prototipo/   protótipo em HTML, CSS e JS puros (Etapa 1)
frontend/    aplicação Angular 20 (Etapa 2)
backend/     Lambda Python e template SAM (Etapa 3)
docs/        contrato da API e registro de uso de IA
tests/       testes unitários das regras de dinheiro
```

## Rodando local

O protótipo é estático. Qualquer servidor serve:

```bash
npx serve prototipo
# ou
python -m http.server 8000 --directory prototipo
```

Lint, formatação e testes do protótipo:

```bash
npm install
npm run lint      # ESLint
npm run format    # Prettier em modo de verificação
npm test          # Jest
npm run verify    # os três em sequência
```

### A aplicação Angular

```bash
cd frontend
npm install
npm start         # http://localhost:4200
npm run verify    # lint + format + testes + build
```

Entre com o CNPJ **12.345.678/0001-95** e qualquer código de 6 dígitos.
Detalhes da arquitetura em [`frontend/README.md`](frontend/README.md).

### Vendo os três estados de tela

Toda chamada tem carregando, vazio e erro. No protótipo eles são forçados por
parâmetro na URL:

| URL                                             | Estado                              |
| ----------------------------------------------- | ----------------------------------- |
| `prototipo/dividas.html?estado=erro`            | erro, com botão de tentar novamente |
| `prototipo/dividas.html?estado=vazio`           | nenhum contrato em aberto           |
| `prototipo/simulacao.html?divida=div-001&ttl=0` | simulação já expirada               |
| `prototipo/estados.html`                        | os três lado a lado                 |

## Acessibilidade

- `label` ligado a todo input, com dica e mensagem de erro referenciadas por
  `aria-describedby`.
- Foco visível em tudo que recebe teclado; link "pular para o conteúdo" em
  todas as páginas.
- Mensagens de erro em região `aria-live`; falha de carregamento com
  `role="alert"`.
- Jornada inteira navegável por Tab, sem armadilha de foco.
- `aria-busy` no container enquanto o conteúdo carrega.

## Etapas

- [x] **Etapa 1 — Base.** Telas em HTML, CSS e JS puros, responsivas,
      `docs/api.md` com os contratos e publicação no GitHub Pages.
- [x] **Etapa 2 — Angular.** Angular 20 em `frontend/`: componentes
      standalone com signals, uma rota lazy por feature, backend simulado
      como `HttpInterceptor`, `AuthGuard`, interceptor de token com
      tratamento de `401`, `money-input` com `ControlValueAccessor`, pipes
      `cnpj` e `centavos`. 60 testes no Jest, ESLint sem `any`.
- [ ] **Etapa 3 — Backend.** Lambda com os 7 endpoints, DynamoDB, SAM,
      Function URL com CORS restrito ao domínio do Pages.
- [ ] **Etapa 4 — Qualidade e publicação.** Jest e Cypress, CI no GitHub
      Actions, painel de métricas, `docs/IA.md` e GIF da jornada.

## Uso de IA

O desenvolvimento usou assistência de IA e isso está registrado, tarefa por
tarefa, em [`docs/IA.md`](docs/IA.md) — incluindo os casos em que a IA errou e
o erro foi pego na revisão, que são os mais interessantes do arquivo.

## Licença

MIT.

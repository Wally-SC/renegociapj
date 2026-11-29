# frontend — RenegociaPJ (Etapa 2)

Aplicação Angular 20 da jornada de renegociação. O protótipo em HTML/CSS/JS
puros da Etapa 1 continua em `../prototipo/` como referência visual.

## Rodando

```bash
npm install
npm start            # ng serve em http://localhost:4200
```

Entre com o CNPJ **12.345.678/0001-95** e qualquer código de 6 dígitos.

```bash
npm run lint         # ESLint + angular-eslint (templates inclusos)
npm run format       # Prettier em modo de verificação
npm test             # Jest
npm run build        # bundle de produção
npm run verify       # os quatro em sequência
```

## Como está organizado

```
src/app/
├─ core/
│  ├─ api/      RenegociacaoService — o único ponto que fala HTTP
│  ├─ auth/     AuthService (signals) e AuthGuard
│  ├─ http/     auth.interceptor (Bearer + 401) e o envelope de erro
│  ├─ mock/     backend simulado: responde os 7 endpoints do contrato
│  ├─ dinheiro  regras de centavos portadas do protótipo
│  └─ carga     liga um Observable aos três estados de tela
├─ shared/      money-input, pipes cnpj e centavos, skeleton/vazio/erro
└─ features/    uma pasta e um chunk lazy por etapa da jornada
```

### O mock é um interceptor, não um service

`core/mock/mock-backend.interceptor.ts` responde HTTP de verdade — status,
envelope de erro, `403`, `410`, `Idempotency-Key` — em vez de devolver arrays
prontos. Assim o `AuthGuard`, a injeção do Bearer e o tratamento de `401`
realmente executam no desenvolvimento.

Na Etapa 3 a troca é de duas linhas: tirar `mockBackendInterceptor` da lista
em `app.config.ts` e apontar `core/config.ts` para a Function URL da Lambda.

### As telas não recalculam dinheiro

Os componentes renderizam as `opcoes` que `POST /simulacoes` devolveu. Quem
decide desconto, parcela e prazo é o backend — a regra 5 do projeto vale já
no frontend.

## Testes

| Arquivo                                  | O que cobre                                                                     |
| ---------------------------------------- | ------------------------------------------------------------------------------- |
| `core/dinheiro.spec.ts`                  | soma das parcelas ao centavo, tabela de desconto, teto de prazo, parcela mínima |
| `core/formato.spec.ts`                   | máscara de CNPJ, dígito verificador, dias úteis                                 |
| `core/mock/mock-backend.spec.ts`         | os 7 endpoints pelo HttpClient: 401, 403, 409, 410, idempotência                |
| `shared/money-input/money-input.spec.ts` | teste de componente do `ControlValueAccessor`                                   |

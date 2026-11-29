# Contrato da API — RenegociaPJ

Versão do documento: 1.0 — escrita na Etapa 1, antes da implementação.
A Etapa 3 implementa exatamente este contrato em uma única AWS Lambda
(Python 3.12) exposta por Function URL, roteando por path.

## Convenções

| Assunto      | Decisão                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------- |
| Base URL     | a Function URL da Lambda (`https://<id>.lambda-url.<região>.on.aws`)                                        |
| Formato      | JSON em requisição e resposta, `Content-Type: application/json`                                             |
| Dinheiro     | **sempre inteiro em centavos**, em campos com sufixo `Centavos`. Nunca float, nunca string                  |
| Datas        | data pura em `AAAA-MM-DD`; data e hora em ISO 8601 com offset (`2026-11-28T19:40:00-03:00`)                 |
| CNPJ         | 14 dígitos, sem pontuação, em rotas e payloads                                                              |
| Autenticação | `Authorization: Bearer <jwt>` obrigatório em tudo, exceto `POST /auth/token`                                |
| CORS         | `Access-Control-Allow-Origin` restrito ao domínio do GitHub Pages; `OPTIONS` respondido pela própria Lambda |
| Idempotência | `POST /acordos` exige o header `Idempotency-Key`                                                            |

### Envelope de erro

Todo erro — 4xx e 5xx — sai neste formato, sem exceção:

```json
{
  "codigo": "SIMULACAO_EXPIRADA",
  "mensagem": "Esta simulação expirou. Faça uma nova simulação para continuar."
}
```

`codigo` é estável e é o que o frontend usa para decidir a tela.
`mensagem` é texto para a pessoa, em português, no tom de saída: fala
"renegociar", nunca "inadimplência".

### Códigos de erro

| HTTP | `codigo`                   | Quando acontece                                                       |
| ---- | -------------------------- | --------------------------------------------------------------------- |
| 400  | `PAYLOAD_INVALIDO`         | corpo ausente, JSON inválido ou campo obrigatório faltando            |
| 400  | `CNPJ_INVALIDO`            | CNPJ sem 14 dígitos ou com dígito verificador inválido                |
| 400  | `CODIGO_INVALIDO`          | código de acesso fora do formato de 6 dígitos                         |
| 400  | `PRAZO_INVALIDO`           | `qtdParcelas` não está entre as opções da simulação salva             |
| 400  | `IDEMPOTENCY_KEY_AUSENTE`  | `POST /acordos` sem o header `Idempotency-Key`                        |
| 401  | `TOKEN_AUSENTE`            | rota protegida sem `Authorization`                                    |
| 401  | `TOKEN_INVALIDO`           | assinatura inválida, formato inesperado ou token expirado             |
| 403  | `CNPJ_NAO_AUTORIZADO`      | o CNPJ da rota é diferente do CNPJ do token                           |
| 404  | `DIVIDA_NAO_ENCONTRADA`    | o `dividaId` não existe                                               |
| 404  | `SIMULACAO_NAO_ENCONTRADA` | o `simulacaoId` não existe                                            |
| 409  | `ACORDO_JA_EXISTE`         | já existe acordo ativo para a dívida, com outra chave de idempotência |
| 410  | `SIMULACAO_EXPIRADA`       | a simulação passou dos 30 minutos de validade                         |
| 422  | `SEM_OPCOES_DISPONIVEIS`   | nenhum prazo alcança a parcela mínima de R$ 100,00                    |
| 500  | `ERRO_INTERNO`             | falha não tratada; o detalhe fica no log, não na resposta             |

## Regras de negócio que a API garante

1. **Centavos inteiros em toda a stack.** A soma das parcelas é igual ao
   total do acordo ao centavo. A sobra do arredondamento vai na primeira
   parcela.
2. **Desconto por prazo:** 1x = 40%, 6x = 25%, 12x = 15%, 24x = 0%.
   Apenas estes quatro prazos são oferecidos.
3. **Sem juros.** A parcela é `(total − desconto) ÷ qtdParcelas`.
4. **Parcela mínima de R$ 100,00** (10000 centavos). Prazos cuja parcela
   ficaria abaixo disso não entram na lista de opções.
5. **Prazo máximo 24x**, ou **12x quando `diasAtraso > 360`**.
6. **Simulação válida por 30 minutos**, controlada por TTL no DynamoDB.
7. **`qtdParcelas` do acordo é validado contra a simulação salva.** O valor
   que vem da tela nunca é usado como verdade.
8. **`Idempotency-Key` igual devolve o mesmo `acordoId`**, sem criar um
   segundo acordo.

---

## POST /auth/token

Troca CNPJ + código de acesso por um JWT. Único endpoint público.
O código é mock: qualquer sequência de 6 dígitos é aceita.

**Requisição**

```json
{
  "cnpj": "12345678000190",
  "codigo": "123456"
}
```

**200**

```json
{
  "tokenTipo": "Bearer",
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiraEmSegundos": 1800,
  "empresa": {
    "cnpj": "12345678000190",
    "razaoSocial": "Marmoraria Vale Verde LTDA"
  }
}
```

Claims do JWT: `sub` (CNPJ), `iat`, `exp` (`iat` + 1800), `iss`
(`renegociapj`). Assinatura HS256, segredo em variável de ambiente da
Lambda.

**Erros:** 400 `PAYLOAD_INVALIDO`, 400 `CNPJ_INVALIDO`, 400 `CODIGO_INVALIDO`.

---

## GET /empresas/{cnpj}/dividas

Lista os contratos em aberto do CNPJ. O CNPJ da rota precisa ser o mesmo
do token.

**200**

```json
{
  "cnpj": "12345678000190",
  "dividas": [
    {
      "id": "div-001",
      "contrato": "4471-9",
      "produto": "Capital de giro",
      "valorTotalCentavos": 1245000,
      "diasAtraso": 95,
      "vencimentoOriginal": "2026-08-25",
      "prazoMaximo": 24
    }
  ]
}
```

Lista vazia é **200 com `"dividas": []`**, nunca 404: o frontend mostra o
estado vazio.

**Erros:** 401 `TOKEN_AUSENTE`, 401 `TOKEN_INVALIDO`, 403 `CNPJ_NAO_AUTORIZADO`.

---

## GET /dividas/{id}

Detalhe de um contrato, com a abertura do valor. A soma dos componentes
da composição é igual a `valorTotalCentavos`.

**200**

```json
{
  "id": "div-001",
  "contrato": "4471-9",
  "produto": "Capital de giro",
  "valorTotalCentavos": 1245000,
  "diasAtraso": 95,
  "vencimentoOriginal": "2026-08-25",
  "prazoMaximo": 24,
  "composicao": {
    "principalCentavos": 1050000,
    "multaCentavos": 21000,
    "jurosMoraCentavos": 63000,
    "encargosCentavos": 111000
  }
}
```

**Erros:** 401, 403 `CNPJ_NAO_AUTORIZADO` (a dívida pertence a outro CNPJ),
404 `DIVIDA_NAO_ENCONTRADA`.

---

## POST /simulacoes

Calcula as opções de parcelamento de uma dívida e salva a simulação com
TTL de 30 minutos.

**Requisição**

```json
{
  "dividaId": "div-001"
}
```

**201**

```json
{
  "simulacaoId": "sim-01HQ8V2C9K",
  "dividaId": "div-001",
  "valorTotalCentavos": 1245000,
  "diasAtraso": 95,
  "prazoMaximo": 24,
  "criadaEm": "2026-11-28T19:40:00-03:00",
  "expiraEm": "2026-11-28T20:10:00-03:00",
  "opcoes": [
    {
      "qtdParcelas": 1,
      "percentualDesconto": 40,
      "descontoCentavos": 498000,
      "totalComDescontoCentavos": 747000,
      "valorPrimeiraParcelaCentavos": 747000,
      "valorParcelaCentavos": 747000
    },
    {
      "qtdParcelas": 12,
      "percentualDesconto": 15,
      "descontoCentavos": 186750,
      "totalComDescontoCentavos": 1058250,
      "valorPrimeiraParcelaCentavos": 88193,
      "valorParcelaCentavos": 88187
    }
  ]
}
```

`valorPrimeiraParcelaCentavos` já inclui a sobra do arredondamento;
`valorParcelaCentavos` é o valor das demais. Para `qtdParcelas: 1` os dois
são iguais.

**Erros:** 400 `PAYLOAD_INVALIDO`, 401, 403, 404 `DIVIDA_NAO_ENCONTRADA`,
422 `SEM_OPCOES_DISPONIVEIS`.

---

## GET /simulacoes/{id}

Recupera uma simulação salva. Mesma estrutura do `POST /simulacoes`.

Passados os 30 minutos, o item já pode ter saído do DynamoDB pelo TTL. Nos
dois casos — item expirado ainda presente ou item já removido — a resposta
é a mesma:

**410**

```json
{
  "codigo": "SIMULACAO_EXPIRADA",
  "mensagem": "Esta simulação expirou. Faça uma nova simulação para continuar."
}
```

O frontend trata esse 410 com uma tela própria, que leva de volta à
simulação da mesma dívida.

**Erros:** 401, 403, 404 `SIMULACAO_NAO_ENCONTRADA`, 410 `SIMULACAO_EXPIRADA`.

---

## POST /acordos

Fecha o acordo e gera o calendário de parcelas, com a primeira já
disponível.

**Headers**

```
Authorization: Bearer <jwt>
Idempotency-Key: 7f3a1c9e-5b2d-4e88-9a01-2c6f4b8d0e13
Content-Type: application/json
```

**Requisição**

```json
{
  "simulacaoId": "sim-01HQ8V2C9K",
  "qtdParcelas": 12
}
```

**201**

```json
{
  "acordoId": "ACD-2026-0912",
  "dividaId": "div-001",
  "contrato": "4471-9",
  "produto": "Capital de giro",
  "qtdParcelas": 12,
  "percentualDesconto": 15,
  "valorTotalAcordoCentavos": 1058250,
  "criadoEm": "2026-11-28T19:42:10-03:00",
  "parcelas": [
    { "numero": 1, "vencimento": "2026-12-04", "valorCentavos": 88193, "situacao": "A_VENCER" },
    { "numero": 2, "vencimento": "2027-01-04", "valorCentavos": 88187, "situacao": "A_VENCER" }
  ]
}
```

Regras deste endpoint:

- `qtdParcelas` é conferido contra as opções da simulação salva. Fora da
  lista, **400 `PRAZO_INVALIDO`** — o valor da tela nunca é aceito direto.
- Simulação expirada: **410 `SIMULACAO_EXPIRADA`**.
- A mesma `Idempotency-Key` devolve **200** com o acordo já criado, byte a
  byte igual. Nunca cria um segundo acordo.
- Chave de idempotência diferente para uma dívida que já tem acordo ativo:
  **409 `ACORDO_JA_EXISTE`**.
- Primeira parcela vence em **5 dias úteis** a contar do fechamento; as
  demais no mesmo dia dos meses seguintes. Quando o mês não tem aquele dia,
  cai no último dia do mês.

**Erros:** 400 `PAYLOAD_INVALIDO`, 400 `PRAZO_INVALIDO`,
400 `IDEMPOTENCY_KEY_AUSENTE`, 401, 403, 404 `SIMULACAO_NAO_ENCONTRADA`,
409 `ACORDO_JA_EXISTE`, 410 `SIMULACAO_EXPIRADA`.

---

## GET /empresas/{cnpj}/acordos

Lista os acordos do CNPJ com a situação de cada parcela.

**200**

```json
{
  "cnpj": "12345678000190",
  "acordos": [
    {
      "acordoId": "ACD-2026-0417",
      "dividaId": "div-000",
      "contrato": "2210-8",
      "produto": "Giro fácil",
      "qtdParcelas": 6,
      "percentualDesconto": 25,
      "valorTotalAcordoCentavos": 720000,
      "criadoEm": "2026-09-28T14:12:00-03:00",
      "parcelas": [
        { "numero": 1, "vencimento": "2026-10-05", "valorCentavos": 120000, "situacao": "PAGA" },
        { "numero": 2, "vencimento": "2026-11-05", "valorCentavos": 120000, "situacao": "VENCIDA" },
        { "numero": 3, "vencimento": "2026-12-05", "valorCentavos": 120000, "situacao": "A_VENCER" }
      ]
    }
  ]
}
```

`situacao` da parcela:

| Valor      | Significado                        | Rótulo na tela |
| ---------- | ---------------------------------- | -------------- |
| `A_VENCER` | vencimento no futuro               | "A vencer"     |
| `PAGA`     | pagamento registrado               | "Paga"         |
| `VENCIDA`  | passou do vencimento sem pagamento | "Em aberto"    |

Lista vazia é **200 com `"acordos": []`**.

**Erros:** 401, 403 `CNPJ_NAO_AUTORIZADO`.

---

## Modelagem no DynamoDB (Etapa 3)

Tabela única, on-demand, chave composta:

| Entidade     | `PK`                      | `SK`                | Atributos principais                            |
| ------------ | ------------------------- | ------------------- | ----------------------------------------------- |
| Empresa      | `EMPRESA#<cnpj>`          | `PERFIL`            | `razaoSocial`                                   |
| Dívida       | `EMPRESA#<cnpj>`          | `DIVIDA#<dividaId>` | valores em centavos, `diasAtraso`, `composicao` |
| Simulação    | `SIMULACAO#<simulacaoId>` | `META`              | `cnpj`, `dividaId`, `opcoes`, `expiraEm` (TTL)  |
| Acordo       | `EMPRESA#<cnpj>`          | `ACORDO#<acordoId>` | `qtdParcelas`, total, `parcelas`                |
| Idempotência | `IDEMPOTENCIA#<chave>`    | `META`              | `acordoId`, `expiraEm` (TTL de 24h)             |

- O atributo de TTL da tabela é `expiraEm`, em epoch de segundos.
- A simulação grava `expiraEm = criadaEm + 1800`. A Lambda **também** compara
  a data na leitura: o TTL do DynamoDB remove o item em algum momento depois
  do prazo, não exatamente nele, então a validação na aplicação é o que
  garante o 410.
- O item de idempotência é gravado com `ConditionExpression`
  `attribute_not_exists(PK)`: duas requisições simultâneas com a mesma chave
  não criam dois acordos.

/**
 * app.js — navegacao, estados de tela e controladores do prototipo.
 *
 * Cada pagina declara `data-pagina` no <body>; aqui o controlador certo
 * e escolhido no DOMContentLoaded. A "API" e o mock.js com atraso
 * artificial, para as tres telas de estado (carregando, vazio, erro)
 * existirem de verdade.
 *
 * Parametros de demonstracao aceitos na URL de qualquer pagina:
 *   ?estado=erro   forca a falha da chamada
 *   ?estado=vazio  forca a resposta sem itens
 *   ?ttl=0         cria a simulacao ja expirada
 */
(function () {
  'use strict';

  var CHAVE_SESSAO = 'renegociapj.sessao';
  var CHAVE_SIMULACOES = 'renegociapj.simulacoes';
  var CHAVE_ACORDOS = 'renegociapj.acordos';
  var TTL_SIMULACAO_MS = 30 * 60 * 1000;
  var TTL_SESSAO_MS = 30 * 60 * 1000;
  var ATRASO_MOCK_MS = 650;

  var ETAPAS = [
    { chave: 'dividas', rotulo: 'Consultar', href: 'dividas.html' },
    { chave: 'simulacao', rotulo: 'Simular', href: 'simulacao.html' },
    { chave: 'proposta', rotulo: 'Aceitar', href: null },
    { chave: 'acordos', rotulo: 'Acompanhar', href: 'acordos.html' }
  ];

  /* ------------------------------------------------------------------ */
  /* utilitarios                                                         */
  /* ------------------------------------------------------------------ */

  function parametro(nome) {
    return new URLSearchParams(window.location.search).get(nome);
  }

  function elemento(seletor, raiz) {
    return (raiz || document).querySelector(seletor);
  }

  function criar(tag, classe, texto) {
    var no = document.createElement(tag);
    if (classe) {
      no.className = classe;
    }
    if (texto != null) {
      no.textContent = texto;
    }
    return no;
  }

  function limpar(no) {
    while (no.firstChild) {
      no.removeChild(no.firstChild);
    }
  }

  function lerJson(chave, padrao) {
    try {
      var bruto = window.sessionStorage.getItem(chave);
      return bruto ? JSON.parse(bruto) : padrao;
    } catch {
      return padrao;
    }
  }

  function gravarJson(chave, valor) {
    try {
      window.sessionStorage.setItem(chave, JSON.stringify(valor));
    } catch {
      /* sessionStorage indisponivel: o prototipo segue sem persistir. */
    }
  }

  function identificador(prefixo) {
    return prefixo + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  /* ------------------------------------------------------------------ */
  /* sessao                                                              */
  /* ------------------------------------------------------------------ */

  var Sessao = {
    abrir: function (cnpj) {
      gravarJson(CHAVE_SESSAO, { cnpj: cnpj, expiraEm: Date.now() + TTL_SESSAO_MS });
    },
    atual: function () {
      var sessao = lerJson(CHAVE_SESSAO, null);
      if (!sessao || sessao.expiraEm < Date.now()) {
        return null;
      }
      return sessao;
    },
    encerrar: function () {
      window.sessionStorage.removeItem(CHAVE_SESSAO);
      window.sessionStorage.removeItem(CHAVE_SIMULACOES);
    },
    exigir: function () {
      var sessao = Sessao.atual();
      if (!sessao) {
        window.location.replace('index.html?motivo=sessao');
        return null;
      }
      return sessao;
    }
  };

  /* ------------------------------------------------------------------ */
  /* cabecalho e trilha                                                  */
  /* ------------------------------------------------------------------ */

  function montarCabecalho(etapaAtual, sessao) {
    var alvo = elemento('[data-cabecalho]');
    if (!alvo) {
      return;
    }

    var topo = criar('div', 'topo');
    var interno = criar('div', 'topo__interno');

    var marca = criar('a', 'marca');
    marca.href = 'dividas.html';
    marca.appendChild(criar('span', null, 'Renegocia'));
    marca.appendChild(criar('span', 'marca__pj', 'PJ'));
    interno.appendChild(marca);

    var identificacao = criar('div', 'topo__identificacao');
    if (sessao) {
      identificacao.appendChild(criar('span', 'topo__cnpj', Formato.formatarCnpj(sessao.cnpj)));
      var sair = criar('button', 'topo__sair', 'Sair');
      sair.type = 'button';
      sair.addEventListener('click', function () {
        Sessao.encerrar();
        window.location.href = 'index.html';
      });
      identificacao.appendChild(sair);
    }
    interno.appendChild(identificacao);
    topo.appendChild(interno);

    alvo.appendChild(topo);

    if (etapaAtual) {
      alvo.appendChild(montarTrilha(etapaAtual));
    }
  }

  function montarTrilha(etapaAtual) {
    var indiceAtual = ETAPAS.map(function (etapa) {
      return etapa.chave;
    }).indexOf(etapaAtual);

    var navegacao = criar('nav', 'trilha');
    navegacao.setAttribute('aria-label', 'Etapas da renegociacao');

    var lista = criar('ol', 'trilha__lista');

    ETAPAS.forEach(function (etapa, indice) {
      var item = criar('li', 'trilha__item');
      if (indice < indiceAtual) {
        item.classList.add('trilha__item--concluida');
      }
      if (indice === indiceAtual) {
        item.setAttribute('aria-current', 'step');
      }

      item.appendChild(criar('span', 'trilha__numero', String(indice + 1)));

      if (indice < indiceAtual && etapa.href) {
        var link = criar('a', null, etapa.rotulo);
        link.href = etapa.href;
        item.appendChild(link);
      } else {
        item.appendChild(criar('span', null, etapa.rotulo));
      }

      lista.appendChild(item);
    });

    navegacao.appendChild(lista);
    return navegacao;
  }

  /* ------------------------------------------------------------------ */
  /* chamada simulada com os tres estados                                */
  /* ------------------------------------------------------------------ */

  /**
   * Executa `buscar` com atraso, trocando o esqueleto pelo conteudo.
   * @param {object} opcoes
   * @param {HTMLElement} opcoes.alvo container que recebe o resultado
   * @param {Function} opcoes.esqueleto devolve o no do skeleton
   * @param {Function} opcoes.buscar devolve os dados ou lanca erro
   * @param {Function} opcoes.aoRenderizar recebe os dados e devolve o no
   * @param {Function} [opcoes.estaVazio] decide se cai no estado vazio
   * @param {Function} [opcoes.vazio] devolve o no do estado vazio
   */
  function carregar(opcoes) {
    var alvo = opcoes.alvo;
    var estadoForcado = parametro('estado');

    alvo.setAttribute('aria-busy', 'true');
    limpar(alvo);
    alvo.appendChild(opcoes.esqueleto());

    window.setTimeout(function () {
      alvo.setAttribute('aria-busy', 'false');
      limpar(alvo);

      if (estadoForcado === 'erro') {
        alvo.appendChild(
          montarEstadoErro('Nao foi possivel carregar agora.', function () {
            carregar(opcoes);
          })
        );
        return;
      }

      var dados;
      try {
        dados = estadoForcado === 'vazio' ? [] : opcoes.buscar();
      } catch (erro) {
        alvo.appendChild(
          montarEstadoErro(erro.message || 'Falha inesperada.', function () {
            carregar(opcoes);
          })
        );
        return;
      }

      var vazio = opcoes.estaVazio ? opcoes.estaVazio(dados) : !dados || dados.length === 0;
      if (vazio && opcoes.vazio) {
        alvo.appendChild(opcoes.vazio());
        return;
      }

      alvo.appendChild(opcoes.aoRenderizar(dados));
    }, ATRASO_MOCK_MS);
  }

  function montarEstadoErro(mensagem, aoTentarNovamente) {
    var caixa = criar('div', 'estado');
    caixa.setAttribute('role', 'alert');
    caixa.appendChild(criar('h2', 'estado__titulo', 'Algo falhou no caminho'));
    caixa.appendChild(
      criar('p', 'estado__texto', mensagem + ' Tente novamente em alguns instantes.')
    );

    var botao = criar('button', 'botao botao--secundario', 'Tentar novamente');
    botao.type = 'button';
    botao.addEventListener('click', aoTentarNovamente);
    caixa.appendChild(botao);

    return caixa;
  }

  function montarEstadoVazio(titulo, texto, acao) {
    var caixa = criar('div', 'estado');
    caixa.appendChild(criar('h2', 'estado__titulo', titulo));
    caixa.appendChild(criar('p', 'estado__texto', texto));

    if (acao) {
      var link = criar('a', 'botao botao--secundario', acao.rotulo);
      link.href = acao.href;
      caixa.appendChild(link);
    }
    return caixa;
  }

  function esqueletoLista(quantidade) {
    var fragmento = document.createDocumentFragment();
    var lista = criar('ul', 'lista-dividas');
    lista.setAttribute('aria-hidden', 'true');

    for (var i = 0; i < quantidade; i++) {
      var item = criar('li', 'esqueleto-divida');
      item.appendChild(criar('div', 'esqueleto esqueleto-linha esqueleto-linha--titulo'));
      item.appendChild(criar('div', 'esqueleto esqueleto-linha esqueleto-linha--valor'));
      item.appendChild(criar('div', 'esqueleto esqueleto-linha esqueleto-linha--meta'));
      lista.appendChild(item);
    }

    fragmento.appendChild(lista);
    fragmento.appendChild(criar('p', 'visualmente-oculto', 'Carregando informacoes.'));
    return fragmento;
  }

  function esqueletoCartao(linhas) {
    var card = criar('div', 'card');
    card.setAttribute('aria-hidden', 'true');
    card.appendChild(criar('div', 'esqueleto esqueleto-linha esqueleto-linha--titulo'));
    for (var i = 0; i < linhas; i++) {
      card.appendChild(
        criar('div', 'esqueleto esqueleto-linha' + (i % 2 ? ' esqueleto-linha--curta' : ''))
      );
    }
    return card;
  }

  /* ------------------------------------------------------------------ */
  /* simulacoes e acordos no armazenamento local                         */
  /* ------------------------------------------------------------------ */

  function salvarSimulacao(divida, opcoes) {
    var agora = Date.now();
    var ttlZerado = parametro('ttl') === '0';

    var simulacao = {
      simulacaoId: identificador('sim'),
      dividaId: divida.id,
      contrato: divida.contrato,
      produto: divida.produto,
      valorTotalCentavos: divida.valorTotalCentavos,
      diasAtraso: divida.diasAtraso,
      opcoes: opcoes,
      criadaEm: agora,
      expiraEm: ttlZerado ? agora - 1000 : agora + TTL_SIMULACAO_MS
    };

    var todas = lerJson(CHAVE_SIMULACOES, {});
    todas[simulacao.simulacaoId] = simulacao;
    gravarJson(CHAVE_SIMULACOES, todas);

    return simulacao;
  }

  /**
   * Devolve a simulacao salva. Lanca o erro SIMULACAO_EXPIRADA quando o
   * TTL passou, no mesmo envelope do backend da Etapa 3.
   */
  function buscarSimulacao(simulacaoId) {
    var simulacao = lerJson(CHAVE_SIMULACOES, {})[simulacaoId];
    if (!simulacao) {
      var naoEncontrada = new Error('Simulacao nao encontrada.');
      naoEncontrada.codigo = 'SIMULACAO_NAO_ENCONTRADA';
      throw naoEncontrada;
    }
    if (simulacao.expiraEm < Date.now()) {
      var expirada = new Error('Esta simulacao expirou.');
      expirada.codigo = 'SIMULACAO_EXPIRADA';
      expirada.dividaId = simulacao.dividaId;
      throw expirada;
    }
    return simulacao;
  }

  function listarAcordos() {
    return lerJson(CHAVE_ACORDOS, []).concat(Mock.ACORDOS_INICIAIS);
  }

  /** Vencimento da primeira parcela: 5 dias uteis a contar de hoje. */
  function primeiroVencimento() {
    return Formato.paraIso(Formato.somarDiasUteis(new Date(), 5));
  }

  function calendarioParcelas(valores) {
    var primeira = primeiroVencimento();
    return valores.map(function (valorCentavos, indice) {
      return {
        numero: indice + 1,
        vencimento: indice === 0 ? primeira : Formato.somarMeses(primeira, indice),
        valorCentavos: valorCentavos,
        situacao: 'A_VENCER'
      };
    });
  }

  /**
   * Fecha o acordo. A chave de idempotencia e guardada junto: repetir a
   * mesma chave devolve o acordo que ja existe, nunca cria um segundo.
   */
  function fecharAcordo(simulacao, qtdParcelas, chaveIdempotencia) {
    var criados = lerJson(CHAVE_ACORDOS, []);

    var jaExiste = criados.filter(function (acordo) {
      return acordo.chaveIdempotencia === chaveIdempotencia;
    })[0];
    if (jaExiste) {
      return jaExiste;
    }

    /* Nunca confiar no prazo que veio da tela: ele tem que estar na simulacao. */
    var opcao = simulacao.opcoes.filter(function (item) {
      return item.qtdParcelas === qtdParcelas;
    })[0];
    if (!opcao) {
      var erro = new Error('Este prazo nao esta entre as opcoes da simulacao.');
      erro.codigo = 'PRAZO_INVALIDO';
      throw erro;
    }

    var acordo = {
      acordoId: identificador('ACD').toUpperCase(),
      chaveIdempotencia: chaveIdempotencia,
      dividaId: simulacao.dividaId,
      contrato: simulacao.contrato,
      produto: simulacao.produto,
      qtdParcelas: opcao.qtdParcelas,
      percentualDesconto: opcao.percentualDesconto,
      valorTotalAcordoCentavos: opcao.totalComDescontoCentavos,
      criadoEm: new Date().toISOString(),
      parcelas: calendarioParcelas(opcao.parcelasCentavos)
    };

    criados.unshift(acordo);
    gravarJson(CHAVE_ACORDOS, criados);

    return acordo;
  }

  /* ------------------------------------------------------------------ */
  /* pedacos de tela reaproveitados                                      */
  /* ------------------------------------------------------------------ */

  function linhaResumo(rotulo, valor, modificador) {
    var linha = criar('div', 'resumo__linha' + (modificador ? ' ' + modificador : ''));
    linha.appendChild(criar('dt', 'resumo__rotulo', rotulo));
    linha.appendChild(criar('dd', 'resumo__valor numero', valor));
    return linha;
  }

  function tabelaParcelas(parcelas, legenda) {
    var envolto = criar('div', 'tabela-envolto');
    var tabela = criar('table', 'tabela');

    tabela.appendChild(criar('caption', null, legenda));

    var cabecalho = criar('thead');
    var linhaCabecalho = criar('tr');
    [
      { texto: 'Parcela', numerico: false },
      { texto: 'Vencimento', numerico: false },
      { texto: 'Valor', numerico: true },
      { texto: 'Situacao', numerico: false }
    ].forEach(function (coluna) {
      var celula = criar('th', null, coluna.texto);
      celula.scope = 'col';
      if (coluna.numerico) {
        celula.setAttribute('data-numerico', '');
      }
      linhaCabecalho.appendChild(celula);
    });
    cabecalho.appendChild(linhaCabecalho);
    tabela.appendChild(cabecalho);

    var corpo = criar('tbody');
    parcelas.forEach(function (parcela) {
      var linha = criar('tr');

      var numero = criar('th', null, String(parcela.numero) + 'a');
      numero.scope = 'row';
      linha.appendChild(numero);

      linha.appendChild(criar('td', null, Formato.formatarData(parcela.vencimento)));

      var valor = criar('td', 'numero', Dinheiro.formatarReal(parcela.valorCentavos));
      valor.setAttribute('data-numerico', '');
      linha.appendChild(valor);

      var situacao = criar('td');
      situacao.appendChild(
        criar(
          'span',
          'etiqueta ' + (Mock.CLASSE_SITUACAO[parcela.situacao] || 'etiqueta--neutra'),
          Mock.ROTULO_SITUACAO[parcela.situacao] || parcela.situacao
        )
      );
      linha.appendChild(situacao);

      corpo.appendChild(linha);
    });
    tabela.appendChild(corpo);

    envolto.appendChild(tabela);
    return envolto;
  }

  /* ------------------------------------------------------------------ */
  /* controladores de pagina                                             */
  /* ------------------------------------------------------------------ */

  var paginas = {};

  /* ---- entrada ---- */
  paginas.entrada = function () {
    montarCabecalho(null, null);

    var formulario = elemento('[data-formulario-entrada]');
    var campoCnpj = elemento('#cnpj');
    var campoCodigo = elemento('#codigo');
    var erroCnpj = elemento('#cnpj-erro');
    var erroCodigo = elemento('#codigo-erro');
    var regiaoAviso = elemento('[data-aviso-sessao]');

    if (parametro('motivo') === 'sessao') {
      var aviso = criar('div', 'aviso aviso--destaque');
      aviso.appendChild(
        criar('p', null, 'Sua sessao expirou. Informe o CNPJ e o codigo novamente para continuar.')
      );
      regiaoAviso.appendChild(aviso);
    }

    campoCnpj.addEventListener('input', function () {
      var noFim = campoCnpj.selectionStart === campoCnpj.value.length;
      campoCnpj.value = Formato.formatarCnpj(campoCnpj.value);
      if (noFim) {
        campoCnpj.setSelectionRange(campoCnpj.value.length, campoCnpj.value.length);
      }
    });

    campoCodigo.addEventListener('input', function () {
      campoCodigo.value = Formato.apenasDigitos(campoCodigo.value).slice(0, 6);
    });

    formulario.addEventListener('submit', function (evento) {
      evento.preventDefault();

      var cnpjValido = Formato.cnpjTemTamanhoValido(campoCnpj.value);
      var codigoValido = Formato.codigoTemTamanhoValido(campoCodigo.value);

      erroCnpj.textContent = cnpjValido ? '' : 'Informe os 14 digitos do CNPJ.';
      campoCnpj.setAttribute('aria-invalid', String(!cnpjValido));

      erroCodigo.textContent = codigoValido ? '' : 'O codigo tem 6 digitos.';
      campoCodigo.setAttribute('aria-invalid', String(!codigoValido));

      if (!cnpjValido) {
        campoCnpj.focus();
        return;
      }
      if (!codigoValido) {
        campoCodigo.focus();
        return;
      }

      Sessao.abrir(Formato.apenasDigitos(campoCnpj.value));
      window.location.href = 'dividas.html';
    });
  };

  /* ---- lista de dividas ---- */
  paginas.dividas = function () {
    var sessao = Sessao.exigir();
    if (!sessao) {
      return;
    }
    montarCabecalho('dividas', sessao);

    carregar({
      alvo: elemento('[data-lista-dividas]'),
      esqueleto: function () {
        return esqueletoLista(3);
      },
      buscar: function () {
        return Mock.listarDividas();
      },
      vazio: function () {
        return montarEstadoVazio(
          'Nenhum contrato em aberto',
          'No momento nao encontramos contratos disponiveis para renegociar neste CNPJ.',
          null
        );
      },
      aoRenderizar: function (dividas) {
        var fragmento = document.createDocumentFragment();

        var total = dividas.reduce(function (soma, divida) {
          return soma + divida.valorTotalCentavos;
        }, 0);

        var resumo = criar('div', 'aviso aviso--informativo');
        resumo.appendChild(
          criar(
            'p',
            null,
            dividas.length +
              (dividas.length === 1 ? ' contrato disponivel, ' : ' contratos disponiveis, ') +
              'somando ' +
              Dinheiro.formatarReal(total) +
              '. Escolha um para simular condicoes.'
          )
        );
        fragmento.appendChild(resumo);

        var lista = criar('ul', 'lista-dividas');
        dividas.forEach(function (divida) {
          lista.appendChild(itemDivida(divida));
        });
        fragmento.appendChild(lista);

        return fragmento;
      }
    });
  };

  function itemDivida(divida) {
    var item = criar('li', 'divida');

    var cabecalho = criar('div', 'divida__cabecalho');
    cabecalho.appendChild(criar('h2', 'divida__contrato', 'Contrato ' + divida.contrato));
    cabecalho.appendChild(criar('span', 'divida__produto', divida.produto));
    cabecalho.appendChild(
      criar('span', 'divida__valor numero', Dinheiro.formatarReal(divida.valorTotalCentavos))
    );
    item.appendChild(cabecalho);

    var meta = criar('div', 'divida__meta');
    meta.appendChild(
      criar('span', null, 'Vencimento original ' + Formato.formatarData(divida.vencimentoOriginal))
    );
    meta.appendChild(criar('span', null, divida.diasAtraso + ' dias em aberto'));
    meta.appendChild(criar('span', null, 'Ate ' + Dinheiro.prazoMaximo(divida.diasAtraso) + 'x'));
    item.appendChild(meta);

    var acoes = criar('div', 'linha-acoes');

    var simular = criar('a', 'botao botao--primario', 'Renegociar');
    simular.href = 'simulacao.html?divida=' + encodeURIComponent(divida.id);
    simular.setAttribute('aria-label', 'Renegociar o contrato ' + divida.contrato);
    acoes.appendChild(simular);

    var detalhe = criar('a', 'botao botao--texto', 'Ver composicao do valor');
    detalhe.href = 'divida.html?divida=' + encodeURIComponent(divida.id);
    detalhe.setAttribute('aria-label', 'Ver a composicao do valor do contrato ' + divida.contrato);
    acoes.appendChild(detalhe);

    item.appendChild(acoes);
    return item;
  }

  /* ---- detalhe da divida ---- */
  paginas.divida = function () {
    var sessao = Sessao.exigir();
    if (!sessao) {
      return;
    }
    montarCabecalho('dividas', sessao);

    var dividaId = parametro('divida');

    carregar({
      alvo: elemento('[data-detalhe-divida]'),
      esqueleto: function () {
        return esqueletoCartao(5);
      },
      buscar: function () {
        var divida = Mock.buscarDivida(dividaId);
        if (!divida) {
          var erro = new Error('Contrato nao encontrado.');
          erro.codigo = 'DIVIDA_NAO_ENCONTRADA';
          throw erro;
        }
        return divida;
      },
      estaVazio: function () {
        return false;
      },
      aoRenderizar: function (divida) {
        var fragmento = document.createDocumentFragment();
        var composicao = divida.composicao;

        var card = criar('div', 'card');
        var titulo = criar('div', 'card__titulo');
        titulo.appendChild(criar('h2', null, 'Contrato ' + divida.contrato));
        titulo.appendChild(criar('span', 'etiqueta etiqueta--aberta', 'Em aberto'));
        card.appendChild(titulo);
        card.appendChild(criar('p', 'cabecalho-pagina__apoio', divida.produto));

        var lista = criar('dl', 'resumo');
        lista.appendChild(
          linhaResumo('Valor principal', Dinheiro.formatarReal(composicao.principalCentavos))
        );
        lista.appendChild(linhaResumo('Multa', Dinheiro.formatarReal(composicao.multaCentavos)));
        lista.appendChild(
          linhaResumo('Juros de mora', Dinheiro.formatarReal(composicao.jurosMoraCentavos))
        );
        lista.appendChild(
          linhaResumo('Encargos', Dinheiro.formatarReal(composicao.encargosCentavos))
        );
        lista.appendChild(
          linhaResumo(
            'Total atualizado',
            Dinheiro.formatarReal(divida.valorTotalCentavos),
            'resumo__linha--total'
          )
        );
        card.appendChild(lista);
        fragmento.appendChild(card);

        var nota = criar('div', 'aviso aviso--informativo');
        nota.appendChild(
          criar(
            'p',
            null,
            'Em aberto desde ' +
              Formato.formatarData(divida.vencimentoOriginal) +
              ' (' +
              divida.diasAtraso +
              ' dias). O prazo maximo para este contrato e ' +
              Dinheiro.prazoMaximo(divida.diasAtraso) +
              'x.'
          )
        );
        fragmento.appendChild(nota);

        var acoes = criar('div', 'linha-acoes');
        var simular = criar('a', 'botao botao--primario', 'Simular condicoes');
        simular.href = 'simulacao.html?divida=' + encodeURIComponent(divida.id);
        acoes.appendChild(simular);

        var voltar = criar('a', 'botao botao--texto', 'Voltar aos contratos');
        voltar.href = 'dividas.html';
        acoes.appendChild(voltar);
        fragmento.appendChild(acoes);

        return fragmento;
      }
    });
  };

  /* ---- simulacao ---- */
  paginas.simulacao = function () {
    var sessao = Sessao.exigir();
    if (!sessao) {
      return;
    }
    montarCabecalho('simulacao', sessao);

    var dividaId = parametro('divida');

    carregar({
      alvo: elemento('[data-simulacao]'),
      esqueleto: function () {
        return esqueletoCartao(6);
      },
      buscar: function () {
        var divida = Mock.buscarDivida(dividaId);
        if (!divida) {
          var erro = new Error('Contrato nao encontrado.');
          erro.codigo = 'DIVIDA_NAO_ENCONTRADA';
          throw erro;
        }
        return {
          divida: divida,
          opcoes: Dinheiro.montarOpcoes(divida.valorTotalCentavos, divida.diasAtraso)
        };
      },
      estaVazio: function (dados) {
        return !dados.opcoes || dados.opcoes.length === 0;
      },
      vazio: function () {
        return montarEstadoVazio(
          'Sem opcoes automaticas para este valor',
          'O valor deste contrato nao alcanca a parcela minima de R$ 100,00 nos prazos disponiveis. Fale com a gente para montar uma condicao sob medida.',
          { rotulo: 'Voltar aos contratos', href: 'dividas.html' }
        );
      },
      aoRenderizar: function (dados) {
        return formularioSimulacao(dados.divida, dados.opcoes);
      }
    });
  };

  function formularioSimulacao(divida, opcoes) {
    var fragmento = document.createDocumentFragment();

    var contexto = criar('div', 'card card--compacto');
    var dl = criar('dl', 'resumo');
    dl.appendChild(linhaResumo('Contrato', divida.contrato));
    dl.appendChild(linhaResumo('Produto', divida.produto));
    dl.appendChild(
      linhaResumo(
        'Total atualizado',
        Dinheiro.formatarReal(divida.valorTotalCentavos),
        'resumo__linha--total'
      )
    );
    contexto.appendChild(dl);
    fragmento.appendChild(contexto);

    var formulario = criar('form', 'pilha');
    formulario.noValidate = true;

    var grupo = criar('fieldset', 'opcoes');
    grupo.appendChild(criar('legend', 'opcoes__legenda', 'Escolha em quantas vezes quer pagar'));

    opcoes.forEach(function (opcao, indice) {
      var rotulo = criar('label', 'opcao');

      var radio = criar('input', 'opcao__radio');
      radio.type = 'radio';
      radio.name = 'prazo';
      radio.value = String(opcao.qtdParcelas);
      radio.id = 'prazo-' + opcao.qtdParcelas;
      if (indice === 0) {
        radio.checked = true;
      }
      rotulo.appendChild(radio);

      var corpo = criar('div', 'opcao__corpo');

      corpo.appendChild(
        criar(
          'span',
          'opcao__parcela numero',
          opcao.qtdParcelas === 1
            ? 'Pagamento unico de ' + Dinheiro.formatarReal(opcao.totalComDescontoCentavos)
            : opcao.qtdParcelas + 'x de ' + Dinheiro.formatarReal(opcao.valorParcelaCentavos)
        )
      );

      if (opcao.percentualDesconto > 0) {
        corpo.appendChild(
          criar('span', 'etiqueta etiqueta--boa', opcao.percentualDesconto + '% de desconto')
        );
      }

      var detalhe = 'Total ' + Dinheiro.formatarReal(opcao.totalComDescontoCentavos);
      if (
        opcao.qtdParcelas > 1 &&
        opcao.valorPrimeiraParcelaCentavos !== opcao.valorParcelaCentavos
      ) {
        detalhe += ' / 1a parcela de ' + Dinheiro.formatarReal(opcao.valorPrimeiraParcelaCentavos);
      }
      corpo.appendChild(criar('span', 'opcao__detalhe numero', detalhe));

      rotulo.appendChild(corpo);
      grupo.appendChild(rotulo);
    });

    formulario.appendChild(grupo);

    formulario.appendChild(
      criar(
        'p',
        'campo__dica',
        'A diferenca de centavos do arredondamento entra na primeira parcela, para a soma fechar com o total. Prazo maximo deste contrato: ' +
          Dinheiro.prazoMaximo(divida.diasAtraso) +
          'x. A proposta escolhida vale por 30 minutos.'
      )
    );

    var acoes = criar('div', 'linha-acoes');
    var continuar = criar('button', 'botao botao--primario', 'Ver a proposta');
    continuar.type = 'submit';
    acoes.appendChild(continuar);

    var voltar = criar('a', 'botao botao--texto', 'Escolher outro contrato');
    voltar.href = 'dividas.html';
    acoes.appendChild(voltar);
    formulario.appendChild(acoes);

    formulario.addEventListener('submit', function (evento) {
      evento.preventDefault();

      var escolhido = formulario.querySelector('input[name="prazo"]:checked');
      if (!escolhido) {
        return;
      }

      var simulacao = salvarSimulacao(divida, opcoes);
      window.location.href =
        'proposta.html?simulacao=' +
        encodeURIComponent(simulacao.simulacaoId) +
        '&prazo=' +
        encodeURIComponent(escolhido.value);
    });

    fragmento.appendChild(formulario);
    return fragmento;
  }

  /* ---- proposta ---- */
  paginas.proposta = function () {
    var sessao = Sessao.exigir();
    if (!sessao) {
      return;
    }
    montarCabecalho('proposta', sessao);

    var simulacaoId = parametro('simulacao');
    var prazo = parseInt(parametro('prazo'), 10);

    carregar({
      alvo: elemento('[data-proposta]'),
      esqueleto: function () {
        return esqueletoCartao(6);
      },
      buscar: function () {
        var simulacao;
        try {
          simulacao = buscarSimulacao(simulacaoId);
        } catch (erro) {
          if (erro.codigo === 'SIMULACAO_EXPIRADA') {
            window.location.replace(
              'simulacao-expirada.html?divida=' + encodeURIComponent(erro.dividaId || '')
            );
            return null;
          }
          throw erro;
        }

        var opcao = simulacao.opcoes.filter(function (item) {
          return item.qtdParcelas === prazo;
        })[0];
        if (!opcao) {
          var invalido = new Error('Este prazo nao esta entre as opcoes da simulacao.');
          invalido.codigo = 'PRAZO_INVALIDO';
          throw invalido;
        }

        return { simulacao: simulacao, opcao: opcao };
      },
      estaVazio: function (dados) {
        return !dados;
      },
      vazio: function () {
        return criar('p', 'visualmente-oculto', 'Redirecionando.');
      },
      aoRenderizar: function (dados) {
        return formularioProposta(dados.simulacao, dados.opcao);
      }
    });
  };

  function formularioProposta(simulacao, opcao) {
    var fragmento = document.createDocumentFragment();
    var grade = criar('div', 'grade-duas');
    var principal = criar('div', 'pilha');

    var card = criar('div', 'card');
    var titulo = criar('div', 'card__titulo');
    titulo.appendChild(criar('h2', null, 'Resumo da proposta'));
    titulo.appendChild(criar('span', 'card__rotulo', 'Contrato ' + simulacao.contrato));
    card.appendChild(titulo);

    var dl = criar('dl', 'resumo');
    dl.appendChild(
      linhaResumo('Total atualizado', Dinheiro.formatarReal(simulacao.valorTotalCentavos))
    );
    dl.appendChild(
      linhaResumo(
        'Desconto de ' + opcao.percentualDesconto + '%',
        '- ' + Dinheiro.formatarReal(opcao.descontoCentavos)
      )
    );
    dl.appendChild(
      linhaResumo(
        'Parcelamento',
        opcao.qtdParcelas === 1
          ? 'Pagamento unico'
          : opcao.qtdParcelas + 'x de ' + Dinheiro.formatarReal(opcao.valorParcelaCentavos)
      )
    );
    dl.appendChild(
      linhaResumo(
        'Total a pagar',
        Dinheiro.formatarReal(opcao.totalComDescontoCentavos),
        'resumo__linha--total'
      )
    );
    card.appendChild(dl);
    principal.appendChild(card);

    principal.appendChild(
      tabelaParcelas(
        calendarioParcelas(opcao.parcelasCentavos),
        'Parcelas previstas. A primeira vence em 5 dias uteis e as demais no mesmo dia dos meses seguintes.'
      )
    );

    principal.appendChild(
      criar(
        'p',
        'campo__dica numero',
        'Soma das parcelas: ' +
          Dinheiro.formatarReal(Dinheiro.somar(opcao.parcelasCentavos)) +
          ' - igual ao total a pagar.'
      )
    );

    grade.appendChild(principal);

    var lateral = criar('div', 'card');
    lateral.appendChild(criar('h2', null, 'Aceitar e fechar'));
    lateral.appendChild(
      criar(
        'p',
        'cabecalho-pagina__apoio',
        'Ao aceitar, geramos o acordo e a primeira parcela em seu nome.'
      )
    );

    var formulario = criar('form', 'pilha');
    formulario.noValidate = true;

    var campoAceite = criar('div', 'campo');
    var linhaAceite = criar('div', 'linha-acoes');

    var caixaAceite = criar('input');
    caixaAceite.type = 'checkbox';
    caixaAceite.id = 'aceite';
    caixaAceite.setAttribute('aria-describedby', 'aceite-erro');
    linhaAceite.appendChild(caixaAceite);

    var rotuloAceite = criar(
      'label',
      'campo__rotulo',
      'Li e concordo com as condicoes desta proposta'
    );
    rotuloAceite.setAttribute('for', 'aceite');
    linhaAceite.appendChild(rotuloAceite);
    campoAceite.appendChild(linhaAceite);

    var erroAceite = criar('p', 'campo__erro');
    erroAceite.id = 'aceite-erro';
    erroAceite.setAttribute('aria-live', 'polite');
    campoAceite.appendChild(erroAceite);
    formulario.appendChild(campoAceite);

    var aceitar = criar('button', 'botao botao--primario botao--bloco', 'Aceitar proposta');
    aceitar.type = 'submit';
    formulario.appendChild(aceitar);

    var voltar = criar('a', 'botao botao--texto', 'Trocar o prazo');
    voltar.href = 'simulacao.html?divida=' + encodeURIComponent(simulacao.dividaId);
    formulario.appendChild(voltar);

    formulario.addEventListener('submit', function (evento) {
      evento.preventDefault();

      if (!caixaAceite.checked) {
        erroAceite.textContent = 'Marque o aceite para seguir.';
        caixaAceite.setAttribute('aria-invalid', 'true');
        caixaAceite.focus();
        return;
      }
      erroAceite.textContent = '';
      caixaAceite.setAttribute('aria-invalid', 'false');

      aceitar.disabled = true;
      aceitar.textContent = 'Fechando acordo...';

      /* Chave de idempotencia derivada da simulacao e do prazo: reenviar
         o formulario reaproveita o acordo em vez de criar um segundo. */
      var chave = simulacao.simulacaoId + ':' + opcao.qtdParcelas;

      window.setTimeout(function () {
        try {
          var acordo = fecharAcordo(simulacao, opcao.qtdParcelas, chave);
          window.location.href = 'acordos.html?novo=' + encodeURIComponent(acordo.acordoId);
        } catch (erro) {
          aceitar.disabled = false;
          aceitar.textContent = 'Aceitar proposta';
          erroAceite.textContent = erro.message;
        }
      }, ATRASO_MOCK_MS);
    });

    lateral.appendChild(formulario);
    grade.appendChild(lateral);

    fragmento.appendChild(grade);
    return fragmento;
  }

  /* ---- acompanhamento ---- */
  paginas.acordos = function () {
    var sessao = Sessao.exigir();
    if (!sessao) {
      return;
    }
    montarCabecalho('acordos', sessao);

    var novo = parametro('novo');

    carregar({
      alvo: elemento('[data-acordos]'),
      esqueleto: function () {
        return esqueletoCartao(6);
      },
      buscar: function () {
        return listarAcordos();
      },
      vazio: function () {
        return montarEstadoVazio(
          'Nenhum acordo por aqui ainda',
          'Quando voce fechar uma renegociacao, ela aparece nesta tela com todas as parcelas.',
          { rotulo: 'Ver contratos disponiveis', href: 'dividas.html' }
        );
      },
      aoRenderizar: function (acordos) {
        var fragmento = document.createDocumentFragment();

        if (novo) {
          var confirmacao = criar('div', 'aviso aviso--informativo');
          confirmacao.setAttribute('role', 'status');
          confirmacao.appendChild(
            criar(
              'p',
              null,
              'Acordo ' + novo + ' registrado. A primeira parcela ja esta na lista abaixo.'
            )
          );
          fragmento.appendChild(confirmacao);
        }

        var pilha = criar('div', 'pilha-larga');
        acordos.forEach(function (acordo) {
          pilha.appendChild(cartaoAcordo(acordo, acordo.acordoId === novo));
        });
        fragmento.appendChild(pilha);

        return fragmento;
      }
    });
  };

  function cartaoAcordo(acordo, destacado) {
    var card = criar('section', 'card pilha');
    if (destacado) {
      card.style.borderColor = 'var(--cor-primaria)';
    }

    var titulo = criar('div', 'card__titulo');
    titulo.appendChild(criar('h2', null, 'Acordo ' + acordo.acordoId));
    titulo.appendChild(criar('span', 'card__rotulo', 'Contrato ' + acordo.contrato));
    card.appendChild(titulo);

    var pagas = acordo.parcelas.filter(function (parcela) {
      return parcela.situacao === 'PAGA';
    });

    var dl = criar('dl', 'resumo');
    dl.appendChild(linhaResumo('Produto', acordo.produto));
    dl.appendChild(
      linhaResumo(
        'Condicao',
        acordo.qtdParcelas + 'x com ' + acordo.percentualDesconto + '% de desconto'
      )
    );
    dl.appendChild(linhaResumo('Parcelas pagas', pagas.length + ' de ' + acordo.parcelas.length));
    dl.appendChild(
      linhaResumo(
        'Total do acordo',
        Dinheiro.formatarReal(acordo.valorTotalAcordoCentavos),
        'resumo__linha--total'
      )
    );
    card.appendChild(dl);

    card.appendChild(tabelaParcelas(acordo.parcelas, 'Situacao de cada parcela deste acordo.'));
    return card;
  }

  /* ---- simulacao expirada ---- */
  paginas['simulacao-expirada'] = function () {
    montarCabecalho('simulacao', Sessao.atual());

    var dividaId = parametro('divida');
    var botao = elemento('[data-refazer]');

    botao.href = dividaId
      ? 'simulacao.html?divida=' + encodeURIComponent(dividaId)
      : 'dividas.html';
  };

  /* ---- vitrine de estados ---- */
  paginas.estados = function () {
    montarCabecalho(null, Sessao.atual());

    elemento('[data-exemplo-esqueleto]').appendChild(esqueletoLista(2));

    elemento('[data-exemplo-vazio]').appendChild(
      montarEstadoVazio(
        'Nenhum contrato em aberto',
        'No momento nao encontramos contratos disponiveis para renegociar neste CNPJ.',
        { rotulo: 'Atualizar', href: 'dividas.html' }
      )
    );

    elemento('[data-exemplo-erro]').appendChild(
      montarEstadoErro('Nao foi possivel carregar agora.', function () {
        window.location.reload();
      })
    );
  };

  /* ------------------------------------------------------------------ */
  /* inicializacao                                                       */
  /* ------------------------------------------------------------------ */

  document.addEventListener('DOMContentLoaded', function () {
    var controlador = paginas[document.body.getAttribute('data-pagina')];
    if (controlador) {
      controlador();
    }
  });
})();

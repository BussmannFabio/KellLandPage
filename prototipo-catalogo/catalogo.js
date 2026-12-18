import { CATEGORIAS, fotosDoProduto, pecasPorEmbalagem, produtos } from './catalogo-dados.js';

export const MINIMO_PECAS = 60;
export const MULTIPLO_PECAS = 12;
const MULTIPLO_DUZIAS = 5;
const PECAS_POR_DUZIA = 12;
const LIMITE_PECAS_POR_TAMANHO = 1_000_000;
const CHAVE_PEDIDO = 'kellynha:pedido:v1';
const WHATSAPP = 'https://wa.me/5512991464471';
const numero = new Intl.NumberFormat('pt-BR');
const categorias = Object.entries(CATEGORIAS);
const ordemCategorias = new Map(categorias.map(([id], indice) => [id, indice]));
const porReferencia = new Map(produtos.map(produto => [produto.ref, produto]));
const quantidadeValida = pecas => Number.isSafeInteger(pecas) && pecas >= MINIMO_PECAS
  && pecas <= LIMITE_PECAS_POR_TAMANHO && pecas % MULTIPLO_PECAS === 0;
const chave = (ref, tamanho) => `${ref}/${tamanho}`;
const normalizar = texto => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

function compararProdutos(a, b) {
  return ordemCategorias.get(a.categoria) - ordemCategorias.get(b.categoria)
    || Number(a.ref) - Number(b.ref);
}

function ordenarPedido(itens) {
  return [...itens].sort((a, b) => {
    const produtoA = porReferencia.get(a.ref);
    const produtoB = porReferencia.get(b.ref);
    return compararProdutos(produtoA, produtoB)
      || produtoA.tamanhos.indexOf(a.tamanho) - produtoA.tamanhos.indexOf(b.tamanho);
  });
}

export function formatarQuantidade(pecas) {
  const unidades = `${numero.format(pecas)} ${pecas === 1 ? 'peça' : 'peças'}`;
  if (!pecas || pecas % PECAS_POR_DUZIA) return unidades;
  const duzias = pecas / PECAS_POR_DUZIA;
  return `${numero.format(duzias)} ${duzias === 1 ? 'dúzia' : 'dúzias'} (${unidades})`;
}

export function itensValidos(entrada) {
  const itens = new Map();
  if (!Array.isArray(entrada)) return [];
  for (const linha of entrada) {
    const produto = porReferencia.get(linha?.ref);
    const tamanho = linha?.tamanho === 'Único' && (linha.ref === '1111' || linha.ref === '1913')
      ? 'JV' : linha?.tamanho;
    if (
      !produto?.tamanhos.includes(tamanho)
      || !quantidadeValida(linha.pecas)
      || !fotosDoProduto(produto).length
    ) continue;
    const id = chave(linha.ref, tamanho);
    const pecas = (itens.get(id)?.pecas ?? 0) + linha.pecas;
    if (pecas <= LIMITE_PECAS_POR_TAMANHO) itens.set(id, { ref: linha.ref, tamanho, pecas });
  }
  return [...itens.values()];
}

function formatarEmbalagens(ref, pecas) {
  const conteudo = pecasPorEmbalagem(ref);
  const quantidade = numero.format(pecas / conteudo);
  return conteudo === 1 ? `${quantidade} embalagens individuais` : `${quantidade} embalagens de ${conteudo}`;
}

function resumir(itens) {
  const pecas = itens.reduce((soma, item) => soma + item.pecas, 0);
  const embalagens = itens.reduce((soma, item) => soma + item.pecas / pecasPorEmbalagem(item.ref), 0);
  return `${formatarQuantidade(pecas)} · ${numero.format(embalagens)} embalagens`;
}

export function montarMensagem(entrada, { canal = 'Atacado', destino = '', nome = '', cnpj = '', telefone = '', observacoes = '' } = {}) {
  const itens = itensValidos(entrada);
  if (!Array.isArray(entrada) || !itens.length || itens.length !== entrada.length) return null;
  const endereco = destino.trim().replace(/\s+/g, ' ').slice(0, 250);
  const cliente = nome.trim().replace(/\s+/g, ' ').slice(0, 80);
  const notas = observacoes.trim().slice(0, 350);
  return [
    'Olá! Tenho interesse em fazer um pedido Kellynha.',
    '',
    canal === 'Varejo' ? 'Varejo' : 'Cotação de atacado',
    ...(cliente ? [`Nome: ${cliente}`] : []),
    ...(cnpj.trim() ? [`CNPJ: ${cnpj.trim()}`] : []),
    ...(telefone.trim() ? [`Telefone: ${telefone.trim()}`] : []),
    ...(endereco ? [`Endereço: ${endereco}`] : []),
    '',
    ...ordenarPedido(itens).map(item => {
      const produto = porReferencia.get(item.ref);
      return `• Ref. ${item.ref} — ${produto.nome} — ${CATEGORIAS[produto.categoria]} — Tam. ${item.tamanho} — ${formatarQuantidade(item.pecas)} — ${formatarEmbalagens(item.ref, item.pecas)}`;
    }),
    '',
    `Total: ${resumir(itens)}.`,
    ...(notas ? ['', `Observações: ${notas}`] : []),
  ].join('\n');
}

const criar = (tag, classe = '', texto = '') => {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto) el.textContent = texto;
  return el;
};

function iniciarCatalogo() {
  const catalogo = document.querySelector('[data-catalog]');
  if (!catalogo) return;

  const controles = document.querySelector('[data-catalog-controls]');
  const filtrosContainer = controles.querySelector('[data-category-filters]');
  for (const [id, nome] of categorias) {
    const filtro = criar('button', '', nome);
    filtro.type = 'button';
    filtro.dataset.category = id;
    filtro.setAttribute('aria-pressed', 'false');
    filtrosContainer.append(filtro);
  }
  const filtros = [...filtrosContainer.querySelectorAll('[data-category]')];
  const busca = document.querySelector('#catalog-search');
  const vazio = document.querySelector('[data-catalog-empty]');
  const resultados = document.querySelector('[data-result-count]');
  const modeloDialog = document.querySelector('#model-dialog');
  const modeloForm = document.querySelector('#model-form');
  const modeloMedia = document.querySelector('[data-model-media]');
  const modeloImagem = document.querySelector('[data-model-image]');
  const modeloZoom = document.querySelector('[data-model-zoom]');
  const modeloVistas = document.querySelector('[data-model-views]');
  const modeloConsulta = document.querySelector('[data-model-consult]');
  const consultarModelo = document.querySelector('[data-consult-model]');
  const pedidoDialog = document.querySelector('#order-dialog');
  const pedidoForm = document.querySelector('#order-form');
  const contatoForm = document.querySelector('#contact-form');
  const pedidoLinhas = document.querySelector('[data-order-lines]');
  const pedidoVazio = document.querySelector('[data-order-empty]');
  const pedidoDetalhes = document.querySelector('[data-order-details]');
  const totalTexto = document.querySelector('[data-order-total]');
  const enviar = document.querySelector('[data-send-order]');
  const copiar = document.querySelector('[data-copy-order]');
  const feedback = document.querySelector('[data-order-feedback]');
  const canal = document.querySelector('#channel');
  const destino = document.querySelector('#destination');
  const tamanhos = document.querySelector('[data-sizes]');
  const modeloTotal = document.querySelector('[data-model-total]');
  const adicionar = modeloForm.querySelector('button[type="submit"]');
  const botoesAbrirPedido = [...document.querySelectorAll('[data-open-order]')];
  const botaoHeaderPedido = document.querySelector('.header-order[data-open-order]');
  const contador = document.querySelector('[data-cart-count]');
  const stickyBar = document.querySelector('[data-sticky-bar]');
  const stickyTotal = document.querySelector('[data-sticky-total]');
  const stickyStatus = document.querySelector('[data-sticky-status]');
  const aviso = document.querySelector('[data-toast]');

  let categoria = 'todos';
  let modelo;
  let temporizador;
  let itens = [];
  const semFoto = new Set();
  let pendencias = [];

  try {
    const anteriores = JSON.parse(localStorage.getItem(CHAVE_PEDIDO) ?? '[]');
    itens = itensValidos(anteriores);
    pendencias = Array.isArray(anteriores) ? anteriores.filter(linha => !itensValidos([linha]).length) : [];
  } catch {
    /* armazenamento local indisponível */
  }

  const visiveis = () => produtos.filter(produto => fotosDoProduto(produto).length && !semFoto.has(produto.ref));

  function dizer(mensagem) {
    clearTimeout(temporizador);
    aviso.textContent = mensagem;
    aviso.hidden = false;
    temporizador = setTimeout(() => {
      aviso.hidden = true;
    }, 3500);
  }

  function pecasPorRef(ref) {
    return itens.filter(item => item.ref === ref).reduce((soma, item) => soma + item.pecas, 0);
  }

  function atualizarResumo() {
    const total = itens.reduce((soma, item) => soma + item.pecas, 0);
    const faltam = Math.max(0, MINIMO_PECAS - total);
    const referenciaCount = new Set(itens.map(item => item.ref)).size;

    contador.textContent = String(referenciaCount);
    if (botaoHeaderPedido) {
      botaoHeaderPedido.setAttribute(
        'aria-label',
        `Meu pedido, ${referenciaCount} ${referenciaCount === 1 ? 'modelo' : 'modelos'}`,
      );
    }

    totalTexto.textContent = resumir(itens);
    enviar.disabled = copiar.disabled = faltam > 0 || Boolean(pendencias.length);
    pedidoVazio.hidden = Boolean(total || pendencias.length);
    pedidoDetalhes.hidden = !total;
    feedback.textContent = '';

    if (stickyBar) {
      stickyBar.hidden = total === 0;
      document.body.classList.toggle('has-sticky-bar', total > 0);
      stickyTotal.textContent = formatarQuantidade(total);
      stickyStatus.textContent = `${referenciaCount} ${referenciaCount === 1 ? 'modelo' : 'modelos'} no pedido`;
    }
  }

  function salvarPedido() {
    try {
      localStorage.setItem(CHAVE_PEDIDO, JSON.stringify([...itens, ...pendencias]));
    } catch {
      /* mantém a seleção apenas nesta sessão */
    }
    atualizarResumo();
    renderCatalogo();
  }

  function renderPedido() {
    pedidoLinhas.replaceChildren();
    for (const item of pendencias) {
      const ref = typeof item?.ref === 'string' ? item.ref : '';
      const linha = criar('div', 'order-pending');
      linha.append(criar('p', '', ref ? `Revise a referência ${ref} do pedido anterior.` : 'Há um item do pedido anterior que precisa ser revisado.'));
      if (ref) {
        const consultar = criar('a', 'text-button', 'Consultar referência');
        consultar.href = `${WHATSAPP}?text=${encodeURIComponent(`Olá! Gostaria de consultar a referência ${ref}.`)}`;
        consultar.target = '_blank';
        consultar.rel = 'noopener noreferrer';
        linha.append(consultar);
      }
      const remover = criar('button', 'text-button', 'Retirar do pedido');
      remover.type = 'button';
      remover.onclick = () => {
        pendencias = pendencias.filter(linha => linha !== item);
        salvarPedido();
        renderPedido();
        pedidoDialog.querySelector('.close-button').focus();
      };
      linha.append(remover);
      pedidoLinhas.append(linha);
    }
    for (const item of ordenarPedido(itens)) {
      const produto = porReferencia.get(item.ref);
      const linha = criar('div', 'order-line');
      const descricao = criar('div');
      descricao.append(
        criar('strong', '', produto.nome),
        criar('small', '', CATEGORIAS[produto.categoria]),
        criar('small', '', `Ref. ${item.ref} · Tam. ${item.tamanho}`),
      );
      const detalhe = criar('small', '', formatarEmbalagens(item.ref, item.pecas));
      descricao.append(detalhe);
      const capa = criar('img');
      capa.src = `./assets/${fotosDoProduto(produto)[0][1]}`;
      capa.alt = '';
      capa.width = 48;
      capa.height = 48;
      capa.onerror = () => capa.remove();
      const identificacao = criar('div', 'order-product');
      identificacao.append(capa, descricao);

      const quantidade = criar('input');
      quantidade.type = 'number';
      quantidade.min = String(MULTIPLO_DUZIAS);
      quantidade.max = String(Math.floor(LIMITE_PECAS_POR_TAMANHO / PECAS_POR_DUZIA));
      quantidade.step = '1';
      quantidade.required = true;
      quantidade.setAttribute('form', 'order-form');
      quantidade.value = String(item.pecas / PECAS_POR_DUZIA);
      quantidade.setAttribute('aria-label', `Dúzias da referência ${item.ref}, tamanho ${item.tamanho}`);

      const editar = criar('label', 'order-qty', 'Dúzias');
      editar.append(quantidade);
      quantidade.addEventListener('input', () => quantidade.setCustomValidity(''));
      quantidade.addEventListener('change', () => {
        quantidade.setCustomValidity('');
        const valor = quantidade.valueAsNumber * PECAS_POR_DUZIA;
        if (!Number.isInteger(quantidade.valueAsNumber) || !quantidadeValida(valor)) {
          quantidade.setCustomValidity('Informe pelo menos 5 dúzias inteiras ou retire este tamanho.');
          quantidade.reportValidity();
          return;
        }
        item.pecas = valor;
        detalhe.textContent = formatarEmbalagens(item.ref, valor);
        salvarPedido();
      });

      const remover = criar('button', 'text-button remove-button', 'Remover');
      remover.type = 'button';
      remover.setAttribute('aria-label', `Remover referência ${item.ref}, tamanho ${item.tamanho}`);
      remover.addEventListener('click', () => {
        itens = itens.filter(registro => registro !== item);
        renderPedido();
        salvarPedido();
        (pedidoLinhas.querySelector('button') ?? pedidoDialog.querySelector('.close-button')).focus();
      });

      linha.append(identificacao, editar, remover);
      pedidoLinhas.append(linha);
    }
    atualizarResumo();
  }

  function lerModelo() {
    const novos = [];
    let invalido = false;
    for (const campo of tamanhos.querySelectorAll('input')) {
      const duzias = campo.value === '' ? 0 : campo.valueAsNumber;
      const pecas = duzias * PECAS_POR_DUZIA;
      const valido = !campo.validity.badInput && Number.isInteger(duzias) && (duzias === 0 || quantidadeValida(pecas));
      campo.setAttribute('aria-invalid', String(!valido));
      const nota = campo.closest('.size-box').querySelector('small');
      nota.textContent = !valido ? 'Informe 0 ou pelo menos 5 dúzias inteiras.'
        : pecas ? `${numero.format(pecas)} peças · ${formatarEmbalagens(modelo.ref, pecas)}`
          : itens.some(item => item.ref === modelo.ref && item.tamanho === campo.name) ? 'Este tamanho será retirado ao atualizar.' : '';
      if (!valido) invalido = true;
      else if (pecas) novos.push({ ref: modelo.ref, tamanho: campo.name, pecas });
    }
    return invalido ? null : novos;
  }

  function revisarModelo() {
    const novos = lerModelo();
    const total = novos?.reduce((soma, item) => soma + item.pecas, 0) ?? 0;
    adicionar.disabled = novos === null || (!total && !pecasPorRef(modelo.ref));
    modeloTotal.textContent = novos === null
      ? 'Revise as quantidades indicadas.'
      : total ? resumir(novos) : 'Nenhum tamanho selecionado.';
  }

  function mostrarVistas(produto) {
    const fotos = fotosDoProduto(produto);
    modeloMedia.hidden = fotos.length === 0;
    modeloZoom.hidden = false;
    modeloVistas.replaceChildren();
    const botoes = new Map();
    const selecionarVista = ([rotulo, caminho]) => {
      modeloZoom.setAttribute('aria-pressed', 'false');
      modeloZoom.setAttribute('aria-label', 'Ampliar foto');
      modeloImagem.onerror = () => {
        const botao = botoes.get(caminho);
        if (botao) botao.hidden = true;
        const outra = fotos.find(foto => foto[1] !== caminho && !botoes.get(foto[1])?.hidden);
        if (outra) selecionarVista(outra);
        else modeloMedia.hidden = true;
      };
      modeloImagem.src = `./assets/${caminho}`;
      modeloImagem.alt = `${produto.nome} — Ref. ${produto.ref}, ${rotulo.toLowerCase()}`;
      for (const [arquivo, botao] of botoes) {
        botao.setAttribute('aria-pressed', String(arquivo === caminho));
      }
    };
    for (const [rotulo, caminho] of fotos.length > 1 ? fotos : []) {
      const botao = criar('button', 'model-view', rotulo);
      const miniatura = criar('img');
      miniatura.src = `./assets/${caminho}`;
      miniatura.alt = '';
      miniatura.loading = 'lazy';
      miniatura.onerror = () => { botao.hidden = true; };
      botao.prepend(miniatura);
      botao.type = 'button';
      botao.addEventListener('click', () => selecionarVista([rotulo, caminho]));
      modeloVistas.append(botao);
      botoes.set(caminho, botao);
    }
    if (fotos.length) selecionarVista(fotos[0]);
  }

  function ajustarZoom(ampliada) {
    modeloZoom.setAttribute('aria-pressed', String(ampliada));
    modeloZoom.setAttribute('aria-label', ampliada ? 'Reduzir foto' : 'Ampliar foto');
  }
  modeloZoom.onclick = () => ajustarZoom(modeloZoom.getAttribute('aria-pressed') !== 'true');
  modeloDialog.addEventListener('cancel', event => {
    if (modeloZoom.getAttribute('aria-pressed') !== 'true') return;
    event.preventDefault();
    ajustarZoom(false);
  });

  function abrirModelo(produto) {
    modelo = produto;
    document.querySelector('#model-title').textContent = produto.nome;
    document.querySelector('[data-model-ref]').textContent = `Referência ${produto.ref} · ${CATEGORIAS[produto.categoria]}`;
    document.querySelector('[data-pack-size]').textContent = pecasPorEmbalagem(produto.ref) === 1
      ? '1 peça por embalagem' : '3 peças por embalagem';
    mostrarVistas(produto);
    const temGrade = produto.tamanhos.length > 0;
    modeloForm.hidden = !temGrade;
    modeloConsulta.hidden = consultarModelo.hidden = temGrade;
    if (!temGrade) {
      modeloDialog.showModal();
      return;
    }
    adicionar.textContent = pecasPorRef(produto.ref) ? 'Atualizar pedido' : 'Adicionar ao pedido';
    tamanhos.replaceChildren();

    for (const tamanho of produto.tamanhos) {
      const box = criar('div', 'size-box');
      const idCampo = `size-${produto.ref}-${tamanho}`;
      const rotulo = criar('label', '', `Tam. ${tamanho}`);
      rotulo.setAttribute('for', idCampo);

      const stepper = criar('div', 'qty-stepper');
      const menos = criar('button', 'step-btn', '−');
      menos.type = 'button';
      menos.setAttribute('aria-label', `Diminuir tamanho ${tamanho}`);

      const campo = criar('input');
      campo.id = idCampo;
      campo.name = tamanho;
      campo.type = 'number';
      campo.min = '0';
      campo.step = '1';
      campo.max = String(Math.floor(LIMITE_PECAS_POR_TAMANHO / PECAS_POR_DUZIA));
      campo.value = String((itens.find(item => item.ref === produto.ref && item.tamanho === tamanho)?.pecas ?? 0) / PECAS_POR_DUZIA);
      campo.inputMode = 'numeric';
      const nota = criar('small', 'size-feedback');
      nota.id = `${idCampo}-feedback`;
      campo.setAttribute('aria-describedby', nota.id);

      const mais = criar('button', 'step-btn', '+');
      mais.type = 'button';
      mais.setAttribute('aria-label', `Aumentar tamanho ${tamanho}`);

      menos.addEventListener('click', () => {
        const atual = campo.valueAsNumber || 0;
        campo.value = String(atual <= MULTIPLO_DUZIAS ? 0 : Math.ceil(atual) - 1);
        revisarModelo();
      });

      mais.addEventListener('click', () => {
        const atual = campo.valueAsNumber || 0;
        campo.value = String(Math.min(Number(campo.max), Math.max(MULTIPLO_DUZIAS, Math.floor(atual) + 1)));
        revisarModelo();
      });

      stepper.append(menos, campo, mais);
      box.append(rotulo, stepper, nota);
      tamanhos.append(box);
    }

    revisarModelo();
    modeloDialog.showModal();
  }

  function renderCatalogo() {
    const termo = normalizar(busca.value).replace(/^ref\.?\s*(?=\d)/, '');
    const catalogoVisivel = visiveis();
    for (const filtro of filtros) {
      filtro.hidden = filtro.dataset.category !== 'todos' && !catalogoVisivel.some(p => p.categoria === filtro.dataset.category);
    }
    if (filtros.some(filtro => filtro.dataset.category === categoria && filtro.hidden)) categoria = 'todos';
    for (const filtro of filtros) filtro.setAttribute('aria-pressed', String(filtro.dataset.category === categoria));
    const lista = catalogoVisivel.filter(p => (categoria === 'todos' || p.categoria === categoria)
      && normalizar(`${p.ref} ${p.nome} ${CATEGORIAS[p.categoria]}`).includes(termo));
    lista.sort((a, b) => Number(b.ref === termo) - Number(a.ref === termo) || compararProdutos(a, b));

    catalogo.replaceChildren();
    for (const produto of lista) {
      const noPedido = pecasPorRef(produto.ref);
      const card = criar('article', noPedido ? 'product-card in-cart' : 'product-card');

      const fotos = fotosDoProduto(produto);
      let vista = 0;
      const media = criar('button', 'product-photo');
      media.type = 'button';
      media.tabIndex = -1;
      media.setAttribute('aria-label', `Ver fotos de ${produto.nome}, referência ${produto.ref}`);
      media.onclick = () => abrirModelo(produto);
      const img = criar('img');
      img.alt = `${produto.nome} — Ref. ${produto.ref}`;
      img.loading = 'lazy';
      img.width = 800;
      img.height = 640;
      img.decoding = 'async';
      img.onerror = () => {
        if (!card.isConnected) return;
        vista++;
        if (fotos[vista]) {
          img.src = `./assets/${fotos[vista][1]}`;
          return;
        }
        semFoto.add(produto.ref);
        pendencias.push(...itens.filter(item => item.ref === produto.ref));
        itens = itens.filter(item => item.ref !== produto.ref);
        salvarPedido();
        if (pedidoDialog.open) renderPedido();
      };
      img.src = `./assets/${fotos[vista][1]}`;
      media.append(img);

      const verso = fotos.find(([rotulo]) => rotulo === 'Costas');
      if (verso) {
        const imagemVerso = criar('img', 'product-back');
        imagemVerso.alt = '';
        imagemVerso.loading = 'lazy';
        imagemVerso.decoding = 'async';
        imagemVerso.width = img.width;
        imagemVerso.height = img.height;
        imagemVerso.addEventListener('load', () => media.classList.add('has-back-photo'), { once: true });
        imagemVerso.addEventListener('error', () => imagemVerso.remove(), { once: true });
        imagemVerso.src = `./assets/${verso[1]}`;
        media.append(imagemVerso);
      }

      if (noPedido) {
        media.append(criar('span', 'product-badge', `${noPedido} pçs no pedido`));
      }

      const conteudo = criar('div', 'product-content');
      const meta = criar('div', 'product-meta');
      meta.append(
        criar('span', 'product-ref', `Ref. ${produto.ref}`),
        criar('span', 'product-category', CATEGORIAS[produto.categoria]),
      );

      const titulo = criar('h3');
      const nomeProduto = criar('button', 'product-name', produto.nome);
      nomeProduto.type = 'button';
      nomeProduto.onclick = () => abrirModelo(produto);
      titulo.append(nomeProduto);
      const grade = criar('div', 'product-sizes');
      if (produto.tamanhos.length) grade.setAttribute('aria-label', `Tamanhos disponíveis: ${produto.tamanhos.join(', ')}`);
      else grade.append(criar('span', 'size-note', 'Tamanhos sob consulta'));
      for (const tam of produto.tamanhos) {
        grade.append(criar('span', 'size-pill', tam));
      }

      const acao = noPedido ? 'Editar tamanhos' : produto.tamanhos.length ? 'Escolher tamanhos' : 'Consultar referência';
      const botao = criar('button', 'button button-outline full-width', acao);
      botao.type = 'button';
      botao.dataset.modelButton = produto.ref;
      botao.setAttribute('aria-label', `${acao} — ${produto.nome}, referência ${produto.ref}`);
      botao.addEventListener('click', () => abrirModelo(produto));

      const embalagem = criar('small', 'pack-label', pecasPorEmbalagem(produto.ref) === 1
        ? '1 peça por embalagem' : '3 peças por embalagem');
      conteudo.append(meta, titulo, grade, embalagem, botao);
      card.append(media, conteudo);
      catalogo.append(card);
    }

    resultados.textContent = `${lista.length} ${lista.length === 1 ? 'modelo encontrado' : 'modelos encontrados'}.`;
    vazio.hidden = Boolean(lista.length);
  }

  function selecionarCategoria(nova) {
    categoria = nova;
    for (const filtro of filtros) filtro.setAttribute('aria-pressed', String(filtro.dataset.category === categoria));
    renderCatalogo();
  }

  for (const filtro of filtros) {
    filtro.addEventListener('click', () => selecionarCategoria(filtro.dataset.category));
  }

  for (const link of document.querySelectorAll('[data-channel-link]')) {
    link.addEventListener('click', () => {
      canal.value = link.dataset.channelLink;
    });
  }

  busca.addEventListener('input', renderCatalogo);
  document.querySelector('[data-search-link]').addEventListener('click', () => busca.focus({ preventScroll: true }));
  document.querySelector('[data-clear-catalog]').onclick = () => {
    busca.value = '';
    selecionarCategoria('todos');
    busca.focus();
  };
  modeloForm.addEventListener('input', revisarModelo);

  modeloForm.addEventListener('submit', event => {
    event.preventDefault();
    const novos = lerModelo();
    if (!novos || semFoto.has(modelo.ref)) return;
    itens = [...itens.filter(item => item.ref !== modelo.ref), ...novos];
    salvarPedido();
    modeloDialog.close();
    catalogo.querySelector(`[data-model-button="${modelo.ref}"]`)?.focus({ preventScroll: true });
    dizer('Pedido atualizado.');
  });

  for (const btn of botoesAbrirPedido) {
    btn.addEventListener('click', () => {
      renderPedido();
      pedidoDialog.showModal();
    });
  }

  const abrirWhatsApp = mensagem => {
    window.open(`${WHATSAPP}?text=${encodeURIComponent(mensagem)}`, '_blank', 'noopener,noreferrer');
  };
  const mensagemDoPedido = () => montarMensagem(itens, {
    canal: canal.value,
    destino: destino.value,
    nome: pedidoForm.elements.nome.value,
    cnpj: pedidoForm.elements.cnpj.value,
    telefone: pedidoForm.elements.telefone.value,
    observacoes: pedidoForm.elements.observacoes.value,
  });

  function validarFormulario(form) {
    for (const campo of form.querySelectorAll('[required]')) {
      campo.setCustomValidity(campo.value.trim() || !campo.value ? '' : 'Preencha este campo com texto.');
    }
    return form.reportValidity();
  }

  for (const form of [pedidoForm, contatoForm]) {
    form.addEventListener('input', event => event.target.setCustomValidity?.(''));
  }

  pedidoForm.addEventListener('submit', event => {
    event.preventDefault();
    if (pendencias.length || !validarFormulario(pedidoForm)) return;
    const mensagem = mensagemDoPedido();
    if (mensagem) abrirWhatsApp(mensagem);
  });

  consultarModelo.addEventListener('click', event => {
    event.preventDefault();
    const campo = contatoForm.elements.mensagem;
    const consulta = `Gostaria de consultar a referência ${modelo.ref} — ${modelo.nome}.`;
    if (!campo.value.includes(consulta)) {
      const mensagem = [consulta, campo.value].filter(Boolean).join('\n\n');
      campo.maxLength = Math.max(campo.maxLength, mensagem.length);
      campo.value = mensagem;
    }
    modeloDialog.close();
    contatoForm.elements.nome.focus({ preventScroll: true });
    document.querySelector('#contato').scrollIntoView();
  });

  contatoForm.addEventListener('submit', event => {
    event.preventDefault();
    if (!validarFormulario(contatoForm)) return;
    const { nome, mensagem } = contatoForm.elements;
    abrirWhatsApp(`Olá! Meu nome é ${nome.value.trim()}.\n\n${mensagem.value.trim()}`);
  });

  copiar.addEventListener('click', async () => {
    if (pendencias.length || !validarFormulario(pedidoForm)) return;
    const mensagem = mensagemDoPedido();
    if (!mensagem) return;
    try {
      await navigator.clipboard.writeText(mensagem);
      feedback.textContent = 'Mensagem copiada para a área de transferência.';
    } catch {
      feedback.textContent = 'Não foi possível copiar. Use o botão do WhatsApp.';
    }
  });

  renderCatalogo();
  atualizarResumo();
  controles.hidden = false;
  contatoForm.hidden = false;
  if (botaoHeaderPedido) botaoHeaderPedido.hidden = false;
}

if (typeof document !== 'undefined') iniciarCatalogo();

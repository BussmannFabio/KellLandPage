const header = document.querySelector('[data-header]');
const menu = document.querySelector('[data-menu-button]');
const navegacao = document.querySelector('[data-nav]');
const rotulo = document.querySelector('[data-menu-label]');

function abrirMenu(aberto) {
  if (!navegacao || !menu || !rotulo) return;
  navegacao.classList.toggle('is-open', aberto);
  menu.setAttribute('aria-expanded', String(aberto));
  rotulo.textContent = aberto ? 'Fechar menu' : 'Abrir menu';
}

if (menu && navegacao) {
  menu.addEventListener('click', () => abrirMenu(menu.getAttribute('aria-expanded') !== 'true'));
  navegacao.addEventListener('click', event => {
    if (event.target.closest('a')) abrirMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      abrirMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!navegacao.contains(event.target) && !menu.contains(event.target)) abrirMenu(false);
  });
}

if (header) {
  const atualizarCabecalho = () => header.classList.toggle('is-scrolled', window.scrollY > 12);
  window.addEventListener('scroll', atualizarCabecalho, { passive: true });
  atualizarCabecalho();
}

const ano = document.querySelector('[data-year]');
if (ano) ano.textContent = String(new Date().getFullYear());

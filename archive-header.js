(() => {
  const button = document.querySelector('.archive-page-header .nav-toggle');
  if (!button) return;
  button.addEventListener('click', () => {
    button.setAttribute('aria-expanded', String(document.body.classList.toggle('nav-open')));
  });
})();

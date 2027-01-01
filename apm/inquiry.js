/* Tag APM referrals in the existing MJA inquiry form; no separate submission system. */
(() => {
  if (new URLSearchParams(location.search).get('inquiry') !== 'apm') return;
  const form = document.querySelector('.contact-form-shell');
  const subject = form?.querySelector('[name="_subject"]');
  if (subject) subject.value = 'New APM Research Inquiry';
})();

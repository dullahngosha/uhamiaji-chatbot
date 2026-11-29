/* Nembo ya Mjue Jirani Yako: utangulizi mfupi na mwendo wa 3D unaofuata kipanya. */
(function () {
  const saver = (window.kuDesk && window.kuDesk.isSaver) || /[?&]dream=1/.test(location.search);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const intro = document.getElementById('intro');
  if (intro) {
    if (saver || still || sessionStorage.getItem('ku-intro')) intro.remove();
    else { sessionStorage.setItem('ku-intro', '1'); setTimeout(() => intro.remove(), 2300); intro.addEventListener('click', () => intro.remove()); }
  }
  if (still || !matchMedia('(hover: hover)').matches) return;
  // Kwenye kompyuta: nembo inainama kidogo kuelekea kipanya
  document.querySelectorAll('.stage3d').forEach(st => {
    const box = st.closest('.hero, .sv-top') || st;
    box.addEventListener('pointermove', e => {
      const r = st.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) / Math.max(r.width, 200);
      const y = (e.clientY - (r.top + r.height / 2)) / Math.max(r.height, 120);
      st.style.setProperty('--ry', (Math.max(-1, Math.min(1, x)) * 14).toFixed(2) + 'deg');
      st.style.setProperty('--rx', (Math.max(-1, Math.min(1, -y)) * 10).toFixed(2) + 'deg');
      st.classList.add('live');
    });
    box.addEventListener('pointerleave', () => st.classList.remove('live'));
  });
})();

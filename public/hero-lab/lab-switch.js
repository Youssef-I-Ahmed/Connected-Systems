// Lab-only switcher between variations (not part of the design). data-set="services" lists the Services set.
(function () {
  const nav = document.querySelector('.lab-switch');
  if (!nav) return;
  const pages = nav.dataset.set === 'services' ? [
    ['s1-morph.html', 'S1 · Morph'], ['s2-network.html', 'S2 · Network'], ['s3-index.html', 'S3 · Index'], ['index.html', 'All'],
  ] : [
    ['a-monument.html', 'A'], ['b-loop.html', 'B'], ['b2-loop-city.html', 'B2'], ['c-signal.html', 'C'],
    ['d-dots.html', 'D · Dots'], ['e-blueprint.html', 'E · Blueprint'], ['f-assemble.html', 'F · Assemble'], ['g-journey.html', 'G · Journey'], ['index.html', 'All'],
  ];
  const here = location.pathname.split('/').pop() || 'index.html';
  nav.innerHTML = pages.map(([href, name]) =>
    `<a href="${href}"${href === here ? ' aria-current="page"' : ''}>${href === here || name.length < 3 ? name : name.split(' · ')[0]}</a>`).join('');
})();

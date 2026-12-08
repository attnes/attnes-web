(() => {
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;

  /* ---------- Tema (claro / oscuro) ---------- */
  const themeButton = $('themeToggle');
  const syncThemeButton = () => {
    const dark = root.classList.contains('dark');
    themeButton.textContent = dark ? '☀' : '☾';
    themeButton.setAttribute('aria-pressed', String(dark));
  };
  syncThemeButton();
  themeButton.addEventListener('click', () => {
    root.classList.toggle('dark');
    syncThemeButton();
    try { localStorage.setItem('attnees-theme', root.classList.contains('dark') ? 'dark' : 'light'); } catch (_) {}
  });

  /* ---------- Menú móvil ---------- */
  const menuButton = $('menuToggle');
  const mobileMenu = $('mobileMenu');
  const closeMenu = () => {
    mobileMenu.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
  };
  menuButton.addEventListener('click', () => {
    const isOpen = mobileMenu.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', String(isOpen));
  });
  mobileMenu.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));

  /* ---------- Barra superior: línea al hacer scroll ---------- */
  const topbar = $('topbar');
  const onScroll = () => topbar.classList.toggle('scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Sección activa en el menú ---------- */
  const navLinks = document.querySelectorAll('.desktop-nav a, .bottom-nav a');
  const sections = [...document.querySelectorAll('main section[id]')];
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id));
      });
    }, { rootMargin: '-35% 0px -55% 0px' });
    sections.forEach((s) => observer.observe(s));
  }

  /* ---------- Preguntas aleatorias ---------- */
  const questions = (window.PREGUNTAS && window.PREGUNTAS.length) ? window.PREGUNTAS : ['¿Qué idea has cambiado de opinión después de aprender algo nuevo?', '¿Qué pequeño hábito podría mejorar tu día a día?'];
  const questionText = $('questionText');
  questionText.setAttribute('aria-live', 'polite');
  $('nextQuestion').addEventListener('click', () => {
    const current = questionText.textContent;
    let next = current;
    while (next === current) next = questions[Math.floor(Math.random() * questions.length)];
    questionText.textContent = next;
  });

  /* ---------- Reflexiones (se generan desde reflexiones.js) ---------- */
  const normalize = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
  const grid = $('articleGrid');
  const reader = $('reader');
  const noResults = $('noResults');
  let lastFocused = null;
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const paragraphs = (t) => String(t || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

  (window.REFLEXIONES || []).forEach((r) => {
    const parts = paragraphs(r.texto);
    const card = el('article', 'article-card');
    card.dataset.search = normalize(`${r.etiqueta || ''} ${r.titulo || ''}`);
    const resumen = r.resumen || (parts[0] || '').slice(0, 170) + ((parts[0] || '').length > 170 ? '…' : '');
    card.append(el('span', 'tag', r.etiqueta || 'REFLEXIÓN'), el('h3', '', r.titulo), el('p', '', resumen));
    const btn = el('button', 'text-link read-more', 'Leer reflexión →');
    btn.type = 'button';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.addEventListener('click', () => openReader(r, parts));
    card.append(btn);
    grid.append(card);
  });

  /* ---------- Buscador (ignora acentos y mayúsculas) ---------- */
  const cards = [...grid.querySelectorAll('.article-card')];
  $('searchInput').addEventListener('input', (event) => {
    const query = normalize(event.target.value.trim());
    let visible = 0;
    cards.forEach((card) => {
      const match = normalize(`${card.dataset.search} ${card.textContent}`).includes(query);
      card.hidden = !match;
      if (match) visible++;
    });
    noResults.hidden = visible > 0;
  });

  /* ---------- Lector de reflexiones (ventana emergente accesible) ---------- */
  function openReader(r, parts) {
    lastFocused = document.activeElement;
    $('readerTitle').textContent = r.titulo;
    const body = $('readerBody');
    body.replaceChildren(...parts.map((p) => el('p', '', p)));
    if (/^https:\/\/(www\.)?tiktok\.com\//.test(r.tiktok || '')) {
      const a = el('a', 'text-link', 'Ver en TikTok ↗');
      a.href = r.tiktok; a.target = '_blank'; a.rel = 'noopener noreferrer';
      body.append(a);
    }
    reader.classList.add('open');
    reader.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    $('closeReader').focus();
  }
  const closeReader = () => {
    if (!reader.classList.contains('open')) return;
    reader.classList.remove('open');
    reader.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
    if (lastFocused) lastFocused.focus();
  };
  $('closeReader').addEventListener('click', closeReader);
  reader.addEventListener('click', (event) => { if (event.target === reader) closeReader(); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { closeReader(); closeMenu(); }
    if (event.key === 'Tab' && reader.classList.contains('open')) {
      event.preventDefault();
      $('closeReader').focus();
    }
  });

  /* ---------- Aprende (se genera desde contenido/aprende.js) ---------- */
  const lecciones = window.APRENDE || [];
  const temas = [...new Set(lecciones.map((l) => l.tema).filter(Boolean))];
  const listaTemas = $('listaTemas');
  temas.forEach((t) => listaTemas.append(el('li', '', t)));

  const aprendeGrid = $('aprendeGrid');
  const pills = $('topicPills');
  let temaActivo = null;
  const lessonCards = lecciones.map((l) => {
    const card = el('article', 'article-card');
    card.append(el('span', 'tag', (l.tema || '').toUpperCase()), el('h3', '', l.titulo), el('p', '', l.explicacion));
    if (l.ejemplo) card.append(el('p', 'small-note', 'Ejemplo: ' + l.ejemplo));
    if (l.pregunta) card.append(el('p', 'small-note', 'Pregúntate: ' + l.pregunta));
    aprendeGrid.append(card);
    return { tema: l.tema, card };
  });
  const pillButtons = temas.map((t) => {
    const b = el('button', 'topic-pill', t);
    b.type = 'button';
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      temaActivo = temaActivo === t ? null : t;
      pillButtons.forEach((x) => x.setAttribute('aria-pressed', String(x.textContent === temaActivo)));
      lessonCards.forEach((x) => { x.card.hidden = temaActivo !== null && x.tema !== temaActivo; });
    });
    pills.append(b);
    return b;
  });

  /* ---------- Biblioteca (se genera desde contenido/biblioteca.js) ---------- */
  const bibGrid = $('bibliotecaGrid');
  (window.BIBLIOTECA || []).forEach((r) => {
    const card = el('article', 'article-card');
    card.append(el('span', 'tag', r.etiqueta || 'RECURSO'), el('h3', '', r.titulo), el('p', '', r.descripcion));
    if (/^https?:\/\//.test(r.enlace || '')) {
      const a = el('a', 'text-link', 'Abrir enlace ↗');
      a.href = r.enlace; a.target = '_blank'; a.rel = 'noopener noreferrer';
      card.append(a);
    }
    if (r.proximamente) card.append(el('span', 'soon-pill', 'PRÓXIMAMENTE'));
    bibGrid.append(card);
  });

  /* ---------- Formulario de sugerencias (aún sin envío real) ---------- */
  $('suggestionForm').addEventListener('submit', (event) => {
    event.preventDefault();
    $('formNote').textContent = 'Gracias por tu idea. El envío automático todavía está en preparación; mientras tanto, puedes escribirme por TikTok @attnees.';
    $('suggestionText').value = '';
  });
})();

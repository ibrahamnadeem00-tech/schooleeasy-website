
(() => {
  const data = window.PORSCHE_DATA || { models: [], gallery: [] };
  const qs = (selector, scope = document) => scope.querySelector(selector);
  const qsa = (selector, scope = document) => [...scope.querySelectorAll(selector)];

  const body = document.body;
  const header = qs('[data-header]');
  const navToggle = qs('[data-nav-toggle]');
  const nav = qs('[data-nav]');
  const toTop = qs('[data-to-top]');

  function setHeaderState() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 18);
    if (toTop) toTop.classList.toggle('is-visible', window.scrollY > 600);
  }

  setHeaderState();
  window.addEventListener('scroll', setHeaderState, { passive: true });

  if (navToggle && nav) {
    navToggle.addEventListener('click', () => {
      const open = !body.classList.contains('nav-open');
      body.classList.toggle('nav-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Navigation schließen' : 'Navigation öffnen');
    });

    qsa('a', nav).forEach((link) => {
      link.addEventListener('click', () => {
        body.classList.remove('nav-open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  if (toTop) {
    toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  function initReveal() {
    const items = qsa('.reveal');
    if (!items.length) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      items.forEach((item) => item.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -40px 0px' });

    items.forEach((item, index) => {
      item.style.transitionDelay = `${Math.min(index * 35, 180)}ms`;
      observer.observe(item);
    });
  }

  function initTimeline() {
    const timeline = qs('[data-timeline]');
    if (!timeline) return;
    const buttons = qsa('.timeline__point', timeline);
    const panels = qsa('.timeline-panel');

    buttons.forEach((button) => {
      button.addEventListener('click', () => {
        const target = button.dataset.target;
        buttons.forEach((btn) => {
          const active = btn === button;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
        panels.forEach((panel) => panel.classList.toggle('is-active', panel.id === target));
      });
    });
  }

  function initTabs() {
    const wrapper = qs('[data-tabs]');
    if (!wrapper) return;

    const tabs = qsa('[role="tab"]', wrapper);
    const panels = qsa('[role="tabpanel"]', wrapper);

    function activate(tab) {
      tabs.forEach((item) => {
        const active = item === tab;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-selected', String(active));
        item.tabIndex = active ? 0 : -1;
      });
      panels.forEach((panel) => {
        panel.classList.toggle('is-active', panel.id === tab.dataset.tab);
      });
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        let nextIndex = index;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        if (event.key === 'Home') nextIndex = 0;
        if (event.key === 'End') nextIndex = tabs.length - 1;
        tabs[nextIndex].focus();
        activate(tabs[nextIndex]);
      });
    });
  }

  function initModels() {
    const grid = qs('#modelGrid');
    if (!grid) return;

    const search = qs('#modelSearch');
    const chips = qsa('[data-filter]');
    const count = qs('#modelCount');
    const modal = qs('#modelModal');
    const modalBody = qs('#modalBody');
    const close = qs('[data-close-modal]');
    let activeFilter = 'alle';
    let lastFocus = null;

    const matchModel = (model) => {
      const query = (search?.value || '').trim().toLowerCase();
      const searchable = `${model.name} ${model.year} ${model.tag} ${model.engine} ${model.text}`.toLowerCase();
      const matchesFilter = activeFilter === 'alle' || model.era === activeFilter;
      const matchesQuery = !query || searchable.includes(query);
      return matchesFilter && matchesQuery;
    };

    const render = () => {
      const models = data.models.filter(matchModel);
      grid.innerHTML = models.map((model) => `
        <article class="model-card reveal is-visible">
          <img src="${model.thumb || model.image}" alt="${model.name}">
          <div class="model-card__body">
            <div class="model-card__meta">
              <span class="pill">${model.year}</span>
              <span class="pill">${model.tag}</span>
            </div>
            <h3>${model.name}</h3>
            <p>${model.text}</p>
            <button class="card-open" type="button" data-model="${model.id}">Details ansehen</button>
          </div>
        </article>
      `).join('');

      if (count) {
        count.textContent = models.length === 1 ? '1 Modell gefunden' : `${models.length} Modelle gefunden`;
      }

      qsa('[data-model]', grid).forEach((button) => {
        button.addEventListener('click', () => openModel(button.dataset.model, button));
      });
    };

    const openModel = (id, source) => {
      const model = data.models.find((item) => item.id === id);
      if (!model || !modal || !modalBody) return;
      lastFocus = source || document.activeElement;

      modalBody.innerHTML = `
        <article class="modal-model">
          <img src="${model.image}" alt="${model.name}">
          <div class="modal-model__content">
            <p class="eyebrow">${model.tag}</p>
            <h2 id="modalTitle">${model.name}</h2>
            <p>${model.text}</p>
            <div class="modal-model__facts">
              <div><strong>Baujahre</strong><span>${model.year}</span></div>
              <div><strong>Motor</strong><span>${model.engine}</span></div>
              <div><strong>Leistung</strong><span>${model.power}</span></div>
              <div><strong>Bereich</strong><span>${model.era}</span></div>
            </div>
            <ul>${model.details.map((detail) => `<li>${detail}</li>`).join('')}</ul>
          </div>
        </article>
      `;

      if (typeof modal.showModal === 'function') {
        modal.showModal();
      } else {
        modal.setAttribute('open', '');
      }
    };

    const closeModal = () => {
      if (!modal) return;
      if (typeof modal.close === 'function') modal.close();
      else modal.removeAttribute('open');
      if (lastFocus) lastFocus.focus();
    };

    search?.addEventListener('input', render);
    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        activeFilter = chip.dataset.filter || 'alle';
        chips.forEach((item) => item.classList.toggle('is-active', item === chip));
        render();
      });
    });

    close?.addEventListener('click', closeModal);
    modal?.addEventListener('click', (event) => {
      if (event.target === modal) closeModal();
    });

    render();
  }

  function initGallery() {
    const grid = qs('#galleryGrid');
    if (!grid) return;
    const lightbox = qs('#lightbox');
    const image = qs('#lightboxImage');
    const title = qs('#lightboxTitle');
    const caption = qs('#lightboxCaption');
    const close = qs('[data-close-lightbox]');
    let lastFocus = null;

    grid.innerHTML = data.gallery.map((item, index) => `
      <article class="gallery-card reveal is-visible">
        <img src="${item.src}" alt="${item.title}">
        <div class="gallery-card__body">
          <div class="gallery-card__meta"><span class="pill">${item.type || 'Galerie'}</span></div>
          <h3>${item.title}</h3>
          <p>${item.caption}</p>
          <button class="card-open" type="button" data-gallery-index="${index}">Bild öffnen</button>
        </div>
      </article>
    `).join('');

    const open = (index, source) => {
      const item = data.gallery[index];
      if (!item || !lightbox || !image || !title || !caption) return;
      lastFocus = source || document.activeElement;
      image.src = item.src;
      image.alt = item.title;
      title.textContent = item.title;
      caption.textContent = item.caption;
      if (typeof lightbox.showModal === 'function') lightbox.showModal();
      else lightbox.setAttribute('open', '');
    };

    const closeBox = () => {
      if (!lightbox) return;
      if (typeof lightbox.close === 'function') lightbox.close();
      else lightbox.removeAttribute('open');
      if (lastFocus) lastFocus.focus();
    };

    qsa('[data-gallery-index]', grid).forEach((button) => {
      button.addEventListener('click', () => open(Number(button.dataset.galleryIndex), button));
    });

    close?.addEventListener('click', closeBox);
    lightbox?.addEventListener('click', (event) => {
      if (event.target === lightbox) closeBox();
    });
  }


  function initHeroVideo() {
    const video = qs('[data-hero-video]');
    const toggle = qs('[data-video-toggle]');
    if (!video || !toggle) return;

    const updateLabel = () => {
      const paused = video.paused;
      toggle.textContent = paused ? 'Abspielen' : 'Pause';
      toggle.setAttribute('aria-label', paused ? 'Video abspielen' : 'Video pausieren');
    };

    toggle.addEventListener('click', async () => {
      try {
        if (video.paused) await video.play();
        else video.pause();
      } catch (error) {
        // Bei lokalen Browser-Einschränkungen bleibt das Video einfach im aktuellen Zustand.
      }
      updateLabel();
    });

    video.addEventListener('play', updateLabel);
    video.addEventListener('pause', updateLabel);
    updateLabel();
  }

  function initContactForm() {
    const form = qs('.contact-form');
    if (!form) return;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const note = qs('.form-note', form);
      if (note) note.textContent = 'Nachricht vorbereitet. In diesem lokalen Projekt wird nichts versendet.';
    });
  }

  function handleEscape(event) {
    if (event.key !== 'Escape') return;
    body.classList.remove('nav-open');
    navToggle?.setAttribute('aria-expanded', 'false');
  }

  document.addEventListener('keydown', handleEscape);

  initReveal();
  initTimeline();
  initTabs();
  initModels();
  initGallery();
  initHeroVideo();
  initContactForm();
})();

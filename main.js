{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  // Fullscreen menu
  const overlay = document.querySelector('.overlay');
  const openBtn = document.querySelector('.menu-btn');
  const closeBtn = overlay?.querySelector('.close');
  const setMenu = open => {
    overlay.classList.toggle('open', open);
    openBtn.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
    (open ? closeBtn : openBtn).focus();
  };
  if (overlay && openBtn) {
    openBtn.addEventListener('click', () => setMenu(true));
    closeBtn.addEventListener('click', () => setMenu(false));
    overlay.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape' && overlay.classList.contains('open')) setMenu(false); });
  }

  // HUD clock (Chapel Hill time)
  const clock = document.querySelector('[data-clock]');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZoneName: 'short' });
    const tick = () => { clock.textContent = fmt.format(new Date()); };
    tick(); setInterval(tick, 1000);
  }

  // Photo slots: labelled placeholder when an image file is missing
  const markEmpty = img => img.closest('.frame')?.classList.add('empty');
  document.querySelectorAll('.frame img').forEach(img => {
    if (img.complete && img.naturalWidth === 0) markEmpty(img);
    img.addEventListener('error', () => markEmpty(img));
  });

  // Document links: dim any PDF that hasn't been uploaded yet
  document.querySelectorAll('a[data-file]').forEach(a => {
    fetch(a.getAttribute('href'), { method: 'HEAD' })
      .then(r => {
        if (r.status !== 404) return;
        a.classList.add('missing');
        a.setAttribute('aria-disabled', 'true');
        a.textContent = a.textContent.replace('↗', '').trim() + ' · coming soon';
      })
      .catch(() => {});
  });

  // Word-by-word reveal
  const wr = document.querySelector('[data-wr]');
  let words = [];
  if (wr) {
    const parts = wr.textContent.trim().split(/\s+/);
    wr.innerHTML = '';
    parts.forEach((t, i) => {
      const s = document.createElement('span'); s.className = 'w'; s.textContent = t;
      wr.appendChild(s); if (i < parts.length - 1) wr.appendChild(document.createTextNode(' '));
    });
    words = [...wr.querySelectorAll('.w')];
  }

  const darkRev = document.querySelector('.dark-reveal');
  // Scroll-linked "open" reveal
  const opens = [...document.querySelectorAll('[data-open]')];

  // Cycling role word in the hero
  const roleEl = document.querySelector('[data-roles]');
  if (roleEl) {
    const roles = roleEl.dataset.roles.split(',');
    const art = document.querySelector('[data-article]');
    const setArt = w => { if (art) art.textContent = /^[aeiou]/i.test(w) ? 'an' : 'a'; };
    let r = 0;
    setArt(roles[0]);
    if (!reduce) setInterval(() => {
      roleEl.classList.add('out');
      setTimeout(() => {
        r = (r + 1) % roles.length;
        roleEl.textContent = roles[r]; setArt(roles[r]);
        roleEl.classList.remove('out'); roleEl.classList.add('in');
        requestAnimationFrame(() => requestAnimationFrame(() => roleEl.classList.remove('in')));
      }, 350);
    }, 2200);
  }

  // Report page lightbox
  const lb = document.querySelector('.lightbox');
  if (lb) {
    const img = lb.querySelector('img'), count = lb.querySelector('[data-lb-count]');
    const zooms = [...document.querySelectorAll('[data-zoom]')];
    let cur = 0, opener = null;
    const show = i => {
      cur = (i + zooms.length) % zooms.length;
      const src = zooms[cur].querySelector('img');
      img.src = src.src; img.alt = src.alt;
      count.textContent = `Page ${String(cur + 1).padStart(2, '0')} / ${zooms.length}`;
    };
    const close = () => { lb.hidden = true; document.body.style.overflow = ''; opener?.focus(); };
    zooms.forEach((z, i) => z.addEventListener('click', () => {
      opener = z; show(i); lb.hidden = false; document.body.style.overflow = 'hidden'; lb.querySelector('.lb-close').focus();
    }));
    lb.querySelector('.lb-close').addEventListener('click', close);
    lb.querySelectorAll('[data-lb]').forEach(b => b.addEventListener('click', () => show(cur + Number(b.dataset.lb))));
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    addEventListener('keydown', e => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') show(cur + 1);
      if (e.key === 'ArrowLeft') show(cur - 1);
    });
  }

  // Reveal on scroll
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  // Sticky index highlight (MEJO 332)
  const links = [...document.querySelectorAll('.index a')];
  if (links.length) {
    const spy = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        links.forEach(l => l.classList.toggle('on', l.getAttribute('href') === '#' + e.target.id));
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    links.forEach(l => { const t = document.querySelector(l.getAttribute('href')); if (t) spy.observe(t); });
  }

  // Horizontal photo gallery
  const hs = document.querySelector('.hs');
  const track = hs?.querySelector('.hs-track');
  const hsDist = () => {
    const last = track.lastElementChild; if (!last) return 0;
    const pad = parseFloat(getComputedStyle(track).paddingRight) || 0;
    return Math.max(0, last.getBoundingClientRect().right - track.getBoundingClientRect().left + pad - track.clientWidth);
  };
  const sizeHs = () => {
    if (!hs) return;
    if (!reduce && innerWidth > 900) {
      hs.classList.add('pin');
      track.style.transform = '';
      hs.style.height = (innerHeight + hsDist() + innerHeight * 0.3) + 'px';
    } else {
      hs.classList.remove('pin'); hs.style.height = ''; track.style.transform = '';
    }
  };
  if (hs) {
    hs.querySelectorAll('[data-dir]').forEach(b => b.addEventListener('click', () => {
      track.scrollBy({ left: Number(b.dataset.dir) * track.clientWidth * 0.8, behavior: reduce ? 'auto' : 'smooth' });
    }));
    addEventListener('load', sizeHs); addEventListener('resize', sizeHs); sizeHs();
    track.querySelectorAll('img').forEach(i => i.addEventListener('load', sizeHs));
  }

  // Curved cover shelf
  const shelf = document.querySelector('.shelf-stage');
  const covers = shelf ? [...shelf.querySelectorAll('.cover')] : [];
  const capT = shelf?.querySelector('[data-cap-title]');
  const capD = shelf?.querySelector('[data-cap-desc]');
  let lastActive = -1;
  const shelfFlat = () => reduce || innerWidth < 700;
  const sizeShelf = () => { if (shelf) shelf.classList.toggle('flat', shelfFlat()); };
  if (shelf) { shelf.style.setProperty('--n', covers.length); addEventListener('resize', sizeShelf); sizeShelf(); }

  // Scroll-linked effects
  const bgs = [...document.querySelectorAll('.bgphoto')];
  const head = document.querySelector('.site-head');
  const bar = document.querySelector('.progress');
  const stage = document.querySelector('.stage');
  const intro = document.querySelector('.hero-intro');
  const layers = [...document.querySelectorAll('.scene .layer')];
  const rows = [...document.querySelectorAll('.ticker .row')];
  const tl = document.querySelector('.timeline');
  const fill = tl?.querySelector('.fill');
  let ticking = false;

  const onScroll = () => {
    ticking = false;
    const y = scrollY, H = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.transform = `scaleX(${H > 0 ? y / H : 0})`;
    if (bgs.length) {
      const k = Math.min(bgs.length - 1, Math.floor((H > 0 ? y / H : 0) * bgs.length));
      bgs.forEach((b, i) => b.classList.toggle('on', i === k));
    }
    if (head) head.classList.toggle('solid', stage ? y > stage.offsetHeight - innerHeight * 1.05 : y > 20);
    if (reduce) return;

    if (darkRev) {
      const r = darkRev.getBoundingClientRect();
      const lin = clamp((innerHeight - r.top) / (innerHeight * 0.75));
      const lout = clamp(r.bottom / (innerHeight * 0.75));
      darkRev.style.setProperty('--dr', (1 - Math.min(lin, lout)).toFixed(3));
    }

    opens.forEach(el => {
      const r = el.getBoundingClientRect();
      const col = el.classList.contains('do') && r.left > innerWidth / 2 ? 0.12 : 0;
      const l = clamp((innerHeight * (0.98 - col) - r.top) / (innerHeight * 0.45));
      el.style.setProperty('--o-hide', (1 - l).toFixed(3));
    });

    if (words.length) {
      const sec = wr.closest('.statement');
      const prog = clamp((y - sec.offsetTop + innerHeight * 0.35) / ((sec.offsetHeight - innerHeight * 0.4) || 1));
      const n = words.length, f = prog * (n + 2);
      words.forEach((w, i) => {
        const l = clamp(f - i);
        w.style.opacity = (0.14 + 0.86 * l).toFixed(3);
        w.style.filter = l >= 1 ? 'none' : `blur(${((1 - l) * 6).toFixed(2)}px)`;
      });
    }

    if (stage) {
      const span = stage.offsetHeight - innerHeight;
      const p = clamp(y / (span || 1));
      stage.style.setProperty('--p', p.toFixed(4));
      const p2 = clamp((p - 0.35) / 0.35);
      stage.style.setProperty('--p2', p2.toFixed(4));
      intro?.classList.toggle('live', p2 > 0.6);
      layers.forEach(l => { l.style.transform = `translateY(${p * Number(l.dataset.depth) * 120}px)`; });
    }

    if (shelf && !shelf.classList.contains('flat')) {
      const top = shelf.offsetTop, span = shelf.offsetHeight - innerHeight;
      const p = clamp((y - top) / (span || 1));
      const sticky = shelf.querySelector('.sticky');
      const out = clamp((p - 0.86) / 0.14);
      sticky.style.opacity = (1 - out).toFixed(3);
      sticky.style.transform = `scale(${(1 - out * 0.06).toFixed(4)})`;
      const pos = Math.min(1, p / 0.86) * (covers.length - 1);
      const R = Math.min(innerWidth * 0.42, 560);
      const step = 0.5; // radians between covers
      covers.forEach((c, i) => {
        const a = (i - pos) * step;
        const x = Math.sin(a) * R, z = (1 - Math.cos(a)) * R * 0.55;
        const vis = clamp(1 - Math.abs(i - pos) / 3.2);
        c.style.transform = `translate3d(${x}px,${Math.abs(i - pos) * 10}px,${z}px) rotateY(${-a * 57.3 * 0.75}deg)`;
        c.style.opacity = vis.toFixed(3);
        c.style.zIndex = String(100 - Math.round(Math.abs(i - pos) * 10));
        c.tabIndex = vis > 0.15 ? 0 : -1;
      });
      const act = Math.round(pos);
      if (act !== lastActive) {
        lastActive = act;
        covers.forEach((c, i) => c.classList.toggle('active', i === act));
        if (capT) capT.textContent = covers[act].dataset.label;
        if (capD) capD.textContent = covers[act].dataset.desc;
      }
    }

    rows.forEach((r, i) => {
      const box = r.parentElement.getBoundingClientRect();
      const shift = (innerHeight - box.top) * 0.35;
      r.style.transform = `translateX(${i % 2 ? shift - 400 : -shift}px)`;
    });

    if (tl && fill) {
      const b = tl.getBoundingClientRect();
      const p = clamp((innerHeight * 0.65 - b.top) / b.height);
      fill.style.height = (p * (b.height - 12)) + 'px';
    }

    if (hs && hs.classList.contains('pin')) {
      const d = hsDist();
      const p = clamp(-hs.getBoundingClientRect().top / (d || 1));
      track.style.transform = `translateX(${-p * d}px)`;
    }
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  addEventListener('load', onScroll);
  onScroll();
}

/* Site search (footer) — searches only this site's pages */
{
  const foot = document.querySelector('.site-foot .wrap');
  if (foot) {
    const ext = /\.html$/.test(location.pathname) ? '.html' : '';
    const PAGES = [
      ['', 'Home'], ['about', 'About'], ['portfolio', 'Portfolio'], ['mejo-332', 'MEJO 332 Service Learning'],
      ['cpa-impact-report', 'Community Impact Report'], ['resume', 'Résumé'], ['contact', 'Contact']
    ].map(([p, t]) => [p ? p + ext : (ext ? 'index.html' : './'), t]);

    const box = document.createElement('form');
    box.className = 'site-search';
    box.setAttribute('role', 'search');
    box.innerHTML = '<label for="q" class="sr">Search this site</label>' +
      '<input id="q" type="search" placeholder="[Search this site]" autocomplete="off">' +
      '<div class="ss-results" hidden></div>';
    foot.appendChild(box);
    const input = box.querySelector('input');
    const out = box.querySelector('.ss-results');
    const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    let index = null;

    const build = async () => {
      if (index) return index;
      const entries = [];
      await Promise.all(PAGES.map(async ([url, title]) => {
        try {
          const html = await fetch(url).then(r => r.ok ? r.text() : '');
          const doc = new DOMParser().parseFromString(html, 'text/html');
          const main = doc.querySelector('main');
          if (!main) return;
          main.querySelectorAll('script,style,.lightbox').forEach(n => n.remove());
          const blocks = main.querySelectorAll('[id], article, section');
          const seen = new Set();
          blocks.forEach(b => {
            const tw = doc.createTreeWalker(b, NodeFilter.SHOW_TEXT); const parts = []; while (tw.nextNode()) parts.push(tw.currentNode.nodeValue); const t = parts.join(' ').replace(/\s+/g, ' ').trim();
            if (!t || seen.has(t)) return;
            seen.add(t);
            const id = b.id || b.closest('[id]')?.id || '';
            const h = b.querySelector('h1,h2,h3')?.textContent.replace(/\s+/g, ' ').trim() || title;
            entries.push({ url: url + (id ? '#' + id : ''), page: title, head: h, text: t });
          });
        } catch (e) {}
      }));
      index = entries;
      return index;
    };

    const run = async () => {
      const q = input.value.trim().toLowerCase();
      if (q.length < 2) { out.hidden = true; out.innerHTML = ''; return; }
      const terms = q.split(/\s+/);
      const idx = await build();
      const hits = idx
        .filter(e => terms.every(t => e.text.toLowerCase().includes(t)))
        .sort((a, b) => a.text.length - b.text.length);
      const uniq = []; const urls = new Set();
      for (const h of hits) { if (!urls.has(h.url)) { urls.add(h.url); uniq.push(h); } if (uniq.length >= 8) break; }
      if (!uniq.length) { out.innerHTML = '<p class="ss-empty">No results for “' + esc(input.value.trim()) + '”</p>'; out.hidden = false; return; }
      out.innerHTML = uniq.map(h => {
        const lt = h.text.toLowerCase(), i = lt.indexOf(terms[0]);
        const s = Math.max(0, i - 50), snip = (s ? '…' : '') + h.text.slice(s, s + 140) + (s + 140 < h.text.length ? '…' : '');
        let safe = esc(snip);
        terms.forEach(t => { safe = safe.replace(new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark>$1</mark>'); });
        return '<a href="' + esc(h.url) + '"><small>' + esc(h.page) + (h.head && h.head !== h.page ? ' · ' + esc(h.head) : '') + '</small><span>' + safe + '</span></a>';
      }).join('');
      out.hidden = false;
    };

    let tmr;
    input.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(run, 150); });
    input.addEventListener('focus', build);
    box.addEventListener('submit', e => { e.preventDefault(); const a = out.querySelector('a'); if (a) location.href = a.href; });
    document.addEventListener('click', e => { if (!box.contains(e.target)) out.hidden = true; });
    input.addEventListener('keydown', e => { if (e.key === 'Escape') { out.hidden = true; input.blur(); } });
  }
}

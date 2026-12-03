// Mark that JS is running (enables the animations)
document.documentElement.classList.add('js');

// Grid order for a cell: row by row, left column then right.
// Unicode braille: bit 0 = dot 1 ... bit 5 = dot 6.
var LAYOUT = [1, 4, 2, 5, 3, 6];

function makeCell(ch, delayFor) {
  var bits = ch.codePointAt(0) - 0x2800;
  var cell = document.createElement('span');
  cell.className = 'cell';
  LAYOUT.forEach(function (n) {
    var dot = document.createElement('span');
    var on = (bits >> (n - 1)) & 1;
    dot.className = 'dot ' + (on ? 'on' : 'off');
    if (delayFor) dot.style.setProperty('--d', delayFor(n) + 'ms');
    cell.appendChild(dot);
  });
  return cell;
}

// Build reel: duplicate the photos so the scroll loops seamlessly.
(function () {
  var track = document.querySelector('.reel-track');
  if (!track) return;
  Array.from(track.children).forEach(function (fig) {
    var copy = fig.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    copy.querySelectorAll('img').forEach(function (img) { img.alt = ''; });
    track.appendChild(copy);
  });
})();

// "See your words in Braille" – uncontracted (Grade 1) UEB.
(function () {
  var input = document.getElementById('try-input');
  var out = document.getElementById('try-cells');
  if (!input || !out) return;

  var LETTERS = {
    a:'⠁', b:'⠃', c:'⠉', d:'⠙', e:'⠑', f:'⠋', g:'⠛', h:'⠓', i:'⠊', j:'⠚',
    k:'⠅', l:'⠇', m:'⠍', n:'⠝', o:'⠕', p:'⠏', q:'⠟', r:'⠗', s:'⠎', t:'⠞',
    u:'⠥', v:'⠧', w:'⠺', x:'⠭', y:'⠽', z:'⠵'
  };
  var DIGITS = { '1':'⠁','2':'⠃','3':'⠉','4':'⠙','5':'⠑','6':'⠋','7':'⠛','8':'⠓','9':'⠊','0':'⠚' };
  var PUNCT = { ',':'⠂', ';':'⠆', ':':'⠒', '.':'⠲', '!':'⠖', '?':'⠦', "'":'⠄', '’':'⠄', '-':'⠤' };
  var CAP = '⠠', NUM = '⠼';

  // Returns a list of {braille, label}
  function translate(text) {
    var cells = [];
    var inNumber = false;
    // A word in all capitals gets one capital-word sign (⠠⠠) instead of ⠠ per letter.
    text = text.replace(/\S+/g, function (word) {
      var letters = word.replace(/[^A-Za-z]/g, '');
      if (letters.length > 1 && letters === letters.toUpperCase()) return '\u0001' + word.toLowerCase();
      return word;
    });
    Array.from(text).forEach(function (ch) {
      if (ch === '\u0001') { cells.push({ b: CAP, label: '⇧' }, { b: CAP, label: '⇧' }); return; }
      if (ch === ' ') { cells.push({ space: true }); inNumber = false; return; }
      if (DIGITS[ch]) {
        if (!inNumber) { cells.push({ b: NUM, label: '#' }); inNumber = true; }
        cells.push({ b: DIGITS[ch], label: ch });
        return;
      }
      inNumber = false;
      var lower = ch.toLowerCase();
      if (LETTERS[lower]) {
        if (ch !== lower) cells.push({ b: CAP, label: '⇧' });
        cells.push({ b: LETTERS[lower], label: lower });
      } else if (PUNCT[ch]) {
        cells.push({ b: PUNCT[ch], label: ch });
      }
    });
    return cells;
  }

  function render(animateLast) {
    var cells = translate(input.value);
    out.textContent = '';
    var count = 0, dots = 0;
    // Keep each word's cells together so words don't break across lines.
    var word = null;
    cells.forEach(function (c, i) {
      if (c.space) { word = null; return; }
      if (!word) {
        word = document.createElement('span');
        word.className = 'tword';
        out.appendChild(word);
      }
      var wrap = document.createElement('span');
      wrap.className = 'tcell';
      {
        wrap.appendChild(makeCell(c.b));
        var lab = document.createElement('small');
        lab.textContent = c.label;
        wrap.appendChild(lab);
        count++;
        dots += (c.b.codePointAt(0) - 0x2800).toString(2).split('1').length - 1;
        if (animateLast && i === cells.length - 1) wrap.classList.add('pop');
      }
      word.appendChild(wrap);
    });
    document.getElementById('stat-cells').textContent = count;
    document.getElementById('stat-cols').textContent = count * 2;
    document.getElementById('stat-dots').textContent = dots;
    out.setAttribute('aria-label', count + ' Braille cells for “' + input.value + '”');
  }

  input.addEventListener('input', function () { render(true); });
  render(false);
})();

// Header: logo starts large and shrinks once the page is scrolled
(function () {
  var nav = document.getElementById('nav');
  if (!nav) return;
  // Shrink after 80px, grow back only near the top, so it can't flicker in between
  function update() {
    var y = window.scrollY;
    if (y > 80) nav.classList.add('scrolled');
    else if (y < 20) nav.classList.remove('scrolled');
  }
  update();
  window.addEventListener('scroll', update, { passive: true });
})();

// Main menu: drop-downs on wide screens, one menu button on phones
(function () {
  var nav = document.getElementById('nav');
  if (!nav) return;
  var toggle = nav.querySelector('.menu-toggle');
  var groups = Array.from(nav.querySelectorAll('.dd'));

  function closeAll(except) {
    groups.forEach(function (g) {
      if (g === except) return;
      g.classList.remove('open');
      g.querySelector('.dd-btn').setAttribute('aria-expanded', 'false');
    });
  }
  function setMenu(open) {
    nav.classList.toggle('menu-open', open);
    if (toggle) toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  groups.forEach(function (g) {
    var btn = g.querySelector('.dd-btn');
    btn.addEventListener('click', function () {
      var open = !g.classList.contains('open');
      closeAll(g);
      g.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });
  if (toggle) toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('menu-open')); });

  // Close after choosing a link, clicking elsewhere, or pressing Escape
  nav.querySelectorAll('.dd-list a').forEach(function (a) {
    a.addEventListener('click', function () { closeAll(); setMenu(false); });
  });
  document.addEventListener('click', function (e) {
    if (!nav.contains(e.target)) { closeAll(); setMenu(false); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var openBtn = nav.querySelector('.dd.open .dd-btn');
    closeAll(); 
    if (nav.classList.contains('menu-open')) { setMenu(false); toggle.focus(); }
    else if (openBtn) openBtn.focus();
  });
})();

// Jumping to a section on the same page: a quicker smooth scroll than the browser's own
(function () {
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function offset() { return parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0; }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function scrollToEl(el) {
    var start = window.scrollY;
    var end = Math.max(0, Math.min(el.getBoundingClientRect().top + start - offset(),
                                   document.documentElement.scrollHeight - window.innerHeight));
    var dist = end - start;
    if (reduced || Math.abs(dist) < 2) { window.scrollTo(0, end); return; }
    var dur = Math.min(450, Math.max(200, Math.abs(dist) / 10));
    var t0 = null;
    function step(now) {
      if (t0 === null) t0 = now;
      var p = Math.min(1, (now - t0) / dur);
      window.scrollTo(0, start + dist * ease(p));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href*="#"]');
    if (!a || a.origin !== location.origin || a.pathname !== location.pathname) return;
    var id = decodeURIComponent(a.hash.slice(1));
    var el = id ? document.getElementById(id) : null;
    if (!el) return;
    e.preventDefault();
    history.pushState(null, '', a.hash);
    scrollToEl(el);
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  });
})();

// Contact form: send to Web3Forms without leaving the page
(function () {
  var form = document.getElementById('contact-form');
  if (!form) return;
  var status = document.getElementById('form-status');
  var button = form.querySelector('button[type="submit"]');
  function say(text, kind) { status.textContent = text; status.className = 'form-status' + (kind ? ' ' + kind : ''); }
  // Until the Web3Forms key is added, show the form but keep it switched off
  var keyField = form.querySelector('[name="access_key"]');
  if (!keyField || keyField.value === 'WEB3FORMS_ACCESS_KEY') {
    form.querySelectorAll('input, select, textarea, button').forEach(function (el) { el.disabled = true; });
    form.classList.add('is-off');
    say('This form is being set up and will be working soon. Until then, you can message Felix or Tom on LinkedIn.');
    var li = document.createElement('p');
    li.className = 'form-off-links';
    li.innerHTML = '<a href="https://www.linkedin.com/in/felix-hunt-b60a7a413/" rel="noopener">Felix on LinkedIn</a> · <a href="https://www.linkedin.com/in/tom-hunt-54a1a3300/" rel="noopener">Tom on LinkedIn</a>';
    status.after(li);
    return;
  }
  form.addEventListener('input', function (e) { if (e.target.getAttribute('aria-invalid') === 'true') e.target.setAttribute('aria-invalid', 'false'); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var missing = null;
    form.querySelectorAll('[required]').forEach(function (el) {
      var bad = !el.value.trim() || (el.type === 'email' && !el.checkValidity());
      el.setAttribute('aria-invalid', bad ? 'true' : 'false');
      if (bad && !missing) missing = el;
    });
    var fork = form.querySelector('#cf-fork');
    if (fork && fork.value.trim() && !fork.checkValidity()) {
      fork.setAttribute('aria-invalid', 'true'); missing = missing || fork;
    }
    if (missing) {
      say(missing.type === 'email' ? 'Enter a valid email address so we can reply.' :
          missing === fork ? 'Enter the full link to your fork, starting with https://' :
          'Fill in your name, email and message.', 'err');
      missing.focus();
      return;
    }
    button.disabled = true;
    say('Sending…');
    fetch(form.action, { method: 'POST', headers: { 'Accept': 'application/json' }, body: new FormData(form) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok && d.success !== false, d: d }; }); })
      .then(function (res) {
        if (res.ok) { form.reset(); say('Sent. Thanks, we’ll be in touch soon.', 'ok'); }
        else { say('Your message wasn’t sent. Check your details and try again.', 'err'); }
      })
      .catch(function () { say('Your message wasn’t sent because there’s no connection. Try again in a moment.', 'err'); })
      .then(function () { button.disabled = false; });
  });
})();

// Show the organisation's name if a logo file is missing
document.querySelectorAll('img[data-fallback]').forEach(function (img) {
  function swap() {
    var span = document.createElement('span');
    span.className = 'logo-fallback';
    span.textContent = img.dataset.fallback;
    span.setAttribute('role', 'img');
    span.setAttribute('aria-label', img.alt);
    img.replaceWith(span);
  }
  if (img.complete && img.naturalWidth === 0) swap();
  else img.addEventListener('error', swap);
});

var yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// Contributor stories page: list the stories in stories.json, newest first.
(function () {
  var list = document.getElementById('story-list');
  if (!list) return;
  var empty = document.getElementById('story-empty');

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function formatDate(iso) {
    var d = new Date(iso + 'T12:00:00');
    return isNaN(d) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  fetch('stories.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : []; })
    .catch(function () { return []; })
    .then(function (stories) {
      stories = (Array.isArray(stories) ? stories : []).filter(function (s) { return s && s.title; });
      stories.sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
      if (!stories.length) { if (empty) empty.hidden = false; return; }

      stories.forEach(function (s) {
        var card = el('article', 'story');
        var photos = Array.isArray(s.photos) ? s.photos : [];
        if (photos.length) {
          var gallery = el('div', 'story-photos' + (photos.length > 1 ? ' multi' : ''));
          photos.slice(0, 4).forEach(function (p) {
            var img = document.createElement('img');
            img.src = p.src; img.alt = p.alt || ''; img.loading = 'lazy';
            gallery.appendChild(img);
          });
          card.appendChild(gallery);
        }
        var body = el('div', 'story-body');
        var meta = el('p', 'story-meta');
        meta.textContent = [s.author, s.location, s.date ? formatDate(s.date) : ''].filter(Boolean).join(' · ');
        if (Array.isArray(s.tags) && s.tags.length) {
          var tags = el('ul', 'story-tags');
          s.tags.forEach(function (t) { tags.appendChild(el('li', '', t)); });
          body.appendChild(tags);
        }
        body.appendChild(el('h3', '', s.title));
        body.appendChild(meta);
        (Array.isArray(s.body) ? s.body : [s.body || s.summary || '']).forEach(function (para) {
          if (para) body.appendChild(el('p', '', para));
        });
        if (s.link && /^https:\/\//.test(s.link)) {
          var a = el('a', 'story-link', s.linkText || 'Read more');
          a.href = s.link; a.rel = 'noopener';
          body.appendChild(a);
        }
        card.appendChild(body);
        list.appendChild(card);
      });
    });
})();

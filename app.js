/* Nexo · scripts del sitio. Respeta prefers-reduced-motion. */
(function () {
  'use strict';

  const NexoApp = {
    init: function () {
      this.setupPolyfills();
      this.initAnimations();
      this.initTypewriter();
      this.initAccordion();
      this.initClipboard();
      this.initDrawer();
      this.initDynamicDownloads();
      this.initWebViewNotice();
    },

    setupPolyfills: function () {
      if (typeof NodeList !== 'undefined' && NodeList.prototype && !NodeList.prototype.forEach) {
        NodeList.prototype.forEach = Array.prototype.forEach;
      }
      if (typeof Element !== 'undefined' && Element.prototype && !Element.prototype.closest) {
        Element.prototype.closest = function (s) {
          var el = this;
          do {
            if (typeof el.matches === 'function' && el.matches(s)) return el;
            if (typeof el.msMatchesSelector === 'function' && el.msMatchesSelector(s)) return el;
            if (typeof el.webkitMatchesSelector === 'function' && el.webkitMatchesSelector(s)) return el;
            el = el.parentElement || el.parentNode;
          } while (el !== null && el.nodeType === 1);
          return null;
        };
      }
    },

    initAnimations: function () {
      const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      // Elementos individuales
      if (!('IntersectionObserver' in window) || reduceMotion) {
        document.querySelectorAll('[data-reveal], [data-reveal-stagger]').forEach(el => el.classList.add('revealed'));
      } else {
        const revealIO = new IntersectionObserver((entries) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              entry.target.classList.add('revealed');
              revealIO.unobserve(entry.target);
            }
          });
        }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });
        document.querySelectorAll('[data-reveal], [data-reveal-stagger]').forEach(el => revealIO.observe(el));
      }

      // Grillas escalonadas (Stagger)
      document.querySelectorAll('.grid').forEach(grid => {
        Array.from(grid.children).forEach(child => child.classList.add('stagger-item'));
      });

      if (!('IntersectionObserver' in window) || reduceMotion) {
        document.querySelectorAll('.stagger-item').forEach(el => el.classList.add('show'));
      } else {
        const gridIO = new IntersectionObserver((entries) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              Array.from(entry.target.children).forEach((child, i) => {
                setTimeout(() => child.classList.add('show'), i * 80);
              });
              gridIO.unobserve(entry.target);
            }
          });
        }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
        document.querySelectorAll('.grid').forEach(g => gridIO.observe(g));
      }

      // Fallback de seguridad
      setTimeout(() => {
        document.querySelectorAll('[data-reveal]:not(.revealed), [data-reveal-stagger]:not(.revealed)').forEach(el => el.classList.add('revealed'));
        document.querySelectorAll('.stagger-item:not(.show)').forEach(el => el.classList.add('show'));
      }, 600);
    },

    initTypewriter: function () {
      const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      
      document.querySelectorAll('[data-typewriter]').forEach(el => {
        let phrases;
        try {
          phrases = JSON.parse(el.getAttribute('data-phrases') || '[]');
        } catch (e) { return; }
        
        if (!phrases.length) return;
        if (reduceMotion) {
          el.textContent = phrases[0];
          return;
        }

        let phraseIndex = 0;
        let charIndex = phrases[0].length;
        let deleting = false;
        el.textContent = phrases[0];

        const TYPE_SPEED = 70, DELETE_SPEED = 35, HOLD_FULL = 2200, HOLD_EMPTY = 280;

        function tick() {
          const current = phrases[phraseIndex];
          if (deleting) {
            charIndex--;
            el.textContent = current.substring(0, charIndex);
            if (charIndex <= 0) {
              deleting = false;
              phraseIndex = (phraseIndex + 1) % phrases.length;
              setTimeout(tick, HOLD_EMPTY);
              return;
            }
            setTimeout(tick, DELETE_SPEED);
          } else {
            charIndex++;
            el.textContent = current.substring(0, charIndex);
            if (charIndex >= current.length) {
              deleting = true;
              setTimeout(tick, HOLD_FULL);
              return;
            }
            setTimeout(tick, TYPE_SPEED);
          }
        }
        setTimeout(() => { deleting = true; tick(); }, HOLD_FULL);
      });
    },

    initAccordion: function () {
      const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduceMotion) return;

      document.querySelectorAll('.faq details').forEach(details => {
        const summary = details.querySelector('summary');
        const body = details.querySelector('.faq-body');
        if (!summary || !body) return;

        summary.addEventListener('click', (e) => {
          e.preventDefault();
          if (details.open) {
            body.style.height = body.scrollHeight + 'px';
            body.offsetHeight; // Forzar reflow
            body.style.height = '0px';
            body.addEventListener('transitionend', function handler() {
              body.removeEventListener('transitionend', handler);
              details.open = false;
              body.style.height = '';
            });
          } else {
            details.open = true;
            const target = body.scrollHeight;
            body.style.height = '0px';
            body.offsetHeight; 
            body.style.height = target + 'px';
            body.addEventListener('transitionend', function handler() {
              body.removeEventListener('transitionend', handler);
              body.style.height = '';
            });
          }
        });
      });
    },

    initClipboard: function () {
      let toast = null;
      function showToast(message, isError) {
        if (!toast) {
          toast = document.createElement('div');
          toast.className = 'toast';
          document.body.appendChild(toast);
        }
        toast.textContent = message;
        toast.className = 'toast show' + (isError ? ' toast-error' : '');
        clearTimeout(toast._timer);
        toast._timer = setTimeout(() => toast.classList.remove('show'), 2400);
      }

      document.querySelectorAll('.sha').forEach(sha => {
        sha.style.cursor = 'pointer';
        sha.setAttribute('title', 'Click para copiar al portapapeles');
        sha.setAttribute('role', 'button');
        sha.setAttribute('tabindex', '0');

        const copy = () => {
          const text = (sha.textContent || '').trim();
          if (!navigator.clipboard) {
            showToast('Tu navegador no soporta copiar al portapapeles', true);
            return;
          }
          navigator.clipboard.writeText(text).then(
            () => showToast('Hash copiado'),
            () => showToast('No se pudo copiar', true)
          );
        };

        sha.addEventListener('click', copy);
        sha.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); copy(); }
        });
      });
    },

    initDrawer: function () {
      const navs = document.querySelectorAll('.nav');
      const menuBtns = document.querySelectorAll('.mobile-menu-btn');
      let overlay = document.querySelector('.nav-overlay');

      if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'nav-overlay';
        const headerInner = document.querySelector('.site-header-inner');
        if (headerInner) headerInner.appendChild(overlay);
        else document.body.appendChild(overlay);
      }

      menuBtns.forEach(btn => {
        btn.innerHTML = '<span class="menu-bar"></span><span class="menu-bar"></span><span class="menu-bar"></span>';
        btn.setAttribute('aria-expanded', 'false');
      });

      navs.forEach(nav => {
        if (!nav.querySelector('.nav-drawer-header')) {
          const header = document.createElement('div');
          header.className = 'nav-drawer-header';

          const pageBrand = nav.closest('.site-header-inner');
          const brandEl = pageBrand ? pageBrand.querySelector('.brand') : null;
          if (brandEl) header.appendChild(brandEl.cloneNode(true));

          const closeBtn = document.createElement('button');
          closeBtn.className = 'nav-close-btn';
          closeBtn.setAttribute('aria-label', 'Cerrar menú');
          closeBtn.innerHTML = '✕';
          closeBtn.addEventListener('click', () => closeDrawer(nav));
          header.appendChild(closeBtn);
          nav.insertBefore(header, nav.firstChild);
        }

        if (!nav.querySelector('.nav-links-wrapper')) {
          const wrapper = document.createElement('div');
          wrapper.className = 'nav-links-wrapper';
          Array.from(nav.children).filter(child => child.tagName === 'A').forEach(link => wrapper.appendChild(link));
          nav.appendChild(wrapper);
        }
      });

      const openDrawer = (nav) => {
        nav.classList.add('nav-open');
        overlay.classList.add('show');
        document.body.classList.add('nav-drawer-open');
        menuBtns.forEach(btn => {
          if (btn.parentElement.querySelector('.nav') === nav) {
            btn.classList.add('open');
            btn.setAttribute('aria-expanded', 'true');
          }
        });
        overlay.style.display = 'block';
        requestAnimationFrame(() => overlay.style.opacity = '1');
      };

      const closeDrawer = (nav) => {
        nav.classList.remove('nav-open');
        overlay.style.opacity = '0';
        document.body.classList.remove('nav-drawer-open');
        menuBtns.forEach(btn => {
          if (btn.parentElement.querySelector('.nav') === nav) {
            btn.classList.remove('open');
            btn.setAttribute('aria-expanded', 'false');
          }
        });
        setTimeout(() => {
          overlay.classList.remove('show');
          overlay.style.display = '';
        }, 350);
      };

      const getActiveNav = () => Array.from(navs).find(nav => nav.classList.contains('nav-open'));

      menuBtns.forEach(btn => {
        btn.addEventListener('click', function () {
          const nav = this.parentElement.querySelector('.nav');
          if (!nav) return;
          nav.classList.contains('nav-open') ? closeDrawer(nav) : openDrawer(nav);
        });
      });

      overlay.addEventListener('click', () => {
        const active = getActiveNav();
        if (active) closeDrawer(active);
      });

      document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
          const active = getActiveNav();
          if (active) closeDrawer(active);
        }
      });
    },

    /* Descargas directas desde Cloudflare R2 (dl.aurx.pro/nexo/...), sin redirecciones.
       1) Desde el primer instante cada botón apunta a https://dl.aurx.pro/nexo/<plataforma>/...
       2) Se lee ./version.json (mismo origen, sin límite de consultas) para obtener
          la versión actual y las URLs versionadas inmutables en R2 (`cdn_url`).
       3) Se consulta la API de GitHub (caché de 30 min) para completar tamaños y
          contadores del resto de plataformas; si una versión nueva aún no está en R2,
          se verifica por HEAD antes de enlazarla y cae al espejo de GitHub. */
    initDynamicDownloads: function () {
      const REPO = 'Auralix-Studio/nexo';
      const R2_BASE = 'https://dl.aurx.pro/nexo';
      const ASSETS = {
        'android':        { folder: 'apk',     stable: 'nexo-android.apk',        end: '-universal.apk',     kind: 'APK',          vkey: 'android-universal' },
        'android-arm64':  { folder: 'apk',     stable: 'nexo-android-arm64.apk',  end: '-arm64.apk',         kind: 'APK',          vkey: 'android-arm64' },
        'android-armv7':  { folder: 'apk',     stable: 'nexo-android-armv7.apk',  end: '-armv7.apk',         kind: 'APK',          vkey: 'android-armv7' },
        'android-x86_64': { folder: 'apk',     stable: 'nexo-android-x86_64.apk', end: '-x86_64.apk',        kind: 'APK',          vkey: 'android-x86_64' },
        'windows':        { folder: 'windows', stable: 'nexo-windows-setup.exe',  end: '-setup-x64.exe',     kind: 'Instalador',   vkey: 'windows-x64' },
        'windows-zip':    { folder: 'windows', stable: 'nexo-windows-x64.zip',    end: '-windows-x64.zip',   kind: 'ZIP portable' },
        'macos':          { folder: 'macos',   stable: 'nexo-macos.zip',          end: '-macos.zip',         kind: 'ZIP' },
        'linux':          { folder: 'linux',   stable: 'nexo-linux-x64.tar.gz',   end: '-linux-x64.tar.gz',  kind: 'tar.gz' }
      };
      const stableUrl = (def) => `${R2_BASE}/${def.folder}/${def.stable}`;
      const releaseUrl = (tag, def, filename) => `${R2_BASE}/releases/${tag}/${def.folder}/${filename}`;
      const formatBytes = (bytes) => {
        if (!+bytes) return '';
        const mb = bytes / 1048576;
        return (mb >= 10 ? Math.round(mb) : mb.toFixed(1)) + ' MB';
      };

      this.os = this.detectOS();
      this.renderPlatformButtons();

      const setLink = (key, href, filename) => {
        document.querySelectorAll(`[data-dynamic-dl="${key}"]`).forEach(el => {
          el.href = href;
          if (filename) el.setAttribute('download', filename);
          else el.setAttribute('download', '');
        });
      };

      const setMeta = (key, name, sizeBytes, downloadCount) => {
        const def = ASSETS[key];
        const size = formatBytes(sizeBytes);
        if (name) document.querySelectorAll(`[data-dynamic-name="${key}"]`).forEach(el => el.textContent = name);
        if (size) {
          document.querySelectorAll(`[data-dynamic-size="${key}"]`).forEach(el => el.textContent = size);
          document.querySelectorAll(`[data-dynamic-meta="${key}"]`).forEach(el => el.textContent = `${size} · ${def.kind}`);
        }
        if (typeof downloadCount === 'number') {
          document.querySelectorAll(`[data-dynamic-downloads="${key}"]`).forEach(el => el.textContent = downloadCount.toLocaleString('es-PE'));
        }
      };

      // Enlaces estables en R2 desde el primer momento (HTTP 200 directo).
      Object.keys(ASSETS).forEach(key => setLink(key, stableUrl(ASSETS[key]), ASSETS[key].stable));

      let r2Tag = null;

      const applyVersionJson = (manifest) => {
        if (!manifest || !manifest.version) return;
        const tag = /^v/i.test(manifest.version) ? manifest.version : 'v' + manifest.version;
        document.querySelectorAll('[data-dynamic-version]').forEach(el => el.textContent = tag);
        const map = manifest.assets || {};
        const usesR2 = Object.values(map).some(a => {
          const u = a && (a.cdn_url || a.url);
          return typeof u === 'string' && u.startsWith(R2_BASE + '/');
        });
        if (usesR2) r2Tag = tag;
        Object.keys(ASSETS).forEach(key => {
          const def = ASSETS[key];
          const entry = def.vkey && map[def.vkey];
          if (!entry) return;
          const candidate = entry.cdn_url || entry.url;
          const href = (typeof candidate === 'string' && candidate.startsWith(R2_BASE + '/'))
            ? candidate
            : stableUrl(def);
          setLink(key, href, entry.name || def.stable);
          setMeta(key, entry.name, entry.size);
        });
      };

      const applyRelease = (release, preferR2) => {
        if (!release) return;
        const assets = release.assets || [];
        const tag = release.tag_name;
        Object.keys(ASSETS).forEach(key => {
          const def = ASSETS[key];
          const asset = assets.find(a => a.name.toLowerCase().endsWith(def.end) && /^nexo-v\d/i.test(a.name));
          if (!asset) return;
          const href = (preferR2 && tag) ? releaseUrl(tag, def, asset.name) : asset.browser_download_url;
          setLink(key, href, asset.name);
          setMeta(key, asset.name, asset.size, asset.download_count);
        });
        if (tag) {
          document.querySelectorAll('[data-dynamic-version]').forEach(el => el.textContent = tag);
        }
      };

      const verifyAndApplyRelease = (release) => {
        if (!release || !release.tag_name) return;
        if (r2Tag && release.tag_name === r2Tag) {
          applyRelease(release, true);
          return;
        }
        const probe = (release.assets || []).find(a => a.name.toLowerCase().endsWith('-universal.apk') && /^nexo-v\d/i.test(a.name));
        if (!probe) { applyRelease(release, false); return; }
        fetch(releaseUrl(release.tag_name, ASSETS.android, probe.name), { method: 'HEAD' })
          .then(res => applyRelease(release, res.ok))
          .catch(() => applyRelease(release, false));
      };

      const fetchLatestRelease = () =>
        fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } })
          .then(res => res.ok ? res.json() : Promise.reject(new Error('GitHub ' + res.status)))
          .then(data => {
            const slim = {
              tag_name: data.tag_name,
              assets: (data.assets || []).map(a => ({ name: a.name, size: a.size, download_count: a.download_count, browser_download_url: a.browser_download_url }))
            };
            try { localStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), data: slim })); } catch (e) { /* sin almacenamiento */ }
            verifyAndApplyRelease(slim);
          })
          .catch(err => console.warn('No se pudo consultar la última versión en GitHub; se usan los enlaces de R2.', err));

      const manifestReady = fetch('version.json', { cache: 'no-cache' })
        .then(res => res.ok ? res.json() : null)
        .then(data => { if (data) applyVersionJson(data); })
        .catch(() => { /* sin version.json local */ });

      const CACHE = 'nexo.release.v3';
      let cachedRelease = null;
      try {
        const cached = JSON.parse(localStorage.getItem(CACHE) || 'null');
        if (cached && Date.now() - cached.at < 30 * 60 * 1000) cachedRelease = cached.data;
      } catch (e) { /* sin almacenamiento */ }

      manifestReady.then(() => {
        if (cachedRelease && (!r2Tag || cachedRelease.tag_name === r2Tag)) {
          verifyAndApplyRelease(cachedRelease);
          return;
        }
        return fetchLatestRelease();
      });
    },

    /* Aviso en navegadores embebidos de Android (Instagram, TikTok, Facebook,
       WhatsApp, Messenger), que suelen bloquear descargas de archivos APK. */
    initWebViewNotice: function () {
      if (this.os !== 'android') return;
      const ua = navigator.userAgent || '';
      const isInApp = /\b(FBAN|FBAV|FB_IAB|Instagram|TikTok|BytedanceWebview|musical_ly|Line\/|Snapchat|WhatsApp)\b|; wv\)/i.test(ua);
      if (!isInApp) return;

      const target = document.getElementById('hero-download-actions') || document.querySelector('.split-content') || document.querySelector('main');
      if (!target) return;

      const intentUrl = `intent://${location.host}${location.pathname}${location.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(location.href)};end`;
      const banner = document.createElement('div');
      banner.className = 'notice warning webview-notice';
      banner.setAttribute('role', 'status');
      banner.innerHTML =
        '<p><strong>Estás en el navegador interno de una app.</strong> Si la descarga del APK no inicia o falla, ábrela en Chrome.</p>' +
        `<p style="margin-top:0.75rem"><a href="${intentUrl}" class="btn btn-secondary btn-sm">Abrir en Chrome</a></p>`;

      if (target.id === 'hero-download-actions' && target.parentNode) {
        target.parentNode.insertBefore(banner, target);
      } else {
        target.insertBefore(banner, target.firstChild);
      }
    },

    detectOS: function () {
      const ua = navigator.userAgent || '';
      const touchMac = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1; // iPad con iPadOS
      if (/iPhone|iPad|iPod/i.test(ua) || touchMac) return 'ios';
      if (/Android/i.test(ua) || /CrOS/i.test(ua)) return 'android';
      if (/Windows/i.test(ua)) return 'windows';
      if (/Macintosh|Mac OS X/i.test(ua)) return 'macos';
      if (/Linux|X11/i.test(ua)) return 'linux';
      return 'unknown';
    },

    /* Botones según el sistema de quien visita. */
    renderPlatformButtons: function () {
      const os = this.os;
      const PLATFORM = {
        android: { key: 'android', text: 'Descargar para Android', meta: 'APK' },
        windows: { key: 'windows', text: 'Descargar para Windows', meta: 'Instalador' },
        macos:   { key: 'macos',   text: 'Descargar para macOS',   meta: 'ZIP' },
        linux:   { key: 'linux',   text: 'Descargar para Linux',   meta: 'tar.gz' }
      };
      const SECOND = { android: 'windows', windows: 'android', macos: 'windows', linux: 'android', unknown: 'windows' };

      // Botón "Descargar" de la cabecera en todas las páginas
      document.querySelectorAll('.nav-cta').forEach(a => {
        if (os === 'ios') { a.setAttribute('href', 'downloads.html'); a.removeAttribute('data-dynamic-dl'); }
        else if (PLATFORM[os]) a.setAttribute('data-dynamic-dl', PLATFORM[os].key);
      });

      const box = document.getElementById('hero-download-actions');
      if (!box) return;
      const [first, second] = box.querySelectorAll('a.btn');
      if (!first || !second) return;

      if (os === 'ios') {
        const note = document.createElement('p');
        note.className = 'platform-note';
        note.textContent = 'Nexo todavía no está disponible para iPhone ni iPad. Puedes usarlo en Android, Windows, macOS o Linux.';
        box.insertBefore(note, first);
        first.remove();
        second.removeAttribute('data-dynamic-dl');
        second.setAttribute('href', 'downloads.html');
        second.innerHTML = 'Ver todas las descargas';
        return;
      }

      const set = (a, p) => {
        a.setAttribute('data-dynamic-dl', p.key);
        a.innerHTML = `${p.text}\n<span class="btn-meta" data-dynamic-meta="${p.key}">${p.meta}</span>`;
      };
      const main = PLATFORM[os] || PLATFORM.android;
      set(first, main);
      set(second, PLATFORM[SECOND[os] || 'windows']);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => NexoApp.init());
  } else {
    NexoApp.init();
  }
})();

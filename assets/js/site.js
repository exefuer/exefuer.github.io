(() => {
  'use strict';

  const root = document.documentElement;
  const storageKey = 'exefuer.theme';
  const themeToggle = document.getElementById('theme-toggle');
  const themeStateLabel = document.getElementById('theme-state-label');
  const themeColorMeta = document.getElementById('theme-color-meta');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  const isTheme = (value) => value === 'dark' || value === 'light';

  function readSavedTheme() {
    try {
      const saved = localStorage.getItem(storageKey);
      return isTheme(saved) ? saved : null;
    } catch (error) {
      return null;
    }
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem(storageKey, theme);
    } catch (error) {
      // Storage can be unavailable in private or file contexts; the page still works.
    }
  }

  function syncThemeUI(theme) {
    const isDark = theme === 'dark';
    root.dataset.theme = theme;

    if (themeToggle) {
      themeToggle.setAttribute('aria-checked', String(isDark));
    }

    if (themeStateLabel) {
      themeStateLabel.textContent = isDark ? '黑夜' : '白天';
    }

    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', isDark ? '#161616' : '#FFFFFF');
    }
  }

  function applyTheme(theme, options = {}) {
    const normalized = isTheme(theme) ? theme : 'light';
    const shouldPersist = options.persist === true;
    const shouldAnimate = options.animate === true;

    const commit = () => {
      if (shouldPersist) saveTheme(normalized);
      syncThemeUI(normalized);
    };

    if (root.dataset.theme === normalized) {
      commit();
      return;
    }

    const canUseViewTransition =
      shouldAnimate &&
      themeToggle &&
      !reduceMotion.matches &&
      typeof document.startViewTransition === 'function';

    if (canUseViewTransition) {
      const rect = themeToggle.getBoundingClientRect();
      const x = Math.round(rect.left + rect.width / 2);
      const y = Math.round(rect.top + rect.height / 2);
      const radius = Math.ceil(
        Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y)
        )
      );

      root.style.setProperty('--theme-origin-x', `${x}px`);
      root.style.setProperty('--theme-origin-y', `${y}px`);
      root.style.setProperty('--theme-origin-r', `${radius}px`);

      try {
        const transition = document.startViewTransition(commit);
        if (transition && transition.finished && typeof transition.finished.catch === 'function') {
          transition.finished.catch(() => {});
        }
        return;
      } catch (error) {
        // Fall through to an immediate theme change.
      }
    }

    commit();
  }

  // ---------------------------------------------------------------------------
  // Day / night switch
  // ---------------------------------------------------------------------------

  // Miuix Console ripple feedback for elements carrying [data-ripple].
  if (typeof MxRipple !== 'undefined' && typeof MxRipple.init === 'function') {
    try {
      MxRipple.init();
    } catch (error) {
      // Ripple is an enhancement; navigation and theme switching still work.
    }
  }

  const initialTheme = root.dataset.theme === 'dark' ? 'dark' : 'light';
  syncThemeUI(initialTheme);

  let toggleController = null;

  if (themeToggle && window.ExefuerDayNightToggle) {
    try {
      toggleController = window.ExefuerDayNightToggle.mount(themeToggle, {
        initialTheme,
        onThemeChange(nextTheme) {
          applyTheme(nextTheme, { persist: true, animate: true });
        }
      });
    } catch (error) {
      toggleController = null;
    }
  }

  // A graceful fallback if the visual component could not be mounted.
  if (themeToggle && !toggleController) {
    themeToggle.addEventListener('click', () => {
      const nextTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(nextTheme, { persist: true, animate: true });
    });
  }

  // Follow the operating system only while the visitor has not made a choice.
  const handleSystemThemeChange = (event) => {
    if (readSavedTheme()) return;
    const nextTheme = event.matches ? 'dark' : 'light';
    if (toggleController) toggleController.setTheme(nextTheme);
    applyTheme(nextTheme);
  };

  if (typeof systemTheme.addEventListener === 'function') {
    systemTheme.addEventListener('change', handleSystemThemeChange);
  }

  // Keep multiple open tabs in sync when localStorage is shared.
  window.addEventListener('storage', (event) => {
    if (event.key !== storageKey) return;
    const nextTheme = isTheme(event.newValue)
      ? event.newValue
      : (systemTheme.matches ? 'dark' : 'light');
    if (toggleController) toggleController.setTheme(nextTheme);
    applyTheme(nextTheme);
  });

  // ---------------------------------------------------------------------------
  // Live watch face — local time, date and a seconds progress ring
  // ---------------------------------------------------------------------------

  const clock = {
    hours: document.getElementById('watch-hours'),
    minutes: document.getElementById('watch-minutes'),
    seconds: document.getElementById('watch-seconds'),
    date: document.getElementById('watch-date'),
    ring: document.getElementById('watch-progress')
  };

  if (clock.hours && clock.minutes && clock.seconds && clock.date && clock.ring) {
    const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    const pad = (value) => String(value).padStart(2, '0');
    const ringCircumference = 2 * Math.PI * 46;
    let clockTimer = 0;

    const tick = () => {
      const now = new Date();
      clock.hours.textContent = pad(now.getHours());
      clock.minutes.textContent = pad(now.getMinutes());
      clock.seconds.textContent = pad(now.getSeconds());
      clock.date.textContent = `${now.getMonth() + 1}月${now.getDate()}日 · ${weekdays[now.getDay()]}`;

      const secondProgress = (now.getSeconds() + now.getMilliseconds() / 1000) / 60;
      clock.ring.style.strokeDasharray = String(ringCircumference);
      clock.ring.style.strokeDashoffset = String(ringCircumference * (1 - secondProgress));
    };

    const scheduleTick = () => {
      const delay = reduceMotion.matches ? 30000 : (1000 - (Date.now() % 1000) + 16);
      clockTimer = window.setTimeout(() => {
        tick();
        scheduleTick();
      }, delay);
    };

    tick();
    scheduleTick();

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        window.clearTimeout(clockTimer);
        tick();
        scheduleTick();
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Header state, reveal-on-scroll and dynamic year
  // ---------------------------------------------------------------------------

  const header = document.getElementById('site-header');
  if (header) {
    const updateHeader = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 14);
    };
    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
  }

  function setupReveal() {
    if (reduceMotion.matches || !('IntersectionObserver' in window)) return;

    const targets = Array.from(document.querySelectorAll('[data-reveal]'));
    if (!targets.length) return;

    root.classList.add('reveal-ready');

    try {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, {
        rootMargin: '0px 0px -8% 0px',
        threshold: 0.06
      });

      targets.forEach((target) => {
        let delay = 0;
        if (target.classList.contains('project') && target.parentElement) {
          const siblings = Array.from(target.parentElement.children);
          delay = Math.max(0, siblings.indexOf(target)) * 70;
        }
        target.style.setProperty('--reveal-delay', `${delay}ms`);
        observer.observe(target);
      });
    } catch (error) {
      root.classList.remove('reveal-ready');
    }
  }

  setupReveal();

  const year = document.getElementById('footer-year');
  if (year) {
    year.textContent = String(new Date().getFullYear());
  }
})();

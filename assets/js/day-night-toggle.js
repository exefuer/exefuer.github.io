/*
 * Day-night toggle button
 * Adapted from Xiumuzaidiao/Day-night-toggle-button (白天黑夜切换按钮 4.0)
 * https://github.com/Xiumuzaidiao/Day-night-toggle-button
 * Copyright (c) 2024 Xiumuzaidiao — ISC License (see LICENSE.txt alongside this project).
 *
 * The sun, clouds, stars, moon and pointer-follow behaviour follow the original demo.
 * This version exposes a small controller so the rest of the page can react to theme
 * changes, and lets the outer button provide native keyboard / switch semantics.
 */
(() => {
  'use strict';

  const LOCK_MS = 650;

  function mount(host, options = {}) {
    const widget = host.querySelector('.dn-widget');
    if (!widget) return null;

    const one = (selector) => widget.querySelector(selector);
    const all = (selector) => Array.from(widget.querySelectorAll(selector));

    const components = one('.dn-components');
    const mainButton = one('.dn-main-button');
    const daytimeBackground = all('.dn-daytime-background');
    const cloud = one('.dn-cloud');
    const cloudLight = one('.dn-cloud-light');
    const cloudList = all('.dn-cloud-son');
    const moon = all('.dn-moon');
    const stars = one('.dn-stars');
    const star = all('.dn-star');

    if (!components || !mainButton || !daytimeBackground.length) return null;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let theme = options.initialTheme === 'dark' ? 'dark' : 'light';
    let isClicked = false;
    let lockTimer = 0;

    function paint(themeName) {
      if (themeName === 'dark') {
        mainButton.style.transform = 'translateX(110em)';
        mainButton.style.backgroundColor = 'rgba(195, 200, 210, 1)';
        mainButton.style.boxShadow = '3em 3em 5em rgba(0, 0, 0, 0.5), inset -3em -5em 3em -3em rgba(0, 0, 0, 0.5), inset 4em 5em 2em -2em rgba(255, 255, 210, 1)';

        daytimeBackground[0].style.transform = 'translateX(110em)';
        if (daytimeBackground[1]) daytimeBackground[1].style.transform = 'translateX(80em)';
        if (daytimeBackground[2]) daytimeBackground[2].style.transform = 'translateX(50em)';

        if (cloud) cloud.style.transform = 'translateY(80em)';
        if (cloudLight) cloudLight.style.transform = 'translateY(80em)';
        components.style.backgroundColor = 'rgba(25, 30, 50, 1)';

        moon.forEach((moonPart) => {
          moonPart.style.opacity = '1';
        });

        if (stars) {
          stars.style.transform = 'translateY(-62.5em)';
          stars.style.opacity = '1';
        }
      } else {
        mainButton.style.transform = 'translateX(0)';
        mainButton.style.backgroundColor = 'rgba(255, 195, 35, 1)';
        mainButton.style.boxShadow = '3em 3em 5em rgba(0, 0, 0, 0.5), inset -3em -5em 3em -3em rgba(0, 0, 0, 0.5), inset 4em 5em 2em -2em rgba(255, 230, 80, 1)';

        daytimeBackground[0].style.transform = 'translateX(0)';
        if (daytimeBackground[1]) daytimeBackground[1].style.transform = 'translateX(0)';
        if (daytimeBackground[2]) daytimeBackground[2].style.transform = 'translateX(0)';

        if (cloud) cloud.style.transform = 'translateY(10em)';
        if (cloudLight) cloudLight.style.transform = 'translateY(10em)';
        components.style.backgroundColor = 'rgba(70, 133, 192, 1)';

        moon.forEach((moonPart) => {
          moonPart.style.opacity = '0';
        });

        if (stars) {
          stars.style.transform = 'translateY(-125em)';
          stars.style.opacity = '0';
        }
      }
    }

    function setTheme(nextTheme, notify = false) {
      const normalized = nextTheme === 'dark' ? 'dark' : 'light';
      const changed = normalized !== theme;
      theme = normalized;
      paint(theme);

      if (notify && changed && typeof options.onThemeChange === 'function') {
        options.onThemeChange(theme);
      }

      return changed;
    }

    host.addEventListener('click', () => {
      setTheme(theme === 'dark' ? 'light' : 'dark', true);
      isClicked = true;
      window.clearTimeout(lockTimer);
      lockTimer = window.setTimeout(() => {
        isClicked = false;
      }, LOCK_MS);
    });

    function handleMouseMove() {
      if (isClicked || reduceMotion.matches) return;

      if (theme === 'dark') {
        mainButton.style.transform = 'translateX(100em)';
        daytimeBackground[0].style.transform = 'translateX(100em)';
        if (daytimeBackground[1]) daytimeBackground[1].style.transform = 'translateX(73em)';
        if (daytimeBackground[2]) daytimeBackground[2].style.transform = 'translateX(46em)';

        if (star[0]) {
          star[0].style.top = '10em';
          star[0].style.left = '36em';
        }
        if (star[1]) {
          star[1].style.top = '40em';
          star[1].style.left = '87em';
        }
        if (star[2]) {
          star[2].style.top = '26em';
          star[2].style.left = '16em';
        }
        if (star[3]) {
          star[3].style.top = '38em';
          star[3].style.left = '63em';
        }
        if (star[4]) {
          star[4].style.top = '20.5em';
          star[4].style.left = '72em';
        }
        if (star[5]) {
          star[5].style.top = '51.5em';
          star[5].style.left = '35em';
        }
      } else {
        mainButton.style.transform = 'translateX(10em)';
        daytimeBackground[0].style.transform = 'translateX(10em)';
        if (daytimeBackground[1]) daytimeBackground[1].style.transform = 'translateX(7em)';
        if (daytimeBackground[2]) daytimeBackground[2].style.transform = 'translateX(4em)';

        const positions = [
          ['-24em', '10em'],
          ['-12em', '-27em'],
          ['17em', '-43em'],
          ['46em', '-39em'],
          ['70em', '-65em'],
          ['109em', '-54em']
        ];
        positions.forEach((position, index) => {
          if (cloudList[index]) {
            cloudList[index].style.right = position[0];
            cloudList[index].style.bottom = position[1];
          }
        });
      }
    }

    function handleMouseOut() {
      if (isClicked || reduceMotion.matches) return;

      if (theme === 'dark') {
        mainButton.style.transform = 'translateX(110em)';
        daytimeBackground[0].style.transform = 'translateX(110em)';
        if (daytimeBackground[1]) daytimeBackground[1].style.transform = 'translateX(80em)';
        if (daytimeBackground[2]) daytimeBackground[2].style.transform = 'translateX(50em)';

        const starPositions = [
          ['11em', '39em'],
          ['39em', '91em'],
          ['26em', '19em'],
          ['37em', '66em'],
          ['21em', '75em'],
          ['51em', '38em']
        ];
        starPositions.forEach((position, index) => {
          if (star[index]) {
            star[index].style.top = position[0];
            star[index].style.left = position[1];
          }
        });
      } else {
        mainButton.style.transform = 'translateX(0em)';
        daytimeBackground[0].style.transform = 'translateX(0em)';
        if (daytimeBackground[1]) daytimeBackground[1].style.transform = 'translateX(0em)';
        if (daytimeBackground[2]) daytimeBackground[2].style.transform = 'translateX(0em)';

        const positions = [
          ['-20em', '10em'],
          ['-10em', '-25em'],
          ['20em', '-40em'],
          ['50em', '-35em'],
          ['75em', '-60em'],
          ['110em', '-50em'],
          ['-20em', '10em'],
          ['-10em', '-25em'],
          ['20em', '-40em'],
          ['50em', '-35em'],
          ['75em', '-60em'],
          ['110em', '-50em']
        ];
        positions.forEach((position, index) => {
          if (cloudList[index]) {
            cloudList[index].style.right = position[0];
            cloudList[index].style.bottom = position[1];
          }
        });
      }
    }

    // Listen on the fixed switch button rather than the moving sun/moon knob.
    // The knob itself slides under the cursor; listening on it causes a synthetic
    // mouseout/mouseover loop in some browsers and the hover nudge never settles.
    host.addEventListener('mousemove', handleMouseMove);
    host.addEventListener('mouseleave', handleMouseOut);

    if (!reduceMotion.matches) {
      const randomDirection = () => (Math.random() < 0.5 ? '2em' : '-2em');
      window.setInterval(() => {
        cloudList.forEach((cloudSon) => {
          cloudSon.style.transform = `translate(${randomDirection()}, ${randomDirection()})`;
        });
      }, 1000);
    }

    // Paint the real initial state before transitions are switched on, so a saved
    // dark theme does not animate from day to night during page load.
    widget.classList.add('dn-no-transition');
    setTheme(theme, false);
    void widget.offsetWidth;
    window.requestAnimationFrame(() => {
      widget.classList.remove('dn-no-transition');
    });

    return {
      setTheme(nextTheme) {
        setTheme(nextTheme, false);
      },
      getTheme() {
        return theme;
      }
    };
  }

  window.ExefuerDayNightToggle = { mount };
})();

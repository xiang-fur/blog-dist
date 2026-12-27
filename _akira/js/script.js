/**
 * Akira for Astro — client interactions
 * Ported from Akira Ghost theme (src/js/script.js) by Yale Ling.
 */
(function () {
  'use strict';

  function storageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {}
  }

  function storageRemove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (e) {}
  }

  function init() {
    var html = document.documentElement;

    /* ========================================================================
       Menu (original Akira top-sliding dropdown + overlay)
       ======================================================================== */
    var navMenu = document.querySelector('.nav-menu');
    var navClose = document.querySelector('.nav-close');

    function toggleMenu(e) {
      if (e) e.preventDefault();
      html.classList.toggle('menu-active');
    }

    function closeMenu() {
      html.classList.remove('menu-active');
    }

    if (navMenu) {
      navMenu.addEventListener('click', toggleMenu);
      navMenu.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') toggleMenu(e);
      });
    }
    if (navClose) navClose.addEventListener('click', closeMenu);

    window.addEventListener('resize', closeMenu, { passive: true });
    window.addEventListener('orientationchange', closeMenu);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && html.classList.contains('menu-active')) {
        closeMenu();
      }
    });

    /* ========================================================================
       Parallax Cover (original Akira 0.25x cover scroll)
       ======================================================================== */
    var cover = document.querySelector('.cover');
    if (cover) {
      var coverHeight = cover.offsetHeight;
      var coverTicking = false;

      function updateParallax() {
        var scrollTop = window.scrollY || html.scrollTop || 0;
        var coverPosition = scrollTop > 0 ? Math.floor(scrollTop * 0.25) : 0;
        cover.style.transform = 'translate3d(0, ' + coverPosition + 'px, 0)';
        if (scrollTop < coverHeight) {
          html.classList.add('cover-active');
        } else {
          html.classList.remove('cover-active');
        }
      }

      function onCoverScroll() {
        if (!coverTicking) {
          coverTicking = true;
          window.requestAnimationFrame(function () {
            updateParallax();
            coverTicking = false;
          });
        }
      }

      function onCoverResize() {
        coverHeight = cover.offsetHeight;
        onCoverScroll();
      }

      updateParallax();
      window.addEventListener('scroll', onCoverScroll, { passive: true });
      window.addEventListener('resize', onCoverResize, { passive: true });
      window.addEventListener('orientationchange', onCoverResize);
    }

    /* ========================================================================
       Theme Switcher (original Akira 3-state System -> Dark -> Light)
       ======================================================================== */
    var themeToggle = document.querySelector('.js-theme');
    var themeText = themeToggle ? themeToggle.querySelector('.theme-text') : null;

    function applySystemTheme() {
      html.classList.remove('theme-dark', 'theme-light');
      storageRemove('akira_theme');
      if (themeText) {
        themeText.textContent = themeToggle.getAttribute('data-system');
      }
    }

    function applyDarkTheme() {
      html.classList.remove('theme-light');
      html.classList.add('theme-dark');
      storageSet('akira_theme', 'dark');
      if (themeText) {
        themeText.textContent = themeToggle.getAttribute('data-dark');
      }
    }

    function applyLightTheme() {
      html.classList.remove('theme-dark');
      html.classList.add('theme-light');
      storageSet('akira_theme', 'light');
      if (themeText) {
        themeText.textContent = themeToggle.getAttribute('data-light');
      }
    }

    if (themeToggle) {
      switch (storageGet('akira_theme')) {
        case 'dark':
          applyDarkTheme();
          break;
        case 'light':
          applyLightTheme();
          break;
        default:
          applySystemTheme();
          break;
      }

      themeToggle.addEventListener('click', function (e) {
        e.preventDefault();
        if (!html.classList.contains('theme-dark') && !html.classList.contains('theme-light')) {
          applyDarkTheme();
        } else if (html.classList.contains('theme-dark')) {
          applyLightTheme();
        } else {
          applySystemTheme();
        }
      });
    }

    /* ========================================================================
       Post Content: Heti CJK Typography, Code Block Line Numbers & Progress Bar
       ======================================================================== */
    var postContent = document.querySelector('.post-content');
    if (postContent) {
      // CJK typesetting enhancement via heti-addon.js (synced from xiang-fur/akira)
      if (typeof window.Heti === 'function') {
        var skipSelectors = [
          'pre',
          'code',
          'kbd',
          'samp',
          'form',
          'input',
          'button',
          'select',
          'textarea',
          '.astro-code',
          '.lines'
        ];
        postContent.querySelectorAll(skipSelectors.join(',')).forEach(function (el) {
          el.classList.add('heti-skip');
        });
        try {
          new window.Heti('.post-content').autoSpacing();
          postContent.classList.add('heti-ready');
        } catch (e) {
          // Gracefully fall back to native CSS text-autospace / text-spacing-trim
        }
      }

      // Original Akira line number gutter for Shiki code blocks
      var codeBlocks = postContent.querySelectorAll('pre code');
      codeBlocks.forEach(function (codeBlock) {
        var pre = codeBlock.parentNode;
        if (!pre || pre.querySelector('.lines')) return;
        if (codeBlock.classList.contains('language-text') || pre.getAttribute('data-language') === 'plaintext') {
          codeBlock.classList.add('language-text');
          return;
        }
        var rawText = codeBlock.textContent || '';
        var lineCount = rawText.replace(/\n$/, '').split('\n').length;
        if (lineCount > 0) {
          var fragment = document.createDocumentFragment();
          var linesContainer = document.createElement('div');
          linesContainer.className = 'lines';
          for (var i = 1; i <= lineCount; i++) {
            var span = document.createElement('span');
            span.className = 'line';
            span.setAttribute('aria-hidden', 'true');
            span.textContent = String(i);
            fragment.appendChild(span);
          }
          linesContainer.appendChild(fragment);
          pre.appendChild(linesContainer);
        }
      });

      // Reading progress bar (GPU-composited via scaleX)
      var progressBar = document.querySelector('.progress-bar');
      var progressContainer = document.querySelector('.progress-container');
      if (progressBar && progressContainer) {
        var progressTicking = false;

        function updateReadingProgress() {
          var rect = postContent.getBoundingClientRect();
          var scrollTop = window.scrollY || html.scrollTop || 0;
          var postBottom = rect.top + scrollTop + postContent.offsetHeight;
          var viewportHeight = window.innerHeight;
          var denominator = postBottom - viewportHeight + viewportHeight / 3;
          var progress = denominator > 0
            ? 100 - (((postBottom - (scrollTop + viewportHeight) + viewportHeight / 3) / denominator) * 100)
            : 100;
          var clamped = Math.max(0, Math.min(progress, 100));

          progressBar.style.transform = 'scaleX(' + (clamped / 100) + ')';
          if (progress > 100) {
            progressContainer.classList.add('complete');
          } else {
            progressContainer.classList.remove('complete');
          }
        }

        function onProgressUpdate() {
          if (!progressTicking) {
            progressTicking = true;
            window.requestAnimationFrame(function () {
              updateReadingProgress();
              progressTicking = false;
            });
          }
        }

        updateReadingProgress();
        window.addEventListener('scroll', onProgressUpdate, { passive: true });
        window.addEventListener('resize', onProgressUpdate, { passive: true });
        window.addEventListener('orientationchange', onProgressUpdate);
      }
    }

    /* ========================================================================
       Native Web Share Button (with clipboard copy fallback)
       ======================================================================== */
    var shareButton = document.getElementById('share-button');
    var shareFeedback = document.getElementById('share-feedback');
    if (shareButton) {
      shareButton.addEventListener('click', function () {
        var title = shareButton.getAttribute('data-title') || document.title;
        var url = shareButton.getAttribute('data-url') || window.location.href;
        if (typeof navigator.share === 'function') {
          navigator.share({ title: title, url: url }).catch(function () {});
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () {
            if (shareFeedback) {
              shareFeedback.textContent = '已複製連結';
              window.setTimeout(function () { shareFeedback.textContent = ''; }, 2000);
            }
          }).catch(function () {});
        }
      });
    }

    /* ========================================================================
       Optional Lazy Comments (Disqus / Gitalk)
       ======================================================================== */
    var externalComments = document.getElementById('post-comments-external');
    var showCommentsBtn = document.getElementById('show-comments');
    if (externalComments && showCommentsBtn) {
      var disqusShortname = externalComments.getAttribute('data-disqus') || '';
      var gitalkRaw = externalComments.getAttribute('data-gitalk') || '';
      if (disqusShortname || gitalkRaw) {
        externalComments.hidden = false;
        showCommentsBtn.addEventListener('click', function () {
          externalComments.classList.add('activated');
          if (disqusShortname) {
            var s = document.createElement('script');
            s.src = 'https://' + encodeURIComponent(disqusShortname) + '.disqus.com/embed.js';
            s.async = true;
            s.setAttribute('data-timestamp', String(Date.now()));
            document.head.appendChild(s);
          } else if (gitalkRaw) {
            try {
              var cfg = JSON.parse(gitalkRaw);
              var css = document.createElement('link');
              css.rel = 'stylesheet';
              css.href =
                externalComments.getAttribute('data-gitalk-css') ||
                '/assets/css/gitalk.css';
              document.head.appendChild(css);
              var js = document.createElement('script');
              js.src = 'https://cdn.jsdelivr.net/npm/gitalk@1/dist/gitalk.min.js';
              js.onload = function () {
                if (typeof window.Gitalk === 'function') {
                  var gt = new window.Gitalk(Object.assign({}, cfg, { id: window.location.pathname }));
                  gt.render('gitalk-container');
                }
              };
              document.head.appendChild(js);
            } catch (e) {}
          }
        }, { once: true });
      }
    }

    /* ========================================================================
       Interactive Static Search Modal (<dialog>, Ctrl/Cmd + K)
       ======================================================================== */
    var dialog = document.getElementById('akira-search-dialog');
    var searchInput = document.getElementById('akira-search-input');
    var searchResults = document.getElementById('akira-search-results');
    var searchClose = document.getElementById('akira-search-close');
    var searchIndex = null;

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function loadSearchIndex() {
      if (searchIndex) return Promise.resolve(searchIndex);
      return fetch('/search.json')
        .then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        })
        .then(function (data) {
          searchIndex = Array.isArray(data) ? data : [];
          return searchIndex;
        })
        .catch(function () { return []; });
    }

    function renderSearch(query) {
      if (!searchResults) return;
      var q = query.trim().toLowerCase();
      if (!q) {
        searchResults.innerHTML = '<li class="akira-search-empty">輸入關鍵字搜尋標題、標籤或摘要</li>';
        return;
      }
      var hits = (searchIndex || []).filter(function (item) {
        var hay = (item.title + ' ' + (item.description || '') + ' ' + (item.tags || []).join(' ')).toLowerCase();
        return hay.indexOf(q) !== -1;
      });
      if (!hits.length) {
        searchResults.innerHTML = '<li class="akira-search-empty">找不到符合「' + escapeHtml(query) + '」的文章</li>';
        return;
      }
      searchResults.innerHTML = hits.map(function (item) {
        var tags = (item.tags || []).length ? ' · # ' + item.tags.join(' ') : '';
        return (
          '<li class="akira-search-item">' +
            '<a href="' + escapeHtml(item.url) + '">' +
              '<div class="akira-search-title">' + escapeHtml(item.title) + '</div>' +
              '<div class="akira-search-meta">' + escapeHtml(item.date) + escapeHtml(tags) + '</div>' +
              (item.description ? '<div class="akira-search-excerpt">' + escapeHtml(item.description) + '</div>' : '') +
            '</a>' +
          '</li>'
        );
      }).join('');
    }

    function openSearch(e) {
      if (e) e.preventDefault();
      if (!dialog || typeof dialog.showModal !== 'function') return;
      closeMenu();
      dialog.showModal();
      if (searchInput) searchInput.focus();
      loadSearchIndex().then(function () {
        if (searchInput) renderSearch(searchInput.value);
      });
    }

    document.querySelectorAll('.js-search-open').forEach(function (el) {
      el.addEventListener('click', openSearch);
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') openSearch(e);
      });
    });

    if (searchClose && dialog) {
      searchClose.addEventListener('click', function () { dialog.close(); });
    }
    if (dialog) {
      dialog.addEventListener('click', function (e) {
        if (e.target === dialog) dialog.close();
      });
    }
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        loadSearchIndex().then(function () { renderSearch(searchInput.value); });
      });
    }
    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (dialog && dialog.open) {
          dialog.close();
        } else {
          openSearch();
        }
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

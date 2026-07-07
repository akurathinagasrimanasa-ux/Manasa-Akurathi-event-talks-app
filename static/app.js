/* ====================================================
   BigQuery Release Notes — app.js
   ==================================================== */

(function () {
  'use strict';

  // ── DOM refs ──────────────────────────────────────
  const refreshBtn      = document.getElementById('refresh-btn');
  const refreshIcon     = document.getElementById('refresh-icon');
  const spinnerIcon     = document.getElementById('spinner-icon');
  const refreshLabel    = document.getElementById('refresh-label');
  const entryCount      = document.getElementById('entry-count');
  const loadingState    = document.getElementById('loading-state');
  const errorState      = document.getElementById('error-state');
  const errorMessage    = document.getElementById('error-message');
  const emptyState      = document.getElementById('empty-state');
  const notesGrid       = document.getElementById('notes-grid');
  const lastUpdatedEl   = document.getElementById('last-updated');
  const lastUpdatedText = document.getElementById('last-updated-text');
  const filterBar       = document.getElementById('filter-bar');
  const searchInput     = document.getElementById('search-input');
  const filterTags      = document.querySelectorAll('.filter-tag');
  const retryBtn        = document.getElementById('retry-btn');

  // Modal
  const tweetModal   = document.getElementById('tweet-modal');
  const tweetTextarea = document.getElementById('tweet-text');
  const charCount    = document.getElementById('char-count');
  const charWarning  = document.getElementById('char-warning');
  const tweetLink    = document.getElementById('tweet-link');
  const modalClose   = document.getElementById('modal-close');
  const modalCancel  = document.getElementById('modal-cancel');

  // ── State ─────────────────────────────────────────
  let allEntries   = [];
  let activeFilter = 'all';
  let searchQuery  = '';

  // ── Helpers ───────────────────────────────────────
  function show(el) { el.classList.remove('hidden'); }
  function hide(el) { el.classList.add('hidden'); }

  function setLoading(loading) {
    refreshBtn.disabled = loading;
    if (loading) {
      hide(refreshIcon);
      show(spinnerIcon);
      refreshLabel.textContent = 'Loading…';
    } else {
      show(refreshIcon);
      hide(spinnerIcon);
      refreshLabel.textContent = 'Refresh';
    }
  }

  function stripHtml(html) {
    const div = document.createElement('div');
    div.innerHTML = html;
    return div.textContent || div.innerText || '';
  }

  function truncate(str, max = 180) {
    str = str.trim();
    return str.length > max ? str.slice(0, max).trimEnd() + '…' : str;
  }

  function tagClass(tag) {
    const map = {
      FEATURE: 'tag-feature',
      FIX: 'tag-fix',
      ANNOUNCEMENT: 'tag-announcement',
      CHANGED: 'tag-changed',
      DEPRECATED: 'tag-deprecated',
      ISSUE: 'tag-fix',
      SECURITY: 'tag-announcement',
    };
    return map[tag] || 'tag-default';
  }

  // ── Rendering ─────────────────────────────────────
  function buildCard(entry, index) {
    const card = document.createElement('article');
    card.className = 'note-card';
    card.style.animationDelay = `${Math.min(index * 40, 400)}ms`;

    // Tags HTML
    const tagsHtml = entry.categories.length > 0
      ? entry.categories.map(t =>
          `<span class="tag ${tagClass(t)}">${t}</span>`
        ).join('')
      : '<span class="tag tag-default">Update</span>';

    // Link button (only if link exists)
    const linkBtn = entry.link
      ? `<a href="${entry.link}" target="_blank" rel="noopener noreferrer" class="card-link-btn" title="View docs">
           <svg class="btn-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
             <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
             <polyline points="15 3 21 3 21 9"></polyline>
             <line x1="10" y1="14" x2="21" y2="3"></line>
           </svg>
           Docs
         </a>`
      : '';

    const plainSummary = stripHtml(entry.summary);

    card.innerHTML = `
      <div class="card-header">
        <h2 class="card-title">${escHtml(entry.title)}</h2>
        <span class="card-date">${escHtml(entry.published || entry.updated)}</span>
      </div>
      <div class="card-summary">${entry.summary || '<em>No description available.</em>'}</div>
      <div class="card-footer">
        <div class="card-tags">${tagsHtml}</div>
        <div class="card-actions">
          ${linkBtn}
          <button class="tweet-btn" title="Share on X (Twitter)" aria-label="Tweet this">
            <svg class="x-logo-inline" viewBox="0 0 24 24" fill="currentColor">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z"/>
            </svg>
            Share
          </button>
        </div>
      </div>
    `;

    // Tweet button click
    card.querySelector('.tweet-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      openTweetModal(entry.title, plainSummary, entry.link);
    });

    return card;
  }

  function escHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function renderEntries(entries) {
    notesGrid.innerHTML = '';
    if (entries.length === 0) {
      hide(notesGrid);
      show(emptyState);
      return;
    }
    hide(emptyState);
    show(notesGrid);
    entries.forEach((entry, i) => {
      notesGrid.appendChild(buildCard(entry, i));
    });
  }

  // ── Filtering ─────────────────────────────────────
  function applyFilters() {
    let filtered = allEntries;

    if (activeFilter !== 'all') {
      filtered = filtered.filter(e =>
        e.categories.map(c => c.toLowerCase()).includes(activeFilter)
      );
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(e =>
        e.title.toLowerCase().includes(q) ||
        stripHtml(e.summary).toLowerCase().includes(q)
      );
    }

    renderEntries(filtered);
    entryCount.textContent = `${filtered.length} / ${allEntries.length} entries`;
  }

  // ── Data fetching ─────────────────────────────────
  async function fetchNotes() {
    setLoading(true);
    hide(errorState);
    hide(emptyState);
    hide(notesGrid);
    hide(filterBar);
    hide(lastUpdatedEl);
    if (allEntries.length === 0) show(loadingState);

    try {
      const res = await fetch('/api/release-notes');
      const data = await res.json();

      if (!res.ok || data.status !== 'ok') {
        throw new Error(data.message || `HTTP ${res.status}`);
      }

      allEntries = data.entries || [];
      hide(loadingState);
      filterBar.classList.add('visible');
      show(entryCount);

      applyFilters();

      const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      lastUpdatedText.textContent = `Last refreshed at ${now} · ${allEntries.length} entries`;
      show(lastUpdatedEl);

    } catch (err) {
      hide(loadingState);
      errorMessage.textContent = err.message || 'Failed to load release notes.';
      show(errorState);
    } finally {
      setLoading(false);
    }
  }

  // ── Tweet modal ───────────────────────────────────
  function openTweetModal(title, summary, link) {
    const plainTitle   = title  || '';
    const plainSummary = truncate(stripHtml(summary), 100);
    const hashtags     = '#BigQuery #GoogleCloud #GCP';

    let tweet = `📢 ${plainTitle}\n\n${plainSummary}`;
    if (link) tweet += `\n\n${link}`;
    tweet += `\n\n${hashtags}`;

    // Trim to 280 if needed
    if (tweet.length > 280) {
      const overhead = `\n\n${link ? link + '\n\n' : ''}${hashtags}`.length;
      const titlePart = `📢 ${plainTitle}\n\n`;
      const maxBody = 280 - overhead - titlePart.length;
      const shortSummary = plainSummary.slice(0, maxBody).trimEnd() + '…';
      tweet = `${titlePart}${shortSummary}`;
      if (link) tweet += `\n\n${link}`;
      tweet += `\n\n${hashtags}`;
    }

    tweetTextarea.value = tweet;
    updateTweetLink();
    updateCharCount();

    show(tweetModal);
    tweetTextarea.focus();
  }

  function closeTweetModal() {
    hide(tweetModal);
    tweetTextarea.value = '';
  }

  function updateTweetLink() {
    const text = tweetTextarea.value;
    const url  = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    tweetLink.href = url;
  }

  function updateCharCount() {
    const len = tweetTextarea.value.length;
    charCount.textContent = `${len} / 280`;
    charCount.style.color = len > 280 ? 'var(--red)' : len > 250 ? 'var(--yellow)' : '';
    if (len > 280) {
      show(charWarning);
      tweetLink.style.pointerEvents = 'none';
      tweetLink.style.opacity = '0.5';
    } else {
      hide(charWarning);
      tweetLink.style.pointerEvents = '';
      tweetLink.style.opacity = '';
    }
  }

  // ── Event listeners ───────────────────────────────
  refreshBtn.addEventListener('click', fetchNotes);
  retryBtn.addEventListener('click', fetchNotes);

  filterTags.forEach(btn => {
    btn.addEventListener('click', () => {
      filterTags.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.filter;
      applyFilters();
    });
  });

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value.trim();
    applyFilters();
  });

  tweetTextarea.addEventListener('input', () => {
    updateCharCount();
    updateTweetLink();
  });

  modalClose.addEventListener('click', closeTweetModal);
  modalCancel.addEventListener('click', closeTweetModal);

  tweetModal.addEventListener('click', (e) => {
    if (e.target === tweetModal) closeTweetModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeTweetModal();
  });

  // Click on tweet link closes modal after a short delay
  tweetLink.addEventListener('click', () => {
    setTimeout(closeTweetModal, 400);
  });

  // ── Init ──────────────────────────────────────────
  fetchNotes();

})();

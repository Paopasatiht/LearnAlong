// State
let isActive = false;
let currentMode = 'vocab';
let debounceTimer = null;
let isSeeking = false;

// Detect when user drags the progress/timeline bar — ignore that pause
document.addEventListener('mousedown', (e) => {
  if (e.target.closest('.ytp-progress-bar-container')) {
    isSeeking = true;
  }
}, true);

document.addEventListener('mouseup', () => {
  setTimeout(() => { isSeeking = false; }, 500);
}, true);

// Transcript accumulator — collect lines as video plays
const transcriptLines = [];
let lastSeenSubtitle = '';

// Load toggle + mode state from storage
chrome.storage.local.get(['learnalong_active', 'learnalong_mode'], (data) => {
  isActive = data.learnalong_active ?? false;
  currentMode = data.learnalong_mode ?? 'vocab';
});

// Listen for changes from popup
chrome.storage.onChanged.addListener((changes) => {
  if (changes.learnalong_active) isActive = changes.learnalong_active.newValue;
  if (changes.learnalong_mode) currentMode = changes.learnalong_mode.newValue;
});

// Track subtitles continuously while video plays
function startTranscriptTracking() {
  setInterval(() => {
    const current = getCurrentSubtitle();
    if (current && current !== lastSeenSubtitle && current.trim().length > 3) {
      transcriptLines.push(current);
      lastSeenSubtitle = current;
    }
  }, 500);
}

// Attach pause/play listeners to YouTube video element
function attachToVideo() {
  const video = document.querySelector('video');
  if (!video) return;

  video.addEventListener('pause', async () => {
    console.log('[LearnAlong] pause fired, isActive:', isActive, 'isSeeking:', isSeeking);
    if (!isActive) return;
    if (video.ended) return;
    if (isSeeking) return;

    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(async () => {
      const subtitle = getCurrentSubtitle();
      console.log('[LearnAlong] subtitle:', JSON.stringify(subtitle));
      if (!subtitle || subtitle.trim().length < 5) return;

      const payload = {
        subtitle: subtitle,
        transcript: transcriptLines.join('\n'),
        video_title: document.title.replace(' - YouTube', ''),
        timestamp: Math.floor(video.currentTime),
        mode: currentMode,
      };

      showLoadingOverlay();
      console.log('[LearnAlong] sending to background...');

      chrome.runtime.sendMessage({ type: 'ANALYZE', payload }, (response) => {
        if (chrome.runtime.lastError) {
          console.error('[LearnAlong] runtime error:', chrome.runtime.lastError.message);
          showErrorOverlay(chrome.runtime.lastError.message);
          return;
        }
        if (!response.ok) {
          console.error('[LearnAlong] server error:', response.error);
          showErrorOverlay(response.error);
          return;
        }
        console.log('[LearnAlong] data:', response.data);
        if (currentMode === 'rapper') {
          showRapperOverlay(response.data, subtitle);
        } else {
          showResultOverlay(response.data, subtitle);
        }
      });
    }, 400);
  });

  video.addEventListener('play', () => {
    hideOverlay();
  });
}

// Read current subtitle from YouTube DOM
function getCurrentSubtitle() {
  const segments = document.querySelectorAll('.ytp-caption-segment');
  return Array.from(segments)
    .map((s) => s.textContent)
    .join(' ')
    .trim();
}

// ── Overlay helpers ──────────────────────────────────────────────

function getOrCreateCard() {
  let card = document.getElementById('learnalong-card');
  if (!card) {
    card = document.createElement('div');
    card.id = 'learnalong-card';
    document.body.appendChild(card);
  }
  return card;
}

function showLoadingOverlay() {
  const card = getOrCreateCard();
  card.innerHTML = `<div class="la-loading">LearnAlong กำลังคิด...</div>`;
  card.style.display = 'block';
}

function showResultOverlay(data, originalSubtitle) {
  const card = getOrCreateCard();

  const wordBlocks = (data.words || [])
    .map(
      (w) => `
      <div class="la-word-block">
        <div class="la-word-row">
          <span class="la-word">${w.word}</span>
          <span class="la-thai">${w.thai}</span>
        </div>
        <div class="la-definition">${w.definition}</div>
      </div>`
    )
    .join('');

  const speakingRows = (data.speaking_examples || [])
    .map(
      (s) => `
      <div class="la-speak-row">
        <div class="la-speak-en">${s.en}</div>
        <div class="la-speak-th">${s.th}</div>
      </div>`
    )
    .join('');

  const speakSection = speakingRows
    ? `<div class="la-speak-toggle">ถ้าจะพูดเอง <span class="la-speak-arrow">▼</span></div>
       <div class="la-speak-body" style="display:none">${speakingRows}</div>`
    : '';

  card.innerHTML = `
    <div class="la-header">
      <span class="la-badge">LearnAlong</span>
      <button class="la-close">✕</button>
    </div>
    <div class="la-subtitle">"${originalSubtitle}"</div>
    ${wordBlocks}
    <div class="la-divider"></div>
    <div class="la-explanation">${data.explanation}</div>
    ${speakSection}
  `;
  card.style.display = 'block';

  card.querySelector('.la-close').addEventListener('click', () => {
    card.style.display = 'none';
  });

  const toggle = card.querySelector('.la-speak-toggle');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const body = card.querySelector('.la-speak-body');
      const arrow = card.querySelector('.la-speak-arrow');
      const open = body.style.display === 'none';
      body.style.display = open ? 'block' : 'none';
      arrow.textContent = open ? '▲' : '▼';
    });
  }
}

function showErrorOverlay(msg) {
  const card = getOrCreateCard();
  card.innerHTML = `<div class="la-loading" style="color:#ff6b6b;">LearnAlong error: ${msg}</div>`;
  card.style.display = 'block';
}

function showRapperOverlay(data, originalSubtitle) {
  const card = getOrCreateCard();

  // Rhyming words with color badges
  const rhymeGroups = (data.rhyme_groups || [])
    .map((g) =>
      g.words.map((w) => `<span class="la-rhyme-pill" style="border-color:${g.color};color:${g.color}">${w}</span>`).join('')
    )
    .join('');

  // Suggested bars
  const bars = (data.your_bars || [])
    .map((b) => `<div class="la-bar">"${b}"</div>`)
    .join('');

  card.innerHTML = `
    <div class="la-header">
      <span class="la-badge" style="background:#9b59b6">🎤 Rapper</span>
      <button class="la-close">✕</button>
    </div>
    <div class="la-subtitle">"${originalSubtitle}"</div>
    <div class="la-rap-scheme">
      <span class="la-rap-label">Rhyme scheme</span>
      <span class="la-rap-value">${data.rhyme_scheme || '—'}</span>
    </div>
    <div class="la-pills" style="margin-bottom:8px">${rhymeGroups}</div>
    <div class="la-rap-note">${data.flow_notes || ''}</div>
    <div class="la-divider"></div>
    <div class="la-speak-toggle">บิดได้แบบนี้ <span class="la-speak-arrow">▼</span></div>
    <div class="la-speak-body" style="display:none">${bars}</div>
  `;
  card.style.display = 'block';

  card.querySelector('.la-close').addEventListener('click', () => {
    card.style.display = 'none';
  });

  const toggle = card.querySelector('.la-speak-toggle');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const body = card.querySelector('.la-speak-body');
      const arrow = card.querySelector('.la-speak-arrow');
      const open = body.style.display === 'none';
      body.style.display = open ? 'block' : 'none';
      arrow.textContent = open ? '▲' : '▼';
    });
  }
}

function hideOverlay() {
  const card = document.getElementById('learnalong-card');
  if (card) card.style.display = 'none';
}

// ── Bootstrap ────────────────────────────────────────────────────

function tryAttach() {
  const video = document.querySelector('video');
  if (video && !video.__la_attached) {
    video.__la_attached = true;
    attachToVideo();
    console.log('[LearnAlong] attached to video');
  }
}

startTranscriptTracking();
tryAttach();

const observer = new MutationObserver(tryAttach);
observer.observe(document.body, { childList: true, subtree: true });

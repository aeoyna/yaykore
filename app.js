/* ============================
   SwipeCard App - app.js
   ============================ */

// DOM HELPER (関数宣言により巻き上げ対応)
function $(id) {
  return document.getElementById(id);
}

// ============================================================
// DATA LAYER
// ============================================================

const STORAGE_KEY = 'swipecard_decks';
const EMOJIS = ['📚','🌍','🎵','🔬','🍎','✈️','🎓','💡','🏆','🌸','🎯','🧠','📝','🦊','🌊','🏠','🎭','🔥','💎','🚀'];

const SAMPLE_DECKS = [
  {
    id: 'deck_sample1',
    name: 'TOEIC 基本単語',
    emoji: '📚',
    createdAt: Date.now() - 86400000,
    learned: [],
    cards: [
      { id: 'c1', front: 'Accomplish', back: '達成する・成し遂げる', phonetic: '/əˈkɒmplɪʃ/', example: 'We accomplished our goal.' },
      { id: 'c2', front: 'Adjacent', back: '隣接した・近くの', phonetic: '/əˈdʒeɪsənt/', example: 'The office is adjacent to the park.' },
      { id: 'c3', front: 'Allocate', back: '割り当てる・配分する', phonetic: '/ˈæləkeɪt/', example: 'We need to allocate resources.' },
      { id: 'c4', front: 'Ambitious', back: '野心的な・意欲的な', phonetic: '/æmˈbɪʃəs/', example: 'She is an ambitious manager.' },
      { id: 'c5', front: 'Analyze', back: '分析する・解析する', phonetic: '/ˈænəlaɪz/', example: 'Please analyze the data.' },
      { id: 'c6', front: 'Beneficial', back: '有益な・ためになる', phonetic: '/ˌbenɪˈfɪʃəl/', example: 'Exercise is beneficial to health.' },
      { id: 'c7', front: 'Collaborate', back: '協力する・共同作業する', phonetic: '/kəˈlæbəreɪt/', example: 'They collaborated on the project.' },
      { id: 'c8', front: 'Demonstrate', back: 'デモする・示す', phonetic: '/ˈdemənstreɪt/', example: 'Please demonstrate the product.' },
      { id: 'c9', front: 'Efficient', back: '効率的な', phonetic: '/ɪˈfɪʃənt/', example: 'The process is very efficient.' },
      { id: 'c10', front: 'Evaluate', back: '評価する・査定する', phonetic: '/ɪˈvæljueɪt/', example: 'We evaluate performance quarterly.' },
    ]
  },
  {
    id: 'deck_sample2',
    name: '日常英会話',
    emoji: '🌍',
    createdAt: Date.now() - 43200000,
    learned: [],
    cards: [
      { id: 'e1', front: 'What\'s up?', back: '最近どう？', phonetic: '', example: 'Hey! What\'s up?' },
      { id: 'e2', front: 'Take it easy', back: 'のんびりしてね', phonetic: '', example: 'Take it easy this weekend.' },
      { id: 'e3', front: 'Hang out', back: '一緒に過ごす', phonetic: '', example: 'Let\'s hang out sometime.' },
      { id: 'e4', front: 'Break a leg', back: '頑張って！', phonetic: '', example: 'Break a leg at the interview!' },
      { id: 'e5', front: 'Hit the sack', back: '寝る', phonetic: '', example: 'I\'m going to hit the sack early.' },
      { id: 'e6', front: 'Under the weather', back: '体調が悪い', phonetic: '', example: 'I\'m a bit under the weather today.' },
      { id: 'e7', front: 'Spill the beans', back: '秘密を明かす', phonetic: '', example: 'Don\'t spill the beans about the party!' },
    ]
  }
];

const MAX_SRS_INTERVAL = 43200; // 30日上限 (分単位: 30日 * 24時間 * 60分)

function clampCardInterval(card) {
  if (card && card.srs && typeof card.srs.interval === 'number' && card.srs.interval > MAX_SRS_INTERVAL) {
    card.srs.interval = MAX_SRS_INTERVAL;
  }
}

function loadDecks() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      const decks = JSON.parse(data);
      if (Array.isArray(decks)) {
        decks.forEach(deck => {
          if (deck && Array.isArray(deck.cards)) {
            deck.cards.forEach(clampCardInterval);
          }
        });
      }
      return decks;
    }
    // First load: use sample data
    saveDecks(SAMPLE_DECKS);
    return SAMPLE_DECKS;
  } catch {
    return [];
  }
}

function saveDecks(decks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(decks));
  if (typeof MasteryHistoryManager !== 'undefined') {
    MasteryHistoryManager.recordToday(decks);
  }
}

const SETTINGS_KEY = 'swipecard_settings';
const DEFAULT_SETTINGS = {
  fontSize: 'large',
  shuffle: true,
  autoFlip: false,
  bgSlot: true
};

let settings = loadSettings();

function loadSettings() {
  try {
    const data = localStorage.getItem(SETTINGS_KEY);
    if (data) return { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
    return { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings(newSettings) {
  settings = newSettings;
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {
    console.error(e);
  }
  applySettings();
}

function applySettings() {
  const fontSizes = {
    standard: 'clamp(1.6rem, 5.5vw, 2.4rem)',
    large: 'clamp(2.4rem, 7.5vw, 3.4rem)',
    extra: 'clamp(3.2rem, 9.5vw, 4.4rem)'
  };
  const sizeValue = fontSizes[settings.fontSize] || fontSizes.large;
  document.documentElement.style.setProperty('--card-word-size', sizeValue);
  updateAutoFlipUI();
  updateBgSlotUI();
}

function updateBgSlotUI() {
  const bgSlot = $('study-bg-slot');
  if (!bgSlot) return;
  const badge = $('btn-pachinko-score');
  const isPachinkoOff = badge && badge.classList.contains('pachinko-disabled');
  const enabled = settings && settings.bgSlot !== false && !isPachinkoOff;
  bgSlot.classList.toggle('hidden', !enabled);
}

applySettings();

function genId() {
  return 'id_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// ============================================================
// APP STATE
// ============================================================

let decks = loadDecks();
let currentDeck = null;
let studyQueue = []; // indices into currentDeck.cards
let studyIndex = 0;
let sessionCorrect = 0;
let sessionWrong = 0;
let wrongCards = [];
let correctCards = [];
let sessionSwipes = 0;
let sessionJackpots = 0;
let sessionHits = 0;
let isFlipped = false;
let isCardTransitioning = false;
let cardHistory = []; // {cardIndex, correct, scoreSnapshot} stack for undo

// ============================================================
// PACHINKO & PARTICLES STATE
// ============================================================
const SCORE_STORAGE_KEY = 'swipecard_score';
const PACHINKO_ENABLED_KEY = 'swipecard_pachinko_enabled';
let score = loadScore();
let isPachinkoEnabled = loadPachinkoEnabled();
let isSlotToggling = false;
let activeReelIntervals = [];
let isRushActive = false;
let rushTimeRemaining = 0;
let rushTimerInterval = null;
let isReelSpinning = false;

function loadPachinkoEnabled() {
  try {
    const val = localStorage.getItem(PACHINKO_ENABLED_KEY);
    return val !== null ? val === 'true' : true;
  } catch {
    return true;
  }
}

function savePachinkoEnabled(enabled) {
  try {
    localStorage.setItem(PACHINKO_ENABLED_KEY, enabled);
  } catch (e) {
    console.error(e);
  }
}

let particles = [];
let particleCanvas = null;
let particleCtx = null;
let particleAnimationId = null;

function loadScore() {
  try {
    const s = localStorage.getItem(SCORE_STORAGE_KEY);
    return s ? parseInt(s) : 0;
  } catch {
    return 0;
  }
}

function saveScore(s) {
  try {
    localStorage.setItem(SCORE_STORAGE_KEY, s);
  } catch (e) {
    console.error(e);
  }
}

// ============================================================
// METRONOME STATE
// ============================================================
let audioCtx = null;
let isMetroPlaying = false;
let metroBpm = 120;
let beatsPerMeasure = 2;
let currentBeat = 0;
let nextNoteTime = 0.0;
let lookahead = 25.0; // ms
let scheduleAheadTime = 0.1; // sec
let metroTimerId = null;
let metroStartTime = 0.0;
let hasFlipBonusAwarded = false;
let gachaProbabilityMultiplier = 1.0;

// ============================================================
// DOM HELPERS
// ============================================================

function showScreen(screenId) {
  if (screenId !== 'screen-study') {
    stopMetronome();
    pauseRush();
    if (typeof BgmManager !== 'undefined') BgmManager.pauseStudyBgm();
    if (typeof StreakManager !== 'undefined') {
      StreakManager.pauseStudyTimer();
      StreakManager.updateUI();
    }
  } else {
    // Entering study screen: update score display and check RUSH
    const scoreValEl = $('pachinko-score-val');
    if (scoreValEl) scoreValEl.textContent = String(score).padStart(5, '0');
    updatePachinkoUI();
    
    if (isRushActive && rushTimeRemaining > 0) {
      resumeRush();
    } else {
      resetRushUI();
    }
    if (typeof BgmManager !== 'undefined') BgmManager.playStudyBgm();
    if (typeof StreakManager !== 'undefined') StreakManager.startStudyTimer();
  }
  document.querySelectorAll('.screen').forEach(s => {
    if (s.id === screenId) {
      s.classList.remove('slide-out');
      s.classList.add('active');
    } else {
      s.classList.remove('active');
      if (s.classList.contains('active')) {
        s.classList.add('slide-out');
        setTimeout(() => s.classList.remove('slide-out'), 400);
      }
    }
  });
}

function showToast(msg, duration = 2000) {
  const toast = $('toast');
  toast.classList.remove('hidden');
  toast.textContent = msg;
  requestAnimationFrame(() => {
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.classList.add('hidden'), 300);
    }, duration);
  });
}

function speakText(text) {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }
}


// ============================================================
// HOME SCREEN
// ============================================================

function renderHome() {
  const list = $('deck-list');
  const countEl = $('deck-count');
  list.innerHTML = '';
  countEl.textContent = decks.length + ' デッキ';

  if (decks.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📭</div>
        <h3>デッキがありません</h3>
        <p>右上の「＋」ボタンを押して<br/>最初のデッキを作ろう！</p>
        <button class="btn-primary" style="max-width:200px;margin:0 auto;" onclick="openDeckModal()">デッキを作成</button>
      </div>`;
    return;
  }

  decks.forEach((deck, i) => {
    const total = deck.cards.length;
    const learned = deck.learned ? deck.learned.length : 0;
    const pct = total > 0 ? Math.round((learned / total) * 100) : 0;

    // Count due cards
    const now = Date.now();
    const dueCount = deck.cards.filter(c => !c.srs || !c.srs.nextReview || c.srs.nextReview <= now).length;
    const dueText = dueCount > 0 ? `<span class="due-badge">${dueCount} 復習</span>` : '<span class="due-clean">完了</span>';

    const card = document.createElement('div');
    card.className = 'deck-card';
    card.style.animationDelay = `${i * 60}ms`;
    card.innerHTML = `
      <div class="deck-emoji">${deck.emoji}</div>
      <div class="deck-info">
        <div class="deck-title">${escHtml(deck.name)}</div>
        <div class="deck-meta">${total} 単語 · 習得 ${pct}% · ${dueText}</div>
        <div class="deck-progress-wrap">
          <div class="deck-progress" style="width:${pct}%"></div>
        </div>
      </div>
      <div class="deck-actions">
        <button class="deck-btn-study" data-idx="${i}">学習開始</button>
        <button class="deck-btn-edit" data-idx="${i}">編集</button>
      </div>`;

    list.appendChild(card);
  });

  // Event delegation
  list.addEventListener('click', e => {
    const studyBtn = e.target.closest('.deck-btn-study');
    const editBtn = e.target.closest('.deck-btn-edit');
    const card = e.target.closest('.deck-card');

    if (studyBtn) {
      e.stopPropagation();
      startStudy(parseInt(studyBtn.dataset.idx));
    } else if (editBtn) {
      e.stopPropagation();
      openDeckModal(parseInt(editBtn.dataset.idx));
    } else if (card) {
      const idx = [...$('deck-list').children].indexOf(card);
      startStudy(idx);
    }
  }, { once: true });
}

function escHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ============================================================
// DECK MODAL
// ============================================================

let editingDeckIdx = -1;
let selectedEmoji = EMOJIS[0];
let editorCards = [];

function openDeckModal(deckIdx = -1) {
  editingDeckIdx = deckIdx;
  const modal = $('modal-deck');
  const titleEl = $('modal-deck-title');
  const nameInput = $('deck-name-input');
  const deletBtn = $('btn-delete-deck');

  if (deckIdx >= 0) {
    const deck = decks[deckIdx];
    titleEl.textContent = 'デッキを編集';
    nameInput.value = deck.name;
    selectedEmoji = deck.emoji;
    editorCards = deck.cards.map(c => ({ ...c }));
    deletBtn.classList.remove('hidden');
  } else {
    titleEl.textContent = '新しいデッキ';
    nameInput.value = '';
    selectedEmoji = EMOJIS[0];
    editorCards = [{ id: genId(), front: '', back: '', phonetic: '', example: '' }];
    deletBtn.classList.add('hidden');
  }

  renderEmojiGrid();
  renderCardsEditor();
  modal.classList.remove('hidden');
  setTimeout(() => nameInput.focus(), 300);
}

function closeDeckModal() {
  const modal = $('modal-deck');
  modal.classList.add('hidden');
}

function renderEmojiGrid() {
  const grid = $('emoji-grid');
  grid.innerHTML = '';
  EMOJIS.forEach(em => {
    const btn = document.createElement('button');
    btn.className = 'emoji-btn' + (em === selectedEmoji ? ' selected' : '');
    btn.textContent = em;
    btn.addEventListener('click', () => {
      selectedEmoji = em;
      grid.querySelectorAll('.emoji-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
    });
    grid.appendChild(btn);
  });
}

function renderCardsEditor() {
  const editor = $('cards-editor');
  editor.innerHTML = '';
  editorCards.forEach((card, i) => {
    const item = document.createElement('div');
    item.className = 'card-editor-item';
    item.innerHTML = `
      <input type="text" placeholder="表面 (例: Apple)" value="${escHtml(card.front)}" data-field="front" data-idx="${i}" />
      <input type="text" placeholder="裏面 (例: りんご)" value="${escHtml(card.back)}" data-field="back" data-idx="${i}" />
      <button class="btn-remove" data-rm="${i}" title="削除">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
      <div class="card-editor-phonetic">
        <input type="text" placeholder="発音記号 (任意)" value="${escHtml(card.phonetic || '')}" data-field="phonetic" data-idx="${i}" />
      </div>
      <div class="card-editor-example">
        <input type="text" placeholder="例文 (任意)" value="${escHtml(card.example || '')}" data-field="example" data-idx="${i}" />
      </div>`;
    editor.appendChild(item);
  });

  editor.addEventListener('input', e => {
    const input = e.target;
    const idx = parseInt(input.dataset.idx);
    const field = input.dataset.field;
    if (idx >= 0 && field) editorCards[idx][field] = input.value;
  });

  editor.addEventListener('click', e => {
    const rmBtn = e.target.closest('[data-rm]');
    if (rmBtn) {
      const idx = parseInt(rmBtn.dataset.rm);
      if (editorCards.length === 1) { showToast('最低1枚のカードが必要です'); return; }
      editorCards.splice(idx, 1);
      renderCardsEditor();
    }
  });
}

function saveDeck() {
  const name = $('deck-name-input').value.trim();
  if (!name) { showToast('デッキ名を入力してください'); $('deck-name-input').focus(); return; }

  const validCards = editorCards.filter(c => c.front.trim() && c.back.trim());
  if (validCards.length === 0) { showToast('有効なカードが必要です'); return; }

  // Ensure all cards have IDs
  validCards.forEach(c => { if (!c.id) c.id = genId(); });

  if (editingDeckIdx >= 0) {
    const old = decks[editingDeckIdx];
    decks[editingDeckIdx] = { ...old, name, emoji: selectedEmoji, cards: validCards };
    showToast('✅ デッキを更新しました');
  } else {
    decks.push({ id: genId(), name, emoji: selectedEmoji, createdAt: Date.now(), learned: [], cards: validCards });
    showToast('✅ デッキを作成しました');
  }

  saveDecks(decks);
  closeDeckModal();
  renderHome();
}

function deleteDeck() {
  if (editingDeckIdx < 0) return;
  if (!confirm(`「${decks[editingDeckIdx].name}」を削除しますか？`)) return;
  decks.splice(editingDeckIdx, 1);
  saveDecks(decks);
  closeDeckModal();
  renderHome();
  showToast('🗑 デッキを削除しました');
}

// ============================================================
// STUDY SCREEN
// ============================================================

function maintainQueue() {
  if (!currentDeck) return;
  const cardsNeeded = 10;
  const remaining = studyQueue.length - studyIndex;
  
  if (remaining < cardsNeeded) {
    const now = Date.now();
    const allCards = currentDeck.cards;
    const upcomingQueueIndices = studyQueue.slice(studyIndex);
    
    // 1. Candidate cards not currently in upcoming queue
    const candidateItems = allCards
      .map((c, idx) => ({ card: c, idx }))
      .filter(item => !upcomingQueueIndices.includes(item.idx));

    // Unlearned cards come first
    const unlearnedIndices = candidateItems
      .filter(item => !item.card.srs || !item.card.srs.lastReviewed)
      .map(item => item.idx);

    // Due review cards come second
    const dueIndices = candidateItems
      .filter(item => item.card.srs && item.card.srs.lastReviewed > 0 && (!item.card.srs.nextReview || item.card.srs.nextReview <= now))
      .map(item => item.idx);

    if (settings.shuffle !== false) {
      unlearnedIndices.sort(() => Math.random() - 0.5);
      dueIndices.sort(() => Math.random() - 0.5);
    }

    studyQueue.push(...unlearnedIndices, ...dueIndices);
    
    // 2. If still not enough, fetch remaining cards sorted by nearest nextReview time
    let currentRemaining = studyQueue.length - studyIndex;
    if (currentRemaining < cardsNeeded) {
      const currentUpcoming = studyQueue.slice(studyIndex);
      const otherIndices = allCards
        .map((c, idx) => ({ card: c, idx }))
        .filter(item => !currentUpcoming.includes(item.idx))
        .map(item => item.idx);
        
      otherIndices.sort((a, b) => {
        const srsA = allCards[a].srs;
        const srsB = allCards[b].srs;
        const timeA = srsA && srsA.nextReview ? srsA.nextReview : 0;
        const timeB = srsB && srsB.nextReview ? srsB.nextReview : 0;
        return timeA - timeB;
      });
      
      const fillCount = cardsNeeded - currentRemaining;
      studyQueue.push(...otherIndices.slice(0, fillCount));
    }
    
    // 3. Absolute fallback (very small deck): allow duplicates at the end
    currentRemaining = studyQueue.length - studyIndex;
    if (currentRemaining < cardsNeeded) {
      while (studyQueue.length - studyIndex < cardsNeeded) {
        const randomIdx = Math.floor(Math.random() * allCards.length);
        studyQueue.push(randomIdx);
      }
    }
  }
}

function startStudy(deckIdx, wrongOnly = false) {
  currentDeck = decks[deckIdx];
  if (!currentDeck || currentDeck.cards.length === 0) {
    showToast('このデッキにカードがありません');
    return;
  }

  if (wrongOnly) {
    studyQueue = wrongCards.map(c => currentDeck.cards.indexOf(c)).filter(i => i >= 0);
  } else {
    const now = Date.now();
    
    // Separate unlearned cards and due review cards to prioritize unlearned cards first
    const unlearnedIndices = currentDeck.cards
      .map((c, idx) => ({ card: c, idx }))
      .filter(item => !item.card.srs || !item.card.srs.lastReviewed)
      .map(item => item.idx);

    const dueIndices = currentDeck.cards
      .map((c, idx) => ({ card: c, idx }))
      .filter(item => item.card.srs && item.card.srs.lastReviewed > 0 && (!item.card.srs.nextReview || item.card.srs.nextReview <= now))
      .map(item => item.idx);

    // Shuffle unlearned and due groups independently
    if (settings.shuffle !== false) {
      unlearnedIndices.sort(() => Math.random() - 0.5);
      dueIndices.sort(() => Math.random() - 0.5);
    }

    // Combine: Unlearned cards ALWAYS come first, followed by due review cards
    const activeIndices = [...unlearnedIndices, ...dueIndices];

    if (activeIndices.length > 0) {
      studyQueue = activeIndices;
      if (unlearnedIndices.length > 0 && dueIndices.length > 0) {
        showToast(`✨ 未学習 ${unlearnedIndices.length}枚 / 復習 ${dueIndices.length}枚 を優先順に学習します`);
      } else if (unlearnedIndices.length > 0) {
        showToast(`✨ 未学習の単語 ${unlearnedIndices.length}枚 を優先して学習します`);
      } else {
        showToast(`📝 復習対象の単語 ${dueIndices.length}枚 を学習します`);
      }
    } else {
      if (confirm('現在、復習が必要な単語はありません。すべての単語を学習しますか？')) {
        const allIndices = [...Array(currentDeck.cards.length).keys()];
        if (settings.shuffle !== false) {
          allIndices.sort(() => Math.random() - 0.5);
        }
        studyQueue = allIndices;
      } else {
        showScreen('screen-home');
        renderHome();
        return;
      }
    }
  }

  // Ensure queue is populated
  maintainQueue();

  studyIndex = 0;
  sessionCorrect = 0;
  sessionWrong = 0;
  sessionSwipes = 0;
  sessionJackpots = 0;
  sessionHits = 0;
  wrongCards = [];
  correctCards = [];
  isFlipped = false;
  cardHistory = [];

  $('study-deck-name').textContent = currentDeck.emoji + ' ' + currentDeck.name;
  $('study-complete').classList.add('hidden');
  $('study-footer').style.display = '';
  $('card-stack').style.display = '';

  showScreen('screen-study');
  setTimeout(() => renderStudyCard(), 200);
}

function renderStudyCard(isSwipe = false) {
  const stack = $('card-stack');
  isFlipped = false;
  isCardTransitioning = false;
  hasFlipBonusAwarded = false;
  gachaProbabilityMultiplier = 1.0;

  // Maintain queue so it is endless
  maintainQueue();

  if (studyIndex >= studyQueue.length) {
    showComplete();
    return;
  }

  updateProgress();

  const newChildren = [];

  // Render Background Card 2 (Bottom)
  if (studyIndex + 2 < studyQueue.length) {
    const cardNext2 = currentDeck.cards[studyQueue[studyIndex + 2]];
    const bg2 = document.createElement('div');
    bg2.className = 'flash-card-bg-2';
    bg2.innerHTML = `<div class="card-word">${escHtml(cardNext2.front)}</div>`;
    newChildren.push(bg2);
  }

  // Render Background Card 1 (Middle)
  if (studyIndex + 1 < studyQueue.length) {
    const cardNext1 = currentDeck.cards[studyQueue[studyIndex + 1]];
    const bg1 = document.createElement('div');
    bg1.className = 'flash-card-bg-1';
    bg1.innerHTML = `<div class="card-word">${escHtml(cardNext1.front)}</div>`;
    newChildren.push(bg1);
  }

  // Render Active Card (Top)
  const card = currentDeck.cards[studyQueue[studyIndex]];
  const el = document.createElement('div');
  el.className = 'flash-card';
  el.id = 'current-card';
  el.innerHTML = `
    <div class="card-inner">
      <div class="card-face card-front">
        <button class="card-btn-speak" id="btn-speak-current" title="英語読み上げ">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
          </svg>
        </button>
        <div class="card-word">${escHtml(card.front)}</div>
        ${card.phonetic ? `<div class="card-phonetic">${escHtml(card.phonetic)}</div>` : ''}
        <div class="card-tap-hint">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16c0 1.1.9 2 2 2h12a2 2 0 0 0 2-2V8l-6-6z"/>
          </svg>
          タップしてめくる
        </div>
      </div>
      <div class="card-face card-back">
        <div class="card-word">${escHtml(card.back)}</div>
        ${card.example ? `<div class="card-example">"${escHtml(card.example)}"</div>` : ''}
      </div>
    </div>`;

  newChildren.push(el);

  // Atomic update of DOM children to prevent flickering
  stack.replaceChildren(...newChildren);

  // Setup manual speaker button event handler
  const speakBtn = el.querySelector('#btn-speak-current');
  if (speakBtn) {
    const handleSpeak = e => {
      e.stopPropagation();
      e.preventDefault();
      speakText(card.front);
    };
    speakBtn.addEventListener('click', handleSpeak);
    speakBtn.addEventListener('touchstart', handleSpeak, { passive: false });
    speakBtn.addEventListener('mousedown', handleSpeak);
  }

  setupCardInteraction(el);

  // Auto pronunciation
  speakText(card.front);

  // Entrance animation (only run when NOT swiping)
  if (!isSwipe) {
    el.style.opacity = '0';
    el.style.transform = 'scale(0.92) translateY(12px)';
    requestAnimationFrame(() => {
      el.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      el.style.opacity = '1';
      el.style.transform = 'scale(1) translateY(0)';
    });
  }
}

function flipCard() {
  const el = $('current-card');
  if (!el) return;
  isFlipped = !isFlipped;
  el.classList.toggle('flipped', isFlipped);
  
  // 回転させて英語の面（表面）が出た場合、英語の音声を流す
  if (!isFlipped && currentDeck && studyQueue[studyIndex] !== undefined) {
    const card = currentDeck.cards[studyQueue[studyIndex]];
    if (card && card.front) {
      speakText(card.front);
    }
  }

  // Check rhythm timing for bonus
  checkRhythmFlip();
}

function updatePrevCardBtn() {
  const btn = $('btn-prev-card');
  if (!btn) return;
  if (cardHistory.length > 0) {
    btn.disabled = false;
    btn.classList.remove('action-btn-prev-disabled');
  } else {
    btn.disabled = true;
    btn.classList.add('action-btn-prev-disabled');
  }
}

function goToPrevCard() {
  if (cardHistory.length === 0) return;

  const prev = cardHistory.pop();
  const currentCardIdx = studyQueue[prev.cardIndex];
  const card = currentDeck.cards[currentCardIdx];

  if (prev.isAuto) {
    // AUTOで列の末尾に追加されたカードをキューから取り消す
    const nextOccur = studyQueue.lastIndexOf(currentCardIdx);
    if (nextOccur !== -1 && nextOccur > prev.cardIndex) {
      studyQueue.splice(nextOccur, 1);
    }
  } else if (prev.correct) {
    sessionCorrect = Math.max(0, sessionCorrect - 1);
    correctCards = correctCards.filter(c => c !== card);
    if (currentDeck.learned) {
      currentDeck.learned = currentDeck.learned.filter(id => id !== card.id);
    }
    if (prev.srsSnapshot) {
      card.srs = { ...prev.srsSnapshot };
    }
  } else {
    sessionWrong = Math.max(0, sessionWrong - 1);
    wrongCards = wrongCards.filter(c => c !== card);
    // Remove the injected duplicate from the queue
    const nextOccur = studyQueue.lastIndexOf(currentCardIdx);
    if (nextOccur !== -1 && nextOccur > prev.cardIndex) {
      studyQueue.splice(nextOccur, 1);
    }
    if (prev.srsSnapshot) {
      card.srs = { ...prev.srsSnapshot };
    }
  }

  // Restore score
  if (typeof prev.scoreSnapshot === 'number') {
    score = prev.scoreSnapshot;
    const scoreValEl = $('pachinko-score-val');
    if (scoreValEl) scoreValEl.textContent = String(score).padStart(5, '0');
    saveScore(score);
  }

  sessionSwipes = Math.max(0, sessionSwipes - 1);
  if (typeof DailyWordManager !== 'undefined') DailyWordManager.incrementToday(-1);
  studyIndex = prev.cardIndex;
  saveDecks(decks);

  updatePrevCardBtn();
  renderStudyCard(false);
}

function updateProgress() {
  const mastered = currentDeck.learned ? currentDeck.learned.length : 0;
  const totalCards = currentDeck.cards.length;
  const pct = totalCards > 0 ? Math.round((mastered / totalCards) * 100) : 0;
  
  // 題名横の習得度
  const masteryEl = $('study-deck-mastery');
  if (masteryEl) {
    masteryEl.textContent = `習得 ${pct}%`;
  }

  // 右側のスワイプ回数を大きく表示
  const countNumEl = $('progress-count-num');
  if (countNumEl) {
    countNumEl.textContent = sessionSwipes;
  }

  // 既存要素への互換性対応
  const progressText = $('progress-text');
  if (progressText) {
    progressText.textContent = `${sessionSwipes} 回 (習得 ${pct}%)`;
  }

  $('progress-bar').style.width = `${pct}%`;

  // Update stat badges
  const badgeL = $('badge-learning');
  const badgeR = $('badge-correct');
  if (badgeL) badgeL.textContent = sessionWrong;
  if (badgeR) badgeR.textContent = sessionCorrect;
}

function markCard(correct) {
  if (isCardTransitioning) return;
  isCardTransitioning = true;

  // Check rhythm timing for bonus
  checkRhythmSwipe();
  
  const card = currentDeck.cards[studyQueue[studyIndex]];

  // Save history snapshot BEFORE modifying SRS state
  const srsBefore = card.srs ? { ...card.srs } : null;
  cardHistory.push({
    cardIndex: studyIndex,
    correct: correct,
    srsSnapshot: srsBefore,
    scoreSnapshot: score
  });
  // Keep history to a reasonable limit (e.g. last 30 cards)
  if (cardHistory.length > 30) cardHistory.shift();
  
  if (!card.srs) {
    card.srs = {
      lastReviewed: 0,
      interval: 0,
      easeFactor: 2.5,
      repetitions: 0,
      nextReview: 0
    };
  }

  const now = Date.now();
  card.srs.lastReviewed = now;

  if (correct) {
    sessionCorrect++;
    correctCards.push(card);
    
    // Interval Calculation (1 min -> 5 min -> 15 min -> previous interval * easeFactor)
    let nextInterval = 0;
    if (card.srs.repetitions === 0) {
      nextInterval = 1;
    } else if (card.srs.repetitions === 1) {
      nextInterval = 5;
    } else if (card.srs.repetitions === 2) {
      nextInterval = 15;
    } else {
      const prevInterval = Math.min(MAX_SRS_INTERVAL, card.srs.interval || 0);
      nextInterval = Math.min(MAX_SRS_INTERVAL, Math.round(prevInterval * card.srs.easeFactor));
    }
    
    card.srs.interval = nextInterval;
    card.srs.repetitions++;
    card.srs.nextReview = now + nextInterval * 60 * 1000;
    card.srs.easeFactor = Math.min(3.0, card.srs.easeFactor + 0.1);

    if (!currentDeck.learned) currentDeck.learned = [];
    if (!currentDeck.learned.includes(card.id)) currentDeck.learned.push(card.id);
  } else {
    sessionWrong++;
    wrongCards.push(card);
    
    // Reset on fail (immediate review)
    card.srs.interval = 0;
    card.srs.repetitions = 0;
    card.srs.nextReview = now;
    card.srs.easeFactor = Math.max(1.3, card.srs.easeFactor - 0.2);

    // Remove from learned if re-marked wrong
    if (currentDeck.learned) {
      currentDeck.learned = currentDeck.learned.filter(id => id !== card.id);
    }

    // Append back to end of queue so unlearned cards are completed first
    const currentCardIdx = studyQueue[studyIndex];
    studyQueue.push(currentCardIdx);
  }

  saveDecks(decks);
  if (typeof DailyWordManager !== 'undefined') DailyWordManager.incrementToday(1);
  sessionSwipes++;
  studyIndex++;
  updatePrevCardBtn();
  animateCardOut(correct, () => {
    renderStudyCard(true);
    isCardTransitioning = false;
  });

  // Audio activation and gacha roll
  initAudioContext();
  checkGachaChance();
}

function deferCardAuto() {
  if (isCardTransitioning) return;
  isCardTransitioning = true;

  const currentCardIdx = studyQueue[studyIndex];

  // Save history snapshot for undo
  cardHistory.push({
    cardIndex: studyIndex,
    isAuto: true,
    scoreSnapshot: score
  });
  if (cardHistory.length > 30) cardHistory.shift();

  // 列の一番後ろに戻す（キューの末尾に追加）
  studyQueue.push(currentCardIdx);

  // 学習中(sessionWrong/wrongCards)にはカウントせず、SRSやlearnedも変更しない
  saveDecks(decks);
  if (typeof DailyWordManager !== 'undefined') DailyWordManager.incrementToday(1);
  sessionSwipes++;
  studyIndex++;
  updatePrevCardBtn();

  animateCardOut(false, () => {
    renderStudyCard(true);
    isCardTransitioning = false;
  }, true);

  // Audio activation and gacha roll
  initAudioContext();
  checkGachaChance();
}

function animateCardOut(correct, callback, isAuto = false) {
  const el = $('current-card');
  if (!el) {
    isCardTransitioning = false;
    callback();
    return;
  }

  // ターゲットボックス決定（覚えた→覚えたBOX、学習中→学習BOX、AUTO→スロット）
  const targetEl = isAuto
    ? $('btn-pachinko-score')
    : (correct ? $('btn-show-correct') : $('btn-show-learning'));

  // 光の尾（筆あと風トレイル）をカードの現在位置からターゲットボックスへ伸ばす
  try {
    spawnBrushStrokeForAction(el, correct, isAuto);
  } catch (e) {
    console.error('Failed to spawn brush stroke:', e);
  }

  // 1. カードそのものが小さくなりながらターゲットボックスへ吸い込まれていく
  const stack = $('card-stack');
  if (targetEl && stack) {
    const stackRect = stack.getBoundingClientRect();
    const targetRect = targetEl.getBoundingClientRect();
    const tx = (targetRect.left + targetRect.width / 2) - (stackRect.left + stackRect.width / 2);
    const ty = (targetRect.top + targetRect.height / 2) - (stackRect.top + stackRect.height / 2);
    const rot = isAuto ? 0 : (correct ? 14 : -14);

    el.style.zIndex = '30';
    el.style.transition = 'transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.32s ease';
    el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(0.12) rotate(${rot}deg)`;
    el.style.opacity = '0';
  } else {
    const dx = isAuto ? -120 : (correct ? 120 : -120);
    const rotate = isAuto ? -15 : (correct ? 20 : -20);
    el.style.transition = 'transform 0.25s cubic-bezier(0.25, 0.8, 0.25, 1), opacity 0.25s ease';
    el.style.transform = `translateX(${dx}%) rotate(${rotate}deg)`;
    el.style.opacity = '0';
  }
  el.style.pointerEvents = 'none';

  // 2. Instantly promote background cards in the DOM to start their visual transition
  const bg1 = document.querySelector('.flash-card-bg-1');
  const bg2 = document.querySelector('.flash-card-bg-2');

  // Since studyIndex has already been incremented, the new active card is at studyIndex
  if (bg1 && studyIndex < studyQueue.length) {
    const nextCard = currentDeck.cards[studyQueue[studyIndex]];
    // Promote bg1 to active card style and position
    bg1.className = 'flash-card';
    bg1.style.transform = 'translate3d(0, 0, 10px) rotate(0deg) scale(1)';
    bg1.style.left = '0';
    bg1.style.width = '100%';
    // Set the inner structure to match the active card
    bg1.innerHTML = `
      <div class="card-inner">
        <div class="card-face card-front">
          <button class="card-btn-speak" style="opacity: 0" title="英語読み上げ">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
            </svg>
          </button>
          <div class="card-word">${escHtml(nextCard.front)}</div>
          ${nextCard.phonetic ? `<div class="card-phonetic">${escHtml(nextCard.phonetic)}</div>` : ''}
          <div class="card-tap-hint">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16c0 1.1.9 2 2 2h12a2 2 0 0 0 2-2V8l-6-6z"/>
            </svg>
            タップしてめくる
          </div>
        </div>
      </div>`;
  }

  if (bg2 && studyIndex + 1 < studyQueue.length) {
    const nextNextCard = currentDeck.cards[studyQueue[studyIndex + 1]];
    // Promote bg2 to bg1 slot
    bg2.className = 'flash-card-bg-1';
    bg2.innerHTML = `<div class="card-word">${escHtml(nextNextCard.front)}</div>`;
  }

  // Create and fade-in the new bg2 card at the bottom of the stack
  if (studyIndex + 2 < studyQueue.length) {
    const futureCard = currentDeck.cards[studyQueue[studyIndex + 2]];
    const newBg2 = document.createElement('div');
    newBg2.className = 'flash-card-bg-2';
    newBg2.style.opacity = '0';
    newBg2.style.transition = 'opacity 0.25s ease';
    newBg2.innerHTML = `<div class="card-word">${escHtml(futureCard.front)}</div>`;
    
    const stack = $('card-stack');
    stack.insertBefore(newBg2, stack.firstChild);
    requestAnimationFrame(() => {
      newBg2.style.opacity = '';
    });
  }



  setTimeout(callback, 320);
}

function showComplete() {
  stopMetronome();
  if (typeof BgmManager !== 'undefined') BgmManager.pauseStudyBgm();
  $('card-stack').style.display = 'none';
  $('study-footer').style.display = 'none';

  const stats = $('complete-stats');
  stats.innerHTML = `
    <div class="stat-chip total"><div class="stat-num">${studyQueue.length}</div><div class="stat-label">合計</div></div>
    <div class="stat-chip correct"><div class="stat-num">${sessionCorrect}</div><div class="stat-label">覚えた</div></div>
    <div class="stat-chip wrong"><div class="stat-num">${sessionWrong}</div><div class="stat-label">要復習</div></div>`;

  $('study-complete').classList.remove('hidden');

  const redoBtn = $('btn-redo-wrong');
  if (sessionWrong === 0) {
    redoBtn.disabled = true;
    redoBtn.style.opacity = '0.4';
  } else {
    redoBtn.disabled = false;
    redoBtn.style.opacity = '';
  }

  updateProgress();
}

// ============================================================
// SWIPE / DRAG INTERACTION
// ============================================================

function setupCardInteraction(el) {
  let startX = 0, startY = 0, currentX = 0, currentY = 0;
  let dragging = false;
  let direction = 'none';
  let hasDragged = false;

  function onStart(clientX, clientY) {
    startX = clientX;
    startY = clientY;
    currentX = 0;
    currentY = 0;
    dragging = true;
    direction = 'none';
    hasDragged = false;
    el.style.transition = 'none';
  }

  function onMove(clientX, clientY, canPreventDefault, event) {
    if (!dragging) return;
    const dx = clientX - startX;
    const dy = clientY - startY;
    currentX = dx;
    currentY = dy;

    // Detect if user dragged the card significantly
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      hasDragged = true;
    }

    // Detect swipe direction
    if (direction === 'none' && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      direction = Math.abs(dx) >= Math.abs(dy) ? 'horizontal' : 'vertical';
    }

    if (direction === 'horizontal') {
      if (canPreventDefault && event && event.cancelable) {
        event.preventDefault();
      }
      const rotate = dx * 0.08;
      const scale = 1 - Math.min(Math.abs(dx) / 1200, 0.04);
      el.style.transform = `translateX(${dx}px) rotate(${rotate}deg) scale(${scale})`;

      // Real-time card border color/glow interpolation
      const faces = el.querySelectorAll('.card-face');
      if (dx > 0) {
        const amt = Math.min(dx / 120, 1);
        faces.forEach(f => {
          f.style.borderColor = `rgba(52, 211, 153, ${0.2 + amt * 0.6})`;
          f.style.boxShadow = `var(--shadow-card), 0 0 40px rgba(52, 211, 153, ${0.08 + amt * 0.22})`;
        });
      } else {
        const amt = Math.min(-dx / 120, 1);
        faces.forEach(f => {
          f.style.borderColor = `rgba(248, 113, 113, ${0.2 + amt * 0.6})`;
          f.style.boxShadow = `var(--shadow-card), 0 0 40px rgba(248, 113, 113, ${0.08 + amt * 0.22})`;
        });
      }


    }
  }

  function onEnd() {
    if (!dragging) return;
    dragging = false;

    const faces = el.querySelectorAll('.card-face');

    // If it was a simple tap (no drag), let the click listener handle flipping
    if (!hasDragged) {
      el.style.transition = 'transform 0.3s ease';
      el.style.transform = '';
      faces.forEach(f => {
        f.style.borderColor = '';
        f.style.boxShadow = '';
      });
      return;
    }

    if (direction === 'horizontal') {
      const threshold = 80;
      if (currentX > threshold) {
        markCard(true);
      } else if (currentX < -threshold) {
        markCard(false);
      } else {
        // Snap back
        el.style.transition = 'transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)';
        el.style.transform = 'translateX(0) rotate(0deg) scale(1)';
        faces.forEach(f => {
          f.style.transition = 'border-color 0.4s ease, box-shadow 0.4s ease';
          f.style.borderColor = '';
          f.style.boxShadow = '';
          setTimeout(() => { f.style.transition = ''; }, 400);
        });
      }
    } else {
      // Snap back for vertical or undefined movement
      el.style.transition = 'transform 0.3s ease';
      el.style.transform = '';
      faces.forEach(f => {
        f.style.borderColor = '';
        f.style.boxShadow = '';
      });
    }
  }

  // Native click listener to handle flipping
  el.addEventListener('click', e => {
    // Prevent flip if we just finished dragging, or clicked the speaker button
    if (hasDragged) return;
    if (e.target.closest('#btn-speak-current')) return;
    flipCard();
  });

  // Touch events
  el.addEventListener('touchstart', e => {
    const t = e.touches[0];
    onStart(t.clientX, t.clientY);
  }, { passive: true });

  el.addEventListener('touchmove', e => {
    const t = e.touches[0];
    onMove(t.clientX, t.clientY, true, e);
  }, { passive: false });

  el.addEventListener('touchend', onEnd);
  el.addEventListener('touchcancel', () => {
    dragging = false;
    el.style.transition = 'transform 0.3s ease';
    el.style.transform = '';
  });

  // Mouse events
  el.addEventListener('mousedown', e => {
    onStart(e.clientX, e.clientY);
    // Do not call e.preventDefault() here, to allow click event to propagate
  });

  document.addEventListener('mousemove', e => {
    if (dragging) onMove(e.clientX, e.clientY, false, e);
  });

  document.addEventListener('mouseup', () => {
    if (dragging) onEnd();
  });
}

// ============================================================
// SETTINGS MODAL
// ============================================================

function openSettingsModal() {
  const radios = document.getElementsByName('font-size-option');
  radios.forEach(radio => {
    radio.checked = radio.value === settings.fontSize;
  });
  
  $('setting-shuffle-toggle').checked = settings.shuffle !== false;
  if ($('setting-autoflip-toggle')) {
    $('setting-autoflip-toggle').checked = !!settings.autoFlip;
  }
  if ($('setting-bgslot-toggle')) {
    $('setting-bgslot-toggle').checked = settings.bgSlot !== false;
  }
  
  if (typeof BgmManager !== 'undefined') {
    BgmManager.initVolumeUI();
    BgmManager.updateUI();
  }

  $('modal-settings').classList.remove('hidden');
}

function closeSettingsModal() {
  if (typeof BgmManager !== 'undefined') {
    BgmManager.stopPreview();
  }
  $('modal-settings').classList.add('hidden');
}

function saveSettingsFromUI() {
  const radios = document.getElementsByName('font-size-option');
  let selectedFontSize = 'large';
  radios.forEach(radio => {
    if (radio.checked) selectedFontSize = radio.value;
  });
  
  const isShuffle = $('setting-shuffle-toggle').checked;
  const isAutoFlip = $('setting-autoflip-toggle') ? $('setting-autoflip-toggle').checked : !!settings.autoFlip;
  const isBgSlot = $('setting-bgslot-toggle') ? $('setting-bgslot-toggle').checked : (settings.bgSlot !== false);
  
  saveSettings({
    fontSize: selectedFontSize,
    shuffle: isShuffle,
    autoFlip: isAutoFlip,
    bgSlot: isBgSlot
  });
  
  closeSettingsModal();
}

function updateAutoFlipUI() {
  const isEnabled = !!(settings && settings.autoFlip);

  // 学習中の下に配置された三角再生ボタン (AUTO)
  const studyAutoBtn = $('btn-study-auto-toggle');
  if (studyAutoBtn) {
    studyAutoBtn.classList.toggle('active', isEnabled);
    const label = $('label-study-auto');
    if (label) label.textContent = isEnabled ? 'AUTO ON' : 'AUTO';
  }

  const btn = $('btn-auto-flip-toggle');
  if (btn) {
    btn.classList.toggle('active', isEnabled);
    const statusText = btn.querySelector('.auto-status-text');
    if (statusText) statusText.textContent = isEnabled ? 'ON' : 'OFF';
  }

  if ($('setting-autoflip-toggle')) {
    $('setting-autoflip-toggle').checked = isEnabled;
  }
}

function toggleAutoFlip() {
  const newState = !settings.autoFlip;
  saveSettings({
    ...settings,
    autoFlip: newState
  });
  updateAutoFlipUI();

  if (newState) {
    showToast('🔄 テンポ自動めくり: ON (1拍目:めくる / 2拍目:次へ)');
    // もしメトロノームが鳴っていなければ自動でメトロノームも再生開始
    if (!isMetroPlaying) {
      toggleMetronome();
    }
  } else {
    showToast('⏸ テンポ自動めくり: OFF');
  }
}

// ============================================================
// EVENT LISTENERS
// ============================================================

// Home
$('btn-add-deck').addEventListener('click', () => openDeckModal());
$('btn-open-settings').addEventListener('click', openSettingsModal);

// Study screen
function openExitRecordModal() {
  $('record-swipes').textContent = sessionSwipes;
  $('record-score').textContent = String(score).padStart(5, '0');
  $('record-jackpots').textContent = sessionJackpots;
  $('record-hits').textContent = sessionHits;
  $('record-learned').textContent = sessionCorrect;
  $('record-learning').textContent = sessionWrong;
  
  $('modal-exit-record').classList.remove('hidden');
}

function closeExitRecordModal() {
  $('modal-exit-record').classList.add('hidden');
}

$('btn-back').addEventListener('click', () => {
  openExitRecordModal();
});

$('modal-exit-close').addEventListener('click', closeExitRecordModal);
$('btn-exit-confirm').addEventListener('click', () => {
  closeExitRecordModal();
  showScreen('screen-home');
  renderHome();
});
$('modal-exit-record').addEventListener('click', e => {
  if (e.target === $('modal-exit-record')) closeExitRecordModal();
});

$('btn-prev-card').addEventListener('click', goToPrevCard);

$('btn-redo-wrong').addEventListener('click', () => {
  if (wrongCards.length === 0) return;
  const deckIdx = decks.indexOf(currentDeck);
  startStudy(deckIdx, true);
});

$('btn-redo-all').addEventListener('click', () => {
  const deckIdx = decks.indexOf(currentDeck);
  startStudy(deckIdx, false);
});

$('btn-back-home').addEventListener('click', () => {
  showScreen('screen-home');
  renderHome();
});

// Modal
$('btn-add-deck').addEventListener('click', () => openDeckModal());
$('modal-deck-close').addEventListener('click', closeDeckModal);
$('btn-cancel-deck').addEventListener('click', closeDeckModal);
$('btn-save-deck').addEventListener('click', saveDeck);
$('btn-delete-deck').addEventListener('click', deleteDeck);
$('btn-add-card').addEventListener('click', () => {
  editorCards.push({ id: genId(), front: '', back: '', phonetic: '', example: '' });
  renderCardsEditor();
  // Scroll to bottom
  const editor = $('cards-editor');
  setTimeout(() => editor.lastChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 100);
});

// Close modal on overlay click
$('modal-deck').addEventListener('click', e => {
  if (e.target === $('modal-deck')) closeDeckModal();
});

// Settings Modal
$('modal-settings-close').addEventListener('click', closeSettingsModal);
$('btn-save-settings').addEventListener('click', saveSettingsFromUI);
$('modal-settings').addEventListener('click', e => {
  if (e.target === $('modal-settings')) closeSettingsModal();
});

// Keyboard shortcuts
document.addEventListener('keydown', e => {
  if ($('screen-study').classList.contains('active')) {
    if (e.key === 'ArrowRight' || e.key === 'l') markCard(true);
    if (e.key === 'ArrowLeft' || e.key === 'h') markCard(false);
    if (e.key === ' ') { e.preventDefault(); flipCard(); }
  }
});

// ============================================================
// MOBILE: iOS KEYBOARD / VIEWPORT HANDLING
// ============================================================

// When the iOS keyboard opens, the visual viewport shrinks.
// We adjust the modal-body max-height so it doesn't get hidden.
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', () => {
    const modal = $('modal-deck');
    if (!modal.classList.contains('hidden')) {
      const vh = window.visualViewport.height;
      const box = modal.querySelector('.modal-box');
      if (box) {
        box.style.maxHeight = Math.min(vh * 0.95, window.innerHeight * 0.95) + 'px';
      }
    }
  });
}

// Prevent default touch scroll while dragging a card
document.addEventListener('touchmove', e => {
  // Only block if there's an active card drag in progress
  if (document.querySelector('.flash-card') && e.cancelable) {
    // Allow vertical scroll in modal and home, block in study-main during swipe
    const studyMain = document.querySelector('.study-main');
    if (studyMain && studyMain.contains(e.target)) {
      // Will be managed by individual card's touch handler
    }
  }
}, { passive: true });

// ============================================================
// CARD LIST MODAL LOGIC
// ============================================================

function formatInterval(minutes) {
  if (!minutes || minutes <= 0) return '0分';
  if (minutes < 60) return `${minutes}分`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}時間`;
  const days = Math.round(hours / 24);
  return `${days}日`;
}

function getSrsInfo(card) {
  if (!card.srs || card.srs.lastReviewed === 0) {
    return {
      retention: 0,
      nextText: '未学習',
      intervalText: '未設定',
      level: 0,
      repetitions: 0
    };
  }
  
  const now = Date.now();
  const elapsed = now - card.srs.lastReviewed;
  const interval = card.srs.interval || 0;
  const intervalMs = interval * 60 * 1000;
  
  let retention = 100;
  if (intervalMs > 0) {
    // Retention rate decays to 50% at the interval time (Leitner/SM2 scheduling)
    retention = Math.round(Math.exp(-0.693 * elapsed / intervalMs) * 100);
    retention = Math.max(0, Math.min(100, retention));
  } else {
    retention = 0;
  }
  
  let nextText = '';
  const diffMin = Math.round((card.srs.nextReview - now) / (60 * 1000));
  if (diffMin <= 0) {
    nextText = '今すぐ復習';
  } else if (diffMin < 60) {
    nextText = `${diffMin}分後`;
  } else {
    const diffHours = Math.round(diffMin / 60);
    if (diffHours < 24) {
      nextText = `${diffHours}時間後`;
    } else {
      nextText = `${Math.round(diffHours / 24)}日後`;
    }
  }

  const intervalText = formatInterval(interval);
  const repetitions = card.srs.repetitions || 0;
  
  return {
    retention,
    nextText,
    intervalText,
    level: repetitions,
    repetitions
  };
}

function openCardListModal(type) {
  const modal = $('modal-card-list');
  const titleEl = $('modal-card-list-title');
  const container = $('card-list-container');
  
  const list = type === 'correct' ? correctCards : wrongCards;
  const label = type === 'correct' ? '覚えた単語' : '学習中の単語';
  
  titleEl.textContent = `${label} (${list.length})`;
  container.innerHTML = '';
  
  if (list.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: 24px 0;">
        <div class="empty-state-icon" style="font-size: 2.5rem;">📭</div>
        <p>該当する単語はありません</p>
      </div>`;
  } else {
    list.forEach(card => {
      const srs = getSrsInfo(card);
      let retentionColor = '#f87171'; // Red
      if (srs.retention >= 80) {
        retentionColor = '#34d399'; // Green
      } else if (srs.retention >= 50) {
        retentionColor = '#fbbf24'; // Yellow
      }
      
      const item = document.createElement('div');
      item.className = 'list-card-item';
      item.innerHTML = `
        <div class="list-card-left">
          <div class="list-card-front">${escHtml(card.front)}</div>
          <div class="list-card-back">${escHtml(card.back)}</div>
          <div class="list-card-srs">
            ${srs.level > 0 ? `<span class="srs-pill srs-pill-level">Lv.${srs.level}</span>` : ''}
            <span class="srs-pill srs-pill-interval" title="次に出現するまでの復習間隔">間隔: ${srs.intervalText}</span>
            <span class="srs-retention" style="color: ${retentionColor}">定着率: ${srs.retention}%</span>
            <span class="srs-separator">·</span>
            <span class="srs-next">次回: ${srs.nextText}</span>
          </div>
        </div>
        <button class="list-card-speak" title="英語読み上げ">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
          </svg>
        </button>`;
      
      const speakBtn = item.querySelector('.list-card-speak');
      speakBtn.addEventListener('click', e => {
        e.stopPropagation();
        speakText(card.front);
      });
      
      container.appendChild(item);
    });
  }
  
  modal.classList.remove('hidden');
}

function closeCardListModal() {
  $('modal-card-list').classList.add('hidden');
}

// Badge click events
$('btn-show-learning').addEventListener('click', () => openCardListModal('learning'));
$('btn-show-correct').addEventListener('click', () => openCardListModal('correct'));

// Card list modal close events
$('modal-card-list-close').addEventListener('click', closeCardListModal);
$('btn-close-card-list').addEventListener('click', closeCardListModal);
$('modal-card-list').addEventListener('click', e => {
  if (e.target === $('modal-card-list')) closeCardListModal();
});

// ============================================================
// DECK DETAIL MODAL LOGIC (プロジェクト詳細・グラデーション円グラフ)
// ============================================================

let detailFilteredCards = [];
let detailRenderedCount = 0;
const DETAIL_CHUNK_SIZE = 50;

function getCardStudyStatus(card) {
  if (!currentDeck) return { type: 'unlearned', label: '未学習', badgeClass: 'badge-status-unlearned', retention: 0, nextText: '未着手', intervalText: '未設定', level: 0, barClass: 'unlearned', icon: '○' };

  const isMastered = currentDeck.learned && currentDeck.learned.includes(card.id);
  const isSessionWrong = wrongCards.includes(card);
  const hasReviewed = card.srs && card.srs.lastReviewed > 0;
  
  const srs = getSrsInfo(card);

  if (isMastered) {
    const ret = Math.max(80, srs.retention || 100);
    return {
      type: 'mastered',
      label: '覚えた',
      badgeClass: 'badge-status-mastered',
      retention: ret,
      nextText: srs.nextText === '未学習' ? '習得済' : srs.nextText,
      intervalText: srs.intervalText,
      level: srs.level,
      barClass: 'mastered',
      icon: '✓'
    };
  } else if (isSessionWrong || hasReviewed) {
    return {
      type: 'learning',
      label: '学習中',
      badgeClass: 'badge-status-learning',
      retention: srs.retention,
      nextText: srs.nextText ? srs.nextText : '復習対象',
      intervalText: srs.intervalText,
      level: srs.level,
      barClass: 'learning',
      icon: '🔥'
    };
  } else {
    return {
      type: 'unlearned',
      label: '未学習',
      badgeClass: 'badge-status-unlearned',
      retention: 0,
      nextText: '未着手',
      intervalText: '未設定',
      level: 0,
      barClass: 'unlearned',
      icon: '○'
    };
  }
}

function openDeckDetailModal() {
  if (!currentDeck) return;

  const modal = $('modal-deck-detail');
  if (!modal) return;

  // 1. デッキヘッダーの反映
  const emojiEl = $('detail-deck-emoji');
  if (emojiEl) emojiEl.textContent = currentDeck.emoji || '📙';
  const nameEl = $('detail-deck-name');
  if (nameEl) nameEl.textContent = currentDeck.name || 'プロジェクト詳細';
  const subEl = $('detail-deck-sub');
  if (subEl) subEl.textContent = `全 ${currentDeck.cards.length} 単語の学習進捗と習得度`;

  // 2. 覚えた / 学習中 / 未学習の集計
  const total = currentDeck.cards.length;
  let masteredCount = 0;
  let learningCount = 0;
  let unlearnedCount = 0;

  currentDeck.cards.forEach(card => {
    const st = getCardStudyStatus(card);
    if (st.type === 'mastered') masteredCount++;
    else if (st.type === 'learning') learningCount++;
    else unlearnedCount++;
  });

  const pctMastered = total > 0 ? Math.round((masteredCount / total) * 100) : 0;
  const pctLearning = total > 0 ? Math.round((learningCount / total) * 100) : 0;
  const pctUnlearned = total > 0 ? Math.max(0, 100 - pctMastered - pctLearning) : 0;

  // 3. グラデーション円グラフ (SVG ドーナツ) の更新
  const C = 2 * Math.PI * 62; // 半径62の円周: 約 389.56
  const segU = $('donut-seg-unlearned');
  const segL = $('donut-seg-learning');
  const segM = $('donut-seg-mastered');

  if (total > 0) {
    const uLen = (unlearnedCount / total) * C;
    const lLen = (learningCount / total) * C;
    const mLen = (masteredCount / total) * C;

    if (segU) {
      segU.style.strokeDasharray = `${uLen} ${C}`;
      segU.style.strokeDashoffset = '0';
    }
    if (segL) {
      segL.style.strokeDasharray = `${lLen} ${C}`;
      segL.style.strokeDashoffset = `${-uLen}`;
    }
    if (segM) {
      segM.style.strokeDasharray = `${mLen} ${C}`;
      segM.style.strokeDashoffset = `${-(uLen + lLen)}`;
    }
  } else {
    if (segU) segU.style.strokeDasharray = `0 ${C}`;
    if (segL) segL.style.strokeDasharray = `0 ${C}`;
    if (segM) segM.style.strokeDasharray = `0 ${C}`;
  }

  // 中央の数値
  const donutPct = $('donut-pct');
  if (donutPct) donutPct.textContent = `${pctMastered}%`;
  const donutCount = $('donut-count');
  if (donutCount) donutCount.textContent = `${masteredCount} / ${total} 語`;

  // 4. メトリクス数値の更新
  const metricMNum = $('metric-mastered-num');
  if (metricMNum) metricMNum.textContent = masteredCount;
  const metricMPct = $('metric-mastered-pct');
  if (metricMPct) metricMPct.textContent = `${pctMastered}%`;

  const metricLNum = $('metric-learning-num');
  if (metricLNum) metricLNum.textContent = learningCount;
  const metricLPct = $('metric-learning-pct');
  if (metricLPct) metricLPct.textContent = `${pctLearning}%`;

  const metricUNum = $('metric-unlearned-num');
  if (metricUNum) metricUNum.textContent = unlearnedCount;
  const metricUPct = $('metric-unlearned-pct');
  if (metricUPct) metricUPct.textContent = `${pctUnlearned}%`;

  // 5. 検索窓 & タブのリセット
  const searchInput = $('detail-search-input');
  if (searchInput) searchInput.value = '';

  const tabs = document.querySelectorAll('.detail-tab');
  tabs.forEach(t => t.classList.toggle('active', t.dataset.filter === 'all'));

  // 6. カードリストの描画
  filterAndRenderDetailCards(true);

  modal.classList.remove('hidden');
}

function closeDeckDetailModal() {
  const modal = $('modal-deck-detail');
  if (modal) modal.classList.add('hidden');
}

function filterAndRenderDetailCards(reset = true) {
  if (!currentDeck) return;

  const query = ($('detail-search-input')?.value || '').trim().toLowerCase();
  const activeTab = document.querySelector('.detail-tab.active')?.dataset.filter || 'all';

  if (reset) {
    detailRenderedCount = 0;
    const container = $('detail-card-list');
    if (container) container.scrollTop = 0;
  }

  detailFilteredCards = currentDeck.cards.map((card, idx) => ({
    card,
    idx: idx + 1,
    status: getCardStudyStatus(card)
  })).filter(item => {
    if (activeTab !== 'all' && item.status.type !== activeTab) {
      return false;
    }
    if (query) {
      const front = (item.card.front || '').toLowerCase();
      const back = (item.card.back || '').toLowerCase();
      const example = (item.card.example || '').toLowerCase();
      return front.includes(query) || back.includes(query) || example.includes(query);
    }
    return true;
  });

  const badge = $('detail-cards-count-badge');
  if (badge) badge.textContent = `${detailFilteredCards.length}枚`;

  const container = $('detail-card-list');
  if (!container) return;

  if (reset) {
    container.innerHTML = '';
  }

  if (detailFilteredCards.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: 32px 0;">
        <div class="empty-state-icon" style="font-size: 2.2rem;">🔍</div>
        <p>該当する単語は見つかりませんでした</p>
      </div>`;
    return;
  }

  renderMoreDetailCards();
}

function renderMoreDetailCards() {
  const container = $('detail-card-list');
  if (!container) return;

  const nextSlice = detailFilteredCards.slice(detailRenderedCount, detailRenderedCount + DETAIL_CHUNK_SIZE);
  if (nextSlice.length === 0) return;

  const fragment = document.createDocumentFragment();

  nextSlice.forEach(item => {
    const { card, idx, status } = item;
    const row = document.createElement('div');
    row.className = 'detail-card-item';

    // 復習間隔と出現頻度に関するメタ情報のHTML
    let srsMetaHtml = '';
    if (status.type === 'mastered') {
      srsMetaHtml = `
        <div class="card-srs-meta">
          <span class="srs-chip srs-chip-interval" title="次に出現するまでの復習間隔（出現頻度）">間隔: ${status.intervalText}</span>
          <span class="srs-chip srs-chip-next" title="次回の復習出現予定">次回: ${status.nextText}</span>
        </div>`;
    } else if (status.type === 'learning') {
      srsMetaHtml = `
        <div class="card-srs-meta">
          <span class="srs-chip srs-chip-learning" title="要復習">次回: ${status.nextText}</span>
          <span class="srs-chip srs-chip-retention">定着 ${status.retention}%</span>
        </div>`;
    } else {
      srsMetaHtml = `
        <div class="card-srs-meta">
          <span class="srs-chip srs-chip-unlearned">未着手</span>
        </div>`;
    }

    row.innerHTML = `
      <div class="detail-card-left">
        <div class="detail-card-front-row">
          <span class="detail-card-idx">#${idx}</span>
          <span class="detail-card-front">${escHtml(card.front)}</span>
          ${card.phonetic ? `<span class="detail-card-phonetic">${escHtml(card.phonetic)}</span>` : ''}
        </div>
        <div class="detail-card-back">${escHtml(card.back)}</div>
        ${card.example ? `<div class="detail-card-example">"${escHtml(card.example)}"</div>` : ''}
      </div>
      <div class="detail-card-right">
        <div class="detail-card-actions">
          <span class="card-status-badge ${status.badgeClass}">
            ${status.icon} ${status.label}
            ${status.level > 0 ? `<span class="badge-sub-lv">Lv.${status.level}</span>` : ''}
          </span>
          <button class="detail-card-speak" title="英語読み上げ">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
            </svg>
          </button>
        </div>
        <div class="card-mastery-bar-wrap" title="定着率: ${status.retention}%">
          <div class="card-mastery-bar ${status.barClass}" style="width: ${status.retention}%"></div>
        </div>
        ${srsMetaHtml}
      </div>
    `;

    const speakBtn = row.querySelector('.detail-card-speak');
    if (speakBtn) {
      speakBtn.addEventListener('click', e => {
        e.stopPropagation();
        speakText(card.front);
      });
    }

    fragment.appendChild(row);
  });

  container.appendChild(fragment);
  detailRenderedCount += nextSlice.length;
}

// 題名クリックイベント (プロジェクト詳細を開く)
const deckTitleBtn = $('study-deck-title-btn');
if (deckTitleBtn) {
  deckTitleBtn.addEventListener('click', openDeckDetailModal);
  deckTitleBtn.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openDeckDetailModal();
    }
  });
}

// プロジェクト詳細モーダルのイベント
const modalDetailClose = $('modal-deck-detail-close');
if (modalDetailClose) modalDetailClose.addEventListener('click', closeDeckDetailModal);

const modalDetailSettings = $('modal-deck-detail-settings');
if (modalDetailSettings) {
  modalDetailSettings.addEventListener('click', () => {
    closeDeckDetailModal();
    openSettingsModal();
  });
}

const modalDetailCloseBtn = $('modal-deck-detail-close-btn');
if (modalDetailCloseBtn) modalDetailCloseBtn.addEventListener('click', closeDeckDetailModal);

const modalDeckDetail = $('modal-deck-detail');
if (modalDeckDetail) {
  modalDeckDetail.addEventListener('click', e => {
    if (e.target === modalDeckDetail) closeDeckDetailModal();
  });
}

// 検索入力イベント
const searchInput = $('detail-search-input');
if (searchInput) {
  searchInput.addEventListener('input', () => filterAndRenderDetailCards(true));
}

// フィルタータブ切り替えイベント
const detailTabsWrap = $('detail-tabs');
if (detailTabsWrap) {
  detailTabsWrap.addEventListener('click', e => {
    const tab = e.target.closest('.detail-tab');
    if (!tab) return;
    document.querySelectorAll('.detail-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    filterAndRenderDetailCards(true);
  });
}

// レジェンドカードクリックで該当フィルターへ素早くジャンプ
const filterCardM = $('filter-card-mastered');
if (filterCardM) {
  filterCardM.addEventListener('click', () => {
    const targetTab = document.querySelector('.detail-tab[data-filter="mastered"]');
    if (targetTab) {
      document.querySelectorAll('.detail-tab').forEach(t => t.classList.remove('active'));
      targetTab.classList.add('active');
      filterAndRenderDetailCards(true);
    }
  });
}

const filterCardL = $('filter-card-learning');
if (filterCardL) {
  filterCardL.addEventListener('click', () => {
    const targetTab = document.querySelector('.detail-tab[data-filter="learning"]');
    if (targetTab) {
      document.querySelectorAll('.detail-tab').forEach(t => t.classList.remove('active'));
      targetTab.classList.add('active');
      filterAndRenderDetailCards(true);
    }
  });
}

const filterCardU = $('filter-card-unlearned');
if (filterCardU) {
  filterCardU.addEventListener('click', () => {
    const targetTab = document.querySelector('.detail-tab[data-filter="unlearned"]');
    if (targetTab) {
      document.querySelectorAll('.detail-tab').forEach(t => t.classList.remove('active'));
      targetTab.classList.add('active');
      filterAndRenderDetailCards(true);
    }
  });
}

// カードリストの無限スクロール
const detailCardListEl = $('detail-card-list');
if (detailCardListEl) {
  detailCardListEl.addEventListener('scroll', () => {
    if (detailCardListEl.scrollTop + detailCardListEl.clientHeight >= detailCardListEl.scrollHeight - 100) {
      if (detailRenderedCount < detailFilteredCards.length) {
        renderMoreDetailCards();
      }
    }
  }, { passive: true });
}

// ============================================================
// METRONOME LOGIC
// ============================================================

function updateMetroDots() {
  const container = document.querySelector('.metro-dots');
  if (!container) return;
  container.innerHTML = '';
  for (let i = 0; i < beatsPerMeasure; i++) {
    const dot = document.createElement('span');
    dot.className = 'metro-dot';
    dot.id = `metro-dot-${i}`;
    container.appendChild(dot);
  }
}

function highlightBeat(beatNumber) {
  for (let i = 0; i < beatsPerMeasure; i++) {
    const dot = $(`metro-dot-${i}`);
    if (dot) dot.className = 'metro-dot';
  }
  const currentDot = $(`metro-dot-${beatNumber}`);
  if (currentDot) {
    if (beatNumber === 0) {
      currentDot.classList.add('active-0');
    } else {
      currentDot.classList.add('active-other');
    }
  }
}

function clearActiveDots() {
  for (let i = 0; i < beatsPerMeasure; i++) {
    const dot = $(`metro-dot-${i}`);
    if (dot) dot.className = 'metro-dot';
  }
}

function nextBeat() {
  const secondsPerBeat = 60.0 / metroBpm;
  nextNoteTime += secondsPerBeat;
  currentBeat = (currentBeat + 1) % beatsPerMeasure;

  // SYNC ON時: 再生中のBGMのcurrentTimeとメトロノームの拍位相をリアルタイムで自動ロック（一時停止→再開時のズレも自動補正）
  if (typeof isMetroBgmSync !== 'undefined' && isMetroBgmSync && typeof BgmManager !== 'undefined' && audioCtx) {
    const track = BgmManager.getActiveTrack();
    if (track && track.audio && !track.audio.paused && track.bpm) {
      const ahead = nextNoteTime - audioCtx.currentTime;
      const expectedAudioTime = track.audio.currentTime + ahead;
      const offset = track.beatOffset || 0;
      let phase = (expectedAudioTime - offset) % secondsPerBeat;
      if (phase < 0) phase += secondsPerBeat;
      const err = phase <= secondsPerBeat / 2 ? phase : phase - secondsPerBeat;

      if (Math.abs(err) > 0.008) {
        // 大きなズレ（再開直後など）は即座に、小さなドリフトは滑らかに補正
        nextNoteTime -= Math.abs(err) > 0.08 ? err : err * 0.5;
        while (nextNoteTime < audioCtx.currentTime + 0.005) {
          nextNoteTime += secondsPerBeat;
        }
        metroStartTime = nextNoteTime;
      }
    }
  }
}

function scheduleNote(beatNumber, time) {
  if (!audioCtx) return;
  const se = typeof volumeSettings !== 'undefined' ? volumeSettings.se : 0.25;
  if (se <= 0) return;
  
  const osc = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();
  osc.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  osc.frequency.value = beatNumber === 0 ? 1000 : 800;
  
  gainNode.gain.setValueAtTime(se, time);
  gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.05);

  osc.start(time);
  osc.stop(time + 0.05);

  const delay = (time - audioCtx.currentTime) * 1000;
  setTimeout(() => {
    if (isMetroPlaying) {
      highlightBeat(beatNumber);
      handleAutoBeat(beatNumber);
    }
  }, Math.max(0, delay));
}

function handleAutoBeat(beatNumber) {
  if (!settings || !settings.autoFlip) return;
  if (!currentDeck || studyIndex >= studyQueue.length) return;

  const studyScreen = $('screen-study');
  if (!studyScreen || !studyScreen.classList.contains('active')) return;

  const completeEl = $('study-complete');
  if (completeEl && !completeEl.classList.contains('hidden')) return;

  const currentCard = $('current-card');
  if (!currentCard || isCardTransitioning) return;

  if (beatNumber === 0) {
    // 1拍目: まだめくられていなければ裏面へめくる
    if (!isFlipped) {
      flipCard();
    }
  } else if (beatNumber === 1) {
    // 2拍目: めくられて裏面になっていれば次のカードへ進める（AUTO時は学習中にせず列の一番後ろに戻す）
    if (isFlipped) {
      deferCardAuto();
    }
  }
}

function metroScheduler() {
  while (nextNoteTime < audioCtx.currentTime + scheduleAheadTime) {
    scheduleNote(currentBeat, nextNoteTime);
    nextBeat();
  }
  metroTimerId = setTimeout(metroScheduler, lookahead);
}

const METRO_SYNC_KEY = 'swipecard_metro_sync';
let isMetroBgmSync = loadMetroSync();

function loadMetroSync() {
  try {
    const val = localStorage.getItem(METRO_SYNC_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

function saveMetroSync(val) {
  try {
    localStorage.setItem(METRO_SYNC_KEY, String(val));
  } catch {}
}

function updateMetroSyncUI() {
  const btn = $('btn-metro-sync');
  if (btn) {
    btn.classList.toggle('active', isMetroBgmSync);
    btn.title = isMetroBgmSync ? '曲のBPMと拍に自動同期 (ON)' : '曲との自動同期 (OFF)';
  }
}

function setMetroBpm(newBpm, syncPhase = false) {
  const clamped = Math.max(60, Math.min(200, Math.round(newBpm)));
  metroBpm = clamped;
  const slider = $('slider-metro-bpm');
  const label = $('label-metro-bpm');
  if (slider) slider.value = clamped;
  if (label) label.textContent = `${clamped} BPM`;

  if (isMetroPlaying && audioCtx) {
    if (syncPhase && typeof BgmManager !== 'undefined') {
      BgmManager.alignMetronomePhase();
    } else {
      metroStartTime = audioCtx.currentTime;
      currentBeat = 0;
      nextNoteTime = metroStartTime;
    }
  }
}

function toggleMetronome() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  const btn = $('btn-metro-toggle');
  if (isMetroPlaying) {
    stopMetronome();
  } else {
    isMetroPlaying = true;
    currentBeat = 0;
    metroStartTime = audioCtx.currentTime; // Track absolute start time of metronome session
    nextNoteTime = metroStartTime;
    if (btn) {
      btn.classList.add('playing');
      btn.querySelector('.icon-play').classList.add('hidden');
      btn.querySelector('.icon-stop').classList.remove('hidden');
    }
    if (isMetroBgmSync && typeof BgmManager !== 'undefined') {
      BgmManager.syncActiveTrackToMetronome(true);
    }
    metroScheduler();
  }
}

function startMetronome() {
  if (!isMetroPlaying) {
    toggleMetronome();
  }
}

function stopMetronome() {
  isMetroPlaying = false;
  clearTimeout(metroTimerId);
  const btn = $('btn-metro-toggle');
  if (btn) {
    btn.classList.remove('playing');
    btn.querySelector('.icon-play').classList.remove('hidden');
    btn.querySelector('.icon-stop').classList.add('hidden');
  }
  clearActiveDots();
}

// Rhythm Game Bonus Check Logic
function checkRhythmFlip() {
  if (hasFlipBonusAwarded) return;
  hasFlipBonusAwarded = true;
  
  if (!isMetroPlaying || !audioCtx) {
    gachaProbabilityMultiplier = 1.0;
    return;
  }
  
  const elapsed = audioCtx.currentTime - metroStartTime;
  const beatLen = 60.0 / metroBpm;
  const pos = elapsed % beatLen;
  const dist = Math.min(pos, beatLen - pos);
  
  if (dist <= 0.15) { // 150ms timing window
    gachaProbabilityMultiplier = 1.1; // Set to 1.1
    awardRhythmBonus(50, 'GREAT FLIP!', gachaProbabilityMultiplier, true);
  } else {
    gachaProbabilityMultiplier = 0.9; // Set to 0.9
    awardRhythmBonus(0, 'FLIP', gachaProbabilityMultiplier, false);
  }
}

function checkRhythmSwipe() {
  if (!isMetroPlaying || !audioCtx) return;
  
  const elapsed = audioCtx.currentTime - metroStartTime;
  const beatLen = 60.0 / metroBpm;
  const pos = elapsed % beatLen;
  const dist = Math.min(pos, beatLen - pos);
  
  if (dist <= 0.15) { // 150ms timing window
    awardRhythmBonus(100, 'PERFECT SWIPE!', gachaProbabilityMultiplier, true);
  }
}

function awardRhythmBonus(points, message, multiplier, isOnBeat = true) {
  if (points > 0) {
    animateScoreIncrease(points);
    playRhythmBonusSound();
  }
}

function playRhythmBonusSound() {
  if (!audioCtx) return;
  const se = typeof volumeSettings !== 'undefined' ? volumeSettings.se : 0.25;
  if (se <= 0) return;
  const osc = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();
  osc.connect(gainNode);
  gainNode.connect(audioCtx.destination);
  
  osc.type = 'sine';
  osc.frequency.setValueAtTime(880, audioCtx.currentTime); // A5
  osc.frequency.setValueAtTime(1320, audioCtx.currentTime + 0.05); // E6
  
  gainNode.gain.setValueAtTime(0.48 * se, audioCtx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
  
  osc.start();
  osc.stop(audioCtx.currentTime + 0.15);
}

// Metronome Event Listeners
$('btn-metro-toggle').addEventListener('click', toggleMetronome);
if ($('btn-auto-flip-toggle')) {
  $('btn-auto-flip-toggle').addEventListener('click', toggleAutoFlip);
}
if ($('btn-metro-sync')) {
  $('btn-metro-sync').addEventListener('click', () => {
    isMetroBgmSync = !isMetroBgmSync;
    saveMetroSync(isMetroBgmSync);
    updateMetroSyncUI();
    if (isMetroBgmSync) {
      if (typeof BgmManager !== 'undefined') {
        const synced = BgmManager.syncActiveTrackToMetronome(true);
        if (synced) {
          showToast(`🎵 音楽のテンポ (${metroBpm} BPM) に同期しました`);
        } else {
          showToast('🎵 曲のBPM自動同期: ON');
        }
      }
    } else {
      showToast('✋ 曲との自動同期: OFF (手動BPM)');
    }
  });
}
$('slider-metro-bpm').addEventListener('input', e => {
  if (isMetroBgmSync) {
    isMetroBgmSync = false;
    saveMetroSync(false);
    updateMetroSyncUI();
  }
  metroBpm = parseInt(e.target.value);
  $('label-metro-bpm').textContent = `${metroBpm} BPM`;
  if (isMetroPlaying && audioCtx) {
    // Reset alignment after BPM change to ensure rhythm game timing sync
    metroStartTime = audioCtx.currentTime;
    currentBeat = 0;
    nextNoteTime = metroStartTime;
  }
});
updateMetroSyncUI();

// ============================================================
// AUDIO CONTEXT HELPER
// ============================================================
function initAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

// ============================================================
// PACHINKO GACHA LOGIC & CONTROLS
// ============================================================

function clearReelIntervals() {
  activeReelIntervals.forEach(id => clearInterval(id));
  activeReelIntervals = [];
}

function updatePachinkoUI() {
  const badge = $('btn-pachinko-score');
  const reel0 = $('reel-0');
  const reel1 = $('reel-1');
  const reel2 = $('reel-2');
  const statusEl = $('pachinko-modal-status');
  
  if (!isPachinkoEnabled) {
    if (reel0) reel0.textContent = '';
    if (reel1) reel1.textContent = '';
    if (reel2) reel2.textContent = '';
    if (statusEl) {
      statusEl.className = 'pachinko-status-mini';
      statusEl.textContent = 'OFF';
    }
    if (badge) {
      badge.classList.remove('spinning', 'rush-active');
      badge.classList.add('pachinko-disabled');
      badge.setAttribute('title', 'パチンコ機能: 停止中 (タップで再開)');
    }
  } else {
    if (reel0 && !reel0.textContent) reel0.textContent = '3';
    if (reel1 && !reel1.textContent) reel1.textContent = '5';
    if (reel2 && !reel2.textContent) reel2.textContent = '9';
    if (statusEl && !isReelSpinning && !isSlotToggling) {
      statusEl.className = 'pachinko-status-mini';
      statusEl.textContent = 'READY';
    }
    if (badge) {
      badge.classList.remove('pachinko-disabled');
      badge.setAttribute('title', 'パチンコ機能: 稼働中 (タップで停止)');
    }
  }
  const bgR0 = $('bg-reel-0');
  const bgR1 = $('bg-reel-1');
  const bgR2 = $('bg-reel-2');
  if (bgR0 && reel0) bgR0.textContent = reel0.textContent;
  if (bgR1 && reel1) bgR1.textContent = reel1.textContent;
  if (bgR2 && reel2) bgR2.textContent = reel2.textContent;
  updateBgSlotUI();
}

function togglePachinkoState() {
  if (isSlotToggling) return;
  initAudioContext();
  
  if (isPachinkoEnabled) {
    disablePachinkoWithAnimation();
  } else {
    enablePachinkoWithAnimation();
  }
}

function disablePachinkoWithAnimation() {
  isSlotToggling = true;
  clearReelIntervals();
  
  if (isRushActive) {
    endRush();
  }
  
  const badge = $('btn-pachinko-score');
  if (badge) {
    badge.classList.remove('rush-active');
    badge.classList.add('spinning');
  }
  
  const statusEl = $('pachinko-modal-status');
  if (statusEl) {
    statusEl.textContent = 'STOPPING...';
    statusEl.className = 'pachinko-status-mini neon-blink';
  }
  
  playSlotSpinSound();
  
  const reel0 = $('reel-0');
  const reel1 = $('reel-1');
  const reel2 = $('reel-2');
  
  let count0 = 0;
  let count1 = 0;
  let count2 = 0;
  const spinInterval = 45;
  
  const int0 = setInterval(() => {
    if (reel0) reel0.textContent = Math.floor(Math.random() * 9) + 1;
    count0++;
    playReelTickSound();
    if (count0 > 8) {
      clearInterval(int0);
      if (reel0) reel0.textContent = '';
      playReelStopSound();
    }
  }, spinInterval);
  
  const int1 = setInterval(() => {
    if (reel1) reel1.textContent = Math.floor(Math.random() * 9) + 1;
    count1++;
    playReelTickSound();
    if (count1 > 14) {
      clearInterval(int1);
      if (reel1) reel1.textContent = '';
      playReelStopSound();
    }
  }, spinInterval);
  
  const int2 = setInterval(() => {
    if (reel2) reel2.textContent = Math.floor(Math.random() * 9) + 1;
    count2++;
    playReelTickSound();
    if (count2 > 20) {
      clearInterval(int2);
      if (reel2) reel2.textContent = '';
      playReelStopSound();
      
      // 停止完了処理: 無地確定
      isPachinkoEnabled = false;
      savePachinkoEnabled(false);
      isReelSpinning = false;
      isSlotToggling = false;
      
      updatePachinkoUI();
      showToast('パチンコ機能を停止しました');
    }
  }, spinInterval);
  
  activeReelIntervals.push(int0, int1, int2);
}

function enablePachinkoWithAnimation() {
  isSlotToggling = true;
  clearReelIntervals();
  
  const badge = $('btn-pachinko-score');
  if (badge) {
    badge.classList.remove('pachinko-disabled');
    badge.classList.add('spinning');
  }
  
  const statusEl = $('pachinko-modal-status');
  if (statusEl) {
    statusEl.textContent = 'STARTING...';
    statusEl.className = 'pachinko-status-mini neon-blink';
  }
  
  playSlotSpinSound();
  
  const reel0 = $('reel-0');
  const reel1 = $('reel-1');
  const reel2 = $('reel-2');
  
  let count0 = 0;
  let count1 = 0;
  let count2 = 0;
  const spinInterval = 45;
  const defaultTargets = [3, 5, 9];
  
  const int0 = setInterval(() => {
    if (reel0) reel0.textContent = Math.floor(Math.random() * 9) + 1;
    count0++;
    playReelTickSound();
    if (count0 > 8) {
      clearInterval(int0);
      if (reel0) reel0.textContent = defaultTargets[0];
      playReelStopSound();
    }
  }, spinInterval);
  
  const int1 = setInterval(() => {
    if (reel1) reel1.textContent = Math.floor(Math.random() * 9) + 1;
    count1++;
    playReelTickSound();
    if (count1 > 14) {
      clearInterval(int1);
      if (reel1) reel1.textContent = defaultTargets[1];
      playReelStopSound();
    }
  }, spinInterval);
  
  const int2 = setInterval(() => {
    if (reel2) reel2.textContent = Math.floor(Math.random() * 9) + 1;
    count2++;
    playReelTickSound();
    if (count2 > 20) {
      clearInterval(int2);
      if (reel2) reel2.textContent = defaultTargets[2];
      playReelStopSound();
      
      // 有効化完了処理
      isPachinkoEnabled = true;
      savePachinkoEnabled(true);
      isReelSpinning = false;
      isSlotToggling = false;
      
      updatePachinkoUI();
      showToast('パチンコ機能を再開しました');
    }
  }, spinInterval);
  
  activeReelIntervals.push(int0, int1, int2);
}

function initPachinkoState() {
  updatePachinkoUI();
  const badge = $('btn-pachinko-score');
  if (badge) {
    badge.addEventListener('click', togglePachinkoState);
  }
}

let _slotResultTimer = null;
let _lastLotteryTime = 0;

function checkGachaChance() {
  if (!isPachinkoEnabled || isSlotToggling) return;
  // スロット回転演出を廃止し、全カードで毎回即座に抽選を実行
  runInstantSlotLottery();
}

function runInstantSlotLottery() {
  if (!isPachinkoEnabled || isSlotToggling) return;

  const now = performance.now();
  const dtSec = _lastLotteryTime > 0 ? (now - _lastLotteryTime) / 1000 : 999;
  _lastLotteryTime = now;

  // スピードが速すぎる（1.0秒未満の連打）と当たりにくくなる補正
  // dt >= 1.0秒: 1.0倍 / 0.5秒: 0.25倍 / 0.38秒以下: 0.15倍(下限)
  const speedMultiplier = dtSec >= 1.0 ? 1.0 : Math.max(0.15, dtSec * dtSec);

  const badge = $('btn-pachinko-score');
  if (badge) {
    badge.classList.remove('spinning');
    if (isRushActive) {
      badge.classList.add('rush-active');
    } else {
      badge.classList.remove('rush-active');
    }
  }

  const scoreWrap = $('footer-score-wrap');
  if (scoreWrap) {
    if (isRushActive) {
      scoreWrap.classList.add('rush-active');
    } else {
      scoreWrap.classList.remove('rush-active');
    }
  }

  let isWin = false;
  let targetCombination = [];
  let triggersRush = false;

  // 当たり数字の抽選:
  // ・通常時 (RUSH外): 1～9すべて当たり。確率 1/62 (約1.61%)
  //   → RUSH突入率: 0.10 * (1/62) ≒ 1/620 → 1000回抽選で80.1%が1回以上RUSH突入
  // ・RUSH時: 1～9すべて当たり。確率 1/40 (2.5%)
  const winningDigits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const baseWinRate = isRushActive ? (1 / 40) : (1 / 62);
  const winRate = baseWinRate * gachaProbabilityMultiplier * speedMultiplier;
  const roll = Math.random();

  if (roll < winRate) {
    isWin = true;
    const idx = Math.min(winningDigits.length - 1, Math.floor((roll / winRate) * winningDigits.length));
    const winDigit = winningDigits[idx];
    targetCombination = [winDigit, winDigit, winDigit];

    if (isRushActive) {
      triggersRush = true;
    } else {
      // 777当選時は50%、それ以外の普通の当たりでも1/20 (5%)の確率で大当たりRUSH突入
      triggersRush = (winDigit === 7) ? (Math.random() < 0.5) : (Math.random() < 1 / 20);
    }
  } else {
    // ハズレ目（3つ揃わない組み合わせ）
    const d1 = Math.floor(Math.random() * 9) + 1;
    let d2 = Math.floor(Math.random() * 9) + 1;
    let d3 = Math.floor(Math.random() * 9) + 1;
    while (d2 === d1 && d3 === d1) {
      d2 = Math.floor(Math.random() * 9) + 1;
      d3 = Math.floor(Math.random() * 9) + 1;
    }
    targetCombination = [d1, d2, d3];
  }

  // リール回転演出なしで即座に結果の数字を表示
  const reel0 = $('reel-0');
  const reel1 = $('reel-1');
  const reel2 = $('reel-2');
  if (reel0) reel0.textContent = targetCombination[0];
  if (reel1) reel1.textContent = targetCombination[1];
  if (reel2) reel2.textContent = targetCombination[2];

  const bgR0 = $('bg-reel-0');
  const bgR1 = $('bg-reel-1');
  const bgR2 = $('bg-reel-2');
  if (bgR0) bgR0.textContent = targetCombination[0];
  if (bgR1) bgR1.textContent = targetCombination[1];
  if (bgR2) bgR2.textContent = targetCombination[2];

  const winDigit = targetCombination[0]; // ゾロ目の数字 (1/3/5/7/8)
  evaluateSlotResult(isWin, triggersRush, winDigit);
}

function evaluateSlotResult(isWin, triggersRush, winDigit) {
  isReelSpinning = false;
  if (!isPachinkoEnabled) return;
  const statusEl = $('pachinko-modal-status');
  if (!statusEl) return;

  if (_slotResultTimer) {
    clearTimeout(_slotResultTimer);
    _slotResultTimer = null;
  }

  statusEl.className = 'pachinko-status-mini';
  const bgSlot = $('study-bg-slot');
  const reels = [$('reel-0'), $('reel-1'), $('reel-2')];
  if (bgSlot) bgSlot.classList.remove('win-flash', 'win-777');
  reels.forEach(r => { if (r) r.classList.remove('win-777'); });
  
  if (isWin) {
    statusEl.textContent = 'WIN!';
    statusEl.classList.add('win-flash');
    if (bgSlot) {
      bgSlot.classList.add('win-flash');
      if (winDigit === 7) bgSlot.classList.add('win-777');
    }
    if (winDigit === 7) {
      reels.forEach(r => { if (r) r.classList.add('win-777'); });
    }
    
    if (triggersRush) {
      sessionJackpots++;
    } else {
      sessionHits++;
    }
    
    const points = isRushActive ? 3000 : 1000;
    animateScoreIncrease(points);

    const scheduleRushStart = (delayMs) => {
      setTimeout(() => {
        if (!isPachinkoEnabled || isRushActive) return;
        isRushActive = true;
        startRush();
      }, delayMs);
    };

    // 当たり音: ゾロ目の種類 × RUSHトリガー有無で再生フローを制御
    playWinSound(winDigit, triggersRush, isRushActive, () => {
      // 1/20の大当たりルート: 通常当たり音終了後、大当たりRUSH入.mp4 (2秒カット版) 開始から6秒後(=元曲8秒地点)にRUSH突入
      scheduleRushStart(6000);
    });

    _slotResultTimer = setTimeout(() => {
      if (!isPachinkoEnabled) return;
      statusEl.classList.remove('win-flash');
      statusEl.textContent = 'READY';
      if (bgSlot) bgSlot.classList.remove('win-flash', 'win-777');
      reels.forEach(r => { if (r) r.classList.remove('win-777'); });
    }, 2200);

    if (triggersRush) {
      if (isRushActive) {
        rushTimeRemaining += 20; // Extend RUSH
        const footerStatusEl = $('score-badge-status-text');
        if (footerStatusEl) footerStatusEl.textContent = `RUSH: ${rushTimeRemaining}s`;
        showToast('⚡ RUSH EXTENDED +20s! ⚡');
        // Only play RUSH延長.mp4 if winDigit is 7 to avoid overlapping with RUSH1111/3333/etc.
        if (winDigit === 7) {
          playRushExtendSound();
        }
      } else if (winDigit === 7) {
        // 777によるRUSH突入: 「大当たりRUSH入」の最初から再生するため8秒後にRUSH突入
        scheduleRushStart(8000);
      }
    }
  } else {
    statusEl.textContent = 'READY';
  }
}

function animateScoreIncrease(amount) {
  const scoreValEl = $('pachinko-score-val');
  if (!scoreValEl) return;
  const targetScore = score + amount;
  const step = Math.ceil(amount / 20);
  
  const timer = setInterval(() => {
    score += step;
    if (score >= targetScore) {
      score = targetScore;
      clearInterval(timer);
      saveScore(score);
    }
    scoreValEl.textContent = String(score).padStart(5, '0');
  }, 30);
}

// ============================================================
// RUSH TIMER LOGIC
// ============================================================
function startRush() {
  if (rushTimerInterval) clearInterval(rushTimerInterval);
  
  if (rushTimeRemaining <= 0) {
    rushTimeRemaining = 100;
  }
  
  showToast('🔥 RUSH ENTERED! 🔥');
  // 音は evaluateSlotResult の playWinSound内で再生済みのためここでは再生しない
  if (typeof BgmManager !== 'undefined') BgmManager.onRushStart();
  resumeRush();
}

function resumeRush() {
  if (rushTimerInterval) clearInterval(rushTimerInterval);
  
  const scoreBadge = $('btn-pachinko-score');
  if (scoreBadge) scoreBadge.classList.add('rush-active');
  
  const scoreWrap = $('footer-score-wrap');
  if (scoreWrap) scoreWrap.classList.add('rush-active');

  const bgSlot = $('study-bg-slot');
  if (bgSlot) bgSlot.classList.add('rush-active');

  // Rush timer display in footer
  const rushTimer = $('footer-rush-timer');
  if (rushTimer) rushTimer.classList.add('active');
  const rushVal = $('footer-rush-val');
  if (rushVal) rushVal.textContent = `${rushTimeRemaining}s`;

  rushTimerInterval = setInterval(() => {
    rushTimeRemaining--;
    if (rushTimeRemaining <= 0) {
      endRush();
    } else {
      if (rushVal) rushVal.textContent = `${rushTimeRemaining}s`;
    }
  }, 1000);
}

function pauseRush() {
  if (rushTimerInterval) {
    clearInterval(rushTimerInterval);
    rushTimerInterval = null;
  }
}

function endRush() {
  rushTimeRemaining = 0;
  isRushActive = false;
  pauseRush();
  
  showToast('RUSH ENDED');
  resetRushUI();
  if (typeof BgmManager !== 'undefined') BgmManager.onRushEnd();
}

function resetRushUI() {
  const scoreBadge = $('btn-pachinko-score');
  if (scoreBadge) scoreBadge.classList.remove('rush-active');
  
  const scoreWrap = $('footer-score-wrap');
  if (scoreWrap) scoreWrap.classList.remove('rush-active');

  const bgSlot = $('study-bg-slot');
  if (bgSlot) bgSlot.classList.remove('rush-active');

  // Hide rush timer in footer
  const rushTimer = $('footer-rush-timer');
  if (rushTimer) rushTimer.classList.remove('active');
  const rushVal = $('footer-rush-val');
  if (rushVal) rushVal.textContent = '0s';
}

// ============================================================
// PARTICLE ANIMATION ENGINE
// ============================================================
function initParticleCanvas() {
  particleCanvas = $('particle-canvas');
  if (!particleCanvas) return;
  particleCtx = particleCanvas.getContext('2d');
  
  resizeParticleCanvas();
  window.addEventListener('resize', resizeParticleCanvas);
}

function resizeParticleCanvas() {
  if (!particleCanvas) return;
  const studyScreen = $('screen-study');
  if (studyScreen) {
    const rect = studyScreen.getBoundingClientRect();
    particleCanvas.width = rect.width;
    particleCanvas.height = rect.height;
  }
}

let brushStrokes = [];

function spawnBrushStrokeForAction(cardEl, correct, isAuto) {
  if (!particleCanvas || !particleCtx || !cardEl) return;
  const studyScreen = $('screen-study');
  if (!studyScreen) return;

  // Canvasサイズを最新化
  const studyRect = studyScreen.getBoundingClientRect();
  if (particleCanvas.width !== studyRect.width || particleCanvas.height !== studyRect.height) {
    particleCanvas.width = studyRect.width;
    particleCanvas.height = studyRect.height;
  }

  let targetEl = null;
  let color = '#34d399';
  let glowColor = 'rgba(52, 211, 153, 0.85)';
  let curveDir = 1;

  if (isAuto) {
    // オートモード時 → スロットボックスへ（サイバーブルー）
    targetEl = $('btn-pachinko-score');
    color = '#38bdf8';
    glowColor = 'rgba(56, 189, 248, 0.85)';
    curveDir = (Math.random() > 0.5 ? 1 : -1) * 0.5;
  } else if (correct) {
    // 覚えた時 → 覚えたボックスへ（緑色）
    targetEl = $('btn-show-correct');
    color = '#34d399';
    glowColor = 'rgba(52, 211, 153, 0.9)';
    curveDir = 1;
  } else {
    // 学習中の時 → 学習中ボックスへ（赤色）
    targetEl = $('btn-show-learning');
    color = '#f87171';
    glowColor = 'rgba(248, 113, 113, 0.9)';
    curveDir = -1;
  }

  if (!targetEl) return;

  const cardRect = cardEl.getBoundingClientRect();
  const targetRect = targetEl.getBoundingClientRect();

  const sx = cardRect.left - studyRect.left + cardRect.width / 2;
  // 文字に被らないようカード中央より少し上（上部1/4あたり）から光の尾を出す
  const sy = cardRect.top - studyRect.top + cardRect.height * 0.25;
  const ex = targetRect.left - studyRect.left + targetRect.width / 2;
  const ey = targetRect.top - studyRect.top + targetRect.height / 2;

  // 光の尾がカードの軌道に沿うコントロールポイント
  const dx = ex - sx;
  const dy = ey - sy;
  const cx = sx + dx * 0.45 + curveDir * 32;
  const cy = sy + dy * 0.52;

  // かすれ・毛先のサブ筆跡オフセットを生成
  const bristles = [
    { offsetX: 0, offsetY: 0, widthMul: 1.0, alphaMul: 1.0 },
    { offsetX: -5, offsetY: 3, widthMul: 0.42, alphaMul: 0.65 },
    { offsetX: 6, offsetY: -3, widthMul: 0.35, alphaMul: 0.55 },
    { offsetX: -2, offsetY: -6, widthMul: 0.25, alphaMul: 0.45 }
  ];

  brushStrokes.push({
    sx, sy, cx, cy, ex, ey,
    color,
    glowColor,
    bristles,
    targetEl,
    hitTriggered: false,
    startTime: performance.now(),
    growDuration: 260,   // カードからボックスへ伸びきる時間(ms)
    fadeDuration: 420    // 消えるまでの余韻(ms)
  });

  if (!particleAnimationId) {
    updateBrushStrokes();
  }
}

function evalQuadBezier(p0, p1, p2, t) {
  const inv = 1 - t;
  return inv * inv * p0 + 2 * inv * t * p1 + t * t * p2;
}

function updateBrushStrokes() {
  if (!particleCanvas || !particleCtx) return;
  particleCtx.clearRect(0, 0, particleCanvas.width, particleCanvas.height);

  const now = performance.now();

  for (let i = brushStrokes.length - 1; i >= 0; i--) {
    const s = brushStrokes[i];
    const elapsed = now - s.startTime;
    const totalDuration = s.growDuration + s.fadeDuration;

    if (elapsed >= totalDuration) {
      brushStrokes.splice(i, 1);
      continue;
    }

    const headT = Math.min(1, 1 - Math.pow(1 - Math.min(1, elapsed / s.growDuration), 3));
    const fadeProgress = elapsed > s.growDuration ? (elapsed - s.growDuration) / s.fadeDuration : 0;
    const tailT = fadeProgress * 0.92;
    const globalAlpha = Math.max(0, 1 - fadeProgress);

    // ターゲット到達時にボックスをふわっと光らせる
    if (headT >= 0.96 && !s.hitTriggered) {
      s.hitTriggered = true;
      if (s.targetEl) {
        s.targetEl.classList.remove('brush-hit');
        void s.targetEl.offsetWidth;
        s.targetEl.classList.add('brush-hit');
        setTimeout(() => {
          if (s.targetEl) s.targetEl.classList.remove('brush-hit');
        }, 380);
      }
    }

    if (headT > tailT) {
      const steps = 28;
      s.bristles.forEach(b => {
        particleCtx.save();
        particleCtx.lineCap = 'round';
        particleCtx.lineJoin = 'round';
        particleCtx.strokeStyle = s.color;
        particleCtx.shadowBlur = 14 * b.widthMul;
        particleCtx.shadowColor = s.glowColor;

        for (let k = 0; k < steps; k++) {
          const frac0 = k / steps;
          const frac1 = (k + 1) / steps;
          const t0 = tailT + (headT - tailT) * frac0;
          const t1 = tailT + (headT - tailT) * frac1;

          const x0 = evalQuadBezier(s.sx, s.cx, s.ex, t0) + b.offsetX * (1 - t0 * 0.5);
          const y0 = evalQuadBezier(s.sy, s.cy, s.ey, t0) + b.offsetY * (1 - t0 * 0.5);
          const x1 = evalQuadBezier(s.sx, s.cx, s.ex, t1) + b.offsetX * (1 - t1 * 0.5);
          const y1 = evalQuadBezier(s.sy, s.cy, s.ey, t1) + b.offsetY * (1 - t1 * 0.5);

          // 筆の入り〜抜き形状: 根元が細く、中腹が太く、先端(head)が鋭い
          const taper = Math.sin(Math.pow(frac1, 0.75) * Math.PI);
          const w = Math.max(0.8, 16 * b.widthMul * (0.25 + 0.85 * taper) * (1 - fadeProgress * 0.5));

          particleCtx.globalAlpha = globalAlpha * b.alphaMul * (0.4 + 0.6 * frac1);
          particleCtx.lineWidth = w;
          particleCtx.beginPath();
          particleCtx.moveTo(x0, y0);
          particleCtx.lineTo(x1, y1);
          particleCtx.stroke();
        }
        particleCtx.restore();
      });
    }
  }

  if (brushStrokes.length > 0) {
    particleAnimationId = requestAnimationFrame(updateBrushStrokes);
  } else {
    particleAnimationId = null;
  }
}

// ============================================================
// VOLUME SETTINGS & BGM STORAGE (IndexedDB)
// ============================================================
const VOLUME_STORAGE_KEY = 'swipecard_volume_settings';
let volumeSettings = loadVolumeSettings();

function loadVolumeSettings() {
  const defaults = {
    normalBgm: 0.5,
    rushBgm: 0.6,
    se: 0.25
  };
  try {
    const raw = localStorage.getItem(VOLUME_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed.normalBgm === 'number') defaults.normalBgm = parsed.normalBgm;
      if (typeof parsed.rushBgm === 'number') defaults.rushBgm = parsed.rushBgm;
      if (typeof parsed.se === 'number') defaults.se = parsed.se;
    }
  } catch (e) {
    console.warn('Failed to load volume settings:', e);
  }
  return defaults;
}

function saveVolumeSettings() {
  try {
    localStorage.setItem(VOLUME_STORAGE_KEY, JSON.stringify(volumeSettings));
  } catch (e) {
    console.warn('Failed to save volume settings:', e);
  }
}

// ============================================================
// INDEXEDDB STORAGE FOR BGM FILES (ローカル保存・外部送信なし)
// ============================================================
const BGM_DB_NAME = 'yaykore_bgm_db';
const BGM_DB_VERSION = 1;
const BGM_STORE_NAME = 'tracks';

function openBgmDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const req = indexedDB.open(BGM_DB_NAME, BGM_DB_VERSION);
    req.onupgradeneeded = e => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(BGM_STORE_NAME)) {
        db.createObjectStore(BGM_STORE_NAME, { keyPath: 'type' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveBgmTrack(type, file) {
  const db = await openBgmDB();
  return new Promise(async (resolve, reject) => {
    try {
      const tx = db.transaction(BGM_STORE_NAME, 'readwrite');
      const store = tx.objectStore(BGM_STORE_NAME);
      const item = {
        type,
        name: file.name,
        blob: file,
        mimeType: file.type || 'audio/mpeg',
        size: file.size,
        updatedAt: Date.now()
      };
      
      try {
        const req = store.put(item);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      } catch (blobErr) {
        // Blob保存非対応環境向け: ArrayBufferに変換して保存
        const buffer = await file.arrayBuffer();
        const bufferItem = {
          type,
          name: file.name,
          buffer: buffer,
          mimeType: file.type || 'audio/mpeg',
          size: file.size,
          updatedAt: Date.now()
        };
        const tx2 = db.transaction(BGM_STORE_NAME, 'readwrite');
        const req2 = tx2.objectStore(BGM_STORE_NAME).put(bufferItem);
        req2.onsuccess = () => resolve();
        req2.onerror = () => reject(req2.error);
      }
    } catch (err) {
      reject(err);
    }
  });
}

async function getBgmTrack(type) {
  const db = await openBgmDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(BGM_STORE_NAME, 'readonly');
    const store = tx.objectStore(BGM_STORE_NAME);
    const req = store.get(type);
    req.onsuccess = () => {
      const result = req.result;
      if (!result) return resolve(null);
      if (!result.blob && result.buffer) {
        result.blob = new Blob([result.buffer], { type: result.mimeType || 'audio/mpeg' });
      }
      resolve(result);
    };
    req.onerror = () => reject(req.error);
  });
}

async function deleteBgmTrack(type) {
  const db = await openBgmDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(BGM_STORE_NAME, 'readwrite');
    const store = tx.objectStore(BGM_STORE_NAME);
    const req = store.delete(type);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function updateBgmTrackMeta(type, bpm, beatOffset) {
  const db = await openBgmDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(BGM_STORE_NAME, 'readwrite');
    const store = tx.objectStore(BGM_STORE_NAME);
    const getReq = store.get(type);
    getReq.onsuccess = () => {
      const record = getReq.result;
      if (!record) return resolve();
      record.bpm = bpm;
      record.beatOffset = beatOffset;
      const putReq = store.put(record);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error);
    };
    getReq.onerror = () => reject(getReq.error);
  });
}

// ============================================================
// AUDIO SOUND SYNTHESIS (SE)
// ============================================================
function playReelTickSound() {
  if (!audioCtx) return;
  const se = volumeSettings.se;
  if (se <= 0) return;

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.frequency.value = 1400;
  gain.gain.setValueAtTime(0.16 * se, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.02);
  
  osc.start();
  osc.stop(audioCtx.currentTime + 0.02);
}

function playReelStopSound() {
  if (!audioCtx) return;
  const se = volumeSettings.se;
  if (se <= 0) return;

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.type = 'triangle';
  osc.frequency.value = 650;
  gain.gain.setValueAtTime(0.32 * se, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.08);
  
  osc.start();
  osc.stop(audioCtx.currentTime + 0.08);
}


// 三角の自動再生ボタン (AUTO) のクリックイベント
setTimeout(() => {
  const studyAutoBtn = $('btn-study-auto-toggle');
  if (studyAutoBtn) {
    studyAutoBtn.addEventListener('click', e => {
      e.stopPropagation();
      initAudioContext();
      toggleAutoFlip();
    });
  }
}, 100);

function playSlotSpinSound() {
  if (!audioCtx) return;
  const se = volumeSettings.se;
  if (se <= 0) return;

  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.frequency.setValueAtTime(800, now);
  osc.frequency.setValueAtTime(1100, now + 0.06);
  
  gain.gain.setValueAtTime(0.32 * se, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  
  osc.start(now);
  osc.stop(now + 0.12);
}

function playWinFanfareSound() {
  if (!audioCtx) return;
  const se = volumeSettings.se;
  if (se <= 0) return;

  const now = audioCtx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.50];
  notes.forEach((freq, idx) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.frequency.value = freq;
    
    const time = now + idx * 0.12;
    gain.gain.setValueAtTime(0, now);
    gain.gain.setValueAtTime(0.12 * se, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);
    
    osc.start(time);
    osc.stop(time + 0.25);
  });
}

// ============================================================
// AUDIO FILE PLAYER (SE / 当たり音)
// ============================================================
let _currentAudioFile = null;
let _audioPlayToken = 0;

function playAudioFile(src, customVolume = null, startTime = 0, onEnded = null) {
  try {
    const token = ++_audioPlayToken;
    const vol = customVolume !== null ? customVolume : volumeSettings.se;

    if (_currentAudioFile) {
      _currentAudioFile.pause();
      _currentAudioFile.currentTime = 0;
    }

    if (vol <= 0) {
      if (typeof onEnded === 'function') onEnded();
      return null;
    }

    const audio = new Audio(src);
    audio.volume = Math.max(0, Math.min(1, vol));
    _currentAudioFile = audio;

    if (typeof onEnded === 'function') {
      audio.addEventListener('ended', () => {
        if (token === _audioPlayToken) {
          onEnded();
        }
      }, { once: true });
    }

    const startPlayback = () => {
      if (token !== _audioPlayToken) return;
      if (startTime > 0) {
        try {
          audio.currentTime = startTime;
        } catch (err) {
          console.warn('Seek failed:', err);
        }
      }
      audio.play().catch(e => console.warn('Audio play failed:', e));
    };

    if (startTime > 0) {
      audio.preload = 'auto';
      if (audio.readyState >= 1) {
        startPlayback();
      } else {
        audio.addEventListener('loadedmetadata', startPlayback, { once: true });
        audio.load();
      }
    } else {
      startPlayback();
    }

    return audio;
  } catch (e) {
    console.warn('playAudioFile error:', e);
    if (typeof onEnded === 'function') onEnded();
    return null;
  }
}

// 当たり音: ゾロ目の数字(1～9)ごとに専用音を再生 (音量は効果音設定連動)
function playWinSound(digit, triggersRush, rushActive, onPromoRushAudioStart = null) {
  if (digit === 7) {
    if (rushActive) {
      // RUSH中に777 → RUSH延長音は playRushExtendSound() が担当
    } else if (triggersRush) {
      // 777によるRUSH突入 → 大当たりRUSH入.mp4 を最初から再生
      playAudioFile('大当たりRUSH入.mp4');
    } else {
      // RUSH外 + 777 + RUSH落 → 大当たりRUSH落.mp4
      playAudioFile('大当たりRUSH落.mp4');
    }
    return;
  }

  // 1～9のゾロ目（7以外）
  const map = {
    1: { normal: '1111.mp4', rush: 'RUSH1111.mp4' },
    2: { normal: '1111.mp4', rush: 'RUSH1111.mp4' },
    3: { normal: '3333.mp3', rush: 'RUSH3333.mp3' },
    4: { normal: '3333.mp3', rush: 'RUSH3333.mp3' },
    5: { normal: '5555.mp4', rush: 'RUSH5555.mp3' },
    6: { normal: '5555.mp4', rush: 'RUSH5555.mp3' },
    8: { normal: '8888.mp3', rush: 'RUSH8888.mp3' },
    9: { normal: '8888.mp3', rush: 'RUSH8888.mp3' }
  };
  const entry = map[digit];

  if (!rushActive && triggersRush) {
    // 1/20の大当たりルート: まず通常の当たり音を鳴らし、終了後に大当たりRUSH入.mp4の最初2秒を削って再生
    const playPromoRush = () => {
      playAudioFile('大当たりRUSH入.mp4', null, 2);
      if (typeof onPromoRushAudioStart === 'function') {
        onPromoRushAudioStart();
      }
    };
    if (entry) {
      playAudioFile(entry.normal, null, 0, playPromoRush);
    } else {
      playWinFanfareSound();
      playPromoRush();
    }
    return;
  }

  if (entry) {
    playAudioFile(rushActive ? entry.rush : entry.normal);
  } else {
    playWinFanfareSound();
  }
}

function playRushSirenSound() {
  playAudioFile('大当たりRUSH入.mp4');
}

function playRushExtendSound() {
  playAudioFile('RUSH延長.mp4');
}

function playRushEndSound() {
  playAudioFile('大当たりRUSH落.mp4');
}

// ============================================================
// BPM & BEAT PHASE ANALYZER (Web Audio API オンセット・テンポ自動解析)
// ============================================================
const BpmAnalyzer = {
  async analyzeBlob(blob) {
    if (!blob) return null;
    let tempCtx = null;
    try {
      const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtxClass) return null;
      tempCtx = new AudioCtxClass();
      const arrayBuf = await blob.arrayBuffer();
      const audioBuffer = await tempCtx.decodeAudioData(arrayBuf);
      return this.estimateFromAudioBuffer(audioBuffer);
    } catch (e) {
      console.warn('BPM analysis failed:', e);
      return null;
    } finally {
      if (tempCtx && typeof tempCtx.close === 'function') {
        tempCtx.close().catch(() => {});
      }
    }
  },

  estimateFromAudioBuffer(audioBuffer) {
    const sampleRate = audioBuffer.sampleRate;
    const numChannels = audioBuffer.numberOfChannels;
    // 解析負荷を抑えるため先頭45秒（短い曲は全尺）を対象とする
    const maxSamples = Math.min(audioBuffer.length, Math.floor(sampleRate * 45));
    const step = Math.max(1, Math.floor(sampleRate * 0.01)); // 10msフレーム (100Hz)
    const numFrames = Math.floor(maxSamples / step);
    if (numFrames < 300) return { bpm: 120, beatOffset: 0 };

    // モノラルダウンミックス & 10msごとのRMSエネルギー抽出
    const ch0 = audioBuffer.getChannelData(0);
    const ch1 = numChannels > 1 ? audioBuffer.getChannelData(1) : null;
    const env = new Float32Array(numFrames);

    for (let f = 0; f < numFrames; f++) {
      const start = f * step;
      const end = Math.min(maxSamples, start + step);
      let sumSq = 0;
      for (let i = start; i < end; i++) {
        const s = ch1 ? 0.5 * (ch0[i] + ch1[i]) : ch0[i];
        sumSq += s * s;
      }
      env[f] = Math.sqrt(sumSq / (end - start));
    }

    // オンセット信号（エネルギーの立ち上がり微分）
    const onset = new Float32Array(numFrames);
    for (let f = 1; f < numFrames; f++) {
      const diff = env[f] - env[f - 1];
      onset[f] = diff > 0 ? diff : 0;
    }

    // 60〜200 BPM の範囲で自己相関コムフィルタスコアを計算
    let bestBpm = 120;
    let bestScore = -1;

    for (let bpm = 60; bpm <= 200; bpm++) {
      const periodFrames = (60.0 / bpm) * 100.0; // 100Hz単位の1拍周期
      const lag1 = Math.round(periodFrames);
      const lag2 = Math.round(periodFrames * 2);
      const lag4 = Math.round(periodFrames * 4);

      let score = 0;
      for (let f = 0; f < numFrames; f++) {
        const o = onset[f];
        if (o <= 0) continue;
        if (f + lag1 < numFrames) score += o * onset[f + lag1] * 1.0;
        if (f + lag2 < numFrames) score += o * onset[f + lag2] * 0.65;
        if (f + lag4 < numFrames) score += o * onset[f + lag4] * 0.4;
      }

      // 人の聴感上自然な拍帯域（120 BPM付近）に緩やかな重み付けを行い倍/半テンポ誤認を抑制
      const prior = Math.exp(-0.5 * Math.pow((bpm - 122) / 42, 2));
      const weightedScore = score * (0.75 + 0.25 * prior);

      if (weightedScore > bestScore) {
        bestScore = weightedScore;
        bestBpm = bpm;
      }
    }

    // 推定BPMの周期上で、オンセットが最も一致する拍の位相（beatOffset秒）を特定
    const periodFrames = (60.0 / bestBpm) * 100.0;
    const maxOffsetSteps = Math.max(1, Math.round(periodFrames));
    let bestOffsetStep = 0;
    let bestPhaseScore = -1;

    for (let off = 0; off < maxOffsetSteps; off++) {
      let phaseScore = 0;
      for (let k = 0; ; k++) {
        const idx = Math.round(off + k * periodFrames);
        if (idx >= numFrames) break;
        phaseScore += onset[idx];
        if (idx + 1 < numFrames) phaseScore += onset[idx + 1] * 0.5;
      }
      if (phaseScore > bestPhaseScore) {
        bestPhaseScore = phaseScore;
        bestOffsetStep = off;
      }
    }

    const beatOffset = bestOffsetStep * 0.01;
    return { bpm: bestBpm, beatOffset };
  }
};

// ============================================================
// BGM MANAGER (IndexedDB & 3系統音量制御 & BPM自動同期)
// ============================================================
const BgmManager = {
  tracks: {
    normal: { name: '', blob: null, audio: null, objectUrl: null, bpm: null, beatOffset: 0, isAnalyzing: false },
    rush:   { name: '', blob: null, audio: null, objectUrl: null, bpm: null, beatOffset: 0, isAnalyzing: false }
  },
  previewAudio: null,
  previewType: null,
  isManualPaused: false,

  async init() {
    this.initVolumeUI();
    this.initEventListeners();
    await this.loadTrackFromDB('normal');
    await this.loadTrackFromDB('rush');
    this.updateUI();
  },

  async loadTrackFromDB(type) {
    try {
      const data = await getBgmTrack(type);
      if (data && data.blob) {
        this.setTrackAudio(type, data.name, data.blob, data.bpm || null, data.beatOffset || 0);
        if (!data.bpm) {
          this.analyzeTrackBpm(type);
        }
      } else {
        this.clearTrack(type, false);
      }
    } catch (e) {
      console.warn(`Failed to load ${type} BGM from IndexedDB:`, e);
    }
  },

  setTrackAudio(type, name, blob, bpm = null, beatOffset = 0) {
    const t = this.tracks[type];
    if (t.objectUrl) {
      try { URL.revokeObjectURL(t.objectUrl); } catch {}
    }
    t.name = name;
    t.blob = blob;
    t.bpm = bpm;
    t.beatOffset = beatOffset;
    t.isAnalyzing = false;
    t.objectUrl = URL.createObjectURL(blob);
    t.audio = new Audio(t.objectUrl);
    t.audio.loop = true;
    t.audio.volume = type === 'normal' ? volumeSettings.normalBgm : volumeSettings.rushBgm;
    // 音楽の一時停止→再開時やバッファ復帰時に自動でメトロノームの位相を合わせ直す
    t.audio.addEventListener('playing', () => {
      if (this.previewAudio === t.audio) return;
      this.syncActiveTrackToMetronome(true);
    });
  },

  async analyzeTrackBpm(type) {
    const t = this.tracks[type];
    if (!t || !t.blob || t.isAnalyzing) return;
    t.isAnalyzing = true;
    this.updateUI();
    try {
      const res = await BpmAnalyzer.analyzeBlob(t.blob);
      if (res && res.bpm) {
        t.bpm = res.bpm;
        t.beatOffset = res.beatOffset || 0;
        await updateBgmTrackMeta(type, t.bpm, t.beatOffset);
        this.syncActiveTrackToMetronome(true);
      }
    } catch (e) {
      console.warn(`Failed to analyze BPM for ${type}:`, e);
    } finally {
      t.isAnalyzing = false;
      this.updateUI();
    }
  },

  getActiveTrack() {
    if (isRushActive && rushTimeRemaining > 0 && this.tracks.rush && this.tracks.rush.blob) {
      return this.tracks.rush;
    }
    if (this.tracks.normal && this.tracks.normal.blob) {
      return this.tracks.normal;
    }
    return null;
  },

  syncActiveTrackToMetronome(forcePhaseAlign = false) {
    if (typeof isMetroBgmSync === 'undefined' || !isMetroBgmSync) return false;
    const track = this.getActiveTrack();
    if (!track || !track.bpm) return false;
    setMetroBpm(track.bpm, forcePhaseAlign);
    return true;
  },

  alignMetronomePhase() {
    if (!isMetroPlaying || !audioCtx) return;
    const track = this.getActiveTrack();
    if (!track || !track.audio || track.audio.paused) return;

    const period = 60.0 / metroBpm;
    const offset = track.beatOffset || 0;
    const cur = track.audio.currentTime;
    // 次の拍までの残り秒数を計算してスケジューラを曲のビートに合わせる
    let phase = (cur - offset) % period;
    if (phase < 0) phase += period;
    const waitSec = phase < 0.02 ? 0 : (period - phase);

    const now = audioCtx.currentTime;
    nextNoteTime = now + waitSec;
    metroStartTime = nextNoteTime;
  },

  clearTrack(type, revoke = true) {
    const t = this.tracks[type];
    if (t.audio) {
      t.audio.pause();
      t.audio = null;
    }
    if (revoke && t.objectUrl) {
      try { URL.revokeObjectURL(t.objectUrl); } catch {}
    }
    t.name = '';
    t.blob = null;
    t.bpm = null;
    t.beatOffset = 0;
    t.isAnalyzing = false;
    t.objectUrl = null;
  },

  updateUI() {
    // 通常BGM BOX
    const normalNameEl = $('bgm-name-normal');
    const normalStatusEl = $('bgm-status-normal');
    const normalPrevBtn = $('btn-preview-normal');
    const normalDelBtn = $('btn-delete-normal');
    const hasNormal = !!(this.tracks.normal && this.tracks.normal.blob);

    if (normalNameEl) {
      normalNameEl.textContent = hasNormal ? this.tracks.normal.name : '曲が設定されていません';
      normalNameEl.classList.toggle('has-file', hasNormal);
    }
    if (normalStatusEl) {
      if (!hasNormal) {
        normalStatusEl.textContent = '未設定';
      } else if (this.tracks.normal.isAnalyzing) {
        normalStatusEl.textContent = 'BPM解析中...';
      } else if (this.tracks.normal.bpm) {
        normalStatusEl.textContent = `設定済 (${this.tracks.normal.bpm} BPM)`;
      } else {
        normalStatusEl.textContent = '設定済';
      }
      normalStatusEl.classList.toggle('configured', hasNormal);
    }
    if (normalPrevBtn) normalPrevBtn.disabled = !hasNormal;
    if (normalDelBtn) normalDelBtn.disabled = !hasNormal;

    // RUSH BGM BOX
    const rushNameEl = $('bgm-name-rush');
    const rushStatusEl = $('bgm-status-rush');
    const rushPrevBtn = $('btn-preview-rush');
    const rushDelBtn = $('btn-delete-rush');
    const hasRush = !!(this.tracks.rush && this.tracks.rush.blob);

    if (rushNameEl) {
      rushNameEl.textContent = hasRush ? this.tracks.rush.name : '曲が設定されていません';
      rushNameEl.classList.toggle('has-file', hasRush);
    }
    if (rushStatusEl) {
      if (!hasRush) {
        rushStatusEl.textContent = '未設定';
      } else if (this.tracks.rush.isAnalyzing) {
        rushStatusEl.textContent = 'BPM解析中...';
      } else if (this.tracks.rush.bpm) {
        rushStatusEl.textContent = `設定済 (${this.tracks.rush.bpm} BPM)`;
      } else {
        rushStatusEl.textContent = '設定済';
      }
      rushStatusEl.classList.toggle('configured', hasRush);
    }
    if (rushPrevBtn) rushPrevBtn.disabled = !hasRush;
    if (rushDelBtn) rushDelBtn.disabled = !hasRush;
    this.updateHeaderBgmBtn();
  },

  updateHeaderBgmBtn() {
    const btn = $('btn-study-bgm-toggle');
    if (!btn) return;
    const hasAny = !!((this.tracks.normal && this.tracks.normal.blob) || (this.tracks.rush && this.tracks.rush.blob));
    if (!hasAny) {
      btn.classList.add('hidden-unconfigured');
      return;
    }
    btn.classList.remove('hidden-unconfigured');

    const iconPlaying = btn.querySelector('.icon-bgm-playing');
    const iconMuted = btn.querySelector('.icon-bgm-muted');

    if (this.isManualPaused) {
      btn.classList.remove('is-playing');
      btn.classList.add('is-muted');
      btn.title = 'BGM 再開';
      if (iconPlaying) iconPlaying.classList.add('hidden');
      if (iconMuted) iconMuted.classList.remove('hidden');
    } else {
      btn.classList.remove('is-muted');
      btn.classList.add('is-playing');
      btn.title = 'BGM 一時停止';
      if (iconMuted) iconMuted.classList.add('hidden');
      if (iconPlaying) iconPlaying.classList.remove('hidden');
    }
  },

  toggleManualPause() {
    this.isManualPaused = !this.isManualPaused;
    if (this.isManualPaused) {
      this.pauseStudyBgm();
      showToast('🔇 BGMを一時停止しました');
    } else {
      this.playStudyBgm();
      showToast('🎵 BGMを再開しました');
    }
    this.updateHeaderBgmBtn();
  },

  initVolumeUI() {
    const sNorm = $('slider-vol-normal');
    const sRush = $('slider-vol-rush');
    const sSe   = $('slider-vol-se');
    const lNorm = $('label-vol-normal');
    const lRush = $('label-vol-rush');
    const lSe   = $('label-vol-se');

    if (sNorm) {
      sNorm.value = Math.round(volumeSettings.normalBgm * 100);
      if (lNorm) lNorm.textContent = `${sNorm.value}%`;
      sNorm.oninput = () => {
        const val = parseInt(sNorm.value, 10) / 100;
        volumeSettings.normalBgm = val;
        if (lNorm) lNorm.textContent = `${sNorm.value}%`;
        if (this.tracks.normal.audio) this.tracks.normal.audio.volume = val;
        if (this.previewType === 'normal' && this.previewAudio) this.previewAudio.volume = val;
        saveVolumeSettings();
      };
    }

    if (sRush) {
      sRush.value = Math.round(volumeSettings.rushBgm * 100);
      if (lRush) lRush.textContent = `${sRush.value}%`;
      sRush.oninput = () => {
        const val = parseInt(sRush.value, 10) / 100;
        volumeSettings.rushBgm = val;
        if (lRush) lRush.textContent = `${sRush.value}%`;
        if (this.tracks.rush.audio) this.tracks.rush.audio.volume = val;
        if (this.previewType === 'rush' && this.previewAudio) this.previewAudio.volume = val;
        saveVolumeSettings();
      };
    }

    if (sSe) {
      sSe.value = Math.round(volumeSettings.se * 100);
      if (lSe) lSe.textContent = `${sSe.value}%`;
      sSe.oninput = () => {
        const val = parseInt(sSe.value, 10) / 100;
        volumeSettings.se = val;
        if (lSe) lSe.textContent = `${sSe.value}%`;
        saveVolumeSettings();
      };
    }
  },

  initEventListeners() {
    // 通常BGM ファイルアップロード
    const normInput = $('input-bgm-normal');
    if (normInput) {
      normInput.addEventListener('change', e => {
        const file = e.target.files && e.target.files[0];
        if (file) this.handleUpload('normal', file);
        normInput.value = '';
      });
    }

    // RUSH BGM ファイルアップロード
    const rushInput = $('input-bgm-rush');
    if (rushInput) {
      rushInput.addEventListener('change', e => {
        const file = e.target.files && e.target.files[0];
        if (file) this.handleUpload('rush', file);
        rushInput.value = '';
      });
    }

    // 試聴ボタン
    const normPrevBtn = $('btn-preview-normal');
    if (normPrevBtn) {
      normPrevBtn.addEventListener('click', () => this.togglePreview('normal'));
    }
    const rushPrevBtn = $('btn-preview-rush');
    if (rushPrevBtn) {
      rushPrevBtn.addEventListener('click', () => this.togglePreview('rush'));
    }

    // 削除ボタン
    const normDelBtn = $('btn-delete-normal');
    if (normDelBtn) {
      normDelBtn.addEventListener('click', () => this.handleDelete('normal'));
    }
    const rushDelBtn = $('btn-delete-rush');
    if (rushDelBtn) {
      rushDelBtn.addEventListener('click', () => this.handleDelete('rush'));
    }

    // 学習画面ヘッダーのBGM一時停止・再開ボタン
    const headerBgmBtn = $('btn-study-bgm-toggle');
    if (headerBgmBtn) {
      headerBgmBtn.addEventListener('click', e => {
        e.stopPropagation();
        this.toggleManualPause();
      });
    }
  },

  async handleUpload(type, file) {
    if (!file) return;
    try {
      showToast(`${file.name} を保存中...`);
      await saveBgmTrack(type, file);
      this.setTrackAudio(type, file.name, file);
      this.updateUI();
      showToast(`🎵 ${type === 'normal' ? '通常BGM' : 'RUSH BGM'}を保存しました`);
      await this.analyzeTrackBpm(type);
      const t = this.tracks[type];
      if (t && t.bpm) {
        showToast(`🥁 テンポ解析完了: ${t.bpm} BPM`);
      }
    } catch (e) {
      console.error('Failed to save BGM:', e);
      showToast('⚠️ 保存に失敗しました');
    }
  },

  async handleDelete(type) {
    const label = type === 'normal' ? '通常BGM' : 'RUSH BGM';
    if (!confirm(`${label}を削除しますか？`)) return;
    try {
      this.stopPreview();
      await deleteBgmTrack(type);
      this.clearTrack(type, true);
      this.updateUI();
      showToast(`🗑 ${label}を削除しました`);
    } catch (e) {
      console.error('Failed to delete BGM:', e);
      showToast('⚠️ 削除に失敗しました');
    }
  },

  togglePreview(type) {
    const btn = $(`btn-preview-${type}`);

    if (this.previewType === type && this.previewAudio && !this.previewAudio.paused) {
      this.stopPreview();
      return;
    }

    this.stopPreview();

    const t = this.tracks[type];
    if (!t || !t.audio) return;

    this.pauseStudyBgm();

    this.previewType = type;
    this.previewAudio = t.audio;
    this.previewAudio.currentTime = 0;
    this.previewAudio.volume = type === 'normal' ? volumeSettings.normalBgm : volumeSettings.rushBgm;
    this.previewAudio.play().then(() => {
      if (btn) {
        btn.textContent = '⏸ 停止';
        btn.classList.add('playing');
      }
    }).catch(err => {
      console.warn('Preview play blocked:', err);
      this.stopPreview();
    });
  },

  stopPreview() {
    if (this.previewAudio) {
      this.previewAudio.pause();
      this.previewAudio.currentTime = 0;
      this.previewAudio = null;
    }
    this.previewType = null;
    ['normal', 'rush'].forEach(k => {
      const b = $(`btn-preview-${k}`);
      if (b) {
        b.textContent = '▶ 試聴';
        b.classList.remove('playing');
      }
    });
  },

  playStudyBgm() {
    if (this.previewAudio) return; // 試聴中は何もしない
    if (this.isManualPaused) {
      this.updateHeaderBgmBtn();
      return;
    }

    const studyActive = $('screen-study') && $('screen-study').classList.contains('active');
    const completeEl = $('study-complete');
    const isCompleted = completeEl && !completeEl.classList.contains('hidden');
    if (!studyActive || isCompleted) {
      this.pauseStudyBgm();
      return;
    }

    if (isRushActive && rushTimeRemaining > 0) {
      if (this.tracks.normal.audio) this.tracks.normal.audio.pause();
      if (this.tracks.rush.audio) {
        this.tracks.rush.audio.volume = volumeSettings.rushBgm;
        this.tracks.rush.audio.play().then(() => {
          this.syncActiveTrackToMetronome(true);
        }).catch(e => console.log('Rush autoplay blocked:', e));
      }
    } else {
      if (this.tracks.rush.audio) this.tracks.rush.audio.pause();
      if (this.tracks.normal.audio) {
        this.tracks.normal.audio.volume = volumeSettings.normalBgm;
        this.tracks.normal.audio.play().then(() => {
          this.syncActiveTrackToMetronome(true);
        }).catch(e => console.log('Normal autoplay blocked:', e));
      }
    }
    this.updateHeaderBgmBtn();
  },

  pauseStudyBgm() {
    if (this.tracks.normal.audio) this.tracks.normal.audio.pause();
    if (this.tracks.rush.audio) this.tracks.rush.audio.pause();
    this.updateHeaderBgmBtn();
  },

  onRushStart() {
    if (this.tracks.normal.audio) this.tracks.normal.audio.pause();
    if (this.isManualPaused) {
      this.updateHeaderBgmBtn();
      return;
    }
    if (this.tracks.rush.audio) {
      this.tracks.rush.audio.currentTime = 0;
      this.tracks.rush.audio.volume = volumeSettings.rushBgm;
      this.tracks.rush.audio.play().then(() => {
        this.syncActiveTrackToMetronome(true);
      }).catch(e => console.log('Rush BGM play blocked:', e));
    }
    this.updateHeaderBgmBtn();
  },

  onRushEnd() {
    if (this.tracks.rush.audio) {
      this.tracks.rush.audio.pause();
      this.tracks.rush.audio.currentTime = 0;
    }
    if (this.isManualPaused) {
      this.updateHeaderBgmBtn();
      return;
    }
    const studyActive = $('screen-study') && $('screen-study').classList.contains('active');
    if (studyActive && this.tracks.normal.audio) {
      this.tracks.normal.audio.volume = volumeSettings.normalBgm;
      this.tracks.normal.audio.play().then(() => {
        this.syncActiveTrackToMetronome(true);
      }).catch(e => console.log('Normal BGM resume blocked:', e));
    }
    this.updateHeaderBgmBtn();
  }
};

// 画面タップ時にオーディオロック解除を確実に行うジェスチャーフック
document.addEventListener('pointerdown', () => {
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  const studyActive = $('screen-study') && $('screen-study').classList.contains('active');
  const completeEl = $('study-complete');
  const isCompleted = completeEl && !completeEl.classList.contains('hidden');
  if (studyActive && !isCompleted && typeof BgmManager !== 'undefined' && !BgmManager.isManualPaused) {
    if (isRushActive && BgmManager.tracks.rush.audio && BgmManager.tracks.rush.audio.paused) {
      BgmManager.playStudyBgm();
    } else if (!isRushActive && BgmManager.tracks.normal.audio && BgmManager.tracks.normal.audio.paused) {
      BgmManager.playStudyBgm();
    }
  }
}, { passive: true });

// ============================================================
// BACKGROUND / TAB SWITCH AUTO-PAUSE (ブラウザ離脱時の自動停止)
// ============================================================
let wasBgmPlayingBeforeHidden = false;
let wasMetroPlayingBeforeHidden = false;

function handleVisibilityChange() {
  if (document.hidden) {
    // ブラウザタブから離れた、または画面ロック、別アプリへ切り替え
    if (typeof StreakManager !== 'undefined') {
      StreakManager.pauseStudyTimer();
    }
    if (typeof BgmManager !== 'undefined') {
      const normalPlaying = BgmManager.tracks.normal.audio && !BgmManager.tracks.normal.audio.paused;
      const rushPlaying = BgmManager.tracks.rush.audio && !BgmManager.tracks.rush.audio.paused;
      wasBgmPlayingBeforeHidden = normalPlaying || rushPlaying;
      BgmManager.pauseStudyBgm();
    }
    if (typeof isMetroPlaying !== 'undefined' && isMetroPlaying) {
      wasMetroPlayingBeforeHidden = true;
      stopMetronome();
    }
  } else {
    // ブラウザタブに戻ってきた
    const studyActive = $('screen-study') && $('screen-study').classList.contains('active');
    const completeEl = $('study-complete');
    const isCompleted = completeEl && !completeEl.classList.contains('hidden');

    if (studyActive && !isCompleted) {
      if (typeof StreakManager !== 'undefined') {
        StreakManager.startStudyTimer();
      }
      if (typeof BgmManager !== 'undefined' && !BgmManager.isManualPaused && wasBgmPlayingBeforeHidden) {
        BgmManager.playStudyBgm();
      }
      if (wasMetroPlayingBeforeHidden && settings && settings.autoFlip) {
        startMetronome();
      }
    } else {
      if (typeof StreakManager !== 'undefined') {
        StreakManager.updateUI();
      }
    }
    wasBgmPlayingBeforeHidden = false;
    wasMetroPlayingBeforeHidden = false;
  }
}

document.addEventListener('visibilitychange', handleVisibilityChange);
window.addEventListener('pagehide', () => {
  if (typeof StreakManager !== 'undefined') StreakManager.pauseStudyTimer();
  if (typeof BgmManager !== 'undefined') BgmManager.pauseStudyBgm();
  if (typeof isMetroPlaying !== 'undefined' && isMetroPlaying) stopMetronome();
});

// ============================================================
// STREAK & STUDY TIME MANAGER (Duolingoスタイル 連続ログイン)
// ============================================================
const STREAK_STORAGE_KEY = 'swipecard_streak_data';
const STREAK_GOAL_SECONDS = 15 * 60; // 15分 (900秒)

const StreakManager = {
  data: {
    history: {}, // { "YYYY-MM-DD": seconds }
    currentStreak: 0,
    lastAchievedDate: null
  },
  timerId: null,
  lastTickTime: 0,
  hasCelebratedToday: false,

  getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  },

  getYesterdayKey() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  },

  init() {
    this.load();
    this.setupListeners();
    this.updateUI();
  },

  load() {
    try {
      const raw = localStorage.getItem(STREAK_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        this.data = {
          history: parsed.history || {},
          currentStreak: typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0,
          lastAchievedDate: parsed.lastAchievedDate || null
        };
      }
    } catch (e) {
      console.warn('Failed to load streak data:', e);
    }
    this.recalcStreak();
  },

  save() {
    try {
      localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(this.data));
    } catch (e) {
      console.warn('Failed to save streak data:', e);
    }
  },

  getTodaySeconds() {
    const today = this.getTodayKey();
    return this.data.history[today] || 0;
  },

  isTodayAchieved() {
    return this.getTodaySeconds() >= STREAK_GOAL_SECONDS;
  },

  recalcStreak() {
    const today = this.getTodayKey();
    const history = this.data.history || {};

    let streak = 0;
    const isTodayDone = (history[today] || 0) >= STREAK_GOAL_SECONDS;

    // 起点日: 今日達成なら今日から、未達成なら昨日から遡る
    let checkDate = new Date();
    if (!isTodayDone) {
      checkDate.setDate(checkDate.getDate() - 1);
    }

    // 連続して15分以上学習している日数をカウント
    for (let i = 0; i < 365; i++) {
      const y = checkDate.getFullYear();
      const m = String(checkDate.getMonth() + 1).padStart(2, '0');
      const d = String(checkDate.getDate()).padStart(2, '0');
      const key = `${y}-${m}-${d}`;

      if ((history[key] || 0) >= STREAK_GOAL_SECONDS) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    this.data.currentStreak = streak;
    if (isTodayDone) {
      this.data.lastAchievedDate = today;
      this.hasCelebratedToday = true;
    }
  },

  startStudyTimer() {
    if (this.timerId) return;
    this.lastTickTime = Date.now();
    this.timerId = setInterval(() => this.tick(), 1000);
  },

  pauseStudyTimer() {
    if (this.timerId) {
      this.tick();
      clearInterval(this.timerId);
      this.timerId = null;
      this.save();
    }
  },

  tick() {
    const now = Date.now();
    const deltaMs = now - this.lastTickTime;
    this.lastTickTime = now;

    // バックグラウンド復帰等の極端なタイムジャンプを抑制（最大3秒）
    const deltaSec = Math.min(3, Math.max(0, Math.floor(deltaMs / 1000)));
    if (deltaSec <= 0) return;

    const today = this.getTodayKey();
    const wasAchievedBefore = this.isTodayAchieved();

    this.data.history[today] = (this.data.history[today] || 0) + deltaSec;

    // 15分達成チェック
    if (!wasAchievedBefore && this.isTodayAchieved() && !this.hasCelebratedToday) {
      this.hasCelebratedToday = true;
      this.recalcStreak();
      this.save();
      this.celebrateGoal();
    }

    // 10秒ごとに自動保存
    if (this.data.history[today] % 10 === 0) {
      this.save();
    }
    this.updateUI();
  },

  celebrateGoal() {
    showToast(`🔥 今日の目標15分達成！連続${this.data.currentStreak}日ログイン記録！`, 4000);
  },

  updateUI() {
    const badge = $('streak-badge');
    const daysNumEl = $('streak-days-num');
    if (!badge || !daysNumEl) return;

    const streak = this.data.currentStreak;
    const isDone = this.isTodayAchieved();

    daysNumEl.textContent = streak;
    badge.classList.toggle('streak-active', streak > 0 || isDone);
    badge.classList.toggle('streak-achieved', isDone);

    const todaySec = this.getTodaySeconds();
    const todayMin = Math.floor(todaySec / 60);
    badge.setAttribute('title', `連続ログイン: ${streak}日 (本日: ${todayMin}/15分)`);

    // モーダルが開いていればリアルタイム更新
    const modal = $('modal-streak');
    if (modal && !modal.classList.contains('hidden')) {
      this.renderModalContent();
    }
  },

  openDetailModal() {
    this.renderModalContent();
    if (typeof HistoryUI !== 'undefined') {
      HistoryUI.renderAll();
    }
    const modal = $('modal-streak');
    if (modal) modal.classList.remove('hidden');
  },

  closeDetailModal() {
    const modal = $('modal-streak');
    if (modal) modal.classList.add('hidden');
  },

  renderModalContent() {
    const streak = this.data.currentStreak;
    const todaySec = this.getTodaySeconds();
    const isDone = this.isTodayAchieved();
    const todayMin = Math.floor(todaySec / 60);
    const remainingMin = Math.max(0, 15 - todayMin);
    const pct = Math.min(100, Math.round((todaySec / STREAK_GOAL_SECONDS) * 100));

    const daysEl = $('streak-modal-days');
    if (daysEl) daysEl.textContent = streak;

    const timeTextEl = $('streak-modal-time-text');
    if (timeTextEl) {
      timeTextEl.textContent = isDone ? `${todayMin}分 / 15分 (達成!)` : `${todayMin}分 / 15分`;
    }

    const barEl = $('streak-modal-progress-bar');
    if (barEl) {
      barEl.style.width = `${pct}%`;
    }

    const hintEl = $('streak-modal-hint');
    if (hintEl) {
      if (isDone) {
        hintEl.textContent = '🎉 今日のログイン目標達成！素晴らしい継続力です！';
        hintEl.style.color = '#34d399';
      } else {
        hintEl.textContent = `あと${remainingMin}分の学習で今日のログイン達成！`;
        hintEl.style.color = '#94a3b8';
      }
    }

    const descEl = $('streak-modal-status-text');
    if (descEl) {
      if (isDone) {
        descEl.textContent = '本日達成済み！明日も続けて記録を伸ばそう！';
      } else if (streak > 0) {
        descEl.textContent = `現在${streak}日連続中！本日中にあと${remainingMin}分で継続！`;
      } else {
        descEl.textContent = '1日15分以上の学習で今日から新しい連続記録がスタート！';
      }
    }
  },

  setupListeners() {
    const badge = $('streak-badge');
    if (badge) {
      badge.addEventListener('click', () => this.openDetailModal());
    }

    const historyBtn = $('btn-open-history');
    if (historyBtn) {
      historyBtn.addEventListener('click', () => this.openDetailModal());
    }

    const closeBtn = $('modal-streak-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.closeDetailModal());
    }

    const okBtn = $('btn-close-streak-modal');
    if (okBtn) {
      okBtn.addEventListener('click', () => this.closeDetailModal());
    }

    const modal = $('modal-streak');
    if (modal) {
      modal.addEventListener('click', e => {
        if (e.target === modal) this.closeDetailModal();
      });
    }
  }
};

// ============================================================
// MASTERY HISTORY MANAGER (単語習得数の日別推移記録)
// ============================================================
const MASTERY_HISTORY_KEY = 'swipecard_mastery_history';

const MasteryHistoryManager = {
  history: {}, // { "YYYY-MM-DD": totalLearnedCount }

  formatDateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  },

  init(allDecks) {
    this.load();
    if (Object.keys(this.history).length === 0 && Array.isArray(allDecks)) {
      this.bootstrapFromDecks(allDecks);
    }
    this.recordToday(allDecks);
  },

  load() {
    try {
      const raw = localStorage.getItem(MASTERY_HISTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          this.history = parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load mastery history:', e);
    }
  },

  save() {
    try {
      localStorage.setItem(MASTERY_HISTORY_KEY, JSON.stringify(this.history));
    } catch (e) {
      console.warn('Failed to save mastery history:', e);
    }
  },

  getTotalLearnedCount(allDecks) {
    if (!Array.isArray(allDecks)) return 0;
    return allDecks.reduce((sum, deck) => {
      return sum + (deck && Array.isArray(deck.learned) ? deck.learned.length : 0);
    }, 0);
  },

  bootstrapFromDecks(allDecks) {
    // 既存ユーザーのlearned単語からlastReviewed日別に累計を近似復元
    const dailyIncrements = {};
    const todayKey = this.formatDateKey(new Date());

    allDecks.forEach(deck => {
      if (!deck || !Array.isArray(deck.learned) || !Array.isArray(deck.cards)) return;
      const learnedSet = new Set(deck.learned);
      deck.cards.forEach(card => {
        if (!learnedSet.has(card.id)) return;
        let dateKey = todayKey;
        if (card.srs && card.srs.lastReviewed > 0) {
          dateKey = this.formatDateKey(new Date(card.srs.lastReviewed));
        }
        dailyIncrements[dateKey] = (dailyIncrements[dateKey] || 0) + 1;
      });
    });

    const sortedDates = Object.keys(dailyIncrements).sort();
    let runningTotal = 0;
    sortedDates.forEach(dKey => {
      runningTotal += dailyIncrements[dKey];
      this.history[dKey] = runningTotal;
    });
    this.save();
  },

  recordToday(allDecks) {
    if (!Array.isArray(allDecks)) return;
    const todayKey = this.formatDateKey(new Date());
    const total = this.getTotalLearnedCount(allDecks);
    if (this.history[todayKey] !== total) {
      this.history[todayKey] = total;
      this.save();
    }
  },

  getSeries(days = 14) {
    const result = [];
    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - (days - 1));
    const startKey = this.formatDateKey(startDate);

    // 開始日より前の直近記録値をベースラインとする
    const sortedKeys = Object.keys(this.history).sort();
    let lastKnown = 0;
    for (const k of sortedKeys) {
      if (k < startKey) {
        lastKnown = this.history[k];
      } else {
        break;
      }
    }

    for (let i = 0; i < days; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      const key = this.formatDateKey(d);
      if (typeof this.history[key] === 'number') {
        lastKnown = this.history[key];
      }
      result.push({
        dateKey: key,
        label: `${d.getMonth() + 1}/${d.getDate()}`,
        count: lastKnown
      });
    }
    return result;
  }
};

// ============================================================
// DAILY WORD STATS MANAGER (日別の学習単語数記録)
// ============================================================
const DAILY_WORDS_KEY = 'swipecard_daily_words';

const DailyWordManager = {
  counts: {}, // { "YYYY-MM-DD": wordCount }

  init(allDecks) {
    this.load();
    if (Object.keys(this.counts).length === 0 && Array.isArray(allDecks)) {
      this.bootstrapFromDecks(allDecks);
    }
  },

  load() {
    try {
      const raw = localStorage.getItem(DAILY_WORDS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          this.counts = parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load daily words:', e);
    }
  },

  save() {
    try {
      localStorage.setItem(DAILY_WORDS_KEY, JSON.stringify(this.counts));
    } catch (e) {
      console.warn('Failed to save daily words:', e);
    }
  },

  bootstrapFromDecks(allDecks) {
    // 初回のみ既存カードのlastReviewedから日別学習単語数を近似復元
    allDecks.forEach(deck => {
      if (!deck || !Array.isArray(deck.cards)) return;
      deck.cards.forEach(card => {
        if (card.srs && card.srs.lastReviewed > 0) {
          const key = MasteryHistoryManager.formatDateKey(new Date(card.srs.lastReviewed));
          this.counts[key] = (this.counts[key] || 0) + 1;
        }
      });
    });
    this.save();
  },

  incrementToday(delta = 1) {
    const todayKey = MasteryHistoryManager.formatDateKey(new Date());
    const next = Math.max(0, (this.counts[todayKey] || 0) + delta);
    this.counts[todayKey] = next;
    this.save();
  },

  getCount(dateKey) {
    return this.counts[dateKey] || 0;
  }
};

// ============================================================
// HISTORY UI (GitHub風ログインカレンダー & 単語習得折れ線グラフ & 棒グラフ)
// ============================================================
const HistoryUI = {
  chartDays: 14,
  barDays: 7,

  init() {
    const tabBtns = document.querySelectorAll('.chart-range-btn');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        tabBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.chartDays = parseInt(btn.dataset.days, 10) || 14;
        this.renderMasteryChart();
      });
    });

    const barBtns = document.querySelectorAll('.bar-range-btn');
    barBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        barBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.barDays = parseInt(btn.dataset.days, 10) || 7;
        this.renderDailyBarChart();
      });
    });
  },

  renderAll() {
    this.renderLoginCalendar();
    this.renderMasteryChart();
    this.renderDailyBarChart();
  },

  renderLoginCalendar() {
    const gridEl = $('github-calendar-grid');
    const monthsEl = $('github-calendar-months');
    const countEl = $('calendar-login-count');
    const infoEl = $('calendar-selected-info');
    if (!gridEl || !monthsEl) return;

    const history = (typeof StreakManager !== 'undefined' && StreakManager.data.history) || {};
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayKey = MasteryHistoryManager.formatDateKey(today);

    // 過去18週間（126日分）の終了日＝今週の土曜日
    const totalWeeks = 18;
    const endOfWeek = new Date(today);
    endOfWeek.setDate(today.getDate() + (6 - today.getDay()));

    const startDate = new Date(endOfWeek);
    startDate.setDate(endOfWeek.getDate() - (totalWeeks * 7 - 1));

    gridEl.innerHTML = '';
    monthsEl.innerHTML = '';

    let achievedDaysInRange = 0;
    let lastMonthShown = -1;

    for (let w = 0; w < totalWeeks; w++) {
      const weekStart = new Date(startDate);
      weekStart.setDate(startDate.getDate() + w * 7);

      // 月ラベルの判定（週の最初の日の月が変わったら表示）
      const mLabel = document.createElement('span');
      mLabel.className = 'github-cal-month-label';
      const month = weekStart.getMonth();
      if (month !== lastMonthShown) {
        mLabel.textContent = `${month + 1}月`;
        lastMonthShown = month;
      }
      monthsEl.appendChild(mLabel);

      for (let dow = 0; dow < 7; dow++) {
        const d = new Date(weekStart);
        d.setDate(weekStart.getDate() + dow);
        const key = MasteryHistoryManager.formatDateKey(d);
        const sec = history[key] || 0;
        const mins = Math.floor(sec / 60);
        const isFuture = d > today;

        let lv = 0;
        if (!isFuture) {
          if (sec >= 1800) lv = 4;        // 30分以上
          else if (sec >= 900) lv = 3;    // 15分以上（ログイン達成）
          else if (sec >= 300) lv = 2;    // 5〜14分
          else if (sec > 0) lv = 1;       // 1秒〜4分
        }

        if (!isFuture && sec >= STREAK_GOAL_SECONDS) {
          achievedDaysInRange++;
        }

        const cell = document.createElement('div');
        cell.className = `cal-cell lv-${lv}`;
        if (key === todayKey) cell.classList.add('is-today');
        if (isFuture) cell.classList.add('is-future');

        const statusStr = sec >= STREAK_GOAL_SECONDS
          ? '🔥ログイン達成'
          : (sec > 0 ? '目標まであと少し' : '未学習');
        cell.title = `${key}: ${mins}分学習 (${statusStr})`;

        if (!isFuture) {
          cell.addEventListener('click', () => {
            gridEl.querySelectorAll('.cal-cell.selected').forEach(c => c.classList.remove('selected'));
            cell.classList.add('selected');
            if (infoEl) {
              infoEl.textContent = `${key}：${mins}分学習（${statusStr}）`;
            }
          });
        }

        gridEl.appendChild(cell);
      }
    }

    if (countEl) {
      countEl.textContent = `達成: ${achievedDaysInRange}日`;
    }

    if (infoEl) {
      const todaySec = history[todayKey] || 0;
      const todayMin = Math.floor(todaySec / 60);
      const todayStatus = todaySec >= STREAK_GOAL_SECONDS ? '🔥ログイン達成' : '15分で達成';
      infoEl.textContent = `本日 (${todayKey})：${todayMin}分学習（${todayStatus}）`;
    }

    // 右端（最新週）へ自動スクロール
    const scrollWrap = gridEl.closest('.github-calendar-scroll');
    if (scrollWrap) {
      requestAnimationFrame(() => {
        scrollWrap.scrollLeft = scrollWrap.scrollWidth;
      });
    }
  },

  renderMasteryChart() {
    const wrapEl = $('mastery-line-chart-wrap');
    const totalEl = $('chart-total-learned');
    const diffEl = $('chart-diff-badge');
    const infoEl = $('chart-selected-info');
    if (!wrapEl) return;

    const series = MasteryHistoryManager.getSeries(this.chartDays);
    const currentTotal = series.length > 0 ? series[series.length - 1].count : 0;
    const prevCount = series.length >= 2 ? series[series.length - 2].count : currentTotal;
    const diff = currentTotal - prevCount;

    if (totalEl) totalEl.textContent = currentTotal;
    if (diffEl) {
      const sign = diff >= 0 ? '+' : '';
      diffEl.textContent = `前日比 ${sign}${diff}語`;
      diffEl.style.color = diff >= 0 ? '#34d399' : '#f87171';
    }

    // SVG描画サイズ
    const width = 340;
    const height = 145;
    const padLeft = 34;
    const padRight = 14;
    const padTop = 14;
    const padBottom = 24;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const counts = series.map(s => s.count);
    let minVal = Math.min(...counts);
    let maxVal = Math.max(...counts);

    // 見やすいY軸レンジ調整
    if (minVal === maxVal) {
      minVal = Math.max(0, minVal - 5);
      maxVal = maxVal + 5;
    } else {
      const margin = Math.max(1, Math.ceil((maxVal - minVal) * 0.15));
      minVal = Math.max(0, minVal - margin);
      maxVal = maxVal + margin;
    }
    const range = Math.max(1, maxVal - minVal);

    const points = series.map((item, idx) => {
      const x = padLeft + (series.length > 1 ? (idx / (series.length - 1)) * plotW : plotW / 2);
      const y = padTop + plotH - ((item.count - minVal) / range) * plotH;
      return { ...item, x, y };
    });

    const polylinePoints = points.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const areaPoints = [
      `${points[0].x.toFixed(1)},${(padTop + plotH).toFixed(1)}`,
      ...points.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`),
      `${points[points.length - 1].x.toFixed(1)},${(padTop + plotH).toFixed(1)}`
    ].join(' ');

    // Y軸グリッド (3本: 下・中・上)
    const yTicks = [minVal, Math.round((minVal + maxVal) / 2), maxVal];
    const gridSvg = yTicks.map(val => {
      const y = padTop + plotH - ((val - minVal) / range) * plotH;
      return `
        <line x1="${padLeft}" y1="${y.toFixed(1)}" x2="${width - padRight}" y2="${y.toFixed(1)}"
          stroke="rgba(255,255,255,0.08)" stroke-dasharray="3,3" stroke-width="1" />
        <text x="${padLeft - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end"
          fill="#64748b" font-size="9" font-weight="600">${val}</text>
      `;
    }).join('');

    // X軸ラベル (開始日・中間日・今日)
    const xIndices = series.length >= 3
      ? [0, Math.floor((series.length - 1) / 2), series.length - 1]
      : [0, series.length - 1];
    const xLabelsSvg = [...new Set(xIndices)].map(idx => {
      const p = points[idx];
      const anchor = idx === 0 ? 'start' : (idx === series.length - 1 ? 'end' : 'middle');
      return `
        <text x="${p.x.toFixed(1)}" y="${height - 5}" text-anchor="${anchor}"
          fill="#64748b" font-size="9" font-weight="600">${p.label}</text>
      `;
    }).join('');

    // データポイントのドット
    const dotsSvg = points.map((p, idx) => {
      const isLast = idx === points.length - 1;
      return `
        <circle class="chart-point-dot" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}"
          r="${isLast ? 4 : 2.8}" fill="${isLast ? '#34d399' : '#38bdf8'}"
          stroke="#0f172a" stroke-width="1.5"
          data-date="${p.dateKey}" data-label="${p.label}" data-count="${p.count}" />
      `;
    }).join('');

    wrapEl.innerHTML = `
      <svg class="mastery-line-svg" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="masteryAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.35" />
            <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.0" />
          </linearGradient>
          <linearGradient id="masteryLineGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#38bdf8" />
            <stop offset="100%" stop-color="#34d399" />
          </linearGradient>
        </defs>
        ${gridSvg}
        <polygon points="${areaPoints}" fill="url(#masteryAreaGrad)" />
        <polyline points="${polylinePoints}" fill="none" stroke="url(#masteryLineGrad)"
          stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
        ${xLabelsSvg}
        ${dotsSvg}
      </svg>
    `;

    // ポイントクリックで日付と習得数を表示
    wrapEl.querySelectorAll('.chart-point-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        const dStr = dot.getAttribute('data-date');
        const cnt = dot.getAttribute('data-count');
        if (infoEl) {
          infoEl.textContent = `${dStr}：累計 ${cnt}語 習得`;
        }
      });
    });

    if (infoEl && points.length > 0) {
      const last = points[points.length - 1];
      infoEl.textContent = `本日 (${last.dateKey})：累計 ${last.count}語 習得`;
    }
  },

  renderDailyBarChart() {
    const wrapEl = $('daily-bar-chart-wrap');
    const totalMinEl = $('bar-total-minutes');
    const totalWordsEl = $('bar-total-words');
    const infoEl = $('bar-selected-info');
    if (!wrapEl) return;

    const days = this.barDays || 7;
    const streakHistory = (typeof StreakManager !== 'undefined' && StreakManager.data.history) || {};
    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - (days - 1));

    const items = [];
    let sumMinutes = 0;
    let sumWords = 0;

    for (let i = 0; i < days; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      const key = MasteryHistoryManager.formatDateKey(d);
      const sec = streakHistory[key] || 0;
      const mins = Math.round((sec / 60) * 10) / 10; // 小数点1桁（表示用は整数丸め）
      const minsDisplay = Math.floor(sec / 60);
      const words = typeof DailyWordManager !== 'undefined' ? DailyWordManager.getCount(key) : 0;

      sumMinutes += minsDisplay;
      sumWords += words;
      items.push({
        dateKey: key,
        label: `${d.getMonth() + 1}/${d.getDate()}`,
        mins,
        minsDisplay,
        words
      });
    }

    if (totalMinEl) totalMinEl.textContent = `${sumMinutes}分`;
    if (totalWordsEl) totalWordsEl.textContent = `${sumWords}語`;

    const width = 340;
    const height = 160;
    const padLeft = 28;
    const padRight = 30;
    const padTop = 16;
    const padBottom = 24;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    // 2軸スケール (左: 分、右: 語)
    const maxMins = Math.max(15, ...items.map(it => Math.ceil(it.mins)));
    const maxWords = Math.max(10, ...items.map(it => it.words));

    // グリッド線 (下・中・上)
    const gridLevels = [0, 0.5, 1];
    const gridSvg = gridLevels.map(ratio => {
      const y = padTop + plotH - ratio * plotH;
      const minTick = Math.round(maxMins * ratio);
      const wordTick = Math.round(maxWords * ratio);
      return `
        <line x1="${padLeft}" y1="${y.toFixed(1)}" x2="${width - padRight}" y2="${y.toFixed(1)}"
          stroke="rgba(255,255,255,0.08)" stroke-dasharray="3,3" stroke-width="1" />
        <text x="${padLeft - 4}" y="${(y + 3).toFixed(1)}" text-anchor="end"
          fill="#fb923c" font-size="8.5" font-weight="600">${minTick}</text>
        <text x="${width - padRight + 4}" y="${(y + 3).toFixed(1)}" text-anchor="start"
          fill="#38bdf8" font-size="8.5" font-weight="600">${wordTick}</text>
      `;
    }).join('');

    // 軸単位ラベル
    const axisUnitSvg = `
      <text x="${padLeft - 4}" y="${padTop - 5}" text-anchor="end" fill="#fb923c" font-size="8" font-weight="700">分</text>
      <text x="${width - padRight + 4}" y="${padTop - 5}" text-anchor="start" fill="#38bdf8" font-size="8" font-weight="700">語</text>
    `;

    // 15分目標ライン
    const goalY = padTop + plotH - (15 / maxMins) * plotH;
    const goalLineSvg = `
      <line x1="${padLeft}" y1="${goalY.toFixed(1)}" x2="${width - padRight}" y2="${goalY.toFixed(1)}"
        stroke="rgba(249, 115, 22, 0.35)" stroke-dasharray="4,2" stroke-width="1" />
    `;

    const groupW = plotW / days;
    const barGap = days <= 7 ? 3 : 1.5;
    const barW = Math.max(3, Math.min(12, (groupW - barGap * 3) / 2));

    const barsSvg = items.map((it, idx) => {
      const gx = padLeft + idx * groupW;
      const centerX = gx + groupW / 2;

      const minH = it.mins > 0 ? Math.max(2, (it.mins / maxMins) * plotH) : 0;
      const wordH = it.words > 0 ? Math.max(2, (it.words / maxWords) * plotH) : 0;

      const leftBarX = centerX - barGap / 2 - barW;
      const rightBarX = centerX + barGap / 2;
      const minY = padTop + plotH - minH;
      const wordY = padTop + plotH - wordH;

      // X軸ラベル (7日は全日、14日は偶数日または最終日を表示)
      const showLabel = days <= 7 || idx % 2 === 0 || idx === days - 1;
      const labelSvg = showLabel
        ? `<text x="${centerX.toFixed(1)}" y="${height - 5}" text-anchor="middle" fill="#64748b" font-size="8.5" font-weight="600">${it.label}</text>`
        : '';

      return `
        <g class="bar-group-hit" data-date="${it.dateKey}" data-mins="${it.minsDisplay}" data-words="${it.words}">
          <rect class="bar-hit-bg" x="${gx.toFixed(1)}" y="${padTop}" width="${groupW.toFixed(1)}" height="${plotH}" rx="4" fill="transparent" />
          ${minH > 0 ? `<rect x="${leftBarX.toFixed(1)}" y="${minY.toFixed(1)}" width="${barW.toFixed(1)}" height="${minH.toFixed(1)}" rx="2" fill="url(#barTimeGrad)" />` : ''}
          ${wordH > 0 ? `<rect x="${rightBarX.toFixed(1)}" y="${wordY.toFixed(1)}" width="${barW.toFixed(1)}" height="${wordH.toFixed(1)}" rx="2" fill="url(#barWordsGrad)" />` : ''}
          ${labelSvg}
        </g>
      `;
    }).join('');

    wrapEl.innerHTML = `
      <svg class="daily-bar-svg" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="barTimeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fbbf24" />
            <stop offset="100%" stop-color="#f97316" />
          </linearGradient>
          <linearGradient id="barWordsGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#38bdf8" />
            <stop offset="100%" stop-color="#2563eb" />
          </linearGradient>
        </defs>
        ${gridSvg}
        ${axisUnitSvg}
        ${goalLineSvg}
        ${barsSvg}
      </svg>
    `;

    wrapEl.querySelectorAll('.bar-group-hit').forEach(g => {
      g.addEventListener('click', () => {
        wrapEl.querySelectorAll('.bar-group-hit.selected').forEach(el => el.classList.remove('selected'));
        g.classList.add('selected');
        const dStr = g.getAttribute('data-date');
        const m = g.getAttribute('data-mins');
        const w = g.getAttribute('data-words');
        if (infoEl) {
          infoEl.textContent = `${dStr}：${m}分学習 / ${w}語学習`;
        }
      });
    });

    if (infoEl && items.length > 0) {
      const last = items[items.length - 1];
      infoEl.textContent = `本日 (${last.dateKey})：${last.minsDisplay}分学習 / ${last.words}語学習`;
    }
  }
};


// ============================================================
// INIT
// ============================================================

const APP_VERSION = 'Ver. 47';

function openRulesModal() {
  const modal = $('modal-rules');
  if (modal) modal.classList.remove('hidden');
}

function closeRulesModal() {
  const modal = $('modal-rules');
  if (modal) modal.classList.add('hidden');
}

if ($('btn-open-rules')) {
  $('btn-open-rules').addEventListener('click', openRulesModal);
}
if ($('btn-open-rules-from-settings')) {
  $('btn-open-rules-from-settings').addEventListener('click', () => {
    closeSettingsModal();
    openRulesModal();
  });
}
if ($('modal-rules-close')) {
  $('modal-rules-close').addEventListener('click', closeRulesModal);
}
if ($('btn-close-rules')) {
  $('btn-close-rules').addEventListener('click', closeRulesModal);
}
if ($('modal-rules')) {
  $('modal-rules').addEventListener('click', e => {
    if (e.target === $('modal-rules')) closeRulesModal();
  });
}

async function initApp() {
  const versionEl = $('home-version-text');
  if (versionEl) versionEl.textContent = APP_VERSION;
  const existingGold = decks.find(d => d.id === 'gold-phrase');
  if (!existingGold) {
    try {
      const response = await fetch('gold_phrase.json');
      if (response.ok) {
        const goldDeck = await response.json();
        goldDeck.createdAt = Date.now();
        decks.push(goldDeck);
        saveDecks(decks);
      }
    } catch (e) {
      console.error('Failed to auto-load gold_phrase.json:', e);
    }
  } else if (existingGold.name !== 'キンカニ') {
    // 既存保存データの名称と絵文字を「キンカニ」に自動更新
    existingGold.name = 'キンカニ';
    existingGold.emoji = '🦀';
    saveDecks(decks);
  }
  renderHome();
  updateMetroDots();
  initParticleCanvas();
  updateAutoFlipUI();
  initPachinkoState();
  StreakManager.init();
  MasteryHistoryManager.init(decks);
  DailyWordManager.init(decks);
  HistoryUI.init();
  await BgmManager.init();
}

initApp();

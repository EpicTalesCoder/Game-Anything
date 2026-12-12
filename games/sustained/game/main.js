import { createCourt, W, H } from './court3d.js';
import { initI18n } from './i18n.js';
import { sfx, unlock, setMuted, isMuted } from './audio.js';

const {
  RULES,
  CASES,
  DIFF,
  SCORE,
  START,
  PRACTICE_GROUNDS,
  localizedTrial,
  order,
  reasonsFor,
  recordText,
  resolve,
  verdictOf,
  armObjection,
  callTiming,
  nextQuestion,
  openDecision: startDecision,
  revealQuestion,
  revealUnits,
  startQuestion,
  timedOut,
} = window.SustainedHearing;
const MP = window.SustainedMultiplayer;
const PLAYER_COLORS = ['#f4be37', '#4b9c8e', '#f08c7e', '#6fb7e8'];
const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const boot = window.SustainedBoot;
const kernel = boot.kernel;
const params = boot.query;
const fast = params.get('fast') === '1';
const seed = boot.seed;
const $ = (id) => document.getElementById(id);

const i18n = await initI18n();
let lang = i18n.lang;
let L = i18n.L;
const format = i18n.format;
const nameOf = (reason) => L.reasons[reason][0];

const PAUSE_COPY = {
  vi: {
    tag: 'Tạm dừng',
    title: 'Phiên tòa đang tạm dừng',
    desc: 'Đồng hồ và lời khai được giữ nguyên tại chỗ.',
    resume: 'Tiếp tục phiên tòa',
    reset: 'Về màn hình đầu',
    pauseAria: 'Tạm dừng',
  },
  en: {
    tag: 'Paused',
    title: 'Trial paused',
    desc: 'The courtroom clock and testimony are held in place.',
    resume: 'Resume trial',
    reset: 'Back to start',
    pauseAria: 'Pause',
  },
};

const REASON_ICONS = {
  leading: '<path d="M5 12h12M13 6l6 6-6 6"/>',
  hearsay: '<path d="M4 11a4 4 0 0 1 4-4h8a4 4 0 0 1 0 8h-5l-4 3v-3a4 4 0 0 1-3-4z"/>',
  relevance: '<circle cx="12" cy="12" r="8"/><path d="M8 8l8 8"/>',
  speculation: '<circle cx="12" cy="12" r="8"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.8 2.1c-.8.5-1.3 1-1.3 2"/><circle cx="12" cy="16.5" r=".8"/>',
  character: '<circle cx="12" cy="8" r="3.5"/><path d="M5 19a7 7 0 0 1 14 0"/>',
  expert: '<path d="M9 3h6M10 3v5l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/>',
  authentication: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 12l2 2 4-4"/>',
};

i18n.applyStaticCopy();

const stage = $('stage');
const narrow = matchMedia('(max-width: 720px) and (orientation: portrait)');
const short = matchMedia('(max-height: 500px) and (orientation: landscape)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const court = createCourt(stage);
const P = court.people;

function fit() {
  const dpr = Math.min(devicePixelRatio || 1, court.software ? 1 : 3);
  stage.style.setProperty('--ui-scale', 1);
  if (narrow.matches || short.matches) {
    stage.style.transform = stage.style.width = stage.style.height = '';
    court.view(innerWidth, innerHeight, dpr, narrow.matches);
    return;
  }
  const aspect = innerWidth / innerHeight;
  const width = aspect >= W / H ? H * aspect : W;
  const height = width / aspect;
  const scale = innerWidth / width;
  stage.style.width = width + 'px';
  stage.style.height = height + 'px';
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  stage.style.setProperty('--ui-scale', scale);
  court.view(width, height, scale * dpr, false);
}
addEventListener('resize', () => {
  fit();
  fitGrounds();
});
fit();

const LIFE_STATE = { idle: 'idle', point: 'work', cheer: 'celebrate', slump: 'fail' };
const lives = new Map();
let cause = null;
function live(id, state) {
  const { revision = 0 } = lives.get(id) ?? {};
  lives.set(id, { state, revision: revision + 1, action: cause });
}
for (const [id, person] of Object.entries(P)) {
  const setPose = person.setPose;
  person.setPose = (pose) => {
    setPose(pose);
    live(id, LIFE_STATE[pose]);
  };
}

function drawFace(canvas, { skin, outfit, hair, hairStyle, glasses }) {
  const c = canvas.getContext('2d');
  const s = canvas.width;
  c.clearRect(0, 0, s, s);
  c.lineWidth = s * 0.06;
  c.strokeStyle = '#1b2645';
  c.fillStyle = outfit;
  c.beginPath();
  c.ellipse(s / 2, s * 1.04, s * 0.42, s * 0.34, 0, Math.PI, 0);
  c.fill();
  c.stroke();
  c.fillStyle = skin;
  c.beginPath();
  c.arc(s / 2, s * 0.46, s * 0.3, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  if (hairStyle !== 'bald') {
    c.fillStyle = hairStyle === 'cap' ? '#df3f34' : hairStyle === 'hardhat' ? '#f4be37' : hair;
    c.beginPath();
    c.arc(s / 2, s * 0.46, s * 0.3, Math.PI * 1.02, Math.PI * 1.98);
    c.closePath();
    c.fill();
    c.stroke();
  }
  c.fillStyle = '#1b2645';
  for (const dx of [-0.11, 0.11]) {
    c.beginPath();
    c.arc(s / 2 + dx * s, s * 0.5, s * 0.035, 0, Math.PI * 2);
    c.fill();
  }
  if (glasses) {
    c.lineWidth = s * 0.03;
    for (const dx of [-0.11, 0.11]) {
      c.beginPath();
      c.arc(s / 2 + dx * s, s * 0.5, s * 0.075, 0, Math.PI * 2);
      c.stroke();
    }
  }
}

const briefing = $('docket');
const caseButtons = CASES.map((trialData, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'docket-entry';
  const number = document.createElement('span');
  const title = document.createElement('strong');
  const locked = document.createElement('small');
  button.append(number, title, locked);
  button.addEventListener('click', () => selectCase(i));
  briefing.appendChild(button);
  return { button, number, title, locked, trialData };
});

function refreshDocketLabels() {
  caseButtons.forEach(({ number, title, locked, trialData }, i) => {
    number.textContent = format(L.caseNumber, { number: i + 1 });
    title.textContent = localizedTrial(trialData, lang).title;
    const lockedByProgress = !taskDescriptor && gameMode === 'solo' && i === 1 && !receiptComplete;
    locked.textContent = lockedByProgress ? L.locked : '';
    locked.hidden = !lockedByProgress;
  });
}

const witnesses = CASES.flatMap((trialData) => trialData.acts.map(({ witness }) => witness));
const TAGS = [
  ['judge', '', 'judge'],
  ...witnesses.map((id) => [id, 'wit', 'witness']),
  ['prosecutor', 'foe', 'prosecutor'],
  ['player', 'me', 'player'],
];
const tagEls = TAGS.map(([id, cls, role]) => {
  const el = document.createElement('div');
  el.className = 'tag ' + cls;
  el.textContent = L.roles[role];
  $('tags').appendChild(el);
  return [id, el, role];
});

const storageKey = 'sustained.pharmacy-completed';
let receiptComplete = false;
try {
  receiptComplete = localStorage.getItem(storageKey) === '1';
} catch {
  /* In-memory fallback */
}
const defaultDiff = Object.hasOwn(DIFF, params.get('diff')) ? params.get('diff') : 'normal';
let diff = defaultDiff;
const requestedMode = params.get('mode');
let gameMode = MP?.MODES?.includes(requestedMode) ? requestedMode : 'solo';
let partyCount = 3;
let duelNames = ['', ''];
let partyNames = ['', '', '', ''];
let duelSession = null;
let partySession = null;
let duelSelectedSlot = null;
let mpRunCounter = 0;
let replay = false;
let taskDescriptor = null;
let selected = 0;
let trial = localizedTrial(CASES[0], lang);
let G;
let bubbleOwner = null;
let lastBubble = null;
let lastRuling = null;
let playedRecord = false;
let paused = false;
let pausedAtMs = null;
let pausedTotalMs = 0;
let pausedSceneT = 0;
let deferRenderUntil = 0;
let last = performance.now();
let lastPaint = -Infinity;
const scheduled = new Set();
const pauseFocusCtrl = kernel.pauseFocus($('pauseOverlay'), $('resumeBtn'), () => ($('pauseBtn').hidden ? $('actGo') : $('pauseBtn')));

const gameTime = () => G.t + (paused ? 0 : Math.max(0, performance.now() - last) / 1000);
const focusIfNeeded = (el) => {
  if (!el || el.hidden || el.disabled) return;
  el.focus({ preventScroll: true });
};

function setFlowState(state) {
  document.documentElement.dataset.gaState = state;
  $('pauseBtn').hidden = state !== 'playing';
  $('pauseOverlay').classList.toggle('on', state === 'paused');
}

function refreshPauseCopy() {
  const pc = PAUSE_COPY[lang];
  $('pauseTag').textContent = pc.tag;
  $('pauseTitle').textContent = pc.title;
  $('pauseDesc').textContent = pc.desc;
  $('resumeBtn').textContent = pc.resume;
  $('resetBtn').textContent = pc.reset;
  $('pauseBtn').setAttribute('aria-label', pc.pauseAria);
  $('pauseBtn').title = pc.pauseAria;
}

function updateLangButton() {
  const btn = $('langBtn');
  const next = i18n.other;
  btn.setAttribute('data-ga-locale-switch', next);
  $('langText').textContent = L.langSwitch;
  btn.setAttribute('aria-label', L.langSwitch);
  btn.title = L.langSwitch;
}

function clearScheduled() {
  for (const entry of scheduled) clearTimeout(entry.timer);
  scheduled.clear();
}

function schedule(fn, delay) {
  const run = G;
  const entry = {
    fn,
    run,
    remaining: delay,
    started: performance.now(),
    timer: null,
  };
  const armTimer = (ms) => {
    entry.started = performance.now();
    entry.timer = setTimeout(() => {
      scheduled.delete(entry);
      if (run === G && !paused) entry.fn();
    }, ms);
  };
  scheduled.add(entry);
  if (!paused) armTimer(delay);
}

function pauseScheduled() {
  const now = performance.now();
  for (const entry of scheduled) {
    if (entry.timer !== null) {
      clearTimeout(entry.timer);
      entry.timer = null;
      entry.remaining = Math.max(0, entry.remaining - (now - entry.started));
    }
  }
}

function resumeScheduled() {
  for (const entry of scheduled) {
    if (entry.run !== G) {
      scheduled.delete(entry);
      continue;
    }
    if (entry.timer === null) {
      entry.started = performance.now();
      entry.timer = setTimeout(() => {
        scheduled.delete(entry);
        if (entry.run === G && !paused) entry.fn();
      }, entry.remaining);
    }
  }
}

function selectCase(index) {
  if (gameMode === 'solo' && index === 1 && !receiptComplete && !replay) return;
  selected = index;
  trial = localizedTrial(CASES[index], lang);
  $('pitch').textContent = trial.pitch;
  $('caseTitle').textContent = trial.title;
  $('actTag').textContent = format(L.caseNumber, { number: index + 1 });
  court.setWitness(trial.acts[0].witness);
  court.setDefendant(index);
  court.setExhibit(index === 0 ? 'pharmacy' : 'harbor');
  caseButtons.forEach(({ button }, i) => {
    const lockedByProgress = !taskDescriptor && gameMode === 'solo' && i === 1 && !receiptComplete;
    button.disabled = taskDescriptor ? i !== index : lockedByProgress;
    button.setAttribute('aria-pressed', String(i === index));
  });
  refreshDocketLabels();
}

function syncModeHud() {
  const isSolo = gameMode === 'solo' || replay;
  const isDuel = !isSolo && gameMode === 'duel';
  const isParty = !isSolo && gameMode === 'party';
  $('mpTurnBar').hidden = !isParty;
  $('duelScoreboard').hidden = !isDuel;
  $('partyLeaderboard').hidden = !isParty;
  $('patienceMeter').hidden = isParty;
  $('juryMeter').hidden = !isSolo;
  $('combo').hidden = !isSolo;
  $('end').classList.toggle('mp-end', !isSolo);
  if (isSolo) {
    $('mpPodium').hidden = true;
    $('stats').hidden = false;
    court.focusSide('defense');
    court.setRingColor('#f4be37');
  }
}

function renderMpNameInputs() {
  const grid = $('mpNamesGrid');
  if (gameMode === 'solo') {
    grid.replaceChildren();
    return;
  }
  const fields =
    gameMode === 'duel'
      ? [
          { idx: 0, label: L.mp.p1Label, placeholder: L.mp.p1Default, arr: duelNames, color: '#df3f34' },
          { idx: 1, label: L.mp.p2Label, placeholder: L.mp.p2Default, arr: duelNames, color: '#277d72' },
        ]
      : Array.from({ length: partyCount }, (_, idx) => ({
          idx,
          label: format(L.mp.playerPlaceholder, { n: idx + 1 }),
          placeholder: format(L.mp.playerPlaceholder, { n: idx + 1 }),
          arr: partyNames,
          color: PLAYER_COLORS[idx % PLAYER_COLORS.length],
        }));

  grid.replaceChildren(
    ...fields.map(({ idx, label, placeholder, arr, color }) => {
      const wrap = document.createElement('div');
      wrap.className = 'mp-name-field';
      const lab = document.createElement('label');
      const inputId = `mpName_${gameMode}_${idx}`;
      lab.setAttribute('for', inputId);
      const dot = document.createElement('span');
      dot.className = 'mp-dot';
      dot.style.background = color;
      lab.append(dot, document.createTextNode(label));
      const input = document.createElement('input');
      input.id = inputId;
      input.type = 'text';
      input.maxLength = 24;
      input.className = 'mp-name-input';
      input.placeholder = placeholder;
      input.value = arr[idx] ?? '';
      input.addEventListener('input', () => {
        arr[idx] = input.value;
      });
      wrap.append(lab, input);
      return wrap;
    }),
  );
}

function refreshModeUI() {
  if (taskDescriptor && gameMode !== 'solo') gameMode = 'solo';
  if (gameMode === 'solo' && selected === 1 && !receiptComplete && !replay) {
    selected = 0;
  }
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    const m = btn.dataset.mode;
    btn.textContent = L.mp.modes[m];
    const isSel = m === gameMode;
    btn.classList.toggle('sel', isSel);
    btn.setAttribute('aria-pressed', String(isSel));
    btn.disabled = Boolean(taskDescriptor) && m !== 'solo';
  });
  $('modeSelector').setAttribute('aria-label', L.mp.modeLabel);
  $('mpConfig').hidden = gameMode === 'solo';
  $('mpModeDesc').textContent = L.mp.modeDesc[gameMode];
  $('partyCountRow').hidden = gameMode !== 'party';
  $('partyCountLabel').textContent = L.mp.playerCount;
  document.querySelectorAll('.count-btn').forEach((btn) => {
    const isSel = Number(btn.dataset.count) === partyCount;
    btn.classList.toggle('sel', isSel);
    btn.setAttribute('aria-pressed', String(isSel));
  });
  renderMpNameInputs();
  selectCase(selected);
  syncModeHud();
}

function phase(name) {
  G.phase = name;
  stage.dataset.phase = name;
  $('passBtn').disabled = !replay && name === 'armedWait';
  if (name === 'intro') setFlowState('ready');
  else if (name === 'end') setFlowState('ended');
  else setFlowState(paused ? 'paused' : 'playing');
  lastPaint = -Infinity;
}

const newStats = () => ({ sustained: 0, perfect: 0, wrong: 0, proper: 0, missed: 0, passed: 0, total: 0 });

function buildOrderIndices(caseData, orderSeed) {
  const ordered = order(caseData, orderSeed);
  return ordered.map((list, a) => list.map((item) => caseData.acts[a].questions.indexOf(item)));
}

function applyLocalizedOrder(indices) {
  return indices.map((row, a) => row.map((qi) => trial.acts[a].questions[qi]));
}

function setup() {
  clearScheduled();
  paused = false;
  duelSession = null;
  partySession = null;
  duelSelectedSlot = null;
  const orderIndices = buildOrderIndices(CASES[selected], seed);
  G = {
    orderIndices,
    list: applyLocalizedOrder(orderIndices),
    a: 0,
    i: 0,
    jury: START,
    patience: 5,
    record: null,
    combo: 0,
    best: 0,
    viewers: 186,
    t: 0,
    shown: 0,
    seenReason: [],
    stats: newStats(),
    mistakes: [],
    rulingBanner: null,
    speaker: 'prosecutor',
    units: [],
  };
  playedRecord = false;
  lastBubble = null;
  lastRuling = null;
  $('exhibit').hidden = true;
  $('resultRecord').hidden = true;
  $('mpPodium').hidden = true;
  $('stats').hidden = false;
  $('rulingActions').hidden = true;
  $('end').classList.remove('on');
  $('actCard').classList.remove('on');
  $('duelPickScreen').classList.remove('on');
  $('handoffScreen').classList.remove('on');
  $('pauseOverlay').classList.remove('on');
  $('ruling').className = 'panel';
  $('lane').style.display = 'none';
  $('chat').replaceChildren();
  $('copy').textContent = L.copy;
  hush();
  coach('');
  hearts();
  jury();
  combo(false);
  viewers(0);
  P.prosecutor.setPose('idle');
  P.player.setPose('idle');
  P.defendant.setPose('idle');
  P.han.setPose('idle');
  court.verdict(null);
  court.setExhibit(selected === 0 ? 'pharmacy' : 'harbor');
  syncModeHud();
}

function docket(index = selected) {
  selectCase(index);
  setup();
  phase('intro');
  $('intro').classList.add('on');
  refreshModeUI();
}

function hearts() {
  $('hearts').innerHTML = Array.from(
    { length: 5 },
    (_, k) => `<i class="${k < G.patience ? '' : 'off'}"><svg viewBox="0 0 24 20" aria-hidden="true"><rect x="2" y="2" width="20" height="16" rx="4"/></svg></i>`,
  ).join('');
  const level = G.patience <= 1 ? 'danger' : G.patience === 2 ? 'caution' : 'ok';
  $('patienceMeter').dataset.gaLevel = level;
  $('patienceWarn').hidden = level !== 'danger';
  $('patienceWarn').textContent = L.patienceLow;
}

const caseLength = () => G.list.reduce((n, questions) => n + questions.length, 0);

function jury() {
  const target = trial.thresholds.acquit;
  const left = 100 - Math.min(100, (G.jury * 90) / target);
  $('jury').style.setProperty('--j', left + '%');
  const total = caseLength();
  const done = G.list.slice(0, G.a).reduce((n, questions) => n + questions.length, 0) + Math.min(G.i, G.list[G.a]?.length ?? 0);
  const remaining = Math.max(0, total - done);
  const meter = $('juryMeter');
  Object.assign(meter.dataset, { gaMax: target, gaDue: total, gaTarget: target });
  $('juryNow').textContent = G.jury;
  $('juryGoal').textContent = target;
  $('juryDue').textContent = format(L.juryDue, { current: Math.min(total, done + 1), total });
  const lost =
    (G.jury + SCORE.sustained + SCORE.perfect < target && remaining <= 1) ||
    G.jury + (SCORE.sustained + SCORE.perfect) * remaining < target;
  const final = remaining === 1 && G.jury + SCORE.missed < target;
  const level = lost || final ? 'danger' : G.jury + SCORE.sustained * remaining < target ? 'caution' : 'ok';
  meter.dataset.gaLevel = level;
  $('juryWarn').hidden = level !== 'danger';
  $('juryWarn').textContent = final && !lost ? L.juryFinal : L.juryBehind;
}

function combo(bump) {
  const n = $('comboN');
  n.textContent = '×' + G.combo;
  if (bump) {
    n.classList.remove('bump');
    void n.offsetWidth;
    n.classList.add('bump');
  }
}

function chat(pool, n = 1) {
  const box = $('chat');
  const bag = typeof pool === 'string' ? pool.split('\n') : pool.slice();
  for (let k = 0; k < n && bag.length; k++) {
    const d = document.createElement('div');
    d.className = 'chat';
    d.textContent = bag.splice(Math.floor(Math.random() * bag.length), 1)[0];
    box.appendChild(d);
  }
  while (box.children.length > 3) box.firstChild.remove();
}

function viewers(delta) {
  G.viewers = Math.max(60, G.viewers + delta);
  $('viewers').textContent = G.viewers;
}

function say(id, html, cls, { to = null, kind = 'bark', exchange = '', line = id, at = G } = {}) {
  const person = P[id];
  const bubble = $('bubble');
  if (bubbleOwner !== person) drawFace($('bubbleFace'), person.look);
  bubbleOwner = person;
  G.speaker = id;
  lastBubble = { id, html, cls, to, kind, exchange, line, at };
  bubble.className = 'bubble panel on ' + cls;
  Object.assign(bubble.dataset, {
    gaLifeSpeech: `${selected}-${at.a}-${at.i}-${line}`,
    speaker: id,
    recipient: to ?? '',
    kind,
    exchange,
  });
  const role = id === 'judge' || id === 'prosecutor' || id === 'player' ? id : witnessId() === id ? 'witness' : null;
  $('bubbleWho').textContent = role ? L.roles[role] : L.people[id];
  $('bubbleText').innerHTML = html;
  live(id, person.pose === 'idle' ? 'react' : LIFE_STATE[person.pose]);
}

function hush() {
  $('bubble').className = 'bubble panel';
  bubbleOwner = null;
  lastBubble = null;
}

function splash(text, blue) {
  const s = $('splash');
  s.textContent = text;
  s.className = blue ? 'blue' : '';
  void s.offsetWidth;
  s.classList.add('on');
}

function coach(html, isGoal = false) {
  const c = $('coach');
  c.innerHTML = html;
  c.className = html ? 'panel on' : 'panel';
  if (isGoal && html) c.setAttribute('data-ga-goal', '');
  else c.removeAttribute('data-ga-goal');
}

const act = () => trial.acts[G.a];
const q = () => G.list[G.a][G.i];
const witnessId = () => {
  if (gameMode === 'duel' && duelSession) return MP.getDuelState(duelSession, lang)?.witness ?? trial.acts[G.a]?.witness;
  if (gameMode === 'party' && partySession) return MP.getPartyTurn(partySession, lang)?.witness ?? trial.acts[G.a]?.witness;
  return act()?.witness;
};
const defendant = () => (selected === 0 ? P.defendant : P.han);

function reasons() {
  if (!replay && gameMode === 'duel' && duelSession) {
    return MP.reasonsForAct(duelSession.caseId, G.a);
  }
  if (!replay && gameMode === 'party' && partySession) {
    return MP.reasonsForAct(partySession.caseId, G.a);
  }
  const available = reasonsFor(CASES[selected], G.a);
  if (!G.practice) return available;
  return Object.fromEntries(PRACTICE_GROUNDS[CASES[selected].id].map((id) => [id, available[id]]));
}

const active = () => !paused && ['ask', 'decide', 'armedWait'].includes(G.phase);

const proceed = () => {
  if (paused) return;
  if (replay && active()) {
    const action = taskDescriptor && !kernel.api.legalActions().some(({ id }) => id === 'pass') ? 'wait' : 'pass';
    return kernel.api.step(action);
  }
  if (G.phase === 'ask' && G.shown < G.units.length) {
    G.shown = G.units.length;
    if (gameMode === 'duel' && duelSession) {
      MP.openDuelDecision(duelSession, gameTime());
      G.decideStart = duelSession.decideStart;
      G.decideLen = duelSession.decideLen;
      phase(duelSession.phase);
      document.querySelectorAll('#lane .btn').forEach((b) => b.classList.remove('press'));
      $('qNum').classList.remove('ack');
      renderQuestion();
      return;
    }
    if (gameMode === 'party' && partySession) {
      MP.openPartyDecision(partySession, gameTime());
      G.decideStart = partySession.decideStart;
      G.decideLen = partySession.decideLen;
      phase(partySession.phase);
      document.querySelectorAll('#lane .btn').forEach((b) => b.classList.remove('press'));
      $('qNum').classList.remove('ack');
      renderQuestion();
      return;
    }
    openDecision();
  } else if (G.phase === 'decide') {
    call('pass');
  }
};

function renderReasonButtons() {
  $('reasonButtons').replaceChildren(
    ...Object.entries(reasons()).map(([id, { key }]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn';
      b.dataset.r = b.dataset.gaAction = id;
      b.setAttribute('aria-keyshortcuts', key);
      b.setAttribute('aria-describedby', 'objPreview');
      const iconPath = REASON_ICONS[id] ?? '';
      b.innerHTML = `<kbd>${key}</kbd><span class="ghead"><svg class="btn-ic" viewBox="0 0 24 24" aria-hidden="true">${iconPath}</svg><span>${nameOf(id)}</span></span><small class="once" data-ga-limit="1/1">${L.once}</small>`;
      b.addEventListener('click', () => {
        unlock();
        call(id);
      });
      return b;
    }),
  );
}

function showAct() {
  phase('actcard');
  $('actK').textContent = format(L.act, { current: G.a + 1, total: G.list.length });
  $('actTitle').textContent = act().title;
  $('actRule').innerHTML = act().rule;
  $('actCard').classList.add('on');
  court.setWitness(witnessId());
}

function startAct(initialQuestion = 0) {
  if (G.phase !== 'actcard') return;
  $('actCard').classList.remove('on');
  $('actTag').textContent = format(L.actShort, { n: G.a + 1 });
  $('actTag').setAttribute('data-ga-confirmed', 'hear-first-question');
  G.i = initialQuestion;
  renderReasonButtons();
  ask();
  if (!replay) focusIfNeeded($('passBtn').disabled ? $('objBtn') : $('passBtn'));
}

function fitGrounds() {
  for (const b of document.querySelectorAll('#reasonButtons .btn')) {
    const label = b.querySelector('.ghead span');
    if (!label) continue;
    label.style.fontSize = '';
    const over = () =>
      b.scrollWidth > b.clientWidth ||
      label.scrollWidth > label.clientWidth + 1 ||
      label.getBoundingClientRect().right > b.getBoundingClientRect().right;
    for (let size = parseFloat(getComputedStyle(b).fontSize); b.offsetWidth && over() && size > 16; size -= 0.5) {
      label.style.fontSize = size - 0.5 + 'px';
    }
  }
}

function ask() {
  const Q = q();
  startQuestion(G, Q, DIFF[diff], gameTime());
  G.rulingBanner = null;
  phase(G.phase);
  G.units = revealUnits(Q.text, lang);
  G.hotSent = false;
  const qNum = $('qNum');
  const count = G.list[G.a].length;
  qNum.innerHTML = Array.from({ length: count }, (_, k) => `<i class="${k < G.i ? 'done' : k === G.i ? 'now' : ''}"></i>`).join('');
  qNum.setAttribute('aria-label', format(L.question, { current: G.i + 1, total: count }));
  $('ruling').className = 'panel';
  $('rulingActions').hidden = true;
  lastRuling = null;
  $('lane').style.display = '';
  fitGrounds();
  $('lane').classList.remove('locked');
  $('objBtn').classList.remove('armed');
  document.querySelectorAll('#lane .btn').forEach((b) => b.classList.remove('press'));
  $('qNum').classList.remove('ack');
  if (!replay && (!document.activeElement || document.activeElement === document.body || !document.activeElement.offsetParent)) {
    focusIfNeeded($('passBtn').disabled ? $('objBtn') : $('passBtn'));
  }
  P.prosecutor.setFace({ brows: 0.2, mouth: 'open' });
  P.prosecutor.setPose('point');
  P.player.setFace({ brows: -0.1 });
  P.player.setPose('idle');
  const witness = P[witnessId()];
  witness.setFace({ brows: -0.25, mouth: 'flat' });
  witness.sweatOn = witnessId() === 'pharmacist';
  const tutorial = selected === 0 ? [L.coachPass, L.coachCross, L.coachManager][G.a] : L.coachPass;
  coach(Q.tutorial ? tutorial : '', Boolean(Q.tutorial));
  if (!replay && Math.random() < 0.5) chat(L.chat.waiting);
  renderQuestion();
}

function renderQuestion() {
  if (replay && !G.shown) return;
  const trigger = gameMode === 'solo' ? (q().trigger ?? Infinity) : Infinity;
  const marked = G.units.map((unit, index) => {
    const cls = index >= G.shown ? 'hid' : gameMode === 'solo' && index >= trigger && G.phase === 'decide' && selected === 0 ? 'hl' : '';
    return `<span class="c ${cls}">${unit}</span>`;
  });
  say('prosecutor', marked.join(''), 'foe', { to: witnessId(), kind: 'exchange', exchange: `${selected}-${G.a}-${G.i}` });
}

function openDecision() {
  const Q = q();
  const first = startDecision(G, Q, DIFF[diff], gameTime());
  phase(G.phase);
  document.querySelectorAll('#lane .btn').forEach((b) => b.classList.remove('press'));
  $('qNum').classList.remove('ack');
  renderQuestion();
  if (first) {
    const [reason, hint] = L.reasons[Q.answer];
    if (selected === 0) coach(format(L.coachFirst, { hint, key: reasons()[Q.answer].key, reason }));
  }
}

function call(action) {
  if (!active()) return;
  if (replay) return kernel.api.step(action);
  if (action !== 'pass') {
    sfx.objection();
    splash(L.object);
    if (!reducedMotion.matches) court.closeup(1.1);
    P.player.setPose('point');
    P.player.setFace({ brows: 0.35, mouth: 'open' });
    say('player', action === 'noground' ? L.stall : format(L.objectionReason, { reason: nameOf(action) }), 'me', { to: 'judge' });
    document.querySelector(`.btn[data-r="${action}"]`)?.classList.add('press');
  }
  phase('ruling');
  $('lane').classList.add('locked');
  $('objBtn').classList.remove('armed');
  coach('');
  if (gameMode === 'duel' && duelSession) {
    schedule(() => resolveDuelStep(action), action === 'pass' ? 150 : 750);
    return;
  }
  if (gameMode === 'party' && partySession) {
    schedule(() => resolvePartyStep(action), action === 'pass' ? 150 : 750);
    return;
  }
  const Q = q();
  const { revealed, perfect } = callTiming(G, action);
  schedule(() => rule(resolve(G, Q, action, revealed, perfect), action), action === 'pass' ? 150 : 750);
}

function showRecord() {
  const panel = $('exhibit');
  const full = G.record === 'full';
  panel.classList.toggle('full', full);
  panel.innerHTML = `<b>${format(L.exhibitTitle, { id: full ? '18B' : '18A' })}</b>
    <div class="exhibit-frame" aria-hidden="true"><i class="exhibit-curtain"></i><i class="exhibit-crate"></i><i class="exhibit-trolley"></i></div>
    <p>${recordText(G.record, lang)}</p>`;
  panel.hidden = false;
  court.setExhibit(full ? 'full' : 'crop');
  playedRecord = true;
  sfx.exhibit(full);
  chat(full ? L.chat.record : L.chat.crop, 2);
}

function recordCall(Q, ruling, action) {
  const st = G.stats;
  st.total++;
  if (ruling.kind === 'sustained') {
    st.sustained++;
    if (ruling.perfect) st.perfect++;
    G.combo++;
    G.best = Math.max(G.best, G.combo);
    return;
  }
  if (ruling.kind === 'passed') {
    st.passed++;
    return;
  }
  G.combo = 0;
  const right = Q.answer === 'pass' ? L.pass : nameOf(Q.answer);
  if (ruling.kind === 'missed') {
    st.missed++;
    G.mistakes.push({ a: G.a, i: G.i, qIndex: G.orderIndices?.[G.a]?.[G.i] ?? G.i, text: Q.text, wrong: L.didNotObject, right, why: Q.why, action, kind: ruling.kind });
    return;
  }
  const wrong = ruling.kind === 'wrongReason';
  const early = ruling.kind === 'early';
  if (wrong) st.wrong++;
  else st.proper++;
  const said = action === 'noground' ? L.noReason : nameOf(action);
  G.mistakes.push({
    a: G.a,
    i: G.i,
    qIndex: G.orderIndices?.[G.a]?.[G.i] ?? G.i,
    text: Q.text,
    wrong: wrong ? format(L.said, { said }) : early ? L.premature : L.mistaken,
    right: early ? format(L.waitForGround, { right }) : right,
    why: (action === 'noground' ? L.groundsRule : '') + Q.why,
    action,
    kind: ruling.kind,
  });
}

function courtReacts(r, action, Q, at, livePlay) {
  if (r.kind === 'sustained') {
    if (livePlay) {
      sfx.gavel();
      schedule(() => sfx.sustained(), 120);
    }
    court.gavel();
    court.sparkle();
    say('judge', Q.record ? L.fullAdmitted : L.sustained, 'judge', { to: 'player', at, line: 'ruling' });
    court.talk(P.judge, 0.9);
    P.judge.setFace({ brows: -0.1 });
    P.prosecutor.setFace({ brows: -0.45, mouth: 'open' });
    P.prosecutor.setPose('slump');
    P.player.setPose('cheer');
    P.player.setFace({ brows: 0.2, mouth: 'smile' });
    court.jurors.forEach((j, k) => schedule(() => { j.bounce = 1; }, k * 60));
    court.gallery.forEach((g) => { g.bounce = 1; });
  } else if (r.kind === 'missed') {
    P.prosecutor.setPose('cheer');
    P.prosecutor.setFace({ brows: 0.1, mouth: 'smile' });
    P.player.setPose('slump');
    P.player.setFace({ brows: -0.3 });
  } else if (r.kind === 'passed') {
    if (r.jury > 1) P.player.setFace({ brows: 0.2, mouth: 'smile' });
  } else {
    if (livePlay) {
      sfx.gavel();
      schedule(() => sfx.overruled(), 100);
      splash(L.denialSplash, true);
    }
    court.gavel();
    court.shake(0.8);
    const warned = at.a === 0 && G.patience === 1;
    const early = r.kind === 'early';
    const message = warned
      ? L.lastWarning
      : early
        ? L.early
        : action === 'noground'
          ? L.noGround
          : r.kind === 'wrongReason'
            ? L.wrongGround
            : L.properQuestion;
    say('judge', message, 'judge', { to: 'player', at, line: 'ruling' });
    court.talk(P.judge, 0.9);
    P.judge.setFace({ brows: 0.45 });
    P.prosecutor.setFace({ brows: 0.1, mouth: 'smile' });
    P.player.setPose('slump');
    P.player.setFace({ brows: -0.35, mouth: 'open' });
  }
}

function witnessAnswer(r, Q, at, livePlay) {
  const after =
    r.kind === 'missed'
      ? Q.reply
      : r.kind === 'passed'
        ? Q.readRecord
          ? recordText(G.record, lang)
          : Q.reply
        : Q.answer === 'pass' && r.kind !== 'sustained'
          ? Q.reply
          : '';
  if (!after) return '';
  const id = trial.acts[at.a].witness;
  say(id, after, 'wit', {
    to: 'prosecutor',
    kind: 'exchange',
    exchange: `${selected}-${at.a}-${at.i}`,
    at,
    line: 'reply',
  });
  court.talk(P[id], 1.6);
  if (livePlay) sfx.witness(id, after.length);
  P[id].setFace({ brows: r.kind === 'missed' ? -0.1 : -0.3, mouth: 'open' });
  if (r.kind === 'missed') court.jurors.forEach((j) => { j.bounce = 0.5; });
  return after;
}

function renderRulingCard(r, action, Q, customDeltaHtml = null) {
  const delta = customDeltaHtml ?? `<span class="${r.jury >= 0 ? 'plus' : 'minus'}">${L.jury} ${r.jury >= 0 ? '+' : ''}${r.jury}</span>`;
  const correct = Q.answer === 'pass' ? L.pass : nameOf(Q.answer);
  let tag, cls, head;
  if (r.kind === 'sustained') {
    tag = L.right;
    cls = 'ok';
    head = nameOf(action) + (r.perfect ? ' · ' + L.perfect : '');
  } else if (r.kind === 'missed') {
    tag = L.missed;
    cls = 'bad';
    head = format(L.missedHead, { right: correct });
  } else if (r.kind === 'passed') {
    tag = L.pass;
    cls = 'meh';
    head = Q.good || (Q.readRecord && G.record === 'full') ? L.goodHead : L.passedHead;
  } else {
    const wrong = r.kind === 'wrongReason';
    const said = action === 'noground' ? L.noReason : nameOf(action);
    tag = L.denied;
    cls = 'bad';
    head = wrong ? format(L.wrongHead, { said, right: correct }) : r.kind === 'early' ? L.earlyHead : L.properHead;
  }
  const cite = Q.ruleId && RULES[Q.ruleId] ? ` <small>${RULES[Q.ruleId].citation}</small>` : '';
  $('rulingBody').innerHTML = `<div class="head"><span class="tagk ${cls}">${tag}</span><span>${head}</span>${delta}</div><div class="why">${Q.why}${cite}</div>`;
  if (gameMode === 'solo' || replay) $('rulingActions').hidden = true;
  $('ruling').className = 'panel on';
}

function rule(r, action) {
  const Q = q();
  const at = { a: G.a, i: G.i };
  G.rulingBanner = r.kind;
  lastRuling = { r, action, at };
  recordCall(Q, r, action);
  jury();
  hearts();
  courtReacts(r, action, Q, at, true);
  let ms = 2600;
  if (r.kind === 'sustained') {
    combo(true);
    viewers(20 + G.combo * 6);
    chat(r.perfect ? L.chat.perfect : L.chat.sustained, 2);
  } else if (r.kind === 'missed') {
    combo(false);
    viewers(-2);
    sfx.missed();
    chat(L.chat.missed, 2);
    ms = 3000;
  } else if (r.kind === 'passed') {
    sfx.pass();
    chat(L.chat.passed);
    ms = 2300;
  } else {
    combo(false);
    viewers(-4);
    chat(L.chat.overruled, 2);
  }
  if (r.kind === 'passed' && r.jury > 1) chat([L.helps]);
  $('lane').style.display = 'none';
  renderRulingCard(r, action, Q);
  let answered = false;
  if (Q.record && G.patience > 0) {
    schedule(() => {
      if (G.record === 'crop') say('judge', L.cropAdmitted, 'judge', { to: 'player', at, line: 'record' });
      showRecord();
    }, 1200);
    ms = 4600;
  } else {
    answered = ['missed', 'passed'].includes(r.kind) || (Q.answer === 'pass' && r.kind !== 'sustained');
    if (answered) schedule(() => witnessAnswer(r, Q, at, true), 1100);
  }
  schedule(next, ms + (answered ? 900 : 0));
}

function next() {
  const a = G.a;
  if (!nextQuestion(G, trial.acts.map(({ questions }) => questions.length))) return end();
  if (G.a === a) return ask();
  hush();
  $('ruling').className = 'panel';
  lastRuling = null;
  showAct();
}

function renderEndScreen() {
  if (gameMode === 'duel' && duelSession) return renderDuelEnd();
  if (gameMode === 'party' && partySession) return renderPartyEnd();
  $('mpPodium').hidden = true;
  $('stats').hidden = false;
  const verdict = verdictOf(trial, G.jury, G.patience);
  stage.dataset.verdict = verdict;
  const [title, line] = L.verdicts[verdict];
  const acquit = verdict === 'acquit';
  $('verdict').textContent = title;
  $('verdictLine').textContent = format(line, { name: trial.defendant });
  const causeLine = $('verdictCause');
  causeLine.hidden = acquit;
  causeLine.dataset.gaCause = verdict === 'contempt' ? 'patience' : 'jury';
  causeLine.textContent = acquit
    ? ''
    : verdict === 'contempt'
      ? L.causeContempt
      : format(L.causeJury, { jury: G.jury, target: trial.thresholds.acquit, total: caseLength() });
  $('resultRecord').hidden = !playedRecord;
  $('resultRecord').textContent = playedRecord ? recordText(G.record, lang) : '';
  $('stats').innerHTML = stats().map(([label, count]) => `<div><b>${count}</b>${label}</div>`).join('');
  const mistakes = G.mistakes
    .map((m) => `<div class="m">“${m.text}”<br>${format(L.mistakeLine, m)} ${m.why}</div>`)
    .join('');
  const mistakeHeading = `<h3>${G.mistakes.length ? L.mistakeTitle : L.clean}</h3>`;
  $('mistakes').innerHTML =
    replay && mistakes ? `<details><summary>${L.mistakeTitle}</summary>${mistakes}</details>` : mistakeHeading + mistakes;
  $('nextCase').hidden = selected !== 0 || !receiptComplete;
}

function end(saveProgress = true) {
  clearScheduled();
  phase('end');
  hush();
  coach('');
  $('ruling').className = 'panel';
  $('exhibit').hidden = true;
  const verdict = verdictOf(trial, G.jury, G.patience);
  const acquit = verdict === 'acquit';
  sfx.verdict(acquit);
  court.gavel();
  court.verdict(acquit ? 'acquit' : 'loss');
  if (acquit) {
    P.player.setPose('cheer');
    defendant().setPose('cheer');
    court.sparkle();
  } else {
    P.player.setPose('slump');
    defendant().setPose('slump');
  }
  if (saveProgress && selected === 0 && verdict !== 'contempt') {
    receiptComplete = true;
    try {
      localStorage.setItem(storageKey, '1');
    } catch {
      /* In-memory progress stays active */
    }
  }
  renderEndScreen();
  const screen = $('end');
  if (!screen.classList.contains('on')) {
    screen.classList.add('on');
    screen.querySelector('.card').scrollTop = 0;
    if (!replay) focusIfNeeded($('again'));
  }
}

function stats() {
  const s = G.stats;
  return [
    [L.stats.sustained, s.sustained],
    [L.stats.perfect, s.perfect],
    [L.stats.missed, s.missed],
    [L.stats.denied, s.wrong + s.proper],
    [L.stats.streak, G.best],
  ];
}

function shareText() {
  if (gameMode === 'duel' && duelSession) {
    const res = MP.getDuelResult(duelSession);
    return [
      `[${L.title} · ${L.mp.modes.duel} · ${trial.title}]`,
      `${res.p1.name}: ${res.p1.score} — ${res.p2.name}: ${res.p2.score}`,
      $('verdictLine').textContent,
    ].join('\n');
  }
  if (gameMode === 'party' && partySession) {
    const res = MP.getPartyResult(partySession);
    return [
      `[${L.title} · ${L.mp.modes.party} · ${trial.title}]`,
      ...res.leaderboard.map((p) => `${format(L.mp.rankLabel, { rank: p.rank })} ${p.name}: ${format(L.mp.points, { n: p.score })}`),
    ].join('\n');
  }
  const [title] = L.verdicts[verdictOf(trial, G.jury, G.patience)];
  return [
    `[${L.title} · ${trial.title} · ${L[diff]}] ${title}`,
    stats().map(([label, count]) => `${label} ${count}`).join(' · '),
    playedRecord && recordText(G.record, lang),
    ...G.mistakes.map((m) => `✗ “${m.text}” → ${m.right}`),
  ]
    .filter(Boolean)
    .join('\n');
}

function arm() {
  if (paused || (G.phase !== 'ask' && G.phase !== 'decide')) return;
  if (replay) return kernel.api.step('arm');
  if (gameMode === 'duel' && duelSession) {
    MP.armDuelObjection(duelSession, gameTime());
    G.armedAt = duelSession.armedAt;
    phase(duelSession.phase);
    $('objBtn').classList.add('armed');
    sfx.tension();
    coach(L.choose);
    return;
  }
  if (gameMode === 'party' && partySession) {
    MP.armPartyObjection(partySession, gameTime());
    G.armedAt = partySession.armedAt;
    phase(partySession.phase);
    $('objBtn').classList.add('armed');
    sfx.tension();
    coach(L.choose);
    return;
  }
  armObjection(G, gameTime());
  phase(G.phase);
  $('objBtn').classList.add('armed');
  sfx.tension();
  coach(L.choose);
}

// --- Duel (2-Player 1v1) & Party (2-4 Player) Controllers ---
function renderDuelHud() {
  if (!duelSession) return;
  const st = MP.getDuelState(duelSession, lang);
  $('actTag').textContent = `${format(L.mp.duelRound, { current: st.round, total: st.totalRounds })} · ${format(L.actShort, { n: st.actIndex + 1 })}`;
  $('caseTitle').textContent = st.caseTitle;
  $('duelScoreboard').innerHTML = `
    <div class="mp-duel-side p1"><span class="nm">${esc(st.p1.name)}</span><span class="sc">${st.p1.score}</span></div>
    <div class="mp-duel-side p2"><span class="nm">${esc(st.p2.name)}</span><span class="sc">${st.p2.score}</span></div>
  `;
  G.patience = st.p2.patience;
  hearts();
}

function renderDuelCandidates() {
  if (!duelSession) return;
  const candidates = MP.getDuelCandidates(duelSession, lang);
  $('duelCandidates').replaceChildren(
    ...candidates.map((cand) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mp-cand' + (duelSelectedSlot === cand.slotIndex ? ' sel' : '');
      btn.setAttribute('aria-pressed', String(duelSelectedSlot === cand.slotIndex));
      btn.dataset.slot = String(cand.slotIndex);
      const badgeCls = cand.isTrap ? 'trap' : 'proper';
      const badgeText = cand.isTrap ? L.mp.badgeTrap : L.mp.badgeProper;
      btn.innerHTML = `
        <div class="mp-cand-top">
          <span class="mp-badge ${badgeCls}">${esc(badgeText)}</span>
          <span class="mp-cand-hint">${esc(cand.hint)}</span>
        </div>
        <div class="mp-cand-text">${esc(cand.text)}</div>
      `;
      btn.addEventListener('click', () => {
        duelSelectedSlot = cand.slotIndex;
        document.querySelectorAll('#duelCandidates .mp-cand').forEach((el, i) => {
          const isSel = i === duelSelectedSlot;
          el.classList.toggle('sel', isSel);
          el.setAttribute('aria-pressed', String(isSel));
        });
        $('duelConfirmBtn').disabled = false;
      });
      return btn;
    }),
  );
}

function showDuelPick() {
  if (!duelSession) return;
  duelSelectedSlot = null;
  const st = MP.getDuelState(duelSession, lang);
  G.a = st.actIndex;
  phase('p1Pick');
  hush();
  coach('');
  $('ruling').className = 'panel';
  $('rulingActions').hidden = true;
  $('lane').style.display = 'none';
  $('handoffScreen').classList.remove('on');
  court.setWitness(st.witness);
  court.focusSide('prosecutor');
  P.prosecutor.setPose('point');
  P.prosecutor.setFace({ brows: 0.2, mouth: 'smile' });
  P.player.setPose('idle');
  P.player.setFace({ brows: -0.1 });
  renderDuelHud();
  $('duelPickTag').textContent = L.mp.p1PickTag;
  $('duelPickRound').textContent = format(L.mp.duelRound, { current: st.round, total: st.totalRounds });
  $('duelPickScore').textContent = `${st.p1.name} ${st.p1.score} – ${st.p2.score} ${st.p2.name}`;
  $('duelPickAct').innerHTML = `<strong>${st.actTitle}</strong><br>${st.actRule}`;
  $('duelPickTitle').textContent = L.mp.p1PickTitle;
  $('duelPickSub').textContent = L.mp.p1PickSub;
  $('duelConfirmBtn').textContent = L.mp.pickConfirm;
  $('duelConfirmBtn').disabled = true;
  renderDuelCandidates();
  $('duelPickScreen').classList.add('on');
}

function confirmDuelPick() {
  if (!duelSession || duelSelectedSlot === null) return;
  const res = MP.pickDuelQuestion(duelSession, duelSelectedSlot);
  if (!res.ok) return;
  $('duelPickScreen').classList.remove('on');
  showDuelHandoff();
}

function showDuelHandoff() {
  if (!duelSession) return;
  const st = MP.getDuelState(duelSession, lang);
  phase('handoff');
  court.focusSide('defense');
  $('handoffTag').textContent = L.mp.handoffTag;
  $('handoffRound').textContent = format(L.mp.duelRound, { current: st.round, total: st.totalRounds });
  $('handoffTitle').textContent = format(L.mp.handoffTitle, { name: st.p2.name });
  $('handoffDesc').textContent = L.mp.handoffDesc;
  $('handoffAct').innerHTML = `<strong>${st.actTitle}</strong><br>${st.actRule}`;
  $('handoffReadyBtn').textContent = L.mp.handoffReady;
  $('handoffScreen').classList.add('on');
  focusIfNeeded($('handoffReadyBtn'));
}

function readyDuelDefense() {
  if (!duelSession || G.phase !== 'handoff') return;
  const started = MP.confirmDuelHandoff(duelSession, gameTime(), lang);
  if (!started.ok) return;
  $('handoffScreen').classList.remove('on');
  G.a = started.actIndex;
  G.t = gameTime();
  G.units = started.units;
  G.shown = 0;
  G.decideStart = duelSession.decideStart;
  G.decideLen = duelSession.decideLen;
  G.rulingBanner = null;
  lastRuling = null;
  court.setWitness(started.witness);
  court.focusSide('defense');
  renderDuelHud();
  renderReasonButtons();
  const st = MP.getDuelState(duelSession, lang);
  const qNum = $('qNum');
  qNum.innerHTML = Array.from({ length: st.totalRounds }, (_, k) => `<i class="${k < st.round - 1 ? 'done' : k === st.round - 1 ? 'now' : ''}"></i>`).join('');
  qNum.setAttribute('aria-label', format(L.mp.duelRound, { current: st.round, total: st.totalRounds }));
  $('ruling').className = 'panel';
  $('rulingActions').hidden = true;
  $('lane').style.display = '';
  fitGrounds();
  $('lane').classList.remove('locked');
  $('objBtn').classList.remove('armed');
  document.querySelectorAll('#lane .btn').forEach((b) => b.classList.remove('press'));
  qNum.classList.remove('ack');
  phase(started.phase);
  P.prosecutor.setFace({ brows: 0.2, mouth: 'open' });
  P.prosecutor.setPose('point');
  P.player.setFace({ brows: -0.1 });
  P.player.setPose('idle');
  P[started.witness].setFace({ brows: -0.25, mouth: 'flat' });
  P[started.witness].sweatOn = started.witness === 'pharmacist';
  renderQuestion();
  focusIfNeeded($('passBtn'));
}

function resolveDuelStep(action) {
  if (!duelSession) return;
  const res = MP.resolveDuelCall(duelSession, action, gameTime(), lang);
  if (!res.ok) return;
  const at = { a: G.a, i: duelSession.roundIndex };
  G.rulingBanner = res.ruling.kind;
  G.patience = res.patience;
  lastRuling = { r: res.ruling, action, at, mpRes: res };
  renderDuelHud();
  courtReacts(res.ruling, action, res.question, at, true);
  if (res.ruling.kind === 'sustained') {
    viewers(20);
    chat(res.ruling.perfect ? L.chat.perfect : L.chat.sustained, 2);
  } else if (res.ruling.kind === 'missed') {
    sfx.missed();
    chat(L.chat.missed, 2);
  } else if (res.ruling.kind === 'passed') {
    sfx.pass();
    chat(L.chat.passed);
  } else {
    chat(L.chat.overruled, 2);
  }
  $('lane').style.display = 'none';
  const deltaHtml =
    res.p2Delta > 0
      ? `<span class="mp-score-badge">${esc(format(L.mp.p2Scored, { name: duelSession.p2.name, pts: res.p2Delta }))}</span>`
      : res.p1Delta > 0
        ? `<span class="mp-score-badge">${esc(format(L.mp.p1Scored, { name: duelSession.p1.name, pts: res.p1Delta }))}</span>`
        : '';
  renderRulingCard(res.ruling, action, res.question, deltaHtml);
  $('rulingNextBtn').textContent = L.mp.duelNextRound;
  $('rulingActions').hidden = false;
  focusIfNeeded($('rulingNextBtn'));
  const answered = ['missed', 'passed'].includes(res.ruling.kind) || (res.question.answer === 'pass' && res.ruling.kind !== 'sustained');
  if (answered) schedule(() => witnessAnswer(res.ruling, res.question, at, true), 950);
}

function advanceDuelUI() {
  if (!duelSession) return;
  clearScheduled();
  const adv = MP.advanceDuel(duelSession);
  $('ruling').className = 'panel';
  $('rulingActions').hidden = true;
  if (adv.done) return renderDuelEnd();
  showDuelPick();
}

function renderDuelEnd() {
  clearScheduled();
  phase('end');
  hush();
  coach('');
  $('ruling').className = 'panel';
  $('rulingActions').hidden = true;
  $('lane').style.display = 'none';
  $('exhibit').hidden = true;
  const res = MP.getDuelResult(duelSession);
  const p2Won = res.winner === 'p2';
  const isDraw = res.winner === 'draw';
  stage.dataset.verdict = p2Won ? 'acquit' : isDraw ? 'hung' : 'guilty';
  sfx.verdict(p2Won || isDraw);
  court.gavel();
  court.verdict(p2Won ? 'acquit' : isDraw ? null : 'loss');
  if (p2Won) {
    P.player.setPose('cheer');
    P.prosecutor.setPose('slump');
    defendant().setPose('cheer');
    court.sparkle();
  } else if (res.winner === 'p1') {
    P.prosecutor.setPose('cheer');
    P.player.setPose('slump');
    defendant().setPose('slump');
  } else {
    P.player.setPose('cheer');
    P.prosecutor.setPose('cheer');
    court.sparkle();
  }
  $('verdict').textContent =
    res.winner === 'p1'
      ? format(L.mp.duelWinP1, { name: res.p1.name })
      : res.winner === 'p2'
        ? format(L.mp.duelWinP2, { name: res.p2.name })
        : L.mp.duelDraw;
  if (res.winReason === 'contempt') {
    $('verdictLine').textContent = format(L.mp.duelWinContempt, { name: res.p1.name });
  } else if (isDraw) {
    $('verdictLine').textContent = format(L.mp.duelDrawLine, { score: res.p1.score });
  } else {
    const winObj = res.winner === 'p1' ? res.p1 : res.p2;
    const loseObj = res.winner === 'p1' ? res.p2 : res.p1;
    $('verdictLine').textContent = format(L.mp.duelWinScore, {
      winner: winObj.name,
      winScore: winObj.score,
      loseScore: loseObj.score,
    });
  }
  $('verdictCause').hidden = true;
  $('resultRecord').hidden = true;
  $('stats').hidden = true;
  $('mpPodium').hidden = false;
  $('mpPodium').innerHTML = `
    <div class="mp-podium-card ${res.winner === 'p1' ? 'win' : ''}">
      <span class="rk">${esc(L.mp.p1Label)}</span>
      <span class="nm">${esc(res.p1.name)}</span>
      <span class="sc">${esc(format(L.mp.points, { n: res.p1.score }))}</span>
      <span class="meta">${esc(L.mp.trapsSprung)}: ${res.p1.trapsSprung} · ${esc(L.mp.baitsWon)}: ${res.p1.baitsWon}</span>
    </div>
    <div class="mp-podium-card ${res.winner === 'p2' ? 'win' : ''}">
      <span class="rk">${esc(L.mp.p2Label)}</span>
      <span class="nm">${esc(res.p2.name)}</span>
      <span class="sc">${esc(format(L.mp.points, { n: res.p2.score }))}</span>
      <span class="meta">${esc(L.stats.sustained)}: ${res.p2.sustained} · ${esc(L.stats.denied)}: ${res.p2.overruled} · ${esc(L.patience)}: ${res.p2.patience}/5</span>
    </div>
  `;
  $('mistakes').innerHTML = '';
  $('again').textContent = L.mp.againMp;
  $('docketBack').textContent = L.mp.modeBack;
  $('nextCase').hidden = true;
  const screen = $('end');
  if (!screen.classList.contains('on')) {
    screen.classList.add('on');
    screen.querySelector('.card').scrollTop = 0;
    focusIfNeeded($('again'));
  }
}

function renderPartyHud(turnInfo = MP.getPartyTurn(partySession, lang)) {
  if (!partySession || !turnInfo) return;
  $('actTag').textContent = format(L.mp.partyRound, { current: Math.max(1, turnInfo.turn), total: turnInfo.totalTurns });
  $('caseTitle').textContent = turnInfo.caseTitle;
  const dotColor = PLAYER_COLORS[turnInfo.activePlayerIndex % PLAYER_COLORS.length];
  $('mpTurnWho').innerHTML = `<span class="mp-dot" style="background:${dotColor}"></span>${esc(format(L.mp.partyTurn, { name: turnInfo.activePlayer.name }))}`;
  $('mpTurnNext').textContent = turnInfo.nextPlayer ? format(L.mp.partyNext, { name: turnInfo.nextPlayer.name }) : '';
  const lb = MP.getPartyLeaderboard(partySession);
  $('partyLeaderboard').innerHTML = `
    <div class="mp-lb-head"><span>${esc(L.mp.leaderboard)}</span><span>${turnInfo.turn}/${turnInfo.totalTurns}</span></div>
    ${lb
      .map((p) => {
        const activeCls = p.index === turnInfo.activePlayerIndex ? ' active' : '';
        const streakHtml = p.streak >= 2 ? `<span class="st">${esc(format(L.mp.partyStreak, { n: p.streak }))}</span>` : '';
        const col = PLAYER_COLORS[p.index % PLAYER_COLORS.length];
        return `<div class="mp-lb-row${activeCls}"><span class="rk">${p.rank}.</span><span class="mp-dot" style="background:${col}"></span><span class="nm">${esc(p.name)}</span>${streakHtml}<span class="pts">${esc(format(L.mp.points, { n: p.score }))}</span></div>`;
      })
      .join('')}
  `;
}

function startPartyTurnUI() {
  if (!partySession) return;
  const turn = MP.getPartyTurn(partySession, lang);
  const started = MP.startPartyTurn(partySession, gameTime(), lang);
  if (!started.ok) return renderPartyEnd();
  G.a = started.actIndex;
  G.t = gameTime();
  G.units = started.units;
  G.shown = 0;
  G.decideStart = partySession.decideStart;
  G.decideLen = partySession.decideLen;
  G.rulingBanner = null;
  lastRuling = null;
  court.setWitness(started.witness);
  court.focusSide('defense');
  court.setRingColor(PLAYER_COLORS[started.activePlayerIndex % PLAYER_COLORS.length]);
  renderPartyHud(turn);
  renderReasonButtons();
  const qNum = $('qNum');
  qNum.innerHTML = Array.from({ length: started.totalTurns }, (_, k) => `<i class="${k < started.turn - 1 ? 'done' : k === started.turn - 1 ? 'now' : ''}"></i>`).join('');
  qNum.setAttribute('aria-label', format(L.mp.partyRound, { current: started.turn, total: started.totalTurns }));
  $('ruling').className = 'panel';
  $('rulingActions').hidden = true;
  $('lane').style.display = '';
  fitGrounds();
  $('lane').classList.remove('locked');
  $('objBtn').classList.remove('armed');
  document.querySelectorAll('#lane .btn').forEach((b) => b.classList.remove('press'));
  qNum.classList.remove('ack');
  phase(started.phase);
  P.prosecutor.setFace({ brows: 0.2, mouth: 'open' });
  P.prosecutor.setPose('point');
  P.player.setFace({ brows: -0.1 });
  P.player.setPose('idle');
  P[started.witness].setFace({ brows: -0.25, mouth: 'flat' });
  P[started.witness].sweatOn = started.witness === 'pharmacist';
  coach('');
  renderQuestion();
  focusIfNeeded($('passBtn'));
}

function resolvePartyStep(action) {
  if (!partySession) return;
  const res = MP.resolvePartyCall(partySession, action, gameTime(), lang);
  if (!res.ok) return;
  const turn = MP.getPartyTurn(partySession, lang);
  const at = { a: G.a, i: partySession.turnIndex };
  G.rulingBanner = res.ruling.kind;
  lastRuling = { r: res.ruling, action, at, mpRes: res };
  renderPartyHud(turn);
  courtReacts(res.ruling, action, res.question, at, true);
  if (res.ruling.kind === 'sustained') {
    viewers(20);
    chat(res.ruling.perfect ? L.chat.perfect : L.chat.sustained, 2);
  } else if (res.ruling.kind === 'missed') {
    sfx.missed();
    chat(L.chat.missed, 2);
  } else if (res.ruling.kind === 'passed') {
    sfx.pass();
    chat(L.chat.passed);
  } else {
    chat(L.chat.overruled, 2);
  }
  $('lane').style.display = 'none';
  const deltaText = res.pointsDelta >= 0 ? format(L.mp.partyDeltaPlus, { n: res.pointsDelta }) : format(L.mp.partyDeltaMinus, { n: res.pointsDelta });
  const deltaHtml = `<span class="mp-score-badge">${esc(res.player.name)}: ${esc(deltaText)}</span>`;
  renderRulingCard(res.ruling, action, res.question, deltaHtml);
  $('rulingNextBtn').textContent = turn.nextPlayer ? format(L.mp.partyNext, { name: turn.nextPlayer.name }) : L.mp.podiumTitle;
  $('rulingActions').hidden = false;
  focusIfNeeded($('rulingNextBtn'));
  const answered = ['missed', 'passed'].includes(res.ruling.kind) || (res.question.answer === 'pass' && res.ruling.kind !== 'sustained');
  if (answered) schedule(() => witnessAnswer(res.ruling, res.question, at, true), 950);
  schedule(advancePartyUI, 3400);
}

function advancePartyUI() {
  if (!partySession) return;
  clearScheduled();
  const adv = MP.advanceParty(partySession);
  $('ruling').className = 'panel';
  $('rulingActions').hidden = true;
  if (adv.done) return renderPartyEnd();
  startPartyTurnUI();
}

function renderPartyEnd() {
  clearScheduled();
  phase('end');
  hush();
  coach('');
  $('ruling').className = 'panel';
  $('rulingActions').hidden = true;
  $('lane').style.display = 'none';
  $('exhibit').hidden = true;
  const res = MP.getPartyResult(partySession);
  stage.dataset.verdict = 'acquit';
  sfx.verdict(true);
  court.gavel();
  court.verdict('acquit');
  court.setRingColor('#f4be37');
  P.player.setPose('cheer');
  defendant().setPose('cheer');
  court.sparkle();
  $('verdict').textContent = res.isTie
    ? format(L.mp.partyTie, { names: res.winners.map((w) => w.name).join(', ') })
    : format(L.mp.partyWinner, { name: res.winners[0].name });
  $('verdictLine').textContent = L.mp.podiumTitle;
  $('verdictCause').hidden = true;
  $('resultRecord').hidden = true;
  $('stats').hidden = true;
  $('mpPodium').hidden = false;
  $('mpPodium').innerHTML = res.leaderboard
    .map((p) => {
      const col = PLAYER_COLORS[p.index % PLAYER_COLORS.length];
      return `
        <div class="mp-podium-card ${p.rank === 1 ? 'win' : ''}">
          <span class="rk"><span class="mp-dot" style="background:${col}"></span> ${esc(format(L.mp.rankLabel, { rank: p.rank }))}</span>
          <span class="nm">${esc(p.name)}</span>
          <span class="sc">${esc(format(L.mp.points, { n: p.score }))}</span>
          <span class="meta">${esc(L.stats.sustained)}: ${p.sustained} · ${esc(L.stats.streak)}: ${p.bestStreak}</span>
        </div>
      `;
    })
    .join('');
  $('mistakes').innerHTML = '';
  $('again').textContent = L.mp.againMp;
  $('docketBack').textContent = L.mp.modeBack;
  $('nextCase').hidden = true;
  const screen = $('end');
  if (!screen.classList.contains('on')) {
    screen.classList.add('on');
    screen.querySelector('.card').scrollTop = 0;
    focusIfNeeded($('again'));
  }
}

let replayPending = false;
let paintedAct;
let paintedQuestion;
let paintedHearing;
let stepAction = null;
let lastReplayEvent = null;
let settled = null;
const hearingKey = (S) => [S.seed, S.caseId, S.tier, JSON.stringify(S.order)].join('/');

function queueReplay(event, descriptor) {
  lastReplayEvent = event;
  if (event === 'reset' || event === 'restore') {
    taskDescriptor = event === 'reset' ? descriptor ?? null : null;
    paintedHearing = undefined;
    stepAction = settled = null;
  } else if (event === 'step') {
    stepAction = descriptor?.id ?? null;
  }
  replay = true;
  stage.setAttribute('data-replay', '');
  if (replayPending) return;
  replayPending = true;
  queueMicrotask(() => {
    replayPending = false;
    if (!replay) return;
    const S = kernel.S;
    const action = stepAction;
    const before = settled;
    const ev = lastReplayEvent;
    cause = action;
    paintReplay(S);
    if (action && before) replayReaction(action, before, S);
    if (ev === 'restore') {
      const sceneT = paused ? pausedSceneT : Math.max(0, (performance.now() - pausedTotalMs) / 1000);
      court.update(sceneT, 0, reducedMotion.matches);
      positionLabels();
      lastPaint = sceneT;
      lastRenderEnd = performance.now();
    } else {
      lastPaint = -Infinity;
    }
    stepAction = null;
    settled = { hearing: hearingKey(S), calls: S.calls.length, docket: S.docket?.length ?? 0 };
  });
}

function replayReaction(action, before, S) {
  if (S.verdict) return;
  if (before.hearing !== hearingKey(S)) {
    if ((S.docket?.length ?? 0) > before.docket) {
      P.player.setPose('cheer');
      court.sparkle();
    }
    return;
  }
  const entry = S.calls.length > before.calls ? S.calls.at(-1) : null;
  if (!entry) {
    if (action === 'arm') P.player.setPose('point');
    else {
      P.prosecutor.setPose('point');
      if (S.phase === 'ask' || action === 'pass') court.talk(P.prosecutor, 0.8);
    }
    return;
  }
  const Q = G.list[entry.a][entry.i];
  const at = { a: entry.a, i: entry.i };
  courtReacts(entry, entry.action, Q, at, false);
  const answered = ['missed', 'passed'].includes(entry.kind) || (Q.answer === 'pass' && entry.kind !== 'sustained');
  if (answered && !Q.record) witnessAnswer(entry, Q, at, false);
}

function paintReplay(S, hearQuestion = false) {
  const index = CASES.findIndex(({ id }) => id === S.caseId);
  const hearing = hearingKey(S);
  if ((!S.turn && !hearQuestion) || hearing !== paintedHearing) {
    paintedHearing = hearing;
    paintedAct = paintedQuestion = undefined;
    selectDiff(S.tier);
    docket(index);
    G.orderIndices = S.order.map((indices) => indices.slice());
    G.list = applyLocalizedOrder(G.orderIndices);
    G.practice = S.tier === 'easy';
    G.jury = S.jury;
    jury();
  }
  if (!S.turn && !hearQuestion) return;
  $('intro').classList.remove('on');
  G.a = S.a;
  G.i = S.i;
  G.jury = S.jury;
  G.patience = S.patience;
  const prevRecord = G.record;
  G.record = S.record;
  G.stats = newStats();
  G.combo = G.best = 0;
  G.mistakes = [];
  for (const entry of S.calls) recordCall(G.list[entry.a][entry.i], entry, entry.action);
  hearts();
  jury();
  combo(false);
  playedRecord = Boolean(S.record);
  if (S.verdict) {
    $('actCard').classList.remove('on');
    $('lane').style.display = 'none';
    return end(false);
  }
  $('end').classList.remove('on');
  if (S.record && (prevRecord !== S.record || $('exhibit').hidden)) showRecord();
  if (!S.record) $('exhibit').hidden = true;
  if (paintedAct !== S.a) {
    showAct();
    startAct(S.i);
    paintedAct = S.a;
    paintedQuestion = S.i;
  } else if (paintedQuestion !== S.i) {
    ask();
    paintedQuestion = S.i;
  }
  G.decideStart = S.decideStart;
  G.decideLen = S.decideLen;
  phase(S.phase);
  $('objBtn').classList.toggle('armed', S.phase === 'armedWait');
  if (lang === 'vi') G.shown = S.shown;
  else {
    const viQ = CASES[index].acts[S.a].questions[S.order[S.a][S.i]];
    const viLen = revealUnits(viQ.text, 'vi').length;
    G.shown = Math.round((S.shown / Math.max(1, viLen)) * G.units.length);
  }
  renderQuestion();
  paintTimer(S.elapsed);
}

function begin() {
  if (G.phase !== 'intro') return;
  if (replay && !taskDescriptor) {
    replay = false;
    stage.removeAttribute('data-replay');
    docket(receiptComplete ? selected : 0);
  }
  unlock();
  $('intro').classList.remove('on');
  if (gameMode === 'duel') {
    syncModeHud();
    duelSession = MP.createDuel({
      seed: seed + mpRunCounter,
      caseId: CASES[selected].id,
      tier: diff,
      p1Name: duelNames[0],
      p2Name: duelNames[1],
      roundsPerAct: 2,
      lang,
    });
    showDuelPick();
    return;
  }
  if (gameMode === 'party') {
    syncModeHud();
    partySession = MP.createParty({
      seed: seed + mpRunCounter,
      caseId: CASES[selected].id,
      tier: diff,
      names: partyNames.slice(0, partyCount),
      playerCount: partyCount,
      turnsPerPlayer: 3,
      lang,
    });
    startPartyTurnUI();
    return;
  }
  syncModeHud();
  showAct();
  if (!replay) focusIfNeeded($('actGo'));
}

function beginAct() {
  if (G.phase !== 'actcard' || paused) return;
  if (taskDescriptor) paintReplay(kernel.S, true);
  else startAct();
}

function togglePause(nextPaused = !paused) {
  if (G.phase === 'intro' || G.phase === 'end') return;
  const target = Boolean(nextPaused);
  if (target === paused) return;
  paused = target;
  if (paused) {
    pauseFocusCtrl.remember();
    pausedAtMs = performance.now();
    pausedSceneT = Math.max(0, (pausedAtMs - pausedTotalMs) / 1000);
    pauseScheduled();
    setFlowState('paused');
    pauseFocusCtrl.show(true, true);
  } else {
    const now = performance.now();
    if (pausedAtMs !== null) {
      pausedTotalMs += Math.max(0, now - pausedAtMs);
      pausedAtMs = null;
    }
    last = now;
    resumeScheduled();
    setFlowState('playing');
    pauseFocusCtrl.show(false, true);
  }
}

function resetToReady() {
  clearScheduled();
  if (paused && pausedAtMs !== null) {
    pausedTotalMs += Math.max(0, performance.now() - pausedAtMs);
    pausedAtMs = null;
  }
  paused = false;
  pauseFocusCtrl.show(false, false);
  replay = false;
  stage.removeAttribute('data-replay');
  kernel.api.withoutNotifications(() => kernel.api.reset(seed));
  docket(selected);
  last = performance.now();
  focusIfNeeded($('start'));
}

function switchLanguage(nextLang = i18n.other) {
  if (nextLang === lang) return;
  const prevLen = G.units?.length || 1;
  const ratio = Math.min(1, (G.shown ?? 0) / prevLen);
  lang = i18n.setLang(nextLang);
  L = i18n.L;
  i18n.applyStaticCopy();
  updateLangButton();
  refreshPauseCopy();

  trial = localizedTrial(CASES[selected], lang);
  $('pitch').textContent = trial.pitch;
  $('caseTitle').textContent = trial.title;
  $('actTag').textContent = G.phase === 'intro' ? format(L.caseNumber, { number: selected + 1 }) : format(L.actShort, { n: G.a + 1 });
  refreshDocketLabels();
  tagEls.forEach(([, el, role]) => {
    el.textContent = L.roles[role];
  });
  refreshModeUI();

  if (G.orderIndices) {
    G.list = applyLocalizedOrder(G.orderIndices);
  }
  for (const m of G.mistakes) {
    const locQ = trial.acts[m.a]?.questions[m.qIndex];
    if (!locQ) continue;
    m.text = locQ.text;
    const right = locQ.answer === 'pass' ? L.pass : nameOf(locQ.answer);
    if (m.kind === 'missed') {
      m.wrong = L.didNotObject;
      m.right = right;
      m.why = locQ.why;
    } else {
      const wrong = m.kind === 'wrongReason';
      const early = m.kind === 'early';
      const said = m.action === 'noground' ? L.noReason : nameOf(m.action);
      m.wrong = wrong ? format(L.said, { said }) : early ? L.premature : L.mistaken;
      m.right = early ? format(L.waitForGround, { right }) : right;
      m.why = (m.action === 'noground' ? L.groundsRule : '') + locQ.why;
    }
  }

  hearts();
  jury();
  muteLabel();

  if (!replay && gameMode === 'duel' && duelSession) {
    renderDuelHud();
    if (G.phase === 'p1Pick') {
      const st = MP.getDuelState(duelSession, lang);
      $('duelPickTag').textContent = L.mp.p1PickTag;
      $('duelPickRound').textContent = format(L.mp.duelRound, { current: st.round, total: st.totalRounds });
      $('duelPickScore').textContent = `${st.p1.name} ${st.p1.score} – ${st.p2.score} ${st.p2.name}`;
      $('duelPickAct').innerHTML = `<strong>${st.actTitle}</strong><br>${st.actRule}`;
      $('duelPickTitle').textContent = L.mp.p1PickTitle;
      $('duelPickSub').textContent = L.mp.p1PickSub;
      $('duelConfirmBtn').textContent = L.mp.pickConfirm;
      renderDuelCandidates();
    } else if (G.phase === 'handoff') {
      showDuelHandoff();
    } else if (['ask', 'decide', 'armedWait', 'ruling'].includes(G.phase)) {
      renderReasonButtons();
      fitGrounds();
      const dq = MP.getDuelQuestion(duelSession, lang);
      if (dq) {
        G.units = dq.units;
        G.shown = Math.min(G.units.length, Math.max(0, Math.round(ratio * G.units.length)));
      }
      const st = MP.getDuelState(duelSession, lang);
      $('qNum').setAttribute('aria-label', format(L.mp.duelRound, { current: st.round, total: st.totalRounds }));
      if (lastBubble?.id === 'prosecutor') renderQuestion();
      else if (lastBubble?.id === 'judge' && lastRuling) {
        const { r, action, at } = lastRuling;
        const msg = r.kind === 'sustained' ? L.sustained : r.kind === 'early' ? L.early : action === 'noground' ? L.noGround : r.kind === 'wrongReason' ? L.wrongGround : L.properQuestion;
        say('judge', msg, 'judge', { to: 'player', at, line: 'ruling' });
      } else if (lastBubble && lastRuling?.mpRes) {
        const after = lastRuling.mpRes.question?.reply;
        if (after) say(lastBubble.id, after, 'wit', { to: 'prosecutor', kind: 'exchange', exchange: lastBubble.exchange, at: lastRuling.at, line: 'reply' });
      }
      if (G.phase === 'ruling' && lastRuling?.mpRes) {
        const res = lastRuling.mpRes;
        const qLoc = MP.getDuelQuestion(duelSession, lang);
        const deltaHtml =
          res.p2Delta > 0
            ? `<span class="mp-score-badge">${esc(format(L.mp.p2Scored, { name: duelSession.p2.name, pts: res.p2Delta }))}</span>`
            : res.p1Delta > 0
              ? `<span class="mp-score-badge">${esc(format(L.mp.p1Scored, { name: duelSession.p1.name, pts: res.p1Delta }))}</span>`
              : '';
        renderRulingCard(lastRuling.r, lastRuling.action, qLoc, deltaHtml);
        $('rulingNextBtn').textContent = L.mp.duelNextRound;
      }
    } else if (G.phase === 'end') {
      renderDuelEnd();
    }
    paintTimer(gameTime());
    return;
  }

  if (!replay && gameMode === 'party' && partySession) {
    const turn = MP.getPartyTurn(partySession, lang);
    renderPartyHud(turn);
    if (['ask', 'decide', 'armedWait', 'ruling'].includes(G.phase)) {
      renderReasonButtons();
      fitGrounds();
      if (turn?.units?.length) {
        G.units = turn.units;
        G.shown = Math.min(G.units.length, Math.max(0, Math.round(ratio * G.units.length)));
      }
      $('qNum').setAttribute('aria-label', format(L.mp.partyRound, { current: Math.max(1, turn.turn), total: turn.totalTurns }));
      if (lastBubble?.id === 'prosecutor') renderQuestion();
      else if (lastBubble?.id === 'judge' && lastRuling) {
        const { r, action, at } = lastRuling;
        const msg = r.kind === 'sustained' ? L.sustained : r.kind === 'early' ? L.early : action === 'noground' ? L.noGround : r.kind === 'wrongReason' ? L.wrongGround : L.properQuestion;
        say('judge', msg, 'judge', { to: 'player', at, line: 'ruling' });
      } else if (lastBubble && lastRuling?.mpRes) {
        const after = turn?.question?.reply;
        if (after) say(lastBubble.id, after, 'wit', { to: 'prosecutor', kind: 'exchange', exchange: lastBubble.exchange, at: lastRuling.at, line: 'reply' });
      }
      if (G.phase === 'ruling' && lastRuling?.mpRes) {
        const res = lastRuling.mpRes;
        const deltaText = res.pointsDelta >= 0 ? format(L.mp.partyDeltaPlus, { n: res.pointsDelta }) : format(L.mp.partyDeltaMinus, { n: res.pointsDelta });
        const deltaHtml = `<span class="mp-score-badge">${esc(res.player.name)}: ${esc(deltaText)}</span>`;
        renderRulingCard(lastRuling.r, lastRuling.action, turn.question, deltaHtml);
        $('rulingNextBtn').textContent = turn.nextPlayer ? format(L.mp.partyNext, { name: turn.nextPlayer.name }) : L.mp.podiumTitle;
      }
    } else if (G.phase === 'end') {
      renderPartyEnd();
    }
    paintTimer(gameTime());
    return;
  }

  if (G.phase === 'actcard') {
    $('actK').textContent = format(L.act, { current: G.a + 1, total: G.list.length });
    $('actTitle').textContent = act().title;
    $('actRule').innerHTML = act().rule;
  } else if (['ask', 'decide', 'armedWait', 'ruling'].includes(G.phase)) {
    renderReasonButtons();
    fitGrounds();
    const Q = q();
    G.units = revealUnits(Q.text, lang);
    G.shown = Math.min(G.units.length, Math.max(0, Math.round(ratio * G.units.length)));
    const qNum = $('qNum');
    qNum.setAttribute('aria-label', format(L.question, { current: G.i + 1, total: G.list[G.a].length }));
    if (lastBubble?.id === 'prosecutor') {
      renderQuestion();
    } else if (lastBubble?.id === 'judge' && lastRuling) {
      const { r, action, at } = lastRuling;
      if (r.kind === 'sustained') {
        say('judge', Q.record ? L.fullAdmitted : L.sustained, 'judge', { to: 'player', at, line: 'ruling' });
      } else {
        const warned = at.a === 0 && G.patience === 1;
        const early = r.kind === 'early';
        const message = warned
          ? L.lastWarning
          : early
            ? L.early
            : action === 'noground'
              ? L.noGround
              : r.kind === 'wrongReason'
                ? L.wrongGround
                : L.properQuestion;
        say('judge', message, 'judge', { to: 'player', at, line: 'ruling' });
      }
    } else if (lastBubble && lastRuling) {
      const after = Q.readRecord ? recordText(G.record, lang) : Q.reply;
      if (after) say(lastBubble.id, after, 'wit', { to: 'prosecutor', kind: 'exchange', exchange: lastBubble.exchange, at: lastRuling.at, line: 'reply' });
    }
    if (G.phase === 'ruling' && lastRuling) {
      renderRulingCard(lastRuling.r, lastRuling.action, Q);
    }
    if (!$('exhibit').hidden && G.record) {
      const full = G.record === 'full';
      $('exhibit').innerHTML = `<b>${format(L.exhibitTitle, { id: full ? '18B' : '18A' })}</b>
        <div class="exhibit-frame" aria-hidden="true"><i class="exhibit-curtain"></i><i class="exhibit-crate"></i><i class="exhibit-trolley"></i></div>
        <p>${recordText(G.record, lang)}</p>`;
    }
    if ($('coach').classList.contains('on')) {
      if (G.phase === 'armedWait') coach(L.choose);
      else if (Q.tutorial) coach(selected === 0 ? [L.coachPass, L.coachCross, L.coachManager][G.a] : L.coachPass);
    }
  } else if (G.phase === 'end') {
    renderEndScreen();
  }
  paintTimer(replay ? kernel.S.elapsed : gameTime());
}

addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
  const k = e.key;
  if (k === 'Escape' || k === 'p' || k === 'P') {
    if (G.phase !== 'intro' && G.phase !== 'end') {
      e.preventDefault();
      togglePause(!paused);
    }
    return;
  }
  if (k === 'r' || k === 'R') {
    if (paused || G.phase === 'end') {
      e.preventDefault();
      resetToReady();
    }
    return;
  }
  if (paused) return;
  if (e.target instanceof HTMLButtonElement && [' ', 'Enter'].includes(k)) return;
  if (!['Enter', ' ', '1', '2', '3', '4', '5', '6', '7'].includes(k)) return;
  e.preventDefault();
  unlock();
  if (G.phase === 'intro' && (k === 'Enter' || k === ' ')) return begin();
  if (G.phase === 'actcard' && (k === 'Enter' || k === ' ')) return beginAct();
  if (G.phase === 'p1Pick' && gameMode === 'duel') {
    if (['1', '2', '3'].includes(k)) {
      const slot = Number(k) - 1;
      const btn = document.querySelector(`#duelCandidates .mp-cand[data-slot="${slot}"]`);
      if (btn) btn.click();
      return;
    }
    if (k === 'Enter' && duelSelectedSlot !== null) return confirmDuelPick();
    return;
  }
  if (G.phase === 'handoff' && (k === 'Enter' || k === ' ')) return readyDuelDefense();
  if (G.phase === 'ruling' && (gameMode === 'duel' || gameMode === 'party') && (k === 'Enter' || k === ' ')) {
    return $('rulingNextBtn').click();
  }
  if (!active()) return;
  if (k === ' ') return arm();
  if (k === 'Enter') return proceed();
  const avail = reasons();
  const entry = Object.entries(avail).find(([, { key }]) => key === k);
  if (entry) return call(entry[0]);
  if (['5', '6', '7'].includes(k)) {
    const extraId = ['character', 'expert', 'authentication'][Number(k) - 5];
    if (extraId && Object.hasOwn(avail, extraId)) call(extraId);
  }
});

$('objBtn').addEventListener('click', () => {
  unlock();
  arm();
});
$('passBtn').addEventListener('click', () => {
  unlock();
  proceed();
});
$('langBtn').addEventListener('click', () => {
  unlock();
  switchLanguage();
});
$('pauseBtn').addEventListener('click', () => {
  unlock();
  togglePause(true);
});
$('resumeBtn').addEventListener('click', () => {
  unlock();
  togglePause(false);
});
$('resetBtn').addEventListener('click', () => {
  unlock();
  resetToReady();
});
$('duelConfirmBtn').addEventListener('click', () => {
  unlock();
  confirmDuelPick();
});
$('handoffReadyBtn').addEventListener('click', () => {
  unlock();
  readyDuelDefense();
});
$('rulingNextBtn').addEventListener('click', () => {
  unlock();
  if (gameMode === 'duel' && duelSession) advanceDuelUI();
  else if (gameMode === 'party' && partySession) advancePartyUI();
});

document.querySelectorAll('.mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (taskDescriptor && btn.dataset.mode !== 'solo') return;
    gameMode = btn.dataset.mode;
    refreshModeUI();
  });
});
document.querySelectorAll('.count-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    partyCount = Number(btn.dataset.count) || 3;
    refreshModeUI();
  });
});

const diffs = document.querySelectorAll('.diff');
function selectDiff(value) {
  diff = value;
  diffs.forEach((button) => {
    const isSel = button.dataset.d === diff;
    button.disabled = Boolean(taskDescriptor) && !isSel;
    button.classList.toggle('sel', isSel);
    button.setAttribute('aria-pressed', String(isSel));
  });
}
diffs.forEach((button) => button.addEventListener('click', () => selectDiff(button.dataset.d)));
selectDiff(diff);

$('start').addEventListener('click', begin);
$('actGo').addEventListener('click', () => {
  unlock();
  beginAct();
});
$('again').addEventListener('click', () => {
  if (taskDescriptor) return kernel.api.reset(taskDescriptor);
  if (gameMode !== 'solo') mpRunCounter += 1;
  docket();
  begin();
});
$('nextCase').addEventListener('click', () => {
  if (receiptComplete) docket(1);
});
$('docketBack').addEventListener('click', () => {
  if (taskDescriptor) {
    kernel.api.reset(seed);
    replay = false;
    stage.removeAttribute('data-replay');
    selectDiff(defaultDiff);
    docket(receiptComplete ? selected : 0);
  } else {
    docket();
  }
});
$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(shareText());
    $('copy').textContent = L.copied;
  } catch {
    $('copy').textContent = L.copyFailed;
  }
});

function muteLabel() {
  const muted = isMuted();
  $('mute').classList.toggle('muted', muted);
  $('mute').setAttribute('aria-label', muted ? L.soundOff : L.soundOn);
  $('mute').title = muted ? L.soundOff : L.soundOn;
}
muteLabel();
$('mute').addEventListener('click', () => {
  unlock();
  setMuted(!isMuted());
  muteLabel();
});

updateLangButton();
refreshPauseCopy();
docket(params.get('case') === CASES[1].id && receiptComplete ? 1 : 0);
kernel.on(queueReplay);
for (const [ev, desc] of boot.earlyReplay) {
  if (ev === 'step' || ev === 'restore' || (ev === 'reset' && desc != null)) {
    queueReplay(ev, desc);
  }
}

const hearingControls = {
  intro: { id: 'call-to-order', run: begin },
  actcard: { id: 'hear-first-question', run: beginAct },
};

window.__GA__ = {
  ...kernel.api,
  status() {
    if (replay) return kernel.api.status();
    if (G.phase !== 'end') return 'playing';
    return verdictOf(trial, G.jury, G.patience) === 'acquit' ? 'won' : 'lost';
  },
  legalActions() {
    if (replay) return kernel.api.legalActions();
    if (G.phase === 'end') return [];
    const control = hearingControls[G.phase];
    if (control) return [{ id: control.id }, ...kernel.api.legalActions()];
    if (G.phase === 'ask' || G.phase === 'decide' || G.phase === 'armedWait') {
      const grounds = Object.keys(reasons()).map((id) => ({ id, type: 'objection' }));
      if (G.phase !== 'armedWait') grounds.push({ id: 'arm' });
      if (G.phase === 'ask' || G.phase === 'decide') grounds.push({ id: 'pass', idle: G.phase === 'ask' });
      return grounds;
    }
    return kernel.api.legalActions();
  },
  step(action) {
    if (!replay && G.phase === 'end') return false;
    const id = typeof action === 'string' ? action : action?.id;
    const control = replay ? null : hearingControls[G.phase];
    if (control && id === control.id) {
      control.run();
      return true;
    }
    return kernel.api.step(action);
  },
  state() {
    const simulated = kernel.api.state();
    if (replay) return simulated;
    const currentAct = act();
    const baseCase = CASES[selected];
    const baseQ = currentAct ? baseCase.acts[G.a]?.questions[G.orderIndices?.[G.a]?.[G.i]] : null;
    const visibleText =
      baseQ && G.phase !== 'intro' && G.phase !== 'actcard' && G.units?.length
        ? revealUnits(baseQ.text, 'vi').slice(0, G.shown).join('')
        : '';
    const secondsLeft =
      G.phase === 'decide'
        ? Math.max(0, G.decideLen - (gameTime() - G.decideStart))
        : G.phase === 'armedWait'
          ? Math.max(0, 1.5 - (gameTime() - G.armedAt))
          : 0;
    return {
      ...simulated,
      jury: G.jury,
      patience: G.patience,
      live: {
        phase: G.phase,
        jury: G.jury,
        patience: G.patience,
        act: currentAct?.id ?? 'end',
        examination: currentAct?.exam ?? 'none',
        question: visibleText,
        secondsLeft,
        rulingBanner: G.rulingBanner ?? null,
        speaker: G.speaker ?? (G.phase === 'end' ? 'judge' : G.phase === 'ask' ? 'prosecutor' : 'player'),
        caseId: baseCase.id,
        caseTitle: baseCase.title,
        witness: witnessId() ?? null,
        record: G.record ?? 'none',
      },
    };
  },
};

document.addEventListener('visibilitychange', () => {
  last = performance.now();
});

document.addEventListener(
  'touchstart',
  (event) => {
    if (court.software && event.target.closest?.('button, [data-ga-action]')) {
      deferRenderUntil = performance.now() + 140;
    }
  },
  { capture: true, passive: true },
);

let ackTimer = null;
document.addEventListener(
  'pointerdown',
  (event) => {
    const ctrl = event.target.closest?.('button, [data-ga-action]');
    if (ctrl && court.software) deferRenderUntil = performance.now() + 140;
    const button = event.target.closest?.('#lane [data-ga-action]');
    if (!button || !active() || button.disabled) return;
    cause = button.dataset.gaAction;
    button.classList.add('press');
    $('qNum').classList.add('ack');
    timer.classList.add('ack');
    clearTimeout(ackTimer);
    ackTimer = setTimeout(() => timer.classList.remove('ack'), 220);
  },
  true,
);

window.__GA_LIFE__ = () => {
  const canvas = court.renderer.domElement;
  const world = stage.getBoundingClientRect();
  const view = canvas.getBoundingClientRect();
  const px = ([x, y]) => ({ x: view.left - world.left + x * view.width, y: view.top - world.top + y * view.height });
  const cast = [
    'judge',
    witnessId() ?? trial.acts[0].witness,
    'prosecutor',
    'player',
    selected === 0 ? 'defendant' : 'han',
    'bailiff',
    'stenographer',
  ];
  const actors = cast
    .filter((id) => P[id]?.g.visible)
    .map((id) => {
      const f = court.figure(P[id]);
      const top = px([f.x, f.top]);
      const feet = px([f.x, f.feet]);
      const { state = 'idle', revision = 0, action = null } = lives.get(id) ?? {};
      return { id, role: id === 'player' ? 'player' : 'npc', state, revision, action, x: top.x, y: top.y, height: feet.y - top.y };
    });
  const d = court.depth();
  return {
    actors,
    depth: { mode: 'perspective', origin: px(d.origin), across: px(d.across), away: px(d.away), raised: px(d.raised) },
  };
};

window.__GA_ART_STAGE__ = () => {
  if (court.isClose()) return { scene: 'closeup', subjects: [] };
  const canvas = court.renderer.domElement;
  const view = canvas.getBoundingClientRect();
  const px = ([x, y]) => ({ x: view.left + x * view.width, y: view.top + y * view.height });
  const s = court.stance(P.player);
  const head = px(s.head);
  const feet = px(s.feet);
  const floor = px(s.floor);
  const height = feet.y - head.y;
  return {
    scene: 'courtroom',
    subjects: [
      {
        id: 'player',
        kind: 'actor',
        layer: canvas,
        bounds: { x: head.x - height * 0.3, y: head.y, width: height * 0.6, height },
        face: { x: head.x - height * 0.17, y: head.y, width: height * 0.34, height: height * 0.3 },
        root: floor,
        height,
        contact: s.standing ? { point: feet, surface: floor } : null,
      },
    ],
  };
};

const lane = $('lane');
const coachPanel = $('coach');
const rulingPanel = $('ruling');
const hearingLayout = new ResizeObserver(() => {
  stage.style.setProperty('--lane-height', Math.max(lane.offsetHeight, rulingPanel.offsetHeight) + 'px');
  stage.style.setProperty('--coach-height', coachPanel.offsetHeight + 'px');
});
hearingLayout.observe(lane);
hearingLayout.observe(rulingPanel);
hearingLayout.observe(coachPanel);

const timer = $('timer');
function paintTimer(now) {
  if (G.phase === 'ask') {
    timer.classList.add('listen');
    timer.style.setProperty('--t', '100%');
    $('timerText').textContent = L.listen;
  } else if (G.phase === 'decide') {
    timer.classList.remove('listen');
    const left = Math.max(0, G.decideLen - (now - G.decideStart));
    timer.style.setProperty('--t', (left / G.decideLen) * 100 + '%');
    $('timerText').textContent = G.decideLen > 50 ? L.pass : format(L.seconds, { n: left.toFixed(1) });
  }
}

const header = $('case');
const meters = $('meters');
const utilityBar = $('utilityBar');
const bubble = $('bubble');
const labelObstacles = [header, meters, utilityBar, bubble, ...['gallery', 'combo', 'lane', 'ruling', 'exhibit', 'coach'].map($)];
const intersects = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

function positionLabels() {
  const close = court.isClose();
  const portrait = narrow.matches;
  const compact = portrait || short.matches;
  $('tags').style.visibility = close ? 'hidden' : '';
  if (['intro', 'actcard', 'p1Pick', 'handoff', 'end'].includes(G.phase)) return;
  const canvas = court.renderer.domElement;
  const stageWidth = stage.offsetWidth;
  const place = (person, extra) => {
    const [x, y] = court.anchor(person, extra);
    return [x * canvas.offsetWidth + canvas.offsetLeft, y * canvas.offsetHeight + canvas.offsetTop];
  };
  const uiScale = stage.getBoundingClientRect().width / stageWidth;
  if (bubbleOwner) {
    const head = court.figure(bubbleOwner);
    const x = head.x * canvas.offsetWidth + canvas.offsetLeft;
    const y = head.top * canvas.offsetHeight + canvas.offsetTop;
    const half = bubble.offsetWidth / 2;
    const shift = bubbleOwner === P.prosecutor && !close && !compact ? -Math.min(150, half - 40) : 0;
    const insetLeft = compact ? 10 : header.offsetLeft + header.offsetWidth + 12;
    const insetRight = compact ? 10 : stageWidth - meters.offsetLeft + 12;
    const cx = Math.min(Math.max(x + shift, half + insetLeft), stageWidth - half - insetRight);
    const hudBottom = Math.max(header.offsetTop + header.offsetHeight, meters.offsetTop + meters.offsetHeight);
    const cy = portrait ? bubble.offsetHeight + hudBottom + 42 : Math.max(y, bubble.offsetHeight + 40);
    bubble.style.left = cx + 'px';
    bubble.style.top = cy + 'px';
    const reach = Math.max(0, half - 14);
    bubble.style.setProperty('--tail', Math.max(-reach, Math.min(reach, x - cx)) * uiScale + 'px');
  }
  if (close) return;

  const labels = [];
  for (const [id, el] of tagEls) {
    const person = id === 'defendant' ? defendant() : P[id];
    const onPhone = id === 'judge' || id === witnessId();
    el.hidden = !person?.g.visible || person === bubbleOwner || (portrait && !onPhone);
    if (!el.hidden) labels.push({ el, point: place(person, 0) });
  }
  const frame = stage.getBoundingClientRect();
  const scale = uiScale;
  const occupied = labelObstacles
    .map((panel) => panel.getBoundingClientRect())
    .filter(({ width, height }) => width > 0 && height > 0);
  const layout = labels.map(({ el, point: [x, y] }) => {
    const half = el.offsetWidth / 2;
    const cx = Math.min(Math.max(x, half + 6), stageWidth - half - 6);
    const bounds = {
      left: frame.left + (cx - half - 4) * scale,
      right: frame.left + (cx + half + 4) * scale,
      top: frame.top + (y - el.offsetHeight - 4) * scale,
      bottom: frame.top + (y + 4) * scale,
    };
    const covered = occupied.some((region) => intersects(bounds, region));
    if (!covered) occupied.push(bounds);
    return { el, cx, y, covered };
  });
  for (const { el, cx, y, covered } of layout) {
    el.style.left = cx + 'px';
    el.style.top = y + 'px';
    el.toggleAttribute('data-covered', covered);
  }
}

let lastRenderEnd = -Infinity;
function frame(now) {
  const elapsed = paused ? 0 : Math.max(0, (now - last) / 1000);
  last = now;
  const sceneT = paused ? pausedSceneT : Math.max(0, (now - pausedTotalMs) / 1000);
  if (!paused && !['intro', 'actcard', 'p1Pick', 'handoff', 'end'].includes(G.phase)) {
    G.t += elapsed;
    if (!replay && gameMode === 'duel' && duelSession) {
      if (G.phase === 'ask') {
        const before = G.shown;
        G.shown = MP.revealDuelQuestion(duelSession, lang, G.units.length, G.t);
        if (G.shown > before) {
          sfx.tick();
          renderQuestion();
        }
        if (G.shown >= G.units.length) {
          MP.openDuelDecision(duelSession, G.t);
          G.decideStart = duelSession.decideStart;
          G.decideLen = duelSession.decideLen;
          phase(duelSession.phase);
          document.querySelectorAll('#lane .btn').forEach((b) => b.classList.remove('press'));
          $('qNum').classList.remove('ack');
          renderQuestion();
        }
      }
      paintTimer(G.t);
      const expired = MP.duelTimedOut(duelSession, G.t);
      if (expired) call(expired);
    } else if (!replay && gameMode === 'party' && partySession) {
      if (G.phase === 'ask') {
        const before = G.shown;
        G.shown = MP.revealPartyQuestion(partySession, lang, G.units.length, G.t);
        if (G.shown > before) {
          sfx.tick();
          renderQuestion();
        }
        if (G.shown >= G.units.length) {
          MP.openPartyDecision(partySession, G.t);
          G.decideStart = partySession.decideStart;
          G.decideLen = partySession.decideLen;
          phase(partySession.phase);
          document.querySelectorAll('#lane .btn').forEach((b) => b.classList.remove('press'));
          $('qNum').classList.remove('ack');
          renderQuestion();
        }
      }
      paintTimer(G.t);
      const expired = MP.partyTimedOut(partySession, G.t);
      if (expired) call(expired);
    } else {
      if (!replay && G.phase === 'ask') {
        const Q = q();
        const before = G.shown;
        revealQuestion(G, DIFF[diff], lang, G.units.length, G.t);
        if (G.shown > before) {
          sfx.tick();
          renderQuestion();
        }
        if (Q.trigger != null && G.shown > Q.trigger && !G.hotSent) {
          G.hotSent = true;
          schedule(() => {
            if (active() && q() === Q) chat(L.chat.hot, 2);
          }, 900);
        }
        if (Q.trigger == null && !G.hotSent && G.shown > 3 && Math.random() < 0.004) {
          G.hotSent = true;
          chat(L.chat.falseAlarm);
        }
        if (G.shown >= G.units.length) openDecision();
      }
      paintTimer(replay ? kernel.S.elapsed : G.t);
      const expired = !replay && timedOut(G, G.t);
      if (expired) call(expired);
    }
  }
  const wallNow = performance.now();
  const highDprSoft = court.software && (devicePixelRatio || 1) > 1.5;
  const restMs = highDprSoft ? (!replay && G.phase === 'intro' ? 3000 : 120) : 0;
  const deferred = wallNow < deferRenderUntil;
  const readyToPaint = !deferred && (
    lastPaint === -Infinity || (
      (!fast || sceneT - lastPaint >= 0.25 || sceneT < lastPaint) &&
      (!restMs || wallNow - lastRenderEnd >= restMs)
    )
  );
  if (readyToPaint) {
    court.update(sceneT, fast && Number.isFinite(lastPaint) ? Math.max(0, sceneT - lastPaint) : elapsed, reducedMotion.matches);
    positionLabels();
    lastPaint = sceneT;
    lastRenderEnd = performance.now();
  }
  requestAnimationFrame(frame);
}

court.update(0, 0, reducedMotion.matches);
positionLabels();
lastPaint = 0;
lastRenderEnd = performance.now();
window.__GA_READY__ = true;
requestAnimationFrame(frame);

const V2_2_TRUE_CELL_CROP_DIAGNOSTIC = true;

function normalizeOcrPlayersOnly(payload) {
  const rawPlayers = Array.isArray(payload?.players) ? payload.players : [];
  return rawPlayers
    .filter((p) => p && (p.name || (Array.isArray(p.scores) && p.scores.some(v => v !== null && v !== undefined && v !== ''))))
    .map((p) => ({
      ...p,
      name: typeof p.name === 'string' ? p.name.trim() : '',
      scores: Array.isArray(p.scores)
        ? p.scores.slice(0, 18).map((v) => {
            if (v === null || v === undefined || v === '') return null;
            const n = Number(v);
            return Number.isFinite(n) ? n : null;
          })
        : Array(18).fill(null)
    }));
}

function clearAllPriorCardStateV20() {
  try {
    const keys = Object.keys(localStorage);
    for (const key of keys) {
      if (/card|player|score|ocr|review|match|round|calc/i.test(key)) {
        try { localStorage.removeItem(key); } catch (_) {}
      }
    }
  } catch (_) {}
  try {
    const keys = Object.keys(sessionStorage);
    for (const key of keys) {
      if (/card|player|score|ocr|review|match|round|calc/i.test(key)) {
        try { sessionStorage.removeItem(key); } catch (_) {}
      }
    }
  } catch (_) {}
}


function clearPreviousOcrState() {
  try {
    [
      'currentCard','currentCardPhoto','ocrResult','reviewData',
      'calculatedCard','matchResults','pendingScores','pendingPlayers'
    ].forEach((k) => {
      try { localStorage.removeItem(k); } catch (_) {}
      try { sessionStorage.removeItem(k); } catch (_) {}
    });
  } catch (_) {}

  [
    '#review','#reviewScreen','#review-screen','#results',
    '#calculatedCard','#calculated-card','#matchups','#match-results'
  ].forEach((sel) => {
    const el = document.querySelector(sel);
    if (el) el.innerHTML = '';
  });
}

const cameraInput = document.querySelector('#cameraFile');
const libraryInput = document.querySelector('#libraryFile');
const preview = document.querySelector('#preview');
const readButton = document.querySelector('#readButton');
const status = document.querySelector('#status');
const playerCount = document.querySelector('#playerCount');
const roundPanel = document.querySelector('#roundPanel');
const uploadPanel = document.querySelector('#uploadPanel');
const liveSetupPanel = document.querySelector('#liveSetupPanel');
const liveEntryPanel = document.querySelector('#liveEntryPanel');
const startLiveCardButton = document.querySelector('#startLiveCardButton');
const cancelLiveSetupButton = document.querySelector('#cancelLiveSetupButton');
const livePlayerCount = document.querySelector('#livePlayerCount');
const liveNameFields = document.querySelector('#liveNameFields');
const beginLiveScoringButton = document.querySelector('#beginLiveScoringButton');
const liveSetupMessage = document.querySelector('#liveSetupMessage');
const liveDraftsEl = document.querySelector('#liveDrafts');
const liveTeamTitle = document.querySelector('#liveTeamTitle');
const liveProgress = document.querySelector('#liveProgress');
const liveHoleLabel = document.querySelector('#liveHoleLabel');
const liveHoleStrip = document.querySelector('#liveHoleStrip');
const liveEntryPlayers = document.querySelector('#liveEntryPlayers');
const liveCalculated = document.querySelector('#liveCalculated');
const prevLiveHoleButton = document.querySelector('#prevLiveHoleButton');
const nextLiveHoleButton = document.querySelector('#nextLiveHoleButton');
const prevLiveHoleButtonBottom = document.querySelector('#prevLiveHoleButtonBottom');
const nextLiveHoleButtonBottom = document.querySelector('#nextLiveHoleButtonBottom');
const saveExitLiveButton = document.querySelector('#saveExitLiveButton');
const finishLiveCardButton = document.querySelector('#finishLiveCardButton');
const liveEntryMessage = document.querySelector('#liveEntryMessage');
const betVerifyPanel = document.querySelector('#betVerifyPanel');
const betVerifyTitle = document.querySelector('#betVerifyTitle');
const betVerifyContent = document.querySelector('#betVerifyContent');
const backToLiveScoresButton = document.querySelector('#backToLiveScoresButton');
const secondPlayerVerified = document.querySelector('#secondPlayerVerified');
const confirmBetCardButton = document.querySelector('#confirmBetCardButton');
const betVerifyMessage = document.querySelector('#betVerifyMessage');
const reviewPanel = document.querySelector('#reviewPanel');
const ballCardPanel = document.querySelector('#ballCardPanel');
const comparisonPanel = document.querySelector('#comparisonPanel');
const playersEl = document.querySelector('#players');
const cardTitle = document.querySelector('#cardTitle');
const startOverButton = document.querySelector('#startOverButton');
const confirmButton = document.querySelector('#confirmButton');
const confirmMessage = document.querySelector('#confirmMessage');
const photoDialog = document.querySelector('#photoDialog');
const dialogImage = document.querySelector('#dialogImage');
const enlargeButton = document.querySelector('#enlargeButton');
const closeDialog = document.querySelector('#closeDialog');
const savedCardsEl = document.querySelector('#savedCards');
const addCardButton = document.querySelector('#addCardButton');
const cancelUploadButton = document.querySelector('#cancelUploadButton');
const newRoundButton = document.querySelector('#newRoundButton');
const backToCardsButton = document.querySelector('#backToCardsButton');
const reviewOriginalButton = document.querySelector('#reviewOriginalButton');
const ballCardTitle = document.querySelector('#ballCardTitle');
const ballCardContent = document.querySelector('#ballCardContent');
const matchupsSection = document.querySelector('#matchupsSection');
const matchupsEl = document.querySelector('#matchups');
const comparisonTitle = document.querySelector('#comparisonTitle');
const comparisonContent = document.querySelector('#comparisonContent');
const backFromComparisonButton = document.querySelector('#backFromComparisonButton');
const holeDialog = document.querySelector('#holeDialog');
const holeDialogContent = document.querySelector('#holeDialogContent');
const closeHoleDialog = document.querySelector('#closeHoleDialog');
const rawOcrPanel = document.querySelector('#rawOcrPanel');
const rawOcrOutput = document.querySelector('#rawOcrOutput');
const backFromRawButton = document.querySelector('#backFromRawButton');
const continueFromRawButton = document.querySelector('#continueFromRawButton');
const cellDiagnosticPanel = document.querySelector('#cellDiagnosticPanel');
const cellDiagnosticMeta = document.querySelector('#cellDiagnosticMeta');
const cellDiagnosticPlayers = document.querySelector('#cellDiagnosticPlayers');
const backFromCellDiagnosticButton = document.querySelector('#backFromCellDiagnosticButton');
const continueFromCellDiagnosticButton = document.querySelector('#continueFromCellDiagnosticButton');
let pendingCellDiagnosticPayload = null;

let pendingRawPayload = null;




const STORAGE_KEY = 'colonialGolfMatchCardsV04';
const LIVE_DRAFTS_KEY = 'colonialLiveDraftsV70';
let liveDrafts = loadLiveDrafts();
let activeLiveDraftId = null;
let activeLiveHole = 0;
let pendingBetVerifyDraftId = null;
let imageDataUrl = '';
let currentData = null;
let editingCardId = null;
let activeBallCardId = null;
let savedCards = loadCards();

renderSavedCards();
renderLiveDrafts();
renderLiveNameFields();
showPanel(roundPanel); // v7.1 startup


// --- Version 7.0: live manual scoring ---------------------------------------
startLiveCardButton?.addEventListener('click', () => {
  liveSetupMessage.textContent = '';
  renderLiveNameFields();
  showPanel(liveSetupPanel);
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

cancelLiveSetupButton?.addEventListener('click', () => showPanel(roundPanel));
livePlayerCount?.addEventListener('change', renderLiveNameFields);

beginLiveScoringButton?.addEventListener('click', () => {
  const count = Number(livePlayerCount.value);
  const names = [...liveNameFields.querySelectorAll('.live-name-input')]
    .slice(0, count)
    .map(input => input.value.trim());
  if (names.some(name => !name)) {
    liveSetupMessage.textContent = 'Enter a name for every player before starting.';
    return;
  }

  const draft = {
    id: crypto.randomUUID ? crypto.randomUUID() : `live-${Date.now()}`,
    playerCount: count,
    players: names.map(name => ({ name, scores: Array(18).fill('') })),
    currentHole: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  liveDrafts.push(draft);
  saveLiveDrafts();
  openLiveDraft(draft.id);
});

saveExitLiveButton?.addEventListener('click', () => {
  persistActiveLiveDraft();
  activeLiveDraftId = null;
  renderLiveDrafts();
  showPanel(roundPanel);
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

prevLiveHoleButton?.addEventListener('click', () => changeLiveHole(-1));
nextLiveHoleButton?.addEventListener('click', () => changeLiveHole(1));
prevLiveHoleButtonBottom?.addEventListener('click', () => changeLiveHole(-1));
nextLiveHoleButtonBottom?.addEventListener('click', () => changeLiveHole(1));

finishLiveCardButton?.addEventListener('click', () => {
  const draft = getActiveLiveDraft();
  if (!draft) return;
  if (!isLiveDraftComplete(draft)) {
    liveEntryMessage.textContent = 'Every player needs a score on all 18 holes before the bet card can be reviewed.';
    return;
  }
  persistActiveLiveDraft();
  openBetVerification(draft.id);
});


function draftToTemporaryCard(draft) {
  const players = draft.players.map(player => ({
    name: player.name,
    scores: player.scores.map(Number),
    uncertainHoles: []
  }));
  return {
    id: `preview-${draft.id}`,
    label: players[0]?.name || 'Unnamed',
    playerCount: players.length,
    players,
    ballScores: calculateBallScores(players),
    entryMode: 'live-manual'
  };
}

function openBetVerification(draftId) {
  const draft = liveDrafts.find(item => item.id === draftId);
  if (!draft || !isLiveDraftComplete(draft)) return;

  pendingBetVerifyDraftId = draftId;
  const card = draftToTemporaryCard(draft);
  const secondLabel = card.playerCount === 5 ? '2+3 Ball' : '2 Ball';

  betVerifyTitle.textContent = `Team ${teamName(card.label)} · Final bet card`;
  betVerifyMessage.textContent = '';
  secondPlayerVerified.checked = false;
  confirmBetCardButton.disabled = true;

  betVerifyContent.innerHTML = `
    <div class="verify-status">
      <span class="status-dot"></span>
      <div><strong>Unconfirmed</strong><small>Scores are saved, but match settlement is not final until this bet card is confirmed.</small></div>
    </div>
    ${makeVerificationBallSection('1 Ball', card.ballScores.oneBall, 'oneBall')}
    ${makeVerificationBallSection(secondLabel, card.ballScores.secondGame, 'secondGame')}
    <div class="verify-player-totals">
      <h3>Player totals · reference only</h3>
      ${card.players.map(player => {
        const front = sumScores(player.scores.slice(0, 9));
        const back = sumScores(player.scores.slice(9, 18));
        return `<div><span>${escapeHtml(player.name)}</span><strong>${front} · ${back} · ${front + back}</strong></div>`;
      }).join('')}
    </div>`;

  betVerifyContent.querySelectorAll('.verify-ball-score').forEach(button => {
    button.addEventListener('click', () => {
      const hole = Number(button.dataset.hole);
      const game = button.dataset.game;
      showTemporaryHoleAudit(card, hole, game);
    });
  });

  showPanel(betVerifyPanel);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function makeVerificationBallSection(label, scores, gameKey) {
  const front = scores.slice(0, 9).reduce((sum, score) => sum + Number(score), 0);
  const back = scores.slice(9, 18).reduce((sum, score) => sum + Number(score), 0);
  const row = (subset, start) => subset.map((score, offset) =>
    `<button class="verify-ball-score" type="button" data-hole="${start + offset}" data-game="${gameKey}" aria-label="Audit hole ${start + offset + 1}">${score}</button>`
  ).join('');

  return `<section class="verify-ball-section">
    <div class="verify-ball-heading">
      <h3>${label}</h3>
      <span>Front ${front} · Back ${back}</span>
    </div>
    <div class="verify-nine-label">Front 9</div>
    <div class="verify-ball-row">${row(scores.slice(0, 9), 0)}<strong>${front}</strong></div>
    <div class="verify-nine-label">Back 9</div>
    <div class="verify-ball-row">${row(scores.slice(9, 18), 9)}<strong>${back}</strong></div>
  </section>`;
}

function showTemporaryHoleAudit(card, holeIndex, gameKey) {
  const sorted = card.players
    .map(player => ({ name: player.name, score: Number(player.scores[holeIndex]) }))
    .sort((a, b) => a.score - b.score);

  const isFive = card.playerCount === 5;
  const gameLabel = gameKey === 'oneBall' ? '1 Ball' : (isFive ? '2+3 Ball' : '2 Ball');
  const calculation = gameKey === 'oneBall'
    ? `${sorted[0].score}`
    : isFive
      ? `${sorted[1].score} + ${sorted[2].score} = ${sorted[1].score + sorted[2].score}`
      : `${sorted[1].score}`;

  holeDialogContent.innerHTML = `
    <p class="eyebrow">Team ${escapeHtml(teamName(card.label))}</p>
    <h2>Hole ${holeIndex + 1} · ${gameLabel}</h2>
    <div class="hole-audit-list">
      ${card.players.map(player => `<div><span>${escapeHtml(player.name)}</span><strong>${player.scores[holeIndex]}</strong></div>`).join('')}
    </div>
    <div class="audit-result"><span>Calculated ${gameLabel}</span><strong>${calculation}</strong></div>
    <button id="tempAuditEditButton" class="primary audit-edit" type="button">Correct team scores</button>`;

  holeDialog.showModal();
  holeDialogContent.querySelector('#tempAuditEditButton').addEventListener('click', () => {
    holeDialog.close();
    activeLiveDraftId = pendingBetVerifyDraftId;
    activeLiveHole = holeIndex;
    renderLiveEntry();
    showPanel(liveEntryPanel);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

secondPlayerVerified?.addEventListener('change', () => {
  confirmBetCardButton.disabled = !secondPlayerVerified.checked;
});

backToLiveScoresButton?.addEventListener('click', () => {
  if (!pendingBetVerifyDraftId) return;
  activeLiveDraftId = pendingBetVerifyDraftId;
  const draft = getActiveLiveDraft();
  if (!draft) return;
  activeLiveHole = Math.max(0, Math.min(17, Number(draft.currentHole) || 17));
  renderLiveEntry();
  showPanel(liveEntryPanel);
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

confirmBetCardButton?.addEventListener('click', () => {
  if (!secondPlayerVerified.checked || !pendingBetVerifyDraftId) return;
  const draft = liveDrafts.find(item => item.id === pendingBetVerifyDraftId);
  if (!draft || !isLiveDraftComplete(draft)) {
    betVerifyMessage.textContent = 'The team card is no longer complete. Review the team scores before confirming.';
    return;
  }

  const card = draftToTemporaryCard(draft);
  card.id = crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
  card.confirmedAt = new Date().toISOString();
  card.verifiedBySecondPlayer = true;
  card.verificationType = 'bet-card';
  card.entryMode = 'live-manual';

  savedCards.push(card);
  saveCards();

  liveDrafts = liveDrafts.filter(item => item.id !== draft.id);
  saveLiveDrafts();

  activeLiveDraftId = null;
  pendingBetVerifyDraftId = null;
  renderLiveDrafts();
  renderSavedCards();
  showPanel(roundPanel);
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

function renderLiveNameFields() {
  if (!liveNameFields || !livePlayerCount) return;
  const count = Number(livePlayerCount.value || 4);
  const previous = [...liveNameFields.querySelectorAll('.live-name-input')].map(input => input.value);
  liveNameFields.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const label = document.createElement('label');
    label.className = 'field';
    const span = document.createElement('span');
    span.textContent = i === 0 ? `Player ${i + 1} — team name` : `Player ${i + 1}`;
    const input = document.createElement('input');
    input.type = 'text';
    input.autocomplete = 'off';
    input.className = 'live-name-input';
    input.placeholder = i === 0 ? 'Paul' : 'Name';
    input.value = previous[i] || '';
    label.append(span, input);
    liveNameFields.appendChild(label);
  }
}

function loadLiveDrafts() {
  try {
    const raw = JSON.parse(localStorage.getItem(LIVE_DRAFTS_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw.map(draft => ({
      ...draft,
      currentHole: Math.max(0, Math.min(17, Number(draft.currentHole) || 0)),
      players: Array.isArray(draft.players) ? draft.players.map(player => ({
        name: String(player?.name || ''),
        scores: Array.from({ length: 18 }, (_, i) => {
          const n = Number(player?.scores?.[i]);
          return Number.isInteger(n) && n >= 1 && n <= 7 ? n : '';
        })
      })) : []
    })).filter(draft => draft.players.length === 4 || draft.players.length === 5);
  } catch (_) {
    return [];
  }
}

function saveLiveDrafts() {
  try { localStorage.setItem(LIVE_DRAFTS_KEY, JSON.stringify(liveDrafts)); } catch (_) {}
}

function getActiveLiveDraft() {
  return liveDrafts.find(draft => draft.id === activeLiveDraftId) || null;
}

function persistActiveLiveDraft() {
  const draft = getActiveLiveDraft();
  if (!draft) return;
  draft.currentHole = activeLiveHole;
  draft.updatedAt = new Date().toISOString();
  saveLiveDrafts();
}

function renderLiveDrafts() {
  if (!liveDraftsEl) return;
  liveDraftsEl.innerHTML = '';
  if (!liveDrafts.length) return;

  const heading = document.createElement('div');
  heading.className = 'mini-section-heading';
  heading.innerHTML = '<span class="eyebrow">In progress</span><strong>Live cards</strong>';
  liveDraftsEl.appendChild(heading);

  liveDrafts.forEach(draft => {
    const entered = countEnteredLiveScores(draft);
    const total = draft.playerCount * 18;
    const lastComplete = lastCompletedHole(draft);
    const item = document.createElement('article');
    item.className = 'saved-card live-draft-card';
    item.innerHTML = `
      <div>
        <h3>Team ${escapeHtml(teamName(draft.players[0]?.name || 'Unnamed'))}</h3>
        <p>${draft.playerCount} players · ${entered}/${total} scores · through hole ${lastComplete || 0}</p>
      </div>
      <div class="saved-card-actions">
        <button class="primary continue-live" type="button">Continue</button>
        <button class="danger remove-live" type="button">Remove</button>
      </div>`;
    item.querySelector('.continue-live').addEventListener('click', () => openLiveDraft(draft.id));
    item.querySelector('.remove-live').addEventListener('click', () => {
      if (window.confirm(`Remove the live card for Team ${teamName(draft.players[0]?.name || 'Unnamed')}?`)) {
        liveDrafts = liveDrafts.filter(item => item.id !== draft.id);
        saveLiveDrafts();
        renderLiveDrafts();
      }
    });
    liveDraftsEl.appendChild(item);
  });
}

function openLiveDraft(id) {
  const draft = liveDrafts.find(item => item.id === id);
  if (!draft) return;
  activeLiveDraftId = id;
  activeLiveHole = Math.max(0, Math.min(17, Number(draft.currentHole) || 0));
  liveEntryMessage.textContent = '';
  renderLiveEntry();
  showPanel(liveEntryPanel);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderLiveEntry() {
  const draft = getActiveLiveDraft();
  if (!draft) return;
  liveTeamTitle.textContent = `Team ${teamName(draft.players[0]?.name || 'Unnamed')}`;
  liveHoleLabel.textContent = `Hole ${activeLiveHole + 1}`;
  const entered = countEnteredLiveScores(draft);
  const total = draft.playerCount * 18;
  liveProgress.textContent = `${draft.playerCount} players · ${entered}/${total} scores entered · saves automatically`;

  renderLiveHoleStrip(draft);
  liveEntryPlayers.innerHTML = '';
  draft.players.forEach((player, playerIndex) => {
    const row = document.createElement('section');
    row.className = 'live-player-row';
    const top = document.createElement('div');
    top.className = 'live-player-label';
    const name = document.createElement('strong');
    name.textContent = player.name;
    const current = document.createElement('span');
    current.textContent = player.scores[activeLiveHole] ? `Score ${player.scores[activeLiveHole]}` : 'Tap score';
    top.append(name, current);

    const choices = document.createElement('div');
    choices.className = 'live-score-choices';
    for (let score = 1; score <= 7; score++) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'live-score-button';
      button.textContent = String(score);
      if (Number(player.scores[activeLiveHole]) === score) button.classList.add('selected');
      button.setAttribute('aria-label', `${player.name}, hole ${activeLiveHole + 1}, score ${score}`);
      button.addEventListener('click', () => setLiveScore(playerIndex, score));
      choices.appendChild(button);
    }
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'live-clear-score';
    clear.textContent = 'Clear';
    clear.addEventListener('click', () => setLiveScore(playerIndex, ''));

    row.append(top, choices, clear);
    liveEntryPlayers.appendChild(row);
  });

  renderLiveCalculated(draft);
  const complete = isLiveDraftComplete(draft);
  finishLiveCardButton.disabled = !complete;
  finishLiveCardButton.textContent = complete ? 'Finish & review bet card' : `Finish & review bet card (${entered}/${total})`;
  prevLiveHoleButton.disabled = activeLiveHole === 0;
  prevLiveHoleButtonBottom.disabled = activeLiveHole === 0;
  nextLiveHoleButton.disabled = activeLiveHole === 17;
  nextLiveHoleButtonBottom.disabled = activeLiveHole === 17;
  nextLiveHoleButtonBottom.textContent = activeLiveHole === 17 ? 'Hole 18' : 'Next hole';
}

function setLiveScore(playerIndex, score) {
  const draft = getActiveLiveDraft();
  if (!draft || !draft.players[playerIndex]) return;
  draft.players[playerIndex].scores[activeLiveHole] = score === '' ? '' : Number(score);
  draft.currentHole = activeLiveHole;
  draft.updatedAt = new Date().toISOString();
  saveLiveDrafts();
  renderLiveEntry();
}

function changeLiveHole(delta) {
  const next = Math.max(0, Math.min(17, activeLiveHole + delta));
  if (next === activeLiveHole) return;
  activeLiveHole = next;
  persistActiveLiveDraft();
  renderLiveEntry();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderLiveHoleStrip(draft) {
  liveHoleStrip.innerHTML = '';
  for (let hole = 0; hole < 18; hole++) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = String(hole + 1);
    button.className = 'live-hole-chip';
    const filled = draft.players.filter(player => player.scores[hole] !== '').length;
    if (filled === draft.playerCount) button.classList.add('complete');
    else if (filled > 0) button.classList.add('partial');
    if (hole === activeLiveHole) button.classList.add('active');
    button.title = `${filled}/${draft.playerCount} scores entered`;
    button.addEventListener('click', () => {
      activeLiveHole = hole;
      persistActiveLiveDraft();
      renderLiveEntry();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    liveHoleStrip.appendChild(button);
  }
}

function renderLiveCalculated(draft) {
  const values = draft.players.map(player => player.scores[activeLiveHole]);
  const complete = values.every(value => value !== '');
  const secondLabel = draft.playerCount === 5 ? '2+3 Ball' : '2 Ball';
  if (!complete) {
    const missing = draft.players.filter(player => player.scores[activeLiveHole] === '').map(player => player.name);
    liveCalculated.innerHTML = `<span>Hole ${activeLiveHole + 1}</span><strong>Waiting on ${escapeHtml(missing.join(', '))}</strong>`;
    return;
  }
  const sorted = values.map(Number).sort((a,b) => a-b);
  const oneBall = sorted[0];
  const second = draft.playerCount === 5 ? sorted[1] + sorted[2] : sorted[1];
  liveCalculated.innerHTML = `
    <div><span>1 Ball</span><strong>${oneBall}</strong></div>
    <div><span>${secondLabel}</span><strong>${second}</strong></div>`;
}

function countEnteredLiveScores(draft) {
  return draft.players.reduce((sum, player) => sum + player.scores.filter(score => score !== '').length, 0);
}

function isLiveDraftComplete(draft) {
  return draft.players.length === draft.playerCount && draft.players.every(player => player.name && player.scores.every(score => score !== ''));
}

function lastCompletedHole(draft) {
  let last = 0;
  for (let hole = 0; hole < 18; hole++) {
    if (draft.players.every(player => player.scores[hole] !== '')) last = hole + 1;
    else break;
  }
  return last;
}
// ---------------------------------------------------------------------------

addCardButton.addEventListener('click', () => {
  resetUpload();
  showPanel(uploadPanel);
  // v6.0.2 hotfix: invoke the native picker synchronously from the user gesture.
  // This avoids relying on a label->hidden-input handoff on iOS.
  libraryInput.value = '';
  libraryInput.click();
});
cancelUploadButton.addEventListener('click', () => {
  resetUpload();
  showPanel(roundPanel);
});
newRoundButton.addEventListener('click', () => {
  if ((!savedCards.length && !liveDrafts.length) || window.confirm('Clear all live and confirmed cards for this round?')) {
    savedCards = [];
    liveDrafts = [];
    saveCards();
    saveLiveDrafts();
    renderSavedCards();
    renderLiveDrafts();
showPanel(roundPanel); // v7.1 startup
  }
});
backToCardsButton.addEventListener('click', () => showPanel(roundPanel));
reviewOriginalButton.addEventListener('click', () => {
  const card = savedCards.find(item => item.id === activeBallCardId);
  if (card) openCardForReview(card);
});
backFromComparisonButton.addEventListener('click', () => showPanel(roundPanel));

cameraInput.addEventListener('change', () => prepareSelectedPhoto(cameraInput));
libraryInput.addEventListener('change', () => prepareSelectedPhoto(libraryInput));


async function readErrorResponse(response) {
  const raw = await response.text();
  try {
    const data = JSON.parse(raw);
    return data?.error ? `${data.error}${data.errorName ? ` (${data.errorName})` : ''}` : raw;
  } catch {
    return raw || `Request failed with status ${response.status}`;
  }
}

async function prepareSelectedPhoto(input) {
  const file = input.files?.[0];
  if (!file) return;
  status.textContent = 'Preparing photo...';
  try {
    imageDataUrl = await resizeImage(file, 2000, 0.90);
    preview.src = imageDataUrl;
    preview.classList.remove('hidden');
    readButton.disabled = false;
    status.textContent = 'Photo ready.';
  } catch (error) {
    status.textContent = `Could not prepare photo: ${error.message}`;
  }
}

readButton.addEventListener('click', async () => {
  if (!imageDataUrl) return;
  readButton.disabled = true;
  status.textContent = 'Starting the GPT-5.6 Sol scorecard read with uncertainty flags...';

  try {
    let response = await fetch('/.netlify/functions/read-scorecard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageDataUrl, expectedPlayers: Number(playerCount.value) })
    });

    if (!response.ok && response.status !== 202) throw new Error(await readErrorResponse(response));
    let payload = await response.json();

    const startedAt = Date.now();
    let pollCount = 0;

    while (payload?.pending && payload?.responseId) {
      pollCount += 1;
      const elapsed = Math.round((Date.now() - startedAt) / 1000);
      status.textContent = `GPT-5.6 is reading the card... ${elapsed}s`;

      // Polling does not start another model read. It checks the same OpenAI
      // response ID, so there is one score read and no duplicate charge.
      await new Promise(resolve => setTimeout(resolve, 2000));

      response = await fetch(`/.netlify/functions/read-scorecard?responseId=${encodeURIComponent(payload.responseId)}`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' }
      });

      if (!response.ok && response.status !== 202) throw new Error(await readErrorResponse(response));
      payload = await response.json();

      if (Date.now() - startedAt > 240000) {
        throw new Error('GPT-5.6 is still processing after 4 minutes. Please try again later.');
      }
    }

    pendingRawPayload = payload;
    rawOcrOutput.textContent = JSON.stringify(payload, null, 2);
    renderCellDiagnostics(payload);
    showPanel(cellDiagnosticPanel);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (error) {
    status.textContent = error.message;
    readButton.disabled = false;
  }
});

startOverButton.addEventListener('click', () => {
  resetUpload();
  showPanel(uploadPanel);
});

confirmButton.addEventListener('click', () => {
  const data = collectReviewData();
  const incomplete = data.players.some(player => !player.name || player.scores.some(score => score === ''));
  if (incomplete) {
    confirmMessage.textContent = 'Please complete every player name and all 18 scores before confirming.';
    return;
  }
  const label = data.players[0].name.trim() || 'Unnamed';

  if (editingCardId) {
    const index = savedCards.findIndex(card => card.id === editingCardId);
    if (index >= 0) {
      savedCards[index] = {
        ...savedCards[index],
        label,
        playerCount: data.players.length,
        players: data.players,
        ballScores: calculateBallScores(data.players),
        photoDataUrl: imageDataUrl || savedCards[index].photoDataUrl || '',
        correctedAt: new Date().toISOString()
      };
      const updated = savedCards[index];
      saveCards();
      editingCardId = null;
      currentData = null;
      confirmButton.textContent = 'Confirm card';
      resetUpload({ keepEditing: true });
      renderSavedCards();
    renderLiveDrafts();
showPanel(roundPanel); // v7.1 startup
      renderBallCard(updated);
      return;
    }
  }

  const card = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    label,
    playerCount: data.players.length,
    players: data.players,
    ballScores: calculateBallScores(data.players),
    photoDataUrl: imageDataUrl,
    confirmedAt: new Date().toISOString()
  };
  savedCards.push(card);
  saveCards();
  currentData = null;
  resetUpload();
  renderSavedCards();
showPanel(roundPanel); // v6.0.2 startup
  showPanel(roundPanel);
});

enlargeButton.addEventListener('click', () => {
  if (!imageDataUrl) return;
  dialogImage.src = imageDataUrl;
  photoDialog.showModal();
});
closeDialog.addEventListener('click', () => photoDialog.close());
closeHoleDialog.addEventListener('click', () => holeDialog.close());

function showPanel(panel) {
  [roundPanel, liveSetupPanel, liveEntryPanel, betVerifyPanel, uploadPanel, reviewPanel, ballCardPanel, comparisonPanel, rawOcrPanel, cellDiagnosticPanel]
    .filter(Boolean)
    .forEach(item => item.classList.add('hidden'));
  if (panel) panel.classList.remove('hidden');
}

function normalizeData(data) {
  const expected = Number(playerCount.value);
  const players = Array.isArray(data.players) ? data.players.slice(0, expected) : [];
  while (players.length < expected) players.push({ name: '', scores: Array(18).fill(''), confidence: Array(18).fill(null), uncertainHoles: [] });
  return {
    players: players.map(p => ({
      name: typeof p.name === 'string' ? p.name : '',
      scores: Array.from({ length: 18 }, (_, i) => validScore(p.scores?.[i])),
      confidence: Array.from({ length: 18 }, (_, i) => {
        const n = Number(p.confidence?.[i]);
        return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : null;
      }),
      uncertainHoles: [...new Set([
        ...(Array.isArray(p.uncertainHoles) ? p.uncertainHoles : []),
        ...Array.from({ length: 18 }, (_, i) => Number(p.scores?.[i]) === 1 ? i + 1 : null).filter(Boolean)
      ])]
    }))
  };
}

function validScore(value) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 7 ? n : '';
}

function renderReview(data) {
  const firstName = data.players[0]?.name?.trim() || 'Unnamed';
  cardTitle.textContent = `Team ${firstName}`;
  confirmMessage.textContent = '';
  playersEl.innerHTML = '';
  data.players.forEach((player, playerIndex) => {
    const section = document.createElement('section');
    section.className = 'player';
    const name = document.createElement('input');
    name.type = 'text';
    name.value = player.name;
    name.className = 'player-name';
    name.dataset.player = playerIndex;
    name.setAttribute('aria-label', `Player ${playerIndex + 1} name`);
    name.addEventListener('input', () => {
      if (playerIndex === 0) cardTitle.textContent = `Team ${name.value.trim() || 'Unnamed'}`;
    });
    section.appendChild(name);
    section.appendChild(makeScoreRow(player, playerIndex, 0));
    section.appendChild(makeScoreRow(player, playerIndex, 9));
    const total = document.createElement('div');
    total.className = 'total';
    total.id = `total-${playerIndex}`;
    total.textContent = `Total: ${sumScores(player.scores)}`;
    section.appendChild(total);
    playersEl.appendChild(section);
  });
}

function makeScoreRow(player, playerIndex, start) {
  const row = document.createElement('div');
  row.className = 'score-row';
  for (let i = start; i < start + 9; i++) {
    const input = document.createElement('input');
    input.type = 'text';
    input.inputMode = 'numeric';
    input.pattern = '[1-7]';
    input.maxLength = 1;
    input.autocomplete = 'off';
    input.value = player.scores[i];
    input.className = 'score-input';
    input.dataset.player = playerIndex;
    input.dataset.hole = i;
    input.setAttribute('aria-label', `Player ${playerIndex + 1}, hole ${i + 1}`);
    if (player.uncertainHoles.includes(i + 1)) input.classList.add('uncertain');
    const confidence = player.confidence?.[i];
    if (Number.isFinite(confidence)) {
      input.title = `GPT visual confidence: ${Math.round(confidence * 100)}%`;
      input.setAttribute('aria-description', `GPT visual confidence ${Math.round(confidence * 100)} percent`);
    }

    const selectCurrentScore = () => requestAnimationFrame(() => input.select());
    input.addEventListener('focus', selectCurrentScore);
    input.addEventListener('click', selectCurrentScore);
    input.addEventListener('input', () => {
      const digits = input.value.replace(/[^0-9]/g, '');
      const candidate = digits ? digits.at(-1) : '';
      input.value = /^[1-7]$/.test(candidate) ? candidate : '';
      if (input.value !== '1') input.classList.remove('uncertain');
      updateTotals(playerIndex);
    });
    input.addEventListener('change', () => {
      if (input.value === '1') {
        const confirmed = window.confirm('Confirm hole-in-one score of 1?');
        if (confirmed) input.classList.remove('uncertain');
        else {
          input.value = '';
          input.classList.add('uncertain');
          input.focus();
        }
        updateTotals(playerIndex);
      }
    });
    row.appendChild(input);
  }
  const nineTotal = document.createElement('div');
  nineTotal.className = 'nine-total';
  nineTotal.id = `nine-${playerIndex}-${start}`;
  nineTotal.textContent = sumScores(player.scores.slice(start, start + 9));
  row.appendChild(nineTotal);
  return row;
}

function collectReviewData() {
  const players = [...document.querySelectorAll('.player')].map(section => {
    const name = section.querySelector('.player-name').value.trim();
    const scores = [...section.querySelectorAll('.score-input')].map(input => validScore(input.value));
    return { name, scores, uncertainHoles: [] };
  });
  return { players };
}

function calculateBallScores(players) {
  const oneBall = [];
  const secondGame = [];
  for (let hole = 0; hole < 18; hole++) {
    const sorted = players.map(player => Number(player.scores[hole])).sort((a, b) => a - b);
    oneBall.push(sorted[0]);
    secondGame.push(players.length === 5 ? sorted[1] + sorted[2] : sorted[1]);
  }
  return { oneBall, secondGame };
}

function renderSavedCards() {
  savedCardsEl.innerHTML = '';
  if (!savedCards.length) {
    savedCardsEl.innerHTML = '<p class="empty-state">No confirmed cards yet.</p>';
    renderMatchups();
    return;
  }
  savedCards.forEach(card => {
    const item = document.createElement('article');
    item.className = 'saved-card';
    const format = card.playerCount === 5 ? '1 Ball / 2+3 Ball' : '1 Ball / 2 Ball';
    item.innerHTML = `
      <div>
        <h3>Team ${escapeHtml(teamName(card.label))}</h3>
        <p>${card.playerCount} players · ${format} · ✓ Bet card confirmed</p>
      </div>
      <div class="saved-card-actions">
        <button class="secondary view-card" type="button">View calculated card</button>
        <button class="danger remove-card" type="button" aria-label="Remove Team ${escapeHtml(teamName(card.label))}">Remove</button>
      </div>`;
    item.querySelector('.view-card').addEventListener('click', () => renderBallCard(card));
    item.querySelector('.remove-card').addEventListener('click', () => {
      if (window.confirm(`Remove Team ${teamName(card.label)} from this round?`)) {
        savedCards = savedCards.filter(saved => saved.id !== card.id);
        saveCards();
        renderSavedCards();
    renderLiveDrafts();
showPanel(roundPanel); // v7.1 startup
      }
    });
    savedCardsEl.appendChild(item);
  });
  renderMatchups();
}


function renderMatchups() {
  matchupsEl.innerHTML = '';
  if (savedCards.length < 2) {
    matchupsSection.classList.add('hidden');
    return;
  }

  matchupsSection.classList.remove('hidden');
  for (let i = 0; i < savedCards.length; i++) {
    for (let j = i + 1; j < savedCards.length; j++) {
      const cardA = savedCards[i];
      const cardB = savedCards[j];
      const item = document.createElement('article');
      item.className = 'matchup-card';
      item.innerHTML = `
        <div>
          <h3>Team ${escapeHtml(teamName(cardA.label))} vs Team ${escapeHtml(teamName(cardB.label))}</h3>
          <p>${cardA.playerCount === 5 ? '1 Ball / 2+3 Ball' : '1 Ball / 2 Ball'}</p>
        </div>
        <button class="secondary view-comparison" type="button">View match</button>`;
      item.querySelector('.view-comparison').addEventListener('click', () => renderComparison(cardA, cardB));
      matchupsEl.appendChild(item);
    }
  }
}

function renderComparison(cardA, cardB) {
  if (cardA.playerCount !== cardB.playerCount) {
    window.alert('These cards have different player counts and cannot be compared in the same game format.');
    return;
  }

  const nameA = teamName(cardA.label);
  const nameB = teamName(cardB.label);
  const secondLabel = cardA.playerCount === 5 ? '2+3 Ball' : '2 Ball';
  const oneBall = makeComparisonSection('1 Ball', cardA, cardB, cardA.ballScores.oneBall, cardB.ballScores.oneBall);
  const secondBall = makeComparisonSection(secondLabel, cardA, cardB, cardA.ballScores.secondGame, cardB.ballScores.secondGame);
  const allResults = [...oneBall.results, ...secondBall.results];
  const betsA = allResults.reduce((sum, result) => sum + (result.winner === 'A' ? result.bets : 0), 0);
  const betsB = allResults.reduce((sum, result) => sum + (result.winner === 'B' ? result.bets : 0), 0);
  const net = betsA - betsB;

  comparisonTitle.textContent = `Team ${nameA} vs Team ${nameB}`;
  comparisonContent.innerHTML = `
    ${oneBall.html}
    ${secondBall.html}
    ${makeAllDaySummary(nameA, nameB, net)}
  `;
  showPanel(comparisonPanel);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function makeComparisonSection(label, cardA, cardB, scoresA, scoresB) {
  const front = makeNineComparison('Front 9', 0, cardA, cardB, scoresA, scoresB);
  const back = makeNineComparison('Back 9', 9, cardA, cardB, scoresA, scoresB);
  return {
    html: `<section class="comparison-section">
      <h3>${label}</h3>
      ${front.html}
      ${back.html}
    </section>`,
    results: [front.result, back.result]
  };
}

function makeNineComparison(nineLabel, start, cardA, cardB, scoresA, scoresB) {
  const nameA = teamName(cardA.label);
  const nameB = teamName(cardB.label);
  const rows = [];
  const holeResults = [];

  for (let i = start; i < start + 9; i++) {
    const a = Number(scoresA[i]);
    const b = Number(scoresB[i]);
    holeResults.push(a < b ? 1 : b < a ? -1 : 0);
  }

  const result = calculateNineMatch(holeResults, nameA, nameB);

  for (let offset = 0; offset < 9; offset++) {
    const i = start + offset;
    const a = Number(scoresA[i]);
    const b = Number(scoresB[i]);
    const delta = holeResults[offset];
    const aClass = delta > 0 ? 'score-win' : delta === 0 ? 'score-tie' : '';
    const bClass = delta < 0 ? 'score-win' : delta === 0 ? 'score-tie' : '';
    const state = result.states[offset];

    rows.push(`<tr>
      <td class="hole-number">${i + 1}</td>
      <td><span class="match-score ${aClass}">${a}</span></td>
      <td><span class="match-score ${bClass}">${b}</span></td>
      <td class="running-cell"><strong>${escapeHtml(state.display)}</strong>${state.pressJustStarted ? '<span class="press-badge">Press</span>' : ''}</td>
    </tr>`);
  }

  return {
    html: `<div class="nine-comparison">
      <h4>${nineLabel}</h4>
      <div class="comparison-table-wrap">
        <table class="comparison-table">
          <thead><tr><th>Hole</th><th>Team ${escapeHtml(nameA)}</th><th>Team ${escapeHtml(nameB)}</th><th>Running</th></tr></thead>
          <tbody>${rows.join('')}</tbody>
        </table>
      </div>
      <div class="nine-result ${result.cssClass}">
        <span class="result-kicker">${nineLabel} result</span>
        <strong>${escapeHtml(result.summary)} <span class="final-state">${escapeHtml(result.finalDisplay)}</span></strong>
      </div>
    </div>`,
    result
  };
}

function calculateNineMatch(holeResults, labelA, labelB) {
  let prePressLead = 0;
  let pressStarted = false;
  let pressAfterHole = null;
  let pressStateIndex = 4; // 4 = 1-1, 5 = 2-0, 3 = 0-2
  let pressLeader = 0;
  let freshPress = false;
  const states = [];

  holeResults.forEach((delta, index) => {
    let pressJustStarted = false;

    if (!pressStarted) {
      prePressLead += delta;

      if (Math.abs(prePressLead) >= 2) {
        pressStarted = true;
        pressAfterHole = index + 1;
        pressLeader = Math.sign(prePressLead);
        pressStateIndex = pressLeader > 0 ? 5 : 3;
        freshPress = true;
        pressJustStarted = true;
      }
    } else if (delta !== 0) {
      // First loss after the press starts leaves the call at 2-0 (or 0-2).
      // After that, each won hole advances through the Colonial call sequence.
      if (freshPress && delta === -pressLeader) {
        freshPress = false;
      } else {
        pressStateIndex += delta;
        freshPress = false;
      }
    }

    states.push({
      display: pressStarted ? formatPressState(pressStateIndex) : formatSimpleLead(prePressLead),
      pressJustStarted
    });
  });

  const finalDisplay = states.at(-1)?.display || '0-0';
  const outcome = resultFromDisplay(finalDisplay, labelA, labelB);

  return {
    ...outcome,
    finalDisplay,
    pressStarted,
    pressAfterHole,
    states
  };
}

function formatSimpleLead(lead) {
  if (lead > 0) return `${lead}-0`;
  if (lead < 0) return `0-${Math.abs(lead)}`;
  return '0-0';
}

function formatPressState(index) {
  const distance = index - 4;
  if (distance === 0) return '1-1';
  if (distance > 0) return `${distance + 1}-${distance - 1}`;
  const magnitude = Math.abs(distance);
  return `${magnitude - 1}-${magnitude + 1}`;
}

function resultFromDisplay(display, labelA, labelB) {
  const [a, b] = display.split('-').map(Number);

  if (a === b) {
    return { summary: 'Jacked', cssClass: 'jacked', winner: null, bets: 0 };
  }

  if (a > b) {
    const bets = a >= 3 ? 2 : 1;
    return { summary: `Team ${labelA} (${bets} ${bets === 1 ? 'Bet' : 'Bets'})`, cssClass: 'winner-a', winner: 'A', bets };
  }

  const bets = b >= 3 ? 2 : 1;
  return { summary: `Team ${labelB} (${bets} ${bets === 1 ? 'Bet' : 'Bets'})`, cssClass: 'winner-b', winner: 'B', bets };
}

function makeAllDaySummary(nameA, nameB, net) {
  if (net === 0) {
    return `<section class="all-day-summary jacked">
      <span class="result-kicker">All day</span>
      <strong>Jacked All Day!</strong>
    </section>`;
  }

  const winner = net > 0 ? nameA : nameB;
  const bets = Math.abs(net);
  return `<section class="all-day-summary">
    <span class="result-kicker">All day</span>
    <strong>Team ${escapeHtml(winner)} wins ${bets} ${bets === 1 ? 'Bet' : 'Bets'}</strong>
  </section>`;
}

function renderBallCard(card) {
  activeBallCardId = card.id;
  const secondLabel = card.playerCount === 5 ? '2+3 Ball' : '2 Ball';
  ballCardTitle.textContent = `Team ${teamName(card.label)}`;
  ballCardContent.innerHTML = `
    <p class="help compact-help">Tap any calculated hole to see the player scores used. Use “Review original scores” to make a correction; the calculated card updates automatically.</p>
    ${makeBallSection('1 Ball', card.ballScores.oneBall, 'oneBall')}
    ${makeBallSection(secondLabel, card.ballScores.secondGame, 'secondGame')}
    <div class="player-summary">
      ${card.players.map(player => {
        const front = sumScores(player.scores.slice(0, 9));
        const back = sumScores(player.scores.slice(9, 18));
        return `<div><strong>${escapeHtml(player.name)}</strong><span>${front} · ${back} · ${front + back}</span></div>`;
      }).join('')}
    </div>`;
  ballCardContent.querySelectorAll('.ball-score-button').forEach(button => {
    button.addEventListener('click', () => showHoleAudit(card, Number(button.dataset.hole), button.dataset.game));
  });
  showPanel(ballCardPanel);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function makeBallSection(label, scores, gameKey) {
  const front = scores.slice(0, 9).reduce((sum, score) => sum + score, 0);
  const back = scores.slice(9, 18).reduce((sum, score) => sum + score, 0);
  const makeButtons = (subset, start) => subset.map((score, offset) => `<button class="ball-score-button" type="button" data-hole="${start + offset}" data-game="${gameKey}" aria-label="Review hole ${start + offset + 1}">${score}</button>`).join('');
  return `<section class="ball-section">
    <h3>${label}</h3>
    <div class="ball-row">${makeButtons(scores.slice(0, 9), 0)}<strong>${front}</strong></div>
    <div class="ball-row">${makeButtons(scores.slice(9, 18), 9)}<strong>${back}</strong></div>
  </section>`;
}

function showHoleAudit(card, holeIndex, gameKey) {
  const sorted = card.players
    .map(player => ({ name: player.name, score: Number(player.scores[holeIndex]) }))
    .sort((a, b) => a.score - b.score);
  const isFive = card.playerCount === 5;
  const gameLabel = gameKey === 'oneBall' ? '1 Ball' : (isFive ? '2+3 Ball' : '2 Ball');
  const calculation = gameKey === 'oneBall'
    ? `${sorted[0].score}`
    : isFive
      ? `${sorted[1].score} + ${sorted[2].score} = ${sorted[1].score + sorted[2].score}`
      : `${sorted[1].score}`;

  holeDialogContent.innerHTML = `
    <p class="eyebrow">Team ${escapeHtml(teamName(card.label))}</p>
    <h2>Hole ${holeIndex + 1} · ${gameLabel}</h2>
    <div class="hole-audit-list">
      ${card.players.map(player => `<div><span>${escapeHtml(player.name)}</span><strong>${player.scores[holeIndex]}</strong></div>`).join('')}
    </div>
    <div class="audit-result"><span>Calculated ${gameLabel}</span><strong>${calculation}</strong></div>
    <button id="auditEditButton" class="primary audit-edit" type="button">Review original scores</button>`;
  holeDialog.showModal();
  holeDialogContent.querySelector('#auditEditButton').addEventListener('click', () => {
    holeDialog.close();
    openCardForReview(card, holeIndex);
  });
}

function openCardForReview(card, focusHole = null) {
  editingCardId = card.id;
  activeBallCardId = card.id;
  imageDataUrl = card.photoDataUrl || '';
  currentData = {
    players: card.players.map(player => ({
      name: player.name,
      scores: [...player.scores],
      uncertainHoles: []
    }))
  };
  playerCount.value = String(card.playerCount);
  renderReview(currentData);
  confirmButton.textContent = 'Save corrections';
  enlargeButton.disabled = !imageDataUrl;
  enlargeButton.textContent = imageDataUrl ? 'View photo' : 'Photo unavailable';
  showPanel(reviewPanel);
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (focusHole !== null) {
    requestAnimationFrame(() => {
      const target = document.querySelector(`.score-input[data-hole="${focusHole}"]`);
      if (target) { target.scrollIntoView({ behavior: 'smooth', block: 'center' }); target.focus(); }
    });
  }
}


function updateTotals(playerIndex) {
  const section = playersEl.children[playerIndex];
  const scores = [...section.querySelectorAll('.score-input')].map(input => validScore(input.value));
  document.querySelector(`#nine-${playerIndex}-0`).textContent = sumScores(scores.slice(0, 9));
  document.querySelector(`#nine-${playerIndex}-9`).textContent = sumScores(scores.slice(9, 18));
  document.querySelector(`#total-${playerIndex}`).textContent = `Total: ${sumScores(scores)}`;
}

function sumScores(scores) {
  if (scores.some(score => score === '')) return '—';
  return scores.reduce((sum, score) => sum + Number(score), 0);
}

function resetUpload(options = {}) {
  currentData = null;
  imageDataUrl = '';
  if (!options.keepEditing) editingCardId = null;
  cameraInput.value = '';
  libraryInput.value = '';
  preview.src = '';
  preview.classList.add('hidden');
  readButton.disabled = true;
  status.textContent = '';
  confirmMessage.textContent = '';
  playersEl.innerHTML = '';
  confirmButton.textContent = 'Confirm card';
  enlargeButton.disabled = false;
  enlargeButton.textContent = 'View photo';
}

function loadCards() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCards() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedCards));
  } catch (error) {
    // Scorecard photos can exceed browser storage. Preserve scores/results even if photos cannot persist.
    const withoutPhotos = savedCards.map(card => ({ ...card, photoDataUrl: '' }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(withoutPhotos));
  }
}

function teamName(label) {
  const first = String(label || '').trim().split(/\s+/)[0];
  return first || 'Unnamed';
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });
}

function resizeImage(file, maxDimension, quality) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read the image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('The selected file is not a readable image.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}


document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('input[type="file"]').forEach((input) => {
    if (input.dataset.v18CleanStateHook) return;
    input.dataset.v18CleanStateHook = '1';
    input.addEventListener('click', clearPreviousOcrState);
    input.addEventListener('change', clearPreviousOcrState);
  });
});

backFromRawButton?.addEventListener('click', () => showPanel(uploadPanel));
continueFromRawButton?.addEventListener('click', () => {
  if (!pendingRawPayload) return;
  currentData = normalizeData(pendingRawPayload);
  renderReview(currentData);
  showPanel(reviewPanel);
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('input[type="file"]').forEach((input) => {
    if (input.dataset.v20CleanPlayerPipeline) return;
    input.dataset.v20CleanPlayerPipeline = '1';
    input.addEventListener('click', clearAllPriorCardStateV20);
    input.addEventListener('change', clearAllPriorCardStateV20);
  });
});

document.addEventListener('DOMContentLoaded', () => {
  const addV21Banner = () => {
    const review = document.querySelector('#review, #reviewScreen, #review-screen');
    if (!review || review.querySelector('.v21-diagnostic-note')) return;
    const note = document.createElement('div');
    note.className = 'v21-diagnostic-note';
    note.textContent = 'v2.1 test: each hole is treated as an independent one-digit read. Unclear holes should stay blank instead of being guessed.';
    note.style.cssText = 'margin:12px 0;padding:10px 12px;border-radius:10px;background:#eef4f8;font-weight:600;font-size:14px;';
    review.prepend(note);
  };
  const observer = new MutationObserver(addV21Banner);
  observer.observe(document.body, {subtree:true, childList:true});
  addV21Banner();
});

document.addEventListener('DOMContentLoaded', () => {
  const addV22 = () => {
    const review = document.querySelector('#review, #reviewScreen, #review-screen');
    if (!review || review.querySelector('.v22-diagnostic-note')) return;
    const note = document.createElement('div');
    note.className = 'v22-diagnostic-note';
    note.textContent = 'v2.2 test: true per-hole image crops. Each hole should be read from its own isolated score box.';
    note.style.cssText = 'margin:12px 0;padding:10px 12px;border-radius:10px;background:#eef4f8;font-weight:600;font-size:14px;';
    review.prepend(note);
  };
  const observer = new MutationObserver(addV22);
  observer.observe(document.body, {subtree:true, childList:true});
  addV22();
});


function renderCellDiagnostics(payload) {
  pendingCellDiagnosticPayload = payload;
  if (!cellDiagnosticPlayers) return;
  cellDiagnosticPlayers.innerHTML = '';

  const debug = payload?.debug || {};
  const failure = debug.parseFailure;

  if (failure) {
    cellDiagnosticMeta.textContent =
      `PARSE FAILURE STAGE: ${failure.stage || 'unknown'}. ` +
      `This is the exact GPT-5.6 response received before parsing failed.`;

    const stage = document.createElement('h3');
    stage.textContent = `Failed during: ${failure.stage || 'unknown stage'}`;

    const parser = document.createElement('p');
    parser.className = 'help';
    parser.textContent = `Parser error: ${failure.parserError || 'unknown'}`;

    const label = document.createElement('p');
    label.style.fontWeight = '800';
    label.textContent = 'RAW GPT-5.6 RESPONSE';

    const pre = document.createElement('pre');
    pre.className = 'raw-diagnostic-response';
    pre.textContent = failure.rawResponse || '(empty response)';

    cellDiagnosticPlayers.append(stage, parser, label, pre);

    if (continueFromCellDiagnosticButton) {
      continueFromCellDiagnosticButton.disabled = true;
      continueFromCellDiagnosticButton.textContent = 'No scores to review';
    }
    return;
  }

  if (continueFromCellDiagnosticButton) {
    continueFromCellDiagnosticButton.disabled = false;
    continueFromCellDiagnosticButton.textContent = 'Review GPT-5.6 scores';
  }

  if (debug.semanticMode) {
    cellDiagnosticMeta.textContent =
      'v7.1 photo diagnostic: the v6.1 GPT-5.6 Sol single read parsed successfully. No reading algorithm was changed.';
    return;
  }

  cellDiagnosticMeta.textContent = 'No semantic diagnostic information was returned.';
}

backFromCellDiagnosticButton?.addEventListener('click', () => showPanel(uploadPanel));

continueFromCellDiagnosticButton?.addEventListener('click', () => {
  if (!pendingRawPayload) return;
  currentData = normalizeData(pendingRawPayload);
  renderReview(currentData);
  showPanel(reviewPanel);
  window.scrollTo({ top: 0, behavior: 'smooth' });
});






window.addEventListener('error', (event) => {
  try {
    if (roundPanel) {
      roundPanel.classList.remove('hidden');
    }
    const existing = document.querySelector('#startupError');
    if (!existing && roundPanel) {
      const p = document.createElement('p');
      p.id = 'startupError';
      p.className = 'status';
      p.textContent = `App startup error: ${event.message || 'unknown JavaScript error'}`;
      roundPanel.prepend(p);
    }
  } catch (_) {}
});

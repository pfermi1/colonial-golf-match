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
const sharedHomePanel = document.querySelector('#sharedHomePanel');
const sharedCreatePanel = document.querySelector('#sharedCreatePanel');
const sharedJoinPanel = document.querySelector('#sharedJoinPanel');
const sharedMatchPanel = document.querySelector('#sharedMatchPanel');
const sharedClaimPanel = document.querySelector('#sharedClaimPanel');
const createSharedMatchButton = document.querySelector('#createSharedMatchButton');
const joinSharedMatchButton = document.querySelector('#joinSharedMatchButton');
const cancelSharedCreateButton = document.querySelector('#cancelSharedCreateButton');
const cancelSharedJoinButton = document.querySelector('#cancelSharedJoinButton');
const createSharedMatchNowButton = document.querySelector('#createSharedMatchNowButton');
const joinSharedMatchNowButton = document.querySelector('#joinSharedMatchNowButton');
const sharedPlayerCount = document.querySelector('#sharedPlayerCount');
const sharedGameType = document.querySelector('#sharedGameType');
const sharedTeamCount = document.querySelector('#sharedTeamCount');
const sharedCreateMessage = document.querySelector('#sharedCreateMessage');
const sharedJoinCode = document.querySelector('#sharedJoinCode');
const sharedJoinMessage = document.querySelector('#sharedJoinMessage');
const sharedMatchTitle = document.querySelector('#sharedMatchTitle');
const sharedMatchMeta = document.querySelector('#sharedMatchMeta');
const sharedMatchCode = document.querySelector('#sharedMatchCode');
const sharedTeams = document.querySelector('#sharedTeams');
const sharedLiveComparisons = document.querySelector('#sharedLiveComparisons');
const refreshSharedMatchButton = document.querySelector('#refreshSharedMatchButton');
const cancelSharedMatchButton = document.querySelector('#cancelSharedMatchButton');
const leaveSharedMatchButton = document.querySelector('#leaveSharedMatchButton');
const sharedMatchMessage = document.querySelector('#sharedMatchMessage');
const resumeSharedMatch = document.querySelector('#resumeSharedMatch');
const sharedClaimTitle = document.querySelector('#sharedClaimTitle');
const sharedClaimCode = document.querySelector('#sharedClaimCode');
const sharedClaimDate = document.querySelector('#sharedClaimDate');
const sharedClaimNames = document.querySelector('#sharedClaimNames');
const claimSharedTeamButton = document.querySelector('#claimSharedTeamButton');
const cancelSharedClaimButton = document.querySelector('#cancelSharedClaimButton');
const sharedClaimMessage = document.querySelector('#sharedClaimMessage');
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
const completedMatchPanel = document.querySelector('#completedMatchPanel');
const completedMatchTitle = document.querySelector('#completedMatchTitle');
const completedMatchMeta = document.querySelector('#completedMatchMeta');
const completedMatchTeams = document.querySelector('#completedMatchTeams');
const completedMatchResults = document.querySelector('#completedMatchResults');
const completedMatchHomeButton = document.querySelector('#completedMatchHomeButton');
const deleteCompletedMatchButton = document.querySelector('#deleteCompletedMatchButton');
const completedMatchMessage = document.querySelector('#completedMatchMessage');
let returnFromCardToCompleted = false;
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
const SHARED_SESSION_KEY = 'colonialSharedMatchV72';
const SHARED_MATCHES_KEY = 'colonialSharedKnownMatchesV74';
let sharedSession = loadSharedSession();
let knownSharedMatches = loadKnownSharedMatches();
let sharedState = null;
let sharedPollTimer = null;
let sharedRefreshSequence = 0;
let pendingSharedClaimSlot = null;
let sharedSyncTimer = null;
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
renderSharedResume();
refreshSharedGameOptions();
showPanel(sharedHomePanel);
QuotaUI.openRosterLink();
window.addEventListener('hashchange', QuotaUI.openRosterLink);



// --- Version 7.2: shared-match foundation -----------------------------------
function normalizedGameType(gameType, playerCount) {
  if (gameType === 'one_two' || gameType === 'one_two_plus_three') return gameType;
  return Number(playerCount) === 5 ? 'one_two_plus_three' : 'one_two';
}
function gameDisplayName(gameType, playerCount) {
  if (gameType === 'quota') return 'Quota';
  return normalizedGameType(gameType, playerCount) === 'one_two_plus_three' ? '1 / 2+3 Ball' : '1 / 2 Ball';
}
function secondGameLabel(gameType, playerCount) {
  return normalizedGameType(gameType, playerCount) === 'one_two_plus_three' ? '2+3 Ball' : '2 Ball';
}
function refreshSharedGameOptions() {
  if (!sharedGameType || !sharedPlayerCount) return;
  const game = sharedGameType.value;
  const isQuota = game === 'quota';
  sharedPlayerCount.closest('label').classList.toggle('hidden', isQuota);
  sharedTeamCount.closest('label').classList.toggle('hidden', isQuota);
  const fourPlayers = sharedPlayerCount.querySelector('option[value="4"]');
  fourPlayers.disabled = game === 'one_two_plus_three';
  if (fourPlayers.disabled) sharedPlayerCount.value = '5';
  createSharedMatchNowButton.textContent = isQuota ? 'Set up Quota' : 'Create match code';
}

function loadKnownSharedMatches() {
  try {
    const raw = JSON.parse(localStorage.getItem(SHARED_MATCHES_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch (_) { return []; }
}
function saveKnownSharedMatches() {
  try { localStorage.setItem(SHARED_MATCHES_KEY, JSON.stringify(knownSharedMatches)); } catch (_) {}
}
function upsertKnownSharedMatch(match, extra={}) {
  if (!match?.code) return;
  const code=String(match.code);
  const existing=knownSharedMatches.find(x=>String(x.code)===code) || {};
  const next={...existing,...extra,code,createdAt:match.createdAt||existing.createdAt||new Date().toISOString(),teamCount:match.teamCount??existing.teamCount,playerCount:match.playerCount??existing.playerCount,gameType:match.gameType||existing.gameType||normalizedGameType(null,match.playerCount??existing.playerCount),lastOpenedAt:new Date().toISOString()};
  const idx=knownSharedMatches.findIndex(x=>String(x.code)===code);
  if(idx>=0) knownSharedMatches[idx]=next; else knownSharedMatches.unshift(next);
  knownSharedMatches.sort((a,b)=>String(b.lastOpenedAt||b.createdAt).localeCompare(String(a.lastOpenedAt||a.createdAt)));
  saveKnownSharedMatches();
  renderSharedResume();
}
function rememberCurrentSharedMatch() {
  if(!sharedState?.match) return;
  upsertKnownSharedMatch(sharedState.match,{complete:sharedMatchIsComplete()});
}

function loadSharedSession() {
  try { return JSON.parse(localStorage.getItem(SHARED_SESSION_KEY) || 'null'); } catch (_) { return null; }
}
function saveSharedSession() {
  try { localStorage.setItem(SHARED_SESSION_KEY, JSON.stringify(sharedSession)); } catch (_) {}
  if(sharedSession?.code){ const m=knownSharedMatches.find(x=>String(x.code)===String(sharedSession.code)); if(m){m.captains=sharedSession.captains||{}; m.ownerToken=sharedSession.ownerToken||m.ownerToken||''; saveKnownSharedMatches();} }
  renderSharedResume();
}
function renderSharedResume() {
  if (!resumeSharedMatch) return;
  resumeSharedMatch.innerHTML='';
  if (!knownSharedMatches.length) {
    resumeSharedMatch.classList.add('hidden');
    return;
  }
  resumeSharedMatch.classList.remove('hidden');
  const heading=document.createElement('div'); heading.className='known-match-heading'; heading.textContent='Your matches'; resumeSharedMatch.appendChild(heading);
  knownSharedMatches.forEach(match=>{
    const btn=document.createElement('button'); btn.type='button'; btn.className='known-match-button';
    const kind=match.complete?'Completed Match':'Resume Match';
    btn.innerHTML=`<span class="resume-kind">${kind}</span><strong>${escapeHtml(gameDisplayName(match.gameType,match.playerCount))}</strong><span>${escapeHtml(formatMatchDate(match.createdAt))}</span><span>Match ${escapeHtml(String(match.code))}</span>`;
    btn.addEventListener('click',()=>openSharedMatch(String(match.code)));
    resumeSharedMatch.appendChild(btn);
  });
}

createSharedMatchButton?.addEventListener('click', () => { sharedCreateMessage.textContent=''; refreshSharedGameOptions(); showPanel(sharedCreatePanel); });
sharedGameType?.addEventListener('change', refreshSharedGameOptions);
joinSharedMatchButton?.addEventListener('click', () => { sharedJoinMessage.textContent=''; sharedJoinCode.value=''; showPanel(sharedJoinPanel); setTimeout(()=>sharedJoinCode?.focus(),0); });
cancelSharedCreateButton?.addEventListener('click', () => showPanel(sharedHomePanel));
cancelSharedJoinButton?.addEventListener('click', () => showPanel(sharedHomePanel));
leaveSharedMatchButton?.addEventListener('click', () => { stopSharedPolling(); renderSharedResume(); showPanel(sharedHomePanel); });
refreshSharedMatchButton?.addEventListener('click', () => refreshSharedMatch().catch(() => {}));

function forgetKnownSharedMatch(code) {
  const target=String(code||'');
  knownSharedMatches=knownSharedMatches.filter(match=>String(match.code)!==target);
  saveKnownSharedMatches();
  liveDrafts=liveDrafts.filter(draft=>String(draft.matchCode||draft.shared?.code||'')!==target);
  saveLiveDrafts();
  if(sharedSession?.code===target){ sharedSession=null; sharedState=null; try{localStorage.removeItem(SHARED_SESSION_KEY);}catch(_){} }
  renderLiveDrafts(); renderSharedResume();
}

cancelSharedMatchButton?.addEventListener('click', async () => {
  const code=String(sharedState?.match?.code||sharedSession?.code||'');
  if(!code || !sharedSession?.ownerToken) return;
  const ok=window.confirm(`Cancel Match ${code}?\n\nThis permanently removes this unfinished match and all scores from every phone. This cannot be undone.`);
  if(!ok) return;
  cancelSharedMatchButton.disabled=true;
  sharedMatchMessage.textContent='Canceling match for everyone...';
  try {
    await sharedApi({action:'cancel',code,ownerToken:sharedSession.ownerToken});
    stopSharedPolling(); forgetKnownSharedMatch(code); showPanel(sharedHomePanel);
  } catch(error) {
    sharedMatchMessage.textContent=error.message;
  } finally { cancelSharedMatchButton.disabled=false; }
});
cancelSharedClaimButton?.addEventListener('click', () => { renderSharedMatch(); showPanel(sharedMatchPanel); });

function openCreatedSharedMatch(state) {
  sharedSession = { code: state.match.code, captains: {}, ownerToken: state.ownerToken || '' };
  sharedState = state;
  upsertKnownSharedMatch(state.match, { complete: false, ownerToken: sharedSession.ownerToken, captains: {} });
  saveSharedSession();
  showPanel(sharedMatchPanel);
  renderSharedMatch();
  startSharedPolling();
}

createSharedMatchNowButton?.addEventListener('click', async () => {
  if (sharedGameType.value === 'quota') { QuotaUI.openSetup(); return; }
  sharedCreateMessage.textContent = 'Creating shared match...';
  createSharedMatchNowButton.disabled = true;
  try {
    const state = await sharedApi({ action:'create', playerCount:Number(sharedPlayerCount.value), teamCount:Number(sharedTeamCount.value), gameType:sharedGameType.value });
    openCreatedSharedMatch(state);
  } catch (error) { sharedCreateMessage.textContent = error.message; }
  finally { createSharedMatchNowButton.disabled = false; }
});

joinSharedMatchNowButton?.addEventListener('click', async () => {
  const code = String(sharedJoinCode.value || '').replace(/\D/g,'').slice(0,4);
  if (code.length !== 4) { sharedJoinMessage.textContent='Enter the 4-digit match code.'; return; }
  sharedJoinMessage.textContent='Opening match...';
  try {
    const remembered=knownSharedMatches.find(x=>String(x.code)===code);
    const state = await sharedApi({ action:'state', code, captains: remembered?.captains, ownerToken: remembered?.ownerToken });
    const rememberedCaptains=remembered?.captains || {};
    const participating=state.teams.some(team => Boolean(rememberedCaptains[team.id]));
    const allClaimed=state.teams.length>0 && state.teams.every(team => team.claimed);
    if (allClaimed && !participating && !(state.match.gameType === 'quota' && remembered?.ownerToken)) {
      sharedJoinMessage.textContent=`All teams have been claimed for Match ${code}.`;
      return;
    }
    if (!sharedSession || sharedSession.code !== code) sharedSession = { code, captains: rememberedCaptains, ownerToken: remembered?.ownerToken || '' };
    saveSharedSession();
    sharedState = state;
    upsertKnownSharedMatch(state.match,{complete:sharedMatchIsComplete(),captains:sharedSession.captains||{}});
    showPanel(sharedMatchPanel);
    renderSharedMatch();
    if (!sharedMatchIsComplete()) startSharedPolling();
  } catch (error) { sharedJoinMessage.textContent=error.message; }
});

async function openSharedMatch(code) {
  stopSharedPolling();
  if (!sharedSession || sharedSession.code !== String(code)) { const remembered=knownSharedMatches.find(x=>String(x.code)===String(code)); sharedSession = { code:String(code), captains:remembered?.captains || {}, ownerToken:remembered?.ownerToken || '' }; }
  saveSharedSession();
  sharedTeams.replaceChildren();
  showPanel(sharedMatchPanel);
  sharedMatchMessage.textContent='Loading shared match...';
  try { await refreshSharedMatch(); if (sharedSession?.code === String(code) && !sharedMatchIsComplete()) startSharedPolling(); }
  catch (error) { sharedMatchMessage.textContent=error.message; }
}

async function refreshSharedMatch() {
  if (!sharedSession?.code) return;
  const code=String(sharedSession.code);
  const sequence = ++sharedRefreshSequence;
  try {
    const session = sharedSession;
    const state = await sharedApi({ action:'state', code, captains: session.captains, ownerToken: session.ownerToken });
    if (sequence !== sharedRefreshSequence || sharedSession !== session || (state.match.gameType === 'quota' && sharedMatchPanel.classList.contains('hidden'))) return;
    sharedState = state;
    upsertKnownSharedMatch(state.match,{complete:sharedMatchIsComplete(),captains:sharedSession?.captains||{},ownerToken:sharedSession?.ownerToken||''});
    renderSharedMatch();
    sharedMatchMessage.textContent='';
  } catch(error) {
    if (sequence !== sharedRefreshSequence || sharedSession?.code !== code) return;
    if(/match code not found/i.test(String(error?.message||''))){
      stopSharedPolling(); forgetKnownSharedMatch(code); showPanel(sharedHomePanel); return;
    }
    sharedMatchMessage.textContent = error.message;
    throw error;
  }
}

function startSharedPolling() {
  stopSharedPolling();
  sharedPollTimer = setInterval(() => {
    if (!sharedMatchPanel?.classList.contains('hidden')) refreshSharedMatch().catch(()=>{});
  }, 5000);
}
function stopSharedPolling() { if (sharedPollTimer) clearInterval(sharedPollTimer); sharedPollTimer=null; }

function formatMatchDate(value) {
  const d = value ? new Date(value) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function sharedDisplayTeamName(team) {
  const first = Array.isArray(team?.playerNames) ? String(team.playerNames[0] || '').trim() : '';
  return first || String(team?.teamName || '').trim() || 'Open team';
}


function sharedMatchIsComplete() {
  return Boolean(sharedState?.teams?.length) && sharedState.teams.every(team => team.claimed && team.confirmed);
}

// A captain’s private card is used for editing. Live comparisons use the shared holes only.
function sharedScoredTeams(state) {
  if (state.teams.every(team => team.confirmed)) return state.teams;
  const visible = new Set(state.sharedHoles || []);
  return state.teams.map(team => ({
    ...team,
    scores: team.scores.map(row => row.map((score, hole) => visible.has(hole) ? score : null))
  }));
}

function completedPairResult(aTeam,bTeam,playerCount,gameType=sharedState?.match?.gameType) {
  const a=sharedTeamCard(aTeam,playerCount,gameType), b=sharedTeamCard(bTeam,playerCount,gameType);
  const nameA=sharedDisplayTeamName(aTeam), nameB=sharedDisplayTeamName(bTeam);
  const games=[
    {label:'1 Ball Front 9',a:a.ballScores.oneBall.slice(0,9),b:b.ballScores.oneBall.slice(0,9)},
    {label:'1 Ball Back 9',a:a.ballScores.oneBall.slice(9),b:b.ballScores.oneBall.slice(9)},
    {label:`${secondGameLabel(gameType,playerCount)} Front 9`,a:a.ballScores.secondGame.slice(0,9),b:b.ballScores.secondGame.slice(0,9)},
    {label:`${secondGameLabel(gameType,playerCount)} Back 9`,a:a.ballScores.secondGame.slice(9),b:b.ballScores.secondGame.slice(9)}
  ];
  let betsA=0,betsB=0;
  const rows=games.map(g=>{
    const deltas=g.a.map((v,i)=>Number(v)<Number(g.b[i])?1:Number(g.b[i])<Number(v)?-1:0);
    const r=calculateNineMatch(deltas,nameA,nameB);
    if(r.winner==='A') betsA+=r.bets;
    if(r.winner==='B') betsB+=r.bets;
    const text=!r.winner?'Jacked':`${r.finalDisplay} Team ${r.winner==='A'?nameA:nameB}`;
    return {label:g.label,state:r.finalDisplay,text};
  });
  return {a,b,nameA,nameB,betsA,betsB,net:betsA-betsB,rows};
}

function renderCompletedMatchSummary() {
  if(!sharedState?.match) return;
  upsertKnownSharedMatch(sharedState.match,{complete:true,captains:sharedSession?.captains||{}});
  const match=sharedState.match, playerCount=match.playerCount, gameType=match.gameType;
  const betValue=match.teamCount===2?10:5;
  completedMatchTitle.textContent=`Match ${match.code}`;
  completedMatchMeta.innerHTML=`<strong>${escapeHtml(formatMatchDate(match.createdAt))}</strong><br>${match.teamCount} teams · ${playerCount} players per team · $${betValue} per bet per man`;
  if (completedMatchMessage) completedMatchMessage.textContent='';
  if (deleteCompletedMatchButton) deleteCompletedMatchButton.classList.toggle('hidden', !Boolean(sharedSession?.ownerToken));
  completedMatchTeams.innerHTML='';
  sharedState.teams.forEach(team=>{
    const card=sharedTeamCard(team,playerCount,gameType);
    const item=document.createElement('article'); item.className='shared-team-card confirmed';
    const totals=card.players.map(p=>`${escapeHtml(p.name)} ${sumScores(p.scores)}`).join(' · ');
    item.innerHTML=`<div class="shared-team-main"><span class="eyebrow">Confirmed card</span><h3>Team ${escapeHtml(sharedDisplayTeamName(team))}</h3><p>${totals}</p></div><div class="saved-card-actions"><button class="secondary view-team-card" type="button">${escapeHtml(gameDisplayName(gameType,playerCount).replace('1 / ','View 1 Ball / '))}</button></div>`;
    item.querySelector('.view-team-card').addEventListener('click',()=>{returnFromCardToCompleted=true;renderBallCard(card);});
    completedMatchTeams.appendChild(item);
  });
  completedMatchResults.innerHTML='';
  const heading=document.createElement('div'); heading.className='mini-section-heading'; heading.innerHTML='<span class="eyebrow">Final results</span><strong>Bets & settlement</strong>'; completedMatchResults.appendChild(heading);
  for(let i=0;i<sharedState.teams.length;i++) for(let j=i+1;j<sharedState.teams.length;j++){
    const r=completedPairResult(sharedState.teams[i],sharedState.teams[j],playerCount,gameType);
    const net=Math.abs(r.net), winner=r.net>0?r.nameA:r.nameB, loser=r.net>0?r.nameB:r.nameA;
    const settlement=r.net===0?'No money owed — Jacked All Day':`Team ${escapeHtml(loser)} owes Team ${escapeHtml(winner)} $${net*betValue} per man`;
    const item=document.createElement('article'); item.className='shared-comparison-card completed-summary-card';
    item.innerHTML=`<h3>Team ${escapeHtml(r.nameA)} vs Team ${escapeHtml(r.nameB)}</h3>
      <div class="completed-result-rows">${r.rows.map(x=>`<div><span>${escapeHtml(x.label)}</span><strong>${escapeHtml(x.state)} · ${escapeHtml(x.text)}</strong></div>`).join('')}</div>
      <div class="all-day-summary ${r.net===0?'jacked':''}"><span class="result-kicker">All day</span><strong>${r.net===0?'Jacked All Day!':`Team ${escapeHtml(winner)} wins ${net} ${net===1?'bet':'bets'} net`}</strong></div>
      <div class="settlement-box"><span>Settlement</span><strong>${settlement}</strong></div>
      <button class="secondary full-width view-final-detail" type="button">View final match</button>`;
    item.querySelector('.view-final-detail').addEventListener('click',()=>renderComparison(r.a,r.b));
    completedMatchResults.appendChild(item);
  }
  showPanel(completedMatchPanel); stopSharedPolling(); window.scrollTo({top:0,behavior:'smooth'});
}

function renderSharedMatch() {
  if (!sharedState?.match || !sharedTeams) return;
  if (sharedState.match.gameType === 'quota') { QuotaUI.renderMatch(sharedState); return; }
  if (sharedLiveComparisons.nextElementSibling !== refreshSharedMatchButton) {
    sharedLiveComparisons.after(refreshSharedMatchButton);
  }
  if (sharedMatchIsComplete()) { renderCompletedMatchSummary(); return; }
  const match = sharedState.match;
  const secondLabel = secondGameLabel(match.gameType,match.playerCount);
  sharedMatchTitle.textContent = `${match.teamCount}-team match`;
  sharedMatchMeta.textContent = `${match.playerCount} players per team · ${gameDisplayName(match.gameType,match.playerCount)}`;
  sharedMatchCode.textContent = match.code;
  if (cancelSharedMatchButton) {
    const canCancel = Boolean(sharedSession?.ownerToken) && !sharedMatchIsComplete();
    cancelSharedMatchButton.classList.toggle('hidden', !canCancel);
  }
  sharedTeams.innerHTML = '';

  sharedState.teams.forEach(team => {
    const mine = Boolean(sharedSession?.captains?.[team.id]);
    const item = document.createElement('article');
    item.className = `shared-team-card ${team.confirmed ? 'confirmed' : ''}`;
    const through = sharedTeamThrough(team, match.playerCount);
    const status = !team.claimed ? 'Waiting for team' : team.confirmed ? '✓ Confirmed' : `Live · through ${through}`;
    const playerText = team.playerNames?.length ? team.playerNames.join(', ') : `Team slot ${team.slotNumber}`;
    item.innerHTML = `<div class="shared-team-main"><span class="eyebrow">Team ${team.slotNumber}</span><h3>${escapeHtml(team.claimed ? sharedDisplayTeamName(team) : 'Open team')}</h3><p>${escapeHtml(playerText)}</p><strong class="shared-team-status">${status}</strong></div><div class="saved-card-actions"></div>`;
    const actions=item.querySelector('.saved-card-actions');
    if (!team.claimed) {
      const claim=document.createElement('button'); claim.type='button'; claim.className='primary'; claim.textContent='Claim team'; claim.addEventListener('click',()=>openSharedClaim(team.slotNumber)); actions.appendChild(claim);
    } else if (mine && !team.confirmed) {
      const score=document.createElement('button'); score.type='button'; score.className='primary'; score.textContent='Score my team'; score.addEventListener('click',()=>openSharedTeamForScoring(team)); actions.appendChild(score);
    } else if (mine && team.confirmed) {
      const badge=document.createElement('span'); badge.className='captain-badge'; badge.textContent='My team · locked'; actions.appendChild(badge);
    } else {
      const badge=document.createElement('span'); badge.className='captain-badge'; badge.textContent=team.confirmed?'Confirmed':'Scoring assigned'; actions.appendChild(badge);
    }
    sharedTeams.appendChild(item);
  });
  renderSharedLiveComparisons();
}

function openSharedClaim(slotNumber) {
  pendingSharedClaimSlot = slotNumber;
  const count=sharedState.match.playerCount;
  sharedClaimTitle.textContent=`Team ${slotNumber}`;
  if(sharedClaimCode) sharedClaimCode.textContent=sharedState.match.code;
  if(sharedClaimDate) sharedClaimDate.textContent=formatMatchDate(sharedState.match.createdAt);
  sharedClaimNames.innerHTML=''; sharedClaimMessage.textContent='';
  for (let i=0;i<count;i++) {
    const label=document.createElement('label'); label.className='field';
    label.innerHTML=`<span>Player ${i+1}${i===0?' — team name':''}</span><input class="shared-claim-name" autocomplete="off" placeholder="Enter player name">`;
    sharedClaimNames.appendChild(label);
  }
  showPanel(sharedClaimPanel);
}

claimSharedTeamButton?.addEventListener('click', async () => {
  const names=[...sharedClaimNames.querySelectorAll('.shared-claim-name')].map(x=>x.value.trim());
  if (names.some(n=>!n)) { sharedClaimMessage.textContent='Enter every player.'; return; }
  const teamNameValue=names[0];
  claimSharedTeamButton.disabled=true; sharedClaimMessage.textContent='Claiming team...';
  try {
    const result=await sharedApi({action:'claim',code:sharedState.match.code,slotNumber:pendingSharedClaimSlot,teamName:teamNameValue,playerNames:names});
    sharedSession.captains[result.team.id]=result.captainToken; saveSharedSession(); upsertKnownSharedMatch(sharedState.match,{captains:sharedSession.captains||{},complete:false});
    await refreshSharedMatch();
    openSharedTeamForScoring(result.team);
  } catch(error) { sharedClaimMessage.textContent=error.message; }
  finally { claimSharedTeamButton.disabled=false; }
});

function openSharedTeamForScoring(team) {
  const count=sharedState.match.playerCount;
  const scores=Array.isArray(team.scores)&&team.scores.length===count ? team.scores : team.playerNames.map(()=>Array(18).fill(null));
  let draft=liveDrafts.find(d=>d.sharedTeamId===team.id);
  if (!draft) {
    draft={id:`shared-${team.id}`,shared:true,matchCode:sharedState.match.code,sharedTeamId:team.id,playerCount:count,gameType:normalizedGameType(sharedState.match.gameType,count),players:team.playerNames.map((name,i)=>({name,scores:Array.from({length:18},(_,h)=>scores?.[i]?.[h]??'')})),currentHole:team.currentHole||0,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
    liveDrafts.push(draft);
  } else {
    draft.players=team.playerNames.map((name,i)=>({name,scores:Array.from({length:18},(_,h)=>scores?.[i]?.[h]??draft.players?.[i]?.scores?.[h]??'')}));
    draft.currentHole=team.currentHole||draft.currentHole||0;
    draft.gameType=normalizedGameType(sharedState.match.gameType,count);
  }
  saveLiveDrafts(); openLiveDraft(draft.id);
}

function scheduleSharedTeamSync(draft) {
  clearTimeout(sharedSyncTimer);
  sharedSyncTimer=setTimeout(()=>syncSharedTeamDraft(draft).catch(error=>{ if(liveEntryMessage) liveEntryMessage.textContent=`Shared save failed: ${error.message}`; }),350);
}
async function syncSharedTeamDraft(draft) {
  const token=sharedSession?.captains?.[draft.sharedTeamId];
  if (!token) throw new Error('Captain key missing on this phone.');
  await sharedApi({action:'update',code:draft.matchCode,teamId:draft.sharedTeamId,captainToken:token,currentHole:draft.currentHole,scores:draft.players.map(p=>p.scores.map(v=>v===''?null:Number(v)))});
}

async function confirmSharedTeamDraft(draft, card) {
  const token=sharedSession?.captains?.[draft.sharedTeamId];
  if (!token) throw new Error('Captain key missing on this phone.');
  confirmBetCardButton.disabled=true; betVerifyMessage.textContent='Confirming team to the shared match...';
  const result=await sharedApi({action:'confirm',code:draft.matchCode,teamId:draft.sharedTeamId,captainToken:token,currentHole:17,verified:true,scores:draft.players.map(p=>p.scores.map(Number))});
  card.sharedMatchCode=draft.matchCode; card.sharedTeamId=draft.sharedTeamId; card.gameType=normalizedGameType(draft.gameType,draft.playerCount); savedCards.push(card); saveCards();
  liveDrafts=liveDrafts.filter(item=>item.id!==draft.id); saveLiveDrafts(); activeLiveDraftId=null; pendingBetVerifyDraftId=null;
  sharedState=result.state; renderLiveDrafts(); renderSavedCards(); renderSharedMatch(); showPanel(sharedMatchPanel); startSharedPolling(); window.scrollTo({top:0,behavior:'smooth'});
}

function sharedTeamThrough(team, playerCount) {
  if (!Array.isArray(team.scores)||team.scores.length!==playerCount) return 0;
  let through=0;
  for(let h=0;h<18;h++){ if(team.scores.every(row=>Number.isInteger(Number(row?.[h]))&&Number(row[h])>=1&&Number(row[h])<=7)) through=h+1; else break; }
  return through;
}
function sharedTeamCard(team, playerCount, gameType=sharedState?.match?.gameType) {
  if (!team.claimed) return null;
  const players=team.playerNames.map((name,i)=>({name,scores:Array.from({length:18},(_,h)=>{const v=team.scores?.[i]?.[h];return v===null||v===undefined?'':Number(v);})}));
  return {id:team.id,label:players[0]?.name||team.teamName||`Team ${team.slotNumber}`,playerCount,gameType:normalizedGameType(gameType,playerCount),players,ballScores:calculatePartialBallScores(players,gameType)};
}
function calculatePartialBallScores(players, gameType) {
  const oneBall=Array(18).fill(null), secondGame=Array(18).fill(null);
  for(let h=0;h<18;h++){ const vals=players.map(p=>p.scores[h]); if(vals.some(v=>v==='')) continue; const sorted=vals.map(Number).sort((a,b)=>a-b); oneBall[h]=sorted[0]; secondGame[h]=normalizedGameType(gameType,players.length)==='one_two_plus_three'?sorted[1]+sorted[2]:sorted[1]; }
  return {oneBall,secondGame};
}
function renderSharedLiveComparisons() {
  if (!sharedLiveComparisons) return; sharedLiveComparisons.innerHTML='';
  const teams=sharedScoredTeams(sharedState).filter(t=>t.claimed).map(t=>({team:t,card:sharedTeamCard(t,sharedState.match.playerCount,sharedState.match.gameType)}));
  if (teams.length<2) return;
  const heading=document.createElement('div'); heading.className='mini-section-heading'; heading.innerHTML='<span class="eyebrow">Live match</span><strong>Head-to-head</strong>'; sharedLiveComparisons.appendChild(heading);
  for(let i=0;i<teams.length;i++) for(let j=i+1;j<teams.length;j++) {
    const a=teams[i],b=teams[j], common=Math.min(sharedTeamThrough(a.team,sharedState.match.playerCount),sharedTeamThrough(b.team,sharedState.match.playerCount));
    const item=document.createElement('article'); item.className='shared-comparison-card';
    const leftName=sharedDisplayTeamName(a.team), rightName=sharedDisplayTeamName(b.team);
    if(common===0){ item.innerHTML=`<h3>Team ${escapeHtml(leftName)} vs Team ${escapeHtml(rightName)}</h3><p>Waiting for every team to finish Hole 1.</p>`; }
    else {
      const secondLabel=secondGameLabel(sharedState.match.gameType,sharedState.match.playerCount);
      const formatLive=(state)=>{
        if(state==='Waiting') return '<span class="shared-score-waiting">Waiting</span>';
        const parts=String(state).split('-').map(Number), x=parts[0]||0, y=parts[1]||0;
        const leader=x>y?leftName:y>x?rightName:'';
        return `<span class="shared-bet-state compact"><em>${escapeHtml(String(state))}${leader?` Team ${escapeHtml(leader)}`:''}</em></span>`;
      };
      const formatFinal=(scoresA,scoresB,startHole,label)=>{
        const holes=[];
        for(let h=startHole;h<startHole+9;h++){const av=scoresA[h],bv=scoresB[h];holes.push(av<bv?1:bv<av?-1:0);}
        const r=calculateNineMatch(holes,leftName,rightName);
        const text=!r.winner
          ? escapeHtml(r.finalDisplay)
          : `Team ${escapeHtml(r.winner==='A'?leftName:rightName)} ${escapeHtml(r.finalDisplay)}`;
        return `<div class="shared-nine-final"><span>${label} FINAL</span><strong>${text}</strong></div>`;
      };
      let body='';
      if(common<=9){
        const one=runningSharedState(a.card.ballScores.oneBall,b.card.ballScores.oneBall,common);
        const two=runningSharedState(a.card.ballScores.secondGame,b.card.ballScores.secondGame,common);
        body=`<p class="shared-through"><strong>Through ${common}</strong></p><div class="shared-running"><div><span>1 Ball</span><strong>${formatLive(one)}</strong></div><div><span>${secondLabel}</span><strong>${formatLive(two)}</strong></div></div>`;
        if(common===9){
          body=`<p class="shared-through"><strong>Through 9</strong></p>${formatFinal(a.card.ballScores.oneBall,b.card.ballScores.oneBall,0,'1 Ball Front 9')}${formatFinal(a.card.ballScores.secondGame,b.card.ballScores.secondGame,0,`${secondLabel} Front 9`)}`;
        }
      } else {
        const one=runningSharedState(a.card.ballScores.oneBall,b.card.ballScores.oneBall,common);
        const two=runningSharedState(a.card.ballScores.secondGame,b.card.ballScores.secondGame,common);
        body=`<div class="shared-front-finals">${formatFinal(a.card.ballScores.oneBall,b.card.ballScores.oneBall,0,'1 Ball Front 9')}${formatFinal(a.card.ballScores.secondGame,b.card.ballScores.secondGame,0,`${secondLabel} Front 9`)}</div><p class="shared-through"><strong>Back — Through ${common}</strong></p><div class="shared-running"><div><span>1 Ball</span><strong>${formatLive(one)}</strong></div><div><span>${secondLabel}</span><strong>${formatLive(two)}</strong></div></div>`;
        if(common===18){
          body=`<div class="shared-front-finals">${formatFinal(a.card.ballScores.oneBall,b.card.ballScores.oneBall,0,'1 Ball Front 9')}${formatFinal(a.card.ballScores.secondGame,b.card.ballScores.secondGame,0,`${secondLabel} Front 9`)}</div><p class="shared-through"><strong>Through 18</strong></p>${formatFinal(a.card.ballScores.oneBall,b.card.ballScores.oneBall,9,'1 Ball Back 9')}${formatFinal(a.card.ballScores.secondGame,b.card.ballScores.secondGame,9,`${secondLabel} Back 9`)}`;
        }
      }
      item.innerHTML=`<h3>Team ${escapeHtml(leftName)} vs Team ${escapeHtml(rightName)}</h3>${body}`;
      if(common===18&&a.team.confirmed&&b.team.confirmed){ const btn=document.createElement('button');btn.className='secondary';btn.type='button';btn.textContent='View final match';btn.addEventListener('click',()=>renderComparison(a.card,b.card));item.appendChild(btn); }
    }
    sharedLiveComparisons.appendChild(item);
  }
}
function runningSharedState(scoresA,scoresB,common) {
  const start=common<=9?0:9, end=common;
  const holes=[]; for(let h=start;h<end;h++){const a=scoresA[h],b=scoresB[h];if(a==null||b==null)break;holes.push(a<b?1:b<a?-1:0);}
  if(!holes.length) return 'Waiting';
  const r=calculateNineMatch(holes,'A','B'); return r.finalDisplay;
}

async function sharedApi(payload) {
  const response=await fetch('/.netlify/functions/shared-match',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
  const text=await response.text(); let data; try{data=text?JSON.parse(text):{};}catch{data={error:text};}
  if(!response.ok) throw new Error(data?.error||`Shared match request failed (${response.status}).`);
  return data;
}
// ---------------------------------------------------------------------------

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
  const draft = getActiveLiveDraft();
  persistActiveLiveDraft();
  activeLiveDraftId = null;
  renderLiveDrafts();
  if (draft?.shared && draft.matchCode) {
    openSharedMatch(draft.matchCode);
  } else {
    showPanel(roundPanel);
  }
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
    gameType: normalizedGameType(draft.gameType,players.length),
    players,
    ballScores: calculateBallScores(players,draft.gameType),
    entryMode: 'live-manual'
  };
}

function openBetVerification(draftId) {
  const draft = liveDrafts.find(item => item.id === draftId);
  if (!draft || !isLiveDraftComplete(draft)) return;

  pendingBetVerifyDraftId = draftId;
  const card = draftToTemporaryCard(draft);
  const secondLabel = secondGameLabel(card.gameType,card.playerCount);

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

  const plusThree = normalizedGameType(card.gameType,card.playerCount)==='one_two_plus_three';
  const gameLabel = gameKey === 'oneBall' ? '1 Ball' : secondGameLabel(card.gameType,card.playerCount);
  const calculation = gameKey === 'oneBall'
    ? `${sorted[0].score}`
    : plusThree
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

  if (draft.shared) {
    confirmSharedTeamDraft(draft, card).catch(error => {
      betVerifyMessage.textContent = error.message;
    });
    return;
  }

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
    input.placeholder = 'Enter player name';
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
  if (draft.shared) scheduleSharedTeamSync(draft);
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
  liveTeamTitle.textContent = draft.shared?.code
    ? `Team ${teamName(draft.players[0]?.name || 'Unnamed')} · Match ${draft.shared.code}`
    : `Team ${teamName(draft.players[0]?.name || 'Unnamed')}`;
  liveHoleLabel.textContent = `Hole ${activeLiveHole + 1}`;
  const entered = countEnteredLiveScores(draft);
  const total = draft.playerCount * 18;
  const matchPrefix = draft.shared?.code ? `Match ${draft.shared.code} · ` : '';
  liveProgress.textContent = `${matchPrefix}${draft.playerCount} players · ${entered}/${total} scores entered · saves automatically`;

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
  if (draft.shared) scheduleSharedTeamSync(draft);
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
  const secondLabel = secondGameLabel(draft.gameType,draft.playerCount);
  if (!complete) {
    const missing = draft.players.filter(player => player.scores[activeLiveHole] === '').map(player => player.name);
    liveCalculated.innerHTML = `<span>Hole ${activeLiveHole + 1}</span><strong>Waiting on ${escapeHtml(missing.join(', '))}</strong>`;
    return;
  }
  const sorted = values.map(Number).sort((a,b) => a-b);
  const oneBall = sorted[0];
  const second = normalizedGameType(draft.gameType,draft.playerCount)==='one_two_plus_three' ? sorted[1] + sorted[2] : sorted[1];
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
  if ((!savedCards.length && !liveDrafts.length) || window.confirm('Clear this round and forget the current shared match code on this phone?')) {
    savedCards = []; liveDrafts = []; saveCards(); saveLiveDrafts();
    sharedSession = null; sharedState = null; stopSharedPolling();
    try { localStorage.removeItem(SHARED_SESSION_KEY); } catch (_) {}
    renderSavedCards(); renderLiveDrafts(); renderSharedResume(); showPanel(sharedHomePanel);
  }
});
backToCardsButton.addEventListener('click', () => {
  if(returnFromCardToCompleted && sharedMatchIsComplete()){ returnFromCardToCompleted=false; renderCompletedMatchSummary(); }
  else showPanel(roundPanel);
});
reviewOriginalButton.addEventListener('click', () => {
  const card = savedCards.find(item => item.id === activeBallCardId);
  if (card) openCardForReview(card);
});
backFromComparisonButton.addEventListener('click', () => {
  if (sharedMatchIsComplete()) { renderCompletedMatchSummary(); }
  else if (sharedState?.match && sharedSession?.code === String(sharedState.match.code)) {
    renderSharedMatch(); showPanel(sharedMatchPanel); startSharedPolling();
  } else { showPanel(roundPanel); }
});
completedMatchHomeButton?.addEventListener('click',()=>{ stopSharedPolling(); renderSharedResume(); showPanel(sharedHomePanel); });

deleteCompletedMatchButton?.addEventListener('click', async () => {
  const code=String(sharedState?.match?.code || sharedSession?.code || '');
  if(!code || !sharedSession?.ownerToken) return;
  const ok=window.confirm(`Delete completed Match ${code}?\n\nThis permanently removes the completed match, team cards, scores, and results from every phone. This cannot be undone.`);
  if(!ok) return;
  deleteCompletedMatchButton.disabled=true;
  if(completedMatchMessage) completedMatchMessage.textContent='Deleting completed match for everyone...';
  try {
    await sharedApi({action:'delete',code,ownerToken:sharedSession.ownerToken});
    stopSharedPolling();
    forgetKnownSharedMatch(code);
    renderSharedResume();
    showPanel(sharedHomePanel);
  } catch(error) {
    if(completedMatchMessage) completedMatchMessage.textContent=error.message;
  } finally {
    deleteCompletedMatchButton.disabled=false;
  }
});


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
showPanel(roundPanel); // v7.2 startup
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
  [sharedHomePanel, sharedCreatePanel, ...QuotaUI.panels, sharedJoinPanel, sharedMatchPanel, sharedClaimPanel, completedMatchPanel, roundPanel, liveSetupPanel, liveEntryPanel, betVerifyPanel, uploadPanel, reviewPanel, ballCardPanel, comparisonPanel, rawOcrPanel, cellDiagnosticPanel]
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

function calculateBallScores(players, gameType) {
  const oneBall = [];
  const secondGame = [];
  for (let hole = 0; hole < 18; hole++) {
    const sorted = players.map(player => Number(player.scores[hole])).sort((a, b) => a - b);
    oneBall.push(sorted[0]);
    secondGame.push(normalizedGameType(gameType,players.length)==='one_two_plus_three' ? sorted[1] + sorted[2] : sorted[1]);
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
    const format = gameDisplayName(card.gameType,card.playerCount);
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
showPanel(roundPanel); // v7.2 startup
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
          <p>${gameDisplayName(cardA.gameType,cardA.playerCount)}</p>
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
  const secondLabel = secondGameLabel(cardA.gameType,cardA.playerCount);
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
        pressJustStarted = true;
      }
    } else if (delta !== 0) {
      // Once the press starts, every subsequent won hole moves the two-bet state.
      // Example: 2-0 press -> trailing team wins next hole -> 1-1.
      pressStateIndex += delta;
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
  if(reviewOriginalButton) reviewOriginalButton.classList.toggle('hidden', returnFromCardToCompleted);
  const secondLabel = secondGameLabel(card.gameType,card.playerCount);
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
  const plusThree = normalizedGameType(card.gameType,card.playerCount)==='one_two_plus_three';
  const gameLabel = gameKey === 'oneBall' ? '1 Ball' : secondGameLabel(card.gameType,card.playerCount);
  const calculation = gameKey === 'oneBall'
    ? `${sorted[0].score}`
    : plusThree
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
      'v7.8.6 photo diagnostic: the v6.1 GPT-5.6 Sol single read parsed successfully. No reading algorithm was changed.';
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
    if (sharedHomePanel) {
      sharedHomePanel.classList.remove('hidden');
    }
    const existing = document.querySelector('#startupError');
    if (!existing && sharedHomePanel) {
      const p = document.createElement('p');
      p.id = 'startupError';
      p.className = 'status';
      p.textContent = `App startup error: ${event.message || 'unknown JavaScript error'}`;
      sharedHomePanel.prepend(p);
    }
  } catch (_) {}
});

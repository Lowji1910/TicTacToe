const COLS = 45;
const ROWS = 15;

// Elements
const menu = document.getElementById('menu');
const game = document.getElementById('caroGame');
const boardEl = document.getElementById('caroBoard');
const boardWrap = document.querySelector('.caro-board-wrap');
const modeLabel = document.getElementById('caroModeLabel');
const turnLabel = document.getElementById('caroTurnLabel');
const scoreXEl = document.getElementById('caroScoreX');
const scoreOEl = document.getElementById('caroScoreO');
const scoreDEl = document.getElementById('caroScoreD');

const btnPvp = document.getElementById('caroPvp');
const btnPve = document.getElementById('caroPve');
const btnReset = document.getElementById('caroReset');
// Removed inline controls; we will prompt for them when starting PvE

const modal = document.getElementById('caroModal');
const resultEl = document.getElementById('caroResult');
const againBtn = document.getElementById('caroAgain');
// Setup modal elements
const setupModal = document.getElementById('caroSetupModal');
const setupDifficulty = document.getElementById('caroSetupDifficulty');
const setupFirst = document.getElementById('caroSetupFirst');
const setupStartBtn = document.getElementById('caroSetupStart');
const setupCancelBtn = document.getElementById('caroSetupCancel');
// Guide modal elements
const guideBtn = document.getElementById('caroGuide');
const guideModal = document.getElementById('caroGuideModal');
const guideClose = document.getElementById('caroGuideClose');

// State
let mode = 'pvp'; // 'pvp' | 'pve'
let board = Array(COLS * ROWS).fill('');
let turn = 'X';
let ai = 'O';
let difficulty = 'hard';
let firstPlayer = 'X'; // who moves first: 'X' or 'O' (in PvP both human)
let scores = { X: 0, O: 0, D: 0 };
let busy = false;
let gameOver = false;

function updateScores() {
  scoreXEl.textContent = `X: ${scores.X}`;
  scoreOEl.textContent = `O: ${scores.O}`;
  scoreDEl.textContent = `Hòa: ${scores.D}`;
}

function setMode(newMode) {
  mode = newMode;
  const name = mode === 'pvp' ? '2 người' : 'Người vs Máy';
  modeLabel.textContent = `Chế độ: ${name}`;
}

// No dynamic size; we use fixed COLS x ROWS

function buildGrid() {
  // Clear and rebuild grid for current SIZE
  boardEl.innerHTML = '';
  boardEl.style.setProperty('--cols', COLS);
  boardEl.style.setProperty('--rows', ROWS);
  for (let i = 0; i < COLS * ROWS; i++) {
    const cell = document.createElement('div');
    cell.className = 'caro-cell';
    cell.dataset.idx = String(i);
    cell.addEventListener('click', onCellClick);
    boardEl.appendChild(cell);
  }
}

function renderBoard() {
  // Build once if empty
  if (!boardEl.hasChildNodes() || boardEl.childElementCount !== COLS * ROWS) {
    buildGrid();
  }
  fitBoardToWrap();
  boardEl.querySelectorAll('.caro-cell').forEach((cell) => {
    const idx = parseInt(cell.dataset.idx);
    const val = board[idx];
    cell.textContent = '';
    cell.classList.remove('x', 'o', 'win');
    if (val === 'X') cell.classList.add('x');
    else if (val === 'O') cell.classList.add('o');
  });
}

function fitBoardToWrap() {
  if (!boardWrap) return;
  const wrapStyles = getComputedStyle(boardWrap);
  const padX = parseFloat(wrapStyles.paddingLeft) + parseFloat(wrapStyles.paddingRight);
  const padY = parseFloat(wrapStyles.paddingTop) + parseFloat(wrapStyles.paddingBottom);
  const gap = 1; // keep in sync with CSS --gap (1px)
  const usableW = boardWrap.clientWidth - padX;
  const usableH = boardWrap.clientHeight - padY;
  const cellW = (usableW - (COLS - 1) * gap) / COLS;
  const cellH = (usableH - (ROWS - 1) * gap) / ROWS;
  const cell = Math.max(8, Math.min(cellW, cellH)); // allow fractional px
  boardEl.style.setProperty('--cell', `${cell}px`);
}

function sizeWrapperToViewport() {
  if (!boardWrap) return;
  // Set wrap height to fill from its top to bottom of viewport (minus small margin)
  const rect = boardWrap.getBoundingClientRect();
  const desired = Math.max(200, window.innerHeight - rect.top - 16);
  boardWrap.style.height = `${desired}px`;
}

function showMenu() {
  menu.classList.remove('hidden');
  game.classList.add('hidden');
  // Show animated gradient behind menu (no panel background)
  document.body.classList.add('no-panel-bg');
}

function showGame() {
  menu.classList.add('hidden');
  game.classList.remove('hidden');
  // Refit when becoming visible
  sizeWrapperToViewport();
  fitBoardToWrap();
  // Restore panel background for gameplay for better contrast
  document.body.classList.remove('no-panel-bg');
}

function resetBoard({ keepScores = true } = {}) {
  board = Array(COLS * ROWS).fill('');
  gameOver = false;
  busy = false;
  if (!keepScores) scores = { X: 0, O: 0, D: 0 };
  updateScores();

  if (mode === 'pve') {
    const humanFirst = firstPlayer === 'X';
    ai = humanFirst ? 'O' : 'X';
    turn = 'X'; // Always X starts (X = lượt đầu)
  } else {
    turn = 'X';
  }
  updateTurn();
  renderBoard();

  if (mode === 'pve' && firstPlayer === 'O') {
    // AI is X, moves first
    setTimeout(aiMove, 300);
  }
}

function updateTurn() {
  turnLabel.textContent = `Lượt: ${turn}`;
}

function endGame(winner, line) {
  if (Array.isArray(line)) {
    line.forEach(i => {
      const cell = boardEl.querySelector(`.caro-cell[data-idx="${i}"]`);
      if (cell) cell.classList.add('win');
    });
  }
  gameOver = true;
  if (winner === 'Draw') {
    scores.D += 1;
    updateScores();
  } else if (winner === 'X' || winner === 'O') {
    scores[winner] += 1;
    updateScores();
  }
  resultEl.textContent = winner === 'Draw' ? 'Hòa!' : `${winner} thắng!`;
  modal.classList.remove('hidden');
  stopEve();
}

async function checkWinner() {
  const res = await fetch('/api/caro/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ board, width: COLS, height: ROWS })
  });
  return res.json(); // { winner, line }
}

async function aiMoveOnce(player) {
  document.body.classList.add('is-waiting');
  const res = await fetch('/api/caro/ai-move', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ board, width: COLS, height: ROWS, ai: player, difficulty })
  });
  const data = await res.json();
  const { move, winner, line, error } = data;
  if (!error && move >= 0 && board[move] === '') {
    board[move] = player;
    renderBoard();
    if (window.playMove) window.playMove();
  }
  if (winner) {
    endGame(winner, line);
    return true;
  }
  return false;
} 

async function aiMove() {
  if (busy || gameOver) return;
  busy = true;
  document.body.classList.add('is-waiting');
  const done = await aiMoveOnce(ai);
  document.body.classList.remove('is-waiting');
  if (!done) {
    // No winner yet, switch turn back to human
    turn = turn === 'X' ? 'O' : 'X';
    updateTurn();
  }
  busy = false;
}

async function onCellClick(e) {
  if (busy || gameOver) return;
  const idx = parseInt(e.currentTarget.dataset.idx);
  if (board[idx]) return;
  board[idx] = turn;
  renderBoard();
  if (window.playMove) window.playMove();
  const { winner, line } = await checkWinner();
  if (winner) {
    endGame(winner, line);
    return;
  }
  turn = turn === 'X' ? 'O' : 'X';
  updateTurn();
  if (mode === 'pve' && turn === ai) {
    setTimeout(aiMove, 200);
  }
}

// Button bindings
btnPvp.addEventListener('click', () => {
  setMode('pvp');
  showGame();
  resetBoard({ keepScores: true });
});

btnPve.addEventListener('click', () => {
  setMode('pve');
  // Open setup modal
  setupDifficulty.value = difficulty;
  setupFirst.value = firstPlayer;
  setupModal.classList.remove('hidden');
});

setupStartBtn.addEventListener('click', () => {
  difficulty = setupDifficulty.value;
  firstPlayer = setupFirst.value.toUpperCase();
  setupModal.classList.add('hidden');
  showGame();
  resetBoard({ keepScores: true });
});

setupCancelBtn.addEventListener('click', () => {
  setupModal.classList.add('hidden');
});

// Guide modal bindings
if (guideBtn) {
  guideBtn.addEventListener('click', () => guideModal && guideModal.classList.remove('hidden'));
}
if (guideClose) {
  guideClose.addEventListener('click', () => guideModal && guideModal.classList.add('hidden'));
}

btnReset.addEventListener('click', () => {
  resetBoard({ keepScores: false });
});

againBtn.addEventListener('click', () => {
  modal.classList.add('hidden');
  resetBoard({ keepScores: false });
});

// Init
renderBoard();
updateScores();
// Start with menu visible -> remove panel background so gradient shows
document.body.classList.add('no-panel-bg');

// Recompute size on window resize
window.addEventListener('resize', () => { sizeWrapperToViewport(); fitBoardToWrap(); });

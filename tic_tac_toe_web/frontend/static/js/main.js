import { burst } from './animation.js';

const menu = document.getElementById('menu');
const game = document.getElementById('game');
const boardEl = document.getElementById('board');
const startPvpBtn = document.getElementById('startPvp');
const startPveBtn = document.getElementById('startPve');
const backBtn = document.getElementById('backToMenu');
const modeLabel = document.getElementById('modeLabel');
const turnLabel = document.getElementById('turnLabel');
const pveControls = document.getElementById('pveControls');
const difficultySelect = document.getElementById('difficultySelect');
const firstPlayerSelect = document.getElementById('firstPlayerSelect');
const resetBtn = document.getElementById('resetGame');
const scoreXEl = document.getElementById('scoreX');
const scoreOEl = document.getElementById('scoreO');
const scoreDEl = document.getElementById('scoreD');

const resultModal = document.getElementById('resultModal');
const resultTitle = document.getElementById('resultTitle');
const playAgainBtn = document.getElementById('playAgain');
const closeModalBtn = document.getElementById('closeModal');
// Guide modal elements
const ticGuideBtn = document.getElementById('ticGuide');
const ticGuideModal = document.getElementById('ticGuideModal');
const ticGuideClose = document.getElementById('ticGuideClose');

let mode = 'pvp'; // 'pvp' | 'pve'
let board = Array(9).fill('');
let turn = 'X';
let ai = 'O';
let difficulty = 'hard';
let busy = false; // prevent input during AI
let scores = { X: 0, O: 0, D: 0 };
let gameOver = false;
let lastX = -1, lastO = -1;

function updateScores() {
  scoreXEl.textContent = `X: ${scores.X}`;
  scoreOEl.textContent = `O: ${scores.O}`;
  scoreDEl.textContent = `Draws: ${scores.D}`;
}

function clearScores() {
  scores = { X: 0, O: 0, D: 0 };
  updateScores();
}

function resetBoard({ keepScores = true } = {}) {
  board = Array(9).fill('');
  // Decide starting turn based on mode and first-player select
  if (mode === 'pve') {
    const humanFirst = firstPlayerSelect.value === 'X';
    // If human chooses X, AI is O. If human chooses O, AI is X.
    ai = humanFirst ? 'O' : 'X';
    turn = humanFirst ? 'X' : 'X'; // always X starts in Tic Tac Toe
  } else {
    turn = 'X';
  }
  updateTurn();
  renderBoard();
  boardEl.querySelectorAll('.cell').forEach(c => c.classList.remove('disabled'));
  gameOver = false;
  lastX = -1; lastO = -1;
  if (!keepScores) clearScores();
  // If AI goes first (PVE where human picked O), trigger AI move
  if (mode === 'pve' && firstPlayerSelect.value === 'O') {
    // ensure turn is X, and if AI is X, it should move now
    if (ai === 'X') {
      setTimeout(aiMove, 350);
    }
  }
}

function updateTurn() {
  turnLabel.textContent = `Lượt: ${turn}`;
}

function setMode(newMode) {
  mode = newMode;
  modeLabel.textContent = `Chế độ: ${mode === 'pvp' ? '2 người' : 'với máy'}`;
  // toggle PVE controls visibility
  if (mode === 'pve') {
    pveControls.style.display = 'flex';
  } else {
    pveControls.style.display = 'none';
  }
}

function showMenu() {
  menu.classList.remove('hidden');
  game.classList.add('hidden');
  document.body.classList.add('no-panel-bg');
}

function showGame() {
  menu.classList.add('hidden');
  game.classList.remove('hidden');
  document.body.classList.remove('no-panel-bg');
}

function renderBoard() {
  boardEl.querySelectorAll('.cell').forEach((cell) => {
    const idx = parseInt(cell.getAttribute('data-idx'));
    const val = board[idx];
    // Render cute CSS shapes (no text)
    cell.innerHTML = val ? `<span class="mark ${val.toLowerCase()}"></span>` : '';
    cell.classList.remove('win');
    cell.classList.remove('last-x', 'last-o');
    if (idx === lastX) cell.classList.add('last-x');
    if (idx === lastO) cell.classList.add('last-o');
  });
}

function highlightWinning(line) {
  if (!line) return;
  const [a,b,c] = line;
  [a,b,c].forEach(i => {
    const cell = boardEl.querySelector(`.cell[data-idx="${i}"]`);
    if (cell) {
      cell.classList.add('win');
      burst(cell);
    }
  });
}

async function checkWinnerClient() {
  const res = await fetch('/api/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ board }) });
  const data = await res.json();
  return data; // { winner, line }
}

async function aiMove() {
  if (busy || gameOver) return;
  busy = true;
  document.body.classList.add('is-waiting');
  boardEl.querySelectorAll('.cell').forEach(c => c.classList.add('disabled'));
  const res = await fetch('/api/ai-move', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ board, ai, difficulty }) });
  const data = await res.json();
  const { move, winner, line, error } = data;
  if (!error && move >= 0 && board[move] === '') {
    board[move] = ai;
    if (ai === 'X') lastX = move; else lastO = move;
    renderBoard();
    if (window.playMove) window.playMove();
  }
  if (winner) {
    endGame(winner, line);
  } else {
    turn = turn === 'X' ? 'O' : 'X';
    updateTurn();
    boardEl.querySelectorAll('.cell').forEach(c => c.classList.remove('disabled'));
  }
  busy = false;
  document.body.classList.remove('is-waiting');
}

function endGame(winner, line) {
  highlightWinning(line);
  gameOver = true;
  if (winner === 'Draw') {
    scores.D += 1;
    updateScores();
    // Auto reset on draw to continue playing until someone wins
    setTimeout(() => resetBoard({ keepScores: true }), 800);
    return;
  }
  if (winner === 'X' || winner === 'O') {
    scores[winner] += 1;
    updateScores();
  }
  boardEl.querySelectorAll('.cell').forEach(c => c.classList.add('disabled'));
  const message = (winner === 'X' || winner === 'O') ? `${winner} Wins!` : 'Draw!';
  resultTitle.textContent = (winner === 'X' || winner === 'O') ? `${winner} thắng!` : 'Hòa!';
  resultModal.classList.remove('hidden');
}

function closeModal() {
  // Go back to homepage instead of local menu
  window.location.href = '/';
}

function onCellClick(e) {
  if (busy || gameOver) return;
  const cell = e.currentTarget;
  const idx = parseInt(cell.getAttribute('data-idx'));
  if (board[idx]) return;
  // place current player's mark
  board[idx] = turn;
  if (turn === 'X') lastX = idx; else lastO = idx;
  renderBoard();
  if (window.playMove) window.playMove();
  // check win after player's move
  checkWinnerClient().then(({ winner, line }) => {
    if (winner) {
      endGame(winner, line);
    } else {
      // next turn
      turn = turn === 'X' ? 'O' : 'X';
      updateTurn();
      if (mode === 'pve' && turn === ai) {
        // small delay for UX
        setTimeout(aiMove, 350);
      }
    }
  });
}

function bindCells() {
  boardEl.querySelectorAll('.cell').forEach((cell) => {
    cell.addEventListener('click', onCellClick);
  });
}

// Buttons
startPvpBtn.addEventListener('click', () => {
  setMode('pvp');
  resetBoard();
  showGame();
});

startPveBtn.addEventListener('click', () => {
  setMode('pve');
  difficulty = difficultySelect.value;
  resetBoard();
  showGame();
});

backBtn.addEventListener('click', () => {
  window.location.href = '/';
});

resetBtn.addEventListener('click', () => {
  resetBoard({ keepScores: false });
});

playAgainBtn.addEventListener('click', () => {
  // Stay in game view, just hide modal and reset board and scores
  resultModal.classList.add('hidden');
  resetBoard({ keepScores: false });
});

closeModalBtn.addEventListener('click', () => {
  closeModal();
});

// Guide modal binding
if (ticGuideBtn) {
  ticGuideBtn.addEventListener('click', () => ticGuideModal && ticGuideModal.classList.remove('hidden'));
}
if (ticGuideClose) {
  ticGuideClose.addEventListener('click', () => ticGuideModal && ticGuideModal.classList.add('hidden'));
}

// Selects
difficultySelect.addEventListener('change', () => {
  difficulty = difficultySelect.value;
});

firstPlayerSelect.addEventListener('change', () => {
  // Only affects on next reset
});

// init
renderBoard();
bindCells();
updateScores();
pveControls.style.display = 'none';
// Start on menu -> show gradient, hide panel bg
document.body.classList.add('no-panel-bg');

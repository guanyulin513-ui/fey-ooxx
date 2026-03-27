const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

const modeSelect = document.getElementById("modeSelect");
const playerSymbolSelect = document.getElementById("playerSymbolSelect");
const difficultySelect = document.getElementById("difficultySelect");
const soundToggle = document.getElementById("soundToggle");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const statusText = document.getElementById("statusText");
const subStatusText = document.getElementById("subStatusText");
const boardEl = document.getElementById("board");
const winLineEl = document.getElementById("winLine");
const turnGlowEl = document.getElementById("turnGlow");
const cells = Array.from(document.querySelectorAll(".cell"));
const cpuOnlyElements = Array.from(document.querySelectorAll(".cpu-only"));

const scoreLeftEl = document.getElementById("scoreLeft");
const scoreDrawEl = document.getElementById("scoreDraw");
const scoreRightEl = document.getElementById("scoreRight");

const state = {
  board: Array(9).fill(""),
  currentTurn: "O",
  gameOver: false,
  gameStarted: false,
  cpuThinking: false,
  mode: "cpu",
  difficulty: "easy",
  playerSymbol: "O",
  cpuSymbol: "X",
  startingSymbol: "O",
  scores: {
    left: 0,
    draw: 0,
    right: 0
  }
};

function updateModeUI() {
  const isCpuMode = modeSelect.value === "cpu";
  cpuOnlyElements.forEach((el) => {
    el.classList.toggle("hidden", !isCpuMode);
  });
}

function randomChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function resetBoardVisual() {
  cells.forEach((cell) => {
    cell.textContent = "";
    cell.disabled = false;
    cell.classList.remove("o", "x", "win", "pop");
  });
  hideWinLine();
}

function renderBoard() {
  cells.forEach((cell, index) => {
    const value = state.board[index];
    cell.textContent = value;
    cell.classList.toggle("o", value === "O");
    cell.classList.toggle("x", value === "X");
    cell.disabled = state.gameOver || value !== "" || state.cpuThinking;
  });
}

function getWinner(board) {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }

  if (board.every((cell) => cell !== "")) {
    return { winner: "draw", line: [] };
  }

  return null;
}

function getPlayerNameBySymbol(symbol) {
  if (state.mode === "pvp") {
    return symbol === "O" ? "玩家 1（O）" : "玩家 2（X）";
  }
  return symbol === state.playerSymbol ? "玩家" : "CPU";
}

function updateStatus() {
  if (!state.gameStarted) {
    statusText.textContent = "請先開始新對局";
    subStatusText.textContent = "";
    turnGlowEl.classList.remove("active");
    return;
  }

  const result = getWinner(state.board);
  if (result) {
    turnGlowEl.classList.remove("active");

    if (result.winner === "draw") {
      statusText.textContent = "平手";
      subStatusText.textContent = "本局沒有分出勝負";
    } else {
      const name = getPlayerNameBySymbol(result.winner);
      statusText.textContent = `${name} 獲勝`;
      subStatusText.textContent = `勝利棋子：${result.winner}`;
    }
    return;
  }

  turnGlowEl.classList.add("active");

  if (state.mode === "pvp") {
    const turnName = state.currentTurn === "O" ? "玩家 1（O）" : "玩家 2（X）";
    statusText.textContent = `目前回合：${turnName}`;
    subStatusText.textContent = `先手由系統隨機決定：${state.startingSymbol}`;
  } else {
    const turnName = state.currentTurn === state.playerSymbol ? "玩家" : "CPU";
    statusText.textContent = state.cpuThinking ? "CPU 思考中..." : `目前回合：${turnName}`;
    subStatusText.textContent =
      `玩家：${state.playerSymbol} ｜ CPU：${state.cpuSymbol} ｜ 先手：${state.startingSymbol}`;
  }
}

function updateScoreboard() {
  if (state.mode === "pvp") {
    document.querySelector(".score-panel .score-card:nth-child(1) .score-label").textContent = "玩家 1";
    document.querySelector(".score-panel .score-card:nth-child(3) .score-label").textContent = "玩家 2";
  } else {
    document.querySelector(".score-panel .score-card:nth-child(1) .score-label").textContent = "玩家";
    document.querySelector(".score-panel .score-card:nth-child(3) .score-label").textContent = "CPU";
  }

  scoreLeftEl.textContent = state.scores.left;
  scoreDrawEl.textContent = state.scores.draw;
  scoreRightEl.textContent = state.scores.right;
}

function addScoreForWinner(winnerSymbol) {
  if (winnerSymbol === "draw") {
    state.scores.draw += 1;
    return;
  }

  if (state.mode === "pvp") {
    if (winnerSymbol === "O") {
      state.scores.left += 1;
    } else {
      state.scores.right += 1;
    }
    return;
  }

  if (winnerSymbol === state.playerSymbol) {
    state.scores.left += 1;
  } else {
    state.scores.right += 1;
  }
}

function flashCell(index) {
  const cell = cells[index];
  cell.classList.remove("pop");
  void cell.offsetWidth;
  cell.classList.add("pop");
}

function highlightWinningLine(line) {
  line.forEach((index) => {
    cells[index].classList.add("win");
  });
}

function showWinLine(line) {
  const centers = {
    0: { x: 16.67, y: 16.67 },
    1: { x: 50, y: 16.67 },
    2: { x: 83.33, y: 16.67 },
    3: { x: 16.67, y: 50 },
    4: { x: 50, y: 50 },
    5: { x: 83.33, y: 50 },
    6: { x: 16.67, y: 83.33 },
    7: { x: 50, y: 83.33 },
    8: { x: 83.33, y: 83.33 }
  };

  const start = centers[line[0]];
  const end = centers[line[2]];

  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);
  const lengthPercent = Math.sqrt(dx * dx + dy * dy);

  winLineEl.style.left = `${start.x}%`;
  winLineEl.style.top = `${start.y}%`;
  winLineEl.style.transform = `translate(0, -50%) rotate(${angle}deg)`;
  winLineEl.style.setProperty("--line-length", `${lengthPercent}%`);
  winLineEl.classList.remove("show");
  void winLineEl.offsetWidth;
  winLineEl.classList.add("show");
}

function hideWinLine() {
  winLineEl.classList.remove("show");
  winLineEl.style.width = "0";
}

function endGameIfNeeded() {
  const result = getWinner(state.board);
  if (!result) return false;

  state.gameOver = true;

  if (result.winner !== "draw") {
    highlightWinningLine(result.line);
    showWinLine(result.line);
    playWinSound();
  } else {
    playDrawSound();
  }

  addScoreForWinner(result.winner);
  updateScoreboard();
  renderBoard();
  updateStatus();
  return true;
}

function getAvailableMoves(board) {
  return board
    .map((value, index) => (value === "" ? index : -1))
    .filter((index) => index !== -1);
}

function makeMove(index) {
  if (!state.gameStarted || state.gameOver || state.board[index] !== "") {
    return false;
  }

  state.board[index] = state.currentTurn;
  flashCell(index);
  playMoveSound();
  renderBoard();

  if (endGameIfNeeded()) {
    return true;
  }

  state.currentTurn = state.currentTurn === "O" ? "X" : "O";
  updateStatus();
  return true;
}

function startGame() {
  state.mode = modeSelect.value;
  state.difficulty = difficultySelect.value;
  state.playerSymbol = playerSymbolSelect.value;
  state.cpuSymbol = state.playerSymbol === "O" ? "X" : "O";
  state.startingSymbol = Math.random() < 0.5 ? "O" : "X";
  state.currentTurn = state.startingSymbol;
  state.board = Array(9).fill("");
  state.gameOver = false;
  state.gameStarted = true;
  state.cpuThinking = false;

  resetBoardVisual();
  renderBoard();
  updateScoreboard();
  updateStatus();

  if (state.mode === "cpu" && state.currentTurn === state.cpuSymbol) {
    runCpuTurn();
  }
}

function restartCurrentGame() {
  if (!state.gameStarted) {
    startGame();
    return;
  }

  state.mode = modeSelect.value;
  state.difficulty = difficultySelect.value;
  state.playerSymbol = playerSymbolSelect.value;
  state.cpuSymbol = state.playerSymbol === "O" ? "X" : "O";

  state.board = Array(9).fill("");
  state.gameOver = false;
  state.cpuThinking = false;
  state.currentTurn = state.startingSymbol;

  resetBoardVisual();
  renderBoard();
  updateScoreboard();
  updateStatus();

  if (state.mode === "cpu" && state.currentTurn === state.cpuSymbol) {
    runCpuTurn();
  }
}

function findWinningMove(board, symbol) {
  const moves = getAvailableMoves(board);

  for (const move of moves) {
    const next = [...board];
    next[move] = symbol;
    const result = getWinner(next);
    if (result && result.winner === symbol) {
      return move;
    }
  }

  return null;
}

function chooseRandomMove(board) {
  const moves = getAvailableMoves(board);
  if (moves.length === 0) return null;
  return randomChoice(moves);
}

function chooseNormalMove(board, cpuSymbol, playerSymbol) {
  const winningMove = findWinningMove(board, cpuSymbol);
  if (winningMove !== null) return winningMove;

  const blockMove = findWinningMove(board, playerSymbol);
  if (blockMove !== null) return blockMove;

  if (board[4] === "") return 4;

  const corners = [0, 2, 6, 8].filter((i) => board[i] === "");
  if (corners.length > 0) return randomChoice(corners);

  return chooseRandomMove(board);
}

function chooseHardMove(board, cpuSymbol, playerSymbol) {
  const winningMove = findWinningMove(board, cpuSymbol);
  if (winningMove !== null) return winningMove;

  const blockMove = findWinningMove(board, playerSymbol);
  if (blockMove !== null) return blockMove;

  if (board[4] === "") return 4;

  const oppositeCorners = [
    [0, 8],
    [2, 6],
    [6, 2],
    [8, 0]
  ];

  for (const [playerCorner, oppositeCorner] of oppositeCorners) {
    if (board[playerCorner] === playerSymbol && board[oppositeCorner] === "") {
      return oppositeCorner;
    }
  }

  const corners = [0, 2, 6, 8].filter((i) => board[i] === "");
  if (corners.length > 0) return randomChoice(corners);

  const edges = [1, 3, 5, 7].filter((i) => board[i] === "");
  if (edges.length > 0) return randomChoice(edges);

  return chooseRandomMove(board);
}

function minimax(board, currentSymbol, aiSymbol, humanSymbol, depth) {
  const result = getWinner(board);

  if (result) {
    if (result.winner === aiSymbol) return { score: 10 - depth };
    if (result.winner === humanSymbol) return { score: depth - 10 };
    return { score: 0 };
  }

  const moves = getAvailableMoves(board);
  let bestMove = null;

  if (currentSymbol === aiSymbol) {
    let bestScore = -Infinity;

    for (const move of moves) {
      const next = [...board];
      next[move] = currentSymbol;
      const evaluation = minimax(next, humanSymbol, aiSymbol, humanSymbol, depth + 1);

      if (evaluation.score > bestScore) {
        bestScore = evaluation.score;
        bestMove = move;
      }
    }

    return { score: bestScore, move: bestMove };
  }

  let bestScore = Infinity;

  for (const move of moves) {
    const next = [...board];
    next[move] = currentSymbol;
    const evaluation = minimax(next, aiSymbol, aiSymbol, humanSymbol, depth + 1);

    if (evaluation.score < bestScore) {
      bestScore = evaluation.score;
      bestMove = move;
    }
  }

  return { score: bestScore, move: bestMove };
}

function chooseExpertMove(board, cpuSymbol, playerSymbol) {
  const result = minimax(board, cpuSymbol, cpuSymbol, playerSymbol, 0);
  return result.move ?? chooseRandomMove(board);
}

function getCpuMove() {
  const board = [...state.board];
  const cpu = state.cpuSymbol;
  const player = state.playerSymbol;

  switch (state.difficulty) {
    case "easy":
      return chooseRandomMove(board);

    case "normal":
      if (Math.random() < 0.25) return chooseRandomMove(board);
      return chooseNormalMove(board, cpu, player);

    case "hard":
      if (Math.random() < 0.1) return chooseRandomMove(board);
      return chooseHardMove(board, cpu, player);

    case "expert":
      return chooseExpertMove(board, cpu, player);

    default:
      return chooseRandomMove(board);
  }
}

function runCpuTurn() {
  if (
    state.mode !== "cpu" ||
    state.gameOver ||
    !state.gameStarted ||
    state.currentTurn !== state.cpuSymbol
  ) {
    return;
  }

  state.cpuThinking = true;
  renderBoard();
  updateStatus();

  setTimeout(() => {
    const move = getCpuMove();
    state.cpuThinking = false;

    if (move === null || move === undefined || state.gameOver) {
      renderBoard();
      updateStatus();
      return;
    }

    makeMove(move);

    if (!state.gameOver) {
      renderBoard();
      updateStatus();
    }
  }, 500);
}

function handleCellClick(event) {
  const index = Number(event.currentTarget.dataset.index);

  if (!state.gameStarted || state.gameOver || state.cpuThinking) return;
  if (state.mode === "cpu" && state.currentTurn !== state.playerSymbol) return;

  const moved = makeMove(index);
  if (!moved) return;

  if (state.mode === "cpu" && !state.gameOver && state.currentTurn === state.cpuSymbol) {
    runCpuTurn();
  }
}

function shouldPlaySound() {
  return soundToggle.value === "on";
}

function playTone(frequency, duration, type = "sine", volume = 0.03) {
  if (!shouldPlaySound()) return;

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  const ctx = new AudioContextClass();
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();

  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gainNode.gain.value = volume;

  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);

  oscillator.start();

  gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  oscillator.stop(ctx.currentTime + duration);

  oscillator.onended = () => {
    ctx.close();
  };
}

function playMoveSound() {
  playTone(520, 0.08, "triangle", 0.025);
}

function playWinSound() {
  if (!shouldPlaySound()) return;
  playTone(660, 0.08, "triangle", 0.03);
  setTimeout(() => playTone(880, 0.12, "triangle", 0.03), 90);
  setTimeout(() => playTone(1046, 0.16, "triangle", 0.03), 180);
}

function playDrawSound() {
  if (!shouldPlaySound()) return;
  playTone(380, 0.12, "sine", 0.025);
  setTimeout(() => playTone(320, 0.16, "sine", 0.025), 110);
}

modeSelect.addEventListener("change", () => {
  updateModeUI();
  updateScoreboard();
});

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", restartCurrentGame);

cells.forEach((cell) => {
  cell.addEventListener("click", handleCellClick);
});

updateModeUI();
updateScoreboard();
updateStatus();
renderBoard();

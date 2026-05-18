    const canvas = document.getElementById('board');
    const ctx = canvas.getContext('2d');

    const size = 19;
    const margin = 40;
    const grid = (canvas.width - margin * 2) / (size - 1);

    let board = [];
    let currentPlayer = 1; // 1 black, 2 white
    const aiPlayer = 2;
    let blackScore = 0;
    let whiteScore = 0;
    let consecutivePasses = 0;

    function initBoard() {
      board = Array(size).fill().map(() => Array(size).fill(0));
      currentPlayer = 1;
      blackScore = 0;
      whiteScore = 0;
      consecutivePasses = 0;
      updateUI();
      clearLog();
      drawBoard();
    }

    function drawBoard() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Background
      ctx.fillStyle = '#d8a45d';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Grid
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 1;

      for (let i = 0; i < size; i++) {
        const pos = margin + i * grid;

        ctx.beginPath();
        ctx.moveTo(margin, pos);
        ctx.lineTo(canvas.width - margin, pos);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(pos, margin);
        ctx.lineTo(pos, canvas.height - margin);
        ctx.stroke();
      }

      // Star points
      const stars = [3, 9, 15];
      ctx.fillStyle = '#222';
      for (let x of stars) {
        for (let y of stars) {
          drawStar(x, y);
        }
      }

      // Stones
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          if (board[y][x] !== 0) {
            drawStone(x, y, board[y][x]);
          }
        }
      }
    }

    function drawStar(x, y) {
      const px = margin + x * grid;
      const py = margin + y * grid;

      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawStone(x, y, player) {
      const px = margin + x * grid;
      const py = margin + y * grid;

      const radius = grid / 2 - 2;

      const gradient = ctx.createRadialGradient(
        px - 5,
        py - 5,
        5,
        px,
        py,
        radius
      );

      if (player === 1) {
        gradient.addColorStop(0, '#666');
        gradient.addColorStop(1, '#000');
      } else {
        gradient.addColorStop(0, '#fff');
        gradient.addColorStop(1, '#bbb');
      }

      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();
    }

    function getCell(mx, my) {
      const x = Math.round((mx - margin) / grid);
      const y = Math.round((my - margin) / grid);

      if (x < 0 || x >= size || y < 0 || y >= size) return null;
      return { x, y };
    }

    function neighbors(x, y) {
      return [
        [x + 1, y],
        [x - 1, y],
        [x, y + 1],
        [x, y - 1]
      ].filter(([nx, ny]) => nx >= 0 && nx < size && ny >= 0 && ny < size);
    }

    function getGroup(x, y, visited = new Set()) {
      const key = `${x},${y}`;
      if (visited.has(key)) return [];
      visited.add(key);

      const color = board[y][x];
      let group = [[x, y]];

      for (const [nx, ny] of neighbors(x, y)) {
        if (board[ny][nx] === color) {
          group = group.concat(getGroup(nx, ny, visited));
        }
      }

      return group;
    }

    function hasLiberty(group) {
      for (const [x, y] of group) {
        for (const [nx, ny] of neighbors(x, y)) {
          if (board[ny][nx] === 0) return true;
        }
      }
      return false;
    }

    function removeGroup(group) {
      for (const [x, y] of group) {
        board[y][x] = 0;
      }
    }

    function placeStone(x, y, isAI = false) {
      if (board[y][x] !== 0) return;

      board[y][x] = currentPlayer;

      const enemy = currentPlayer === 1 ? 2 : 1;
      let captured = 0;

      for (const [nx, ny] of neighbors(x, y)) {
        if (board[ny][nx] === enemy) {
          const group = getGroup(nx, ny);
          if (!hasLiberty(group)) {
            captured += group.length;
            removeGroup(group);
          }
        }
      }

      const selfGroup = getGroup(x, y);
      if (!hasLiberty(selfGroup)) {
        board[y][x] = 0;
        return;
      }

      if (captured > 0) {
        if (currentPlayer === 1) blackScore += captured;
        else whiteScore += captured;
      }

      addLog(`${currentPlayer === 1 ? 'Black' : 'White'} played (${x + 1}, ${y + 1})${isAI ? ' [AI]' : ''}`);

      currentPlayer = enemy;
      consecutivePasses = 0;
      updateUI();
      drawBoard();

      if (currentPlayer === aiPlayer) {
        setTimeout(aiMove, 500);
      }
    }

    canvas.addEventListener('click', (e) => {
      if (currentPlayer === aiPlayer) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      const cell = getCell(mx, my);
      if (!cell) return;

      placeStone(cell.x, cell.y);
    });

    function aiMove() {
      const possibleMoves = [];

      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          if (board[y][x] === 0) {
            possibleMoves.push({ x, y });
          }
        }
      }

      if (possibleMoves.length === 0) {
        currentPlayer = 1;
        updateUI();
        return;
      }

      // Smart preference: center positions
      possibleMoves.sort((a, b) => {
        const da = Math.abs(a.x - 9) + Math.abs(a.y - 9);
        const db = Math.abs(b.x - 9) + Math.abs(b.y - 9);
        return da - db;
      });

      const move = possibleMoves[Math.floor(Math.random() * Math.min(10, possibleMoves.length))];

      placeStone(move.x, move.y, true);
    }

    function updateUI() {
      document.getElementById('turnText').innerText =
        currentPlayer === 1 ? 'Black Turn' : 'White Turn';

      document.getElementById('blackScore').innerText = blackScore;
      document.getElementById('whiteScore').innerText = whiteScore;
    }

    function addLog(text) {
      const log = document.getElementById('log');
      const item = document.createElement('div');
      item.textContent = text;
      log.prepend(item);
    }

    function clearLog() {
      document.getElementById('log').innerHTML = '';
    }

    document.getElementById('passBtn').addEventListener('click', () => {
      addLog(`${currentPlayer === 1 ? 'Black' : 'White'} passed`);
      consecutivePasses++;

      if (consecutivePasses >= 2) {
        let winner = 'Draw';

        if (blackScore > whiteScore) winner = 'Black Wins';
        if (whiteScore > blackScore) winner = 'White Wins';

        setTimeout(() => {
          alert(`Game Over! ${winner}`);
        }, 100);
      }

      currentPlayer = currentPlayer === 1 ? 2 : 1;
      updateUI();
    });

    document.getElementById('resetBtn').addEventListener('click', () => {
      initBoard();
    });

    initBoard();
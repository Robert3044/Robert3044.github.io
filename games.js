/* ================================================================
   GAMES
   ================================================================ */
let currentGameCleanup = null;

function loadGame(name) {
  try {
    document.getElementById('game-selector').style.display = 'none';
    document.getElementById('game-container').style.display = 'block';
    const area = document.getElementById('game-area');
    area.innerHTML = '';
    if (currentGameCleanup) { try { currentGameCleanup(); } catch(e) {} currentGameCleanup = null; }
    
    if (name === 'gomoku') initGomoku(area);
    else if (name === 'fruit') initFruit(area);
    else if (name === 'xiangqi') initXiangqi(area);
  } catch(e) {
    console.error('Game load error:', e);
    backToGameList();
  }
}

function backToGameList() {
  if (currentGameCleanup) { try { currentGameCleanup(); } catch(e) {} currentGameCleanup = null; }
  var sel = document.getElementById('game-selector');
  var con = document.getElementById('game-container');
  var area = document.getElementById('game-area');
  if (sel) sel.style.display = '';
  if (con) con.style.display = 'none';
  if (area) area.innerHTML = '';
}

/* ---------- GOMOKU ---------- */
function initGomoku(container) {
  container.innerHTML = `
    <div class="game-canvas-wrap">
      <h3 style="text-align:center;margin-bottom:8px">五子棋 <span class="badge badge-cyan">人机对战</span></h3>
      <canvas id="gomoku-board" width="450" height="450"></canvas>
      <div class="game-info" id="gomoku-status">黑棋（你）先行</div>
      <div class="game-controls">
        <button class="btn btn-outline" onclick="gomokuUndo()">悔棋</button>
        <button class="btn btn-danger" onclick="gomokuRestart()">重新开始</button>
      </div>
    </div>`;
  
  const canvas = document.getElementById('gomoku-board');
  const ctx = canvas.getContext('2d');
  const SIZE = 15, CELL = 30, PAD = 0;
  let board = [], history = [], gameOver = false, turn = 1; // 1=black(player), 2=white(AI)
  
  function init() {
    board = Array.from({length: SIZE}, () => Array(SIZE).fill(0));
    history = []; gameOver = false; turn = 1;
    document.getElementById('gomoku-status').textContent = '黑棋（你）先行';
    draw();
  }
  
  function draw() {
    ctx.fillStyle = '#1e1830'; ctx.fillRect(0, 0, 450, 450);
    ctx.strokeStyle = '#ffffff25'; ctx.lineWidth = 1;
    for (let i = 0; i < SIZE; i++) {
      ctx.beginPath(); ctx.moveTo(i * CELL + CELL/2, CELL/2); ctx.lineTo(i * CELL + CELL/2, (SIZE-1)*CELL + CELL/2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(CELL/2, i * CELL + CELL/2); ctx.lineTo((SIZE-1)*CELL + CELL/2, i * CELL + CELL/2); ctx.stroke();
    }
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
      if (board[r][c]) {
        const x = c * CELL + CELL/2, y = r * CELL + CELL/2;
        ctx.beginPath(); ctx.arc(x, y, CELL/2 - 3, 0, Math.PI * 2);
        if (board[r][c] === 1) {
          const grad = ctx.createRadialGradient(x-3, y-3, 2, x, y, CELL/2-3);
          grad.addColorStop(0, '#555'); grad.addColorStop(1, '#111');
          ctx.fillStyle = grad;
        } else {
          const grad = ctx.createRadialGradient(x-3, y-3, 2, x, y, CELL/2-3);
          grad.addColorStop(0, '#fff'); grad.addColorStop(1, '#ccc');
          ctx.fillStyle = grad;
        }
        ctx.fill();
        ctx.strokeStyle = board[r][c] === 1 ? '#ff7b8a44' : '#b48eff44'; ctx.lineWidth = 1.5; ctx.stroke();
      }
    }
  }
  
  function checkWin(r, c, player) {
    const dirs = [[0,1],[1,0],[1,1],[1,-1]];
    for (const [dr, dc] of dirs) {
      let count = 1;
      for (let d = 1; d < 5; d++) { const nr=r+dr*d,nc=c+dc*d; if(nr>=0&&nr<SIZE&&nc>=0&&nc<SIZE&&board[nr][nc]===player) count++; else break; }
      for (let d = 1; d < 5; d++) { const nr=r-dr*d,nc=c-dc*d; if(nr>=0&&nr<SIZE&&nc>=0&&nc<SIZE&&board[nr][nc]===player) count++; else break; }
      if (count >= 5) return true;
    }
    return false;
  }
  
  // AI: scoring-based
  const scores = { five: 1000000, openFour: 100000, four: 10000, openThree: 5000, three: 1000, openTwo: 500, two: 100, one: 10 };
  
  function evaluateLine(r, c, dr, dc, player) {
    let count = 1, block = 0, space = 0;
    // forward
    for (let i = 1; i <= 4; i++) {
      const nr = r+dr*i, nc = c+dc*i;
      if (nr<0||nr>=SIZE||nc<0||nc>=SIZE) { block++; break; }
      if (board[nr][nc] === player) count++;
      else if (board[nr][nc] === 0) { space++; break; }
      else { block++; break; }
    }
    // backward
    for (let i = 1; i <= 4; i++) {
      const nr = r-dr*i, nc = c-dc*i;
      if (nr<0||nr>=SIZE||nc<0||nc>=SIZE) { block++; break; }
      if (board[nr][nc] === player) count++;
      else if (board[nr][nc] === 0) { space++; break; }
      else { block++; break; }
    }
    if (count >= 5) return scores.five;
    if (block === 2) return 0;
    if (count === 4) return block === 0 ? scores.openFour : scores.four;
    if (count === 3) return block === 0 ? scores.openThree : scores.three;
    if (count === 2) return block === 0 ? scores.openTwo : scores.two;
    if (count === 1) return scores.one;
    return 0;
  }
  
  function aiMove() {
    let bestScore = -1, bestR = -1, bestC = -1;
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
      if (board[r][c] !== 0) continue;
      // only consider positions near existing stones
      let near = false;
      for (let dr = -2; dr <= 2 && !near; dr++) for (let dc = -2; dc <= 2 && !near; dc++) {
        const nr=r+dr,nc=c+dc;
        if (nr>=0&&nr<SIZE&&nc>=0&&nc<SIZE&&board[nr][nc]!==0) near=true;
      }
      if (!near && !(r===7&&c===7)) continue;
      
      let score = 0;
      const dirs = [[0,1],[1,0],[1,1],[1,-1]];
      // attack score
      for (const [dr,dc] of dirs) score += evaluateLine(r,c,dr,dc,2);
      // defense score (opponent)
      for (const [dr,dc] of dirs) score += evaluateLine(r,c,dr,dc,1) * 0.9;
      
      if (score > bestScore) { bestScore = score; bestR = r; bestC = c; }
    }
    if (bestR === -1) { bestR = 7; bestC = 7; }
    return [bestR, bestC];
  }
  
  let aiTimer;
  function gomokuClick(e) {
    if (gameOver || turn !== 1) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * canvas.width / rect.width, y = (e.clientY - rect.top) * canvas.height / rect.height;
    const c = Math.round((x - CELL/2) / CELL), r = Math.round((y - CELL/2) / CELL);
    if (r < 0 || r >= SIZE || c < 0 || c >= SIZE || board[r][c] !== 0) return;
    
    board[r][c] = 1; history.push([r, c, 1]); draw();
    if (checkWin(r, c, 1)) { gameOver = true; document.getElementById('gomoku-status').textContent = '你赢了！'; return; }
    
    turn = 2; document.getElementById('gomoku-status').textContent = '白棋思考中...';
    aiTimer = setTimeout(() => {
      const [ar, ac] = aiMove();
      board[ar][ac] = 2; history.push([ar, ac, 2]); draw();
      if (checkWin(ar, ac, 2)) { gameOver = true; document.getElementById('gomoku-status').textContent = 'AI赢了，再来一局！'; return; }
      turn = 1; document.getElementById('gomoku-status').textContent = '轮到你了';
    }, 200);
  }
  canvas.addEventListener('click', gomokuClick);

  window.gomokuUndo = function() {
    if (history.length < 2 || gameOver || turn !== 1) return;
    for (let i = 0; i < 2; i++) { const [r,c] = history.pop(); board[r][c] = 0; }
    turn = 1; draw(); document.getElementById('gomoku-status').textContent = '已悔棋，轮到你了';
  };
  window.gomokuRestart = function() { clearTimeout(aiTimer); init(); };
  
  init();
  currentGameCleanup = () => { clearTimeout(aiTimer); canvas.removeEventListener('click', gomokuClick); };
}

/* ---------- FRUIT NINJA ---------- */
function initFruit(container) {
  container.innerHTML = `
    <div class="game-canvas-wrap">
      <h3 style="text-align:center;margin-bottom:8px">切水果 <span class="badge badge-green">鼠标/触屏</span></h3>
      <canvas id="fruit-canvas" width="600" height="400"></canvas>
      <div class="game-info" id="fruit-score">得分: 0 | 生命: </div>
      <div class="game-controls">
        <button class="btn btn-danger" onclick="fruitRestart()">重新开始</button>
      </div>
    </div>`;
  
  const canvas = document.getElementById('fruit-canvas');
  const ctx = canvas.getContext('2d');
  let fruits = [], sliceTrail = [], score = 0, lives = 3, gameRunning = true, animId;
  const fruitTypes = [
    {emoji:'🍎',color:'#ff4444',size:30},{emoji:'🍊',color:'#ff8800',size:28},
    {emoji:'🍋',color:'#ffdd00',size:26},{emoji:'🍉',color:'#44cc44',size:35},
    {emoji:'🍇',color:'#8844cc',size:28},{emoji:'🍑',color:'#ff8888',size:27},
    {emoji:'🥝',color:'#88cc44',size:25}
  ];
  
  function spawnFruit() {
    const type = fruitTypes[Math.floor(Math.random() * fruitTypes.length)];
    const x = 50 + Math.random() * 500;
    fruits.push({
      x, y: 420, vx: (Math.random()-0.5)*3, vy: -(8 + Math.random()*4),
      rot: Math.random()*Math.PI*2, rotV: (Math.random()-0.5)*0.15,
      ...type, sliced: false, sliceTime: 0
    });
  }
  
  let mouseDown = false, lastMouse = null;
  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    return { x: (t.clientX - rect.left) * canvas.width / rect.width, y: (t.clientY - rect.top) * canvas.height / rect.height };
  }
  
  function onMouseDown(e) { mouseDown = true; lastMouse = getPos(e); }
  function onMouseUp() { mouseDown = false; lastMouse = null; }
  function onMouseMove(e) {
    if (!mouseDown || !gameRunning) return;
    const pos = getPos(e);
    sliceTrail.push({x: pos.x, y: pos.y, life: 10});
    
    fruits.forEach(f => {
      if (f.sliced) return;
      if (lastMouse) {
        // line-circle intersection
        const dx = pos.x - lastMouse.x, dy = pos.y - lastMouse.y;
        const fx = lastMouse.x - f.x, fy = lastMouse.y - f.y;
        const a = dx*dx+dy*dy, b = 2*(fx*dx+fy*dy), c = fx*fx+fy*fy - f.size*f.size;
        let disc = b*b - 4*a*c;
        if (disc >= 0) {
          disc = Math.sqrt(disc);
          const t1 = (-b-disc)/(2*a), t2 = (-b+disc)/(2*a);
          if ((t1>=0&&t1<=1)||(t2>=0&&t2<=1)||(t1<0&&t2>1)) {
            f.sliced = true; f.sliceTime = 30; score++;
          }
        }
      }
      lastMouse = pos;
    });
  }
  
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('touchstart', e => { e.preventDefault(); onMouseDown(e); });
  canvas.addEventListener('touchend', onMouseUp);
  canvas.addEventListener('touchmove', e => { e.preventDefault(); onMouseMove(e); });
  
  let spawnTimer = 0;
  function update() {
    spawnTimer++;
    if (spawnTimer % 40 === 0) spawnFruit();
    if (spawnTimer % 60 === 0) spawnFruit(); // double spawn sometimes
    
    fruits.forEach(f => {
      f.x += f.vx; f.y += f.vy; f.vy += 0.18; f.rot += f.rotV;
      if (f.sliced) f.sliceTime--;
    });
    fruits = fruits.filter(f => {
      if (f.sliced && f.sliceTime <= 0) return false;
      if (f.y > 450) { if (!f.sliced) { lives--; } return false; }
      return true;
    });
    sliceTrail = sliceTrail.filter(t => { t.life--; return t.life > 0; });
    
    if (lives <= 0) gameRunning = false;
    const hearts = '\u2764\uFE0F'.repeat(Math.max(0,lives)) + '\uD83D\uDDA4'.repeat(Math.max(0,3-lives));
    document.getElementById('fruit-score').textContent = `\u5F97\u5206: ${score} | \u751F\u547D: ${hearts}`;
  }
  
  function drawFruit() {
    ctx.fillStyle = '#0a0812'; ctx.fillRect(0, 0, 600, 400);
    
    // trail
    sliceTrail.forEach(t => {
      ctx.beginPath(); ctx.arc(t.x, t.y, 3, 0, Math.PI*2);
      ctx.fillStyle = `rgba(255,123,138,${t.life/10})`; ctx.fill();
    });
    
    fruits.forEach(f => {
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot);
      if (f.sliced) {
        ctx.globalAlpha = f.sliceTime / 30;
        ctx.fillStyle = f.color;
        ctx.fillRect(-f.size/2, -f.size/2, f.size, f.size/2);
        ctx.fillRect(-f.size/2, 2, f.size, f.size/2);
        ctx.globalAlpha = 1;
      } else {
        ctx.font = `${f.size * 1.5}px serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(f.emoji, 0, 0);
      }
      ctx.restore();
    });
    
    if (!gameRunning) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, 600, 400);
      ctx.fillStyle = '#b48eff'; ctx.font = 'bold 36px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('\u6E38\u620F\u7ED3\u675F!', 300, 170);
      ctx.fillStyle = '#ff7b8a'; ctx.font = '24px sans-serif';
      ctx.fillText(`\u6700\u7EC8\u5F97\u5206: ${score}`, 300, 220);
      ctx.fillStyle = '#ffffff80'; ctx.font = '16px sans-serif';
      ctx.fillText('\u70B9\u51FB\u201C\u91CD\u65B0\u5F00\u59CB\u201D\u518D\u6765\u4E00\u5C40', 300, 260);
    }
  }
  
  function gameLoop() {
    if (gameRunning) update();
    drawFruit();
    animId = requestAnimationFrame(gameLoop);
  }
  
  window.fruitRestart = function() {
    fruits = []; score = 0; lives = 3; gameRunning = true; spawnTimer = 0;
  };
  
  gameLoop();
  currentGameCleanup = () => {
    cancelAnimationFrame(animId);
    canvas.removeEventListener('mousedown', onMouseDown);
    canvas.removeEventListener('mouseup', onMouseUp);
    canvas.removeEventListener('mousemove', onMouseMove);
  };
}

/* ---------- CHINESE CHESS (XIANGQI) ---------- */
function initXiangqi(container) {
  container.innerHTML = `
    <div class="game-canvas-wrap">
      <h3 style="text-align:center;margin-bottom:8px">中国象棋 <span class="badge badge-magenta">人机对战</span></h3>
      <canvas id="xiangqi-board" width="540" height="600"></canvas>
      <div class="game-info" id="xiangqi-status">红方（你）先行</div>
      <div class="game-controls">
        <button class="btn btn-outline" onclick="xiangqiUndo()">悔棋</button>
        <button class="btn btn-danger" onclick="xiangqiRestart()">重新开始</button>
        <select id="xiangqi-diff" style="background:var(--bg3);color:var(--text);padding:8px 12px;border-radius:var(--radius);border:1px solid #ffffff10">
          <option value="1">初级</option>
          <option value="2" selected>中级</option>
          <option value="3">高级</option>
        </select>
      </div>
    </div>`;
  
  const canvas = document.getElementById('xiangqi-board');
  const ctx = canvas.getContext('2d');
  const CW = 60, CH = 60, OX = 30, OY = 30;
  
  // Piece types: K=king, A=advisor, E=elephant, H=horse, R=rook, C=cannon, P=pawn
  // Red pieces uppercase label, Black lowercase
  const INIT_BOARD = [
    ['r','h','e','a','k','a','e','h','r'],
    [' ',' ',' ',' ',' ',' ',' ',' ',' '],
    [' ','c',' ',' ',' ',' ',' ','c',' '],
    ['p',' ','p',' ','p',' ','p',' ','p'],
    [' ',' ',' ',' ',' ',' ',' ',' ',' '],
    [' ',' ',' ',' ',' ',' ',' ',' ',' '],
    ['P',' ','P',' ','P',' ','P',' ','P'],
    [' ','C',' ',' ',' ',' ',' ','C',' '],
    [' ',' ',' ',' ',' ',' ',' ',' ',' '],
    ['R','H','E','A','K','A','E','H','R']
  ];
  
  let board, selected, validMoves, history, gameOver, turn; // 1=red(player), 2=black(AI)
  
  const pieceNames = {
    'K':'帅','A':'仕','E':'相','H':'馬','R':'車','C':'炮','P':'兵',
    'k':'将','a':'士','e':'象','h':'馬','r':'車','c':'砲','p':'卒'
  };
  const pieceValues = {'K':10000,'A':20,'E':20,'H':40,'R':90,'C':45,'P':10,' ':0};
  
  function initBoard() {
    board = INIT_BOARD.map(row => [...row]);
    selected = null; validMoves = []; history = []; gameOver = false; turn = 1;
    document.getElementById('xiangqi-status').textContent = '红方（你）先行';
    draw();
  }
  
  function isRed(p) { return p >= 'A' && p <= 'Z'; }
  function isBlack(p) { return p >= 'a' && p <= 'z'; }
  function isPlayer(p) { return isRed(p); }
  function isAI(p) { return isBlack(p); }
  function sameTeam(a, b) { return (isRed(a) && isRed(b)) || (isBlack(a) && isBlack(b)); }
  
  function draw() {
    ctx.fillStyle = '#1a1510'; ctx.fillRect(0, 0, 540, 600);
    // board border
    ctx.strokeStyle = '#ffffff25'; ctx.lineWidth = 1;
    ctx.strokeRect(OX - 5, OY - 5, 8*CW + 10, 9*CH + 10);
    
    // grid
    for (let r = 0; r < 10; r++) {
      ctx.beginPath(); ctx.moveTo(OX, OY + r*CH); ctx.lineTo(OX + 8*CW, OY + r*CH); ctx.stroke();
    }
    for (let c = 0; c < 9; c++) {
      if (c === 0 || c === 8) {
        ctx.beginPath(); ctx.moveTo(OX + c*CW, OY); ctx.lineTo(OX + c*CW, OY + 9*CH); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(OX + c*CW, OY); ctx.lineTo(OX + c*CW, OY + 4*CH); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(OX + c*CW, OY + 5*CH); ctx.lineTo(OX + c*CW, OY + 9*CH); ctx.stroke();
      }
    }
    // diagonals
    ctx.beginPath(); ctx.moveTo(OX+3*CW,OY); ctx.lineTo(OX+5*CW,OY+2*CH); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(OX+5*CW,OY); ctx.lineTo(OX+3*CW,OY+2*CH); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(OX+3*CW,OY+7*CH); ctx.lineTo(OX+5*CW,OY+9*CH); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(OX+5*CW,OY+7*CH); ctx.lineTo(OX+3*CW,OY+9*CH); ctx.stroke();
    // river
    ctx.fillStyle = '#ff7b8a10'; ctx.fillRect(OX, OY+4*CH, 8*CW, CH);
    ctx.fillStyle = '#ffffff35'; ctx.font = '20px serif'; ctx.textAlign = 'center';
    ctx.fillText('楚 河', OX+2*CW, OY+4.6*CH); ctx.fillText('汉 界', OX+6*CW, OY+4.6*CH);
    
    // pieces
    for (let r = 0; r < 10; r++) for (let c = 0; c < 9; c++) {
      const p = board[r][c]; if (p === ' ') continue;
      const x = OX + c*CW, y = OY + r*CH;
      const red = isRed(p);
      // highlight selected
      if (selected && selected[0] === r && selected[1] === c) {
        ctx.beginPath(); ctx.arc(x, y, 28, 0, Math.PI*2);
        ctx.fillStyle = 'rgba(255,123,138,0.2)'; ctx.fill();
        ctx.strokeStyle = '#ff7b8a'; ctx.lineWidth = 2; ctx.stroke();
      }
      // piece circle
      ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI*2);
      const grad = ctx.createRadialGradient(x-4,y-4,2,x,y,24);
      grad.addColorStop(0, red ? '#4a2020' : '#202040');
      grad.addColorStop(1, red ? '#2a1010' : '#101030');
      ctx.fillStyle = grad; ctx.fill();
      ctx.strokeStyle = red ? '#ff4444' : '#4488ff'; ctx.lineWidth = 1.5; ctx.stroke();
      // text
      ctx.fillStyle = red ? '#ff6666' : '#6688ff'; ctx.font = 'bold 18px "Microsoft YaHei",serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(pieceNames[p] || p, x, y);
    }
    
    // valid move dots
    validMoves.forEach(([mr, mc]) => {
      const x = OX + mc*CW, y = OY + mr*CH;
      if (board[mr][mc] !== ' ') {
        ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI*2);
        ctx.strokeStyle = 'rgba(180,142,255,0.6)'; ctx.lineWidth = 2; ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI*2);
        ctx.fillStyle = 'rgba(94,234,212,0.5)'; ctx.fill();
      }
    });
  }
  
  // Move generation (simplified but complete)
  function getValidMoves(r, c) {
    const p = board[r][c]; if (p === ' ') return [];
    const moves = [];
    const red = isRed(p);
    const type = p.toUpperCase();
    
    function add(nr, nc) {
      if (nr < 0 || nr > 9 || nc < 0 || nc > 8) return false;
      if (board[nr][nc] !== ' ' && sameTeam(p, board[nr][nc])) return false;
      moves.push([nr, nc]); return true;
    }
    
    if (type === 'K') { // King
      [[0,1],[0,-1],[1,0],[-1,0]].forEach(([dr,dc]) => add(r+dr, c+dc));
    } else if (type === 'A') { // Advisor
      [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([dr,dc]) => {
        const nr = r+dr, nc = c+dc;
        if (red) { if (nr>=7&&nr<=9&&nc>=3&&nc<=5) add(nr,nc); }
        else { if (nr>=0&&nr<=2&&nc>=3&&nc<=5) add(nr,nc); }
      });
    } else if (type === 'E') { // Elephant
      [[2,2],[2,-2],[-2,2],[-2,-2]].forEach(([dr,dc]) => {
        const nr = r+dr, nc = c+dc;
        const br = r+dr/2, bc = c+dc/2; // blocking point
        if (nr<0||nr>9||nc<0||nc>8) return;
        // can't cross river
        if (red && nr < 5) return;
        if (!red && nr > 4) return;
        if (board[br][bc] !== ' ') return; // blocked
        add(nr, nc);
      });
    } else if (type === 'H') { // Horse
      const hMoves = [[-2,-1,-1,0],[-2,1,-1,0],[2,-1,1,0],[2,1,1,0],[-1,-2,0,-1],[-1,2,0,1],[1,-2,0,-1],[1,2,0,1]];
      hMoves.forEach(([dr,dc,br,bc]) => {
        const nr=r+dr, nc=c+dc;
        if (nr<0||nr>9||nc<0||nc>8) return;
        if (board[r+br][c+bc] !== ' ') return; // leg blocked
        add(nr, nc);
      });
    } else if (type === 'R') { // Rook
      for (const [dr,dc] of [[0,1],[0,-1],[1,0],[-1,0]]) {
        for (let i = 1; i < 10; i++) {
          const nr=r+dr*i, nc=c+dc*i;
          if (nr<0||nr>9||nc<0||nc>8) break;
          if (board[nr][nc] !== ' ') { add(nr,nc); break; }
          add(nr,nc);
        }
      }
    } else if (type === 'C') { // Cannon
      for (const [dr,dc] of [[0,1],[0,-1],[1,0],[-1,0]]) {
        let jumped = false;
        for (let i = 1; i < 10; i++) {
          const nr=r+dr*i, nc=c+dc*i;
          if (nr<0||nr>9||nc<0||nc>8) break;
          if (!jumped) {
            if (board[nr][nc] !== ' ') jumped = true;
            else add(nr,nc);
          } else {
            if (board[nr][nc] !== ' ') { add(nr,nc); break; }
          }
        }
      }
    } else if (type === 'P') { // Pawn
      if (red) {
        add(r-1, c); // forward
        if (r <= 4) { add(r, c-1); add(r, c+1); } // after river, sideways
      } else {
        add(r+1, c);
        if (r >= 5) { add(r, c-1); add(r, c+1); }
      }
    }
    
    return moves;
  }
  
  function isInCheck(isRedTeam) {
    const king = isRedTeam ? 'K' : 'k';
    let kr = -1, kc = -1;
    for (let r = 0; r < 10; r++) for (let c = 0; c < 9; c++) {
      if (board[r][c] === king) { kr = r; kc = c; }
    }
    if (kr === -1) return true;
    for (let r = 0; r < 10; r++) for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (p === ' ' || (isRedTeam ? isRed(p) : isBlack(p))) continue;
      const moves = getValidMoves(r, c);
      if (moves.some(([mr,mc]) => mr===kr && mc===kc)) return true;
    }
    return false;
  }
  
  function makeMove(fr, fc, tr, tc) {
    const captured = board[tr][tc];
    history.push({fr,fc,tr,tc,captured,piece:board[fr][fc]});
    board[tr][tc] = board[fr][fc]; board[fr][fc] = ' ';
    return captured;
  }
  
  function undoMove() {
    if (history.length === 0) return;
    const m = history.pop();
    board[m.fr][m.fc] = m.piece; board[m.tr][m.tc] = m.captured;
  }
  
  // AI: minimax with alpha-beta
  function evaluate() {
    let score = 0;
    for (let r = 0; r < 10; r++) for (let c = 0; c < 9; c++) {
      const p = board[r][c]; if (p === ' ') continue;
      const val = pieceValues[p.toUpperCase()] || 0;
      let posBonus = 0;
      const type = p.toUpperCase();
      if (type === 'P') {
        posBonus = isRed(p) ? (r <= 4 ? 5 : 0) : (r >= 5 ? 5 : 0);
      }
      if (type === 'H') posBonus = 5 - Math.abs(4 - c);
      
      score += isBlack(p) ? (val + posBonus) : -(val + posBonus);
    }
    return score;
  }
  
  function getAllMoves(forBlack) {
    const moves = [];
    for (let r = 0; r < 10; r++) for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (p === ' ') continue;
      if (forBlack ? isBlack(p) : isRed(p)) {
        getValidMoves(r, c).forEach(([tr,tc]) => moves.push([r,c,tr,tc]));
      }
    }
    return moves;
  }
  
  function minimax(depth, alpha, beta, isMax) {
    if (depth === 0) return evaluate();
    const moves = getAllMoves(!isMax);
    if (moves.length === 0) return isMax ? -9999 : 9999;
    
    moves.sort((a,b) => {
      const ca = board[a[2]][a[3]] !== ' ' ? 1 : 0;
      const cb = board[b[2]][b[3]] !== ' ' ? 1 : 0;
      return cb - ca;
    });
    
    if (isMax) {
      let val = -Infinity;
      for (const [fr,fc,tr,tc] of moves) {
        const cap = makeMove(fr,fc,tr,tc);
        val = Math.max(val, minimax(depth-1, alpha, beta, false));
        undoMove();
        alpha = Math.max(alpha, val);
        if (beta <= alpha) break;
      }
      return val;
    } else {
      let val = Infinity;
      for (const [fr,fc,tr,tc] of moves) {
        const cap = makeMove(fr,fc,tr,tc);
        val = Math.min(val, minimax(depth-1, alpha, beta, true));
        undoMove();
        beta = Math.min(beta, val);
        if (beta <= alpha) break;
      }
      return val;
    }
  }
  
  function aiMove() {
    const diff = parseInt(document.getElementById('xiangqi-diff').value);
    const depth = diff === 1 ? 1 : diff === 2 ? 2 : 3;
    const moves = getAllMoves(true);
    if (moves.length === 0) return null;
    
    let bestVal = -Infinity, bestMove = moves[0];
    for (const [fr,fc,tr,tc] of moves) {
      const cap = makeMove(fr,fc,tr,tc);
      const val = minimax(depth-1, -Infinity, Infinity, false);
      undoMove();
      if (val > bestVal) { bestVal = val; bestMove = [fr,fc,tr,tc]; }
    }
    return bestMove;
  }
  
  let aiTimer;
  function xqClick(e) {
    if (gameOver || turn !== 1) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * canvas.width / rect.width, my = (e.clientY - rect.top) * canvas.height / rect.height;
    const c = Math.round((mx - OX) / CW), r = Math.round((my - OY) / CH);
    if (r < 0 || r > 9 || c < 0 || c > 8) return;
    
    const p = board[r][c];
    
    if (selected) {
      const [sr, sc] = selected;
      if (p !== ' ' && isRed(p)) {
        selected = [r, c]; validMoves = getValidMoves(r, c); draw(); return;
      }
      if (validMoves.some(([mr,mc]) => mr===r && mc===c)) {
        const cap = makeMove(sr, sc, r, c);
        selected = null; validMoves = []; draw();
        
        if (cap.toUpperCase() === 'K') { gameOver = true; document.getElementById('xiangqi-status').textContent = '你赢了！'; return; }
        
        turn = 2; document.getElementById('xiangqi-status').textContent = '黑方思考中...';
        aiTimer = setTimeout(() => {
          const am = aiMove();
          if (!am) { gameOver = true; document.getElementById('xiangqi-status').textContent = 'AI无棋可走，你赢了！'; return; }
          const [fr,fc,tr,tc] = am;
          const cap2 = makeMove(fr,fc,tr,tc);
          draw();
          if (cap2.toUpperCase() === 'K') { gameOver = true; document.getElementById('xiangqi-status').textContent = 'AI赢了！'; return; }
          turn = 1; document.getElementById('xiangqi-status').textContent = '轮到你了';
        }, 300);
      } else {
        selected = null; validMoves = []; draw();
      }
    } else {
      if (p !== ' ' && isRed(p)) {
        selected = [r, c]; validMoves = getValidMoves(r, c); draw();
      }
    }
  }
  canvas.addEventListener('click', xqClick);

  window.xiangqiUndo = function() {
    if (history.length < 2 || gameOver || turn !== 1) return;
    undoMove(); undoMove(); turn = 1; selected = null; validMoves = [];
    draw(); document.getElementById('xiangqi-status').textContent = '已悔棋，轮到你了';
  };
  window.xiangqiRestart = function() { clearTimeout(aiTimer); initBoard(); };
  
  initBoard();
  currentGameCleanup = () => { clearTimeout(aiTimer); canvas.removeEventListener('click', xqClick); };
}


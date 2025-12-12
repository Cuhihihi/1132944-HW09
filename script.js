// 讓 jshint 忽略對 document.getElementById/getElementsByClassName 的警告
/* jshint -W069 */ 

var board = Array(9).fill(null); 
var playerXSymbol = '🍓'; // 玩家 (X) 的符號
var playerOSymbol = '🍩'; // 電腦 (O) 的符號

var current = playerXSymbol;
var active = true; 

// 在迴圈外定義單一的事件處理函數
function handleCellClick(event) {
    var i = parseInt(event.currentTarget.getAttribute('data-index'));
    playerMove(i);
}

// 初始化棋盤和遊戲狀態
function init() {
    var boardEl = document.getElementById('board');
    boardEl.innerHTML = '';
    board = Array(9).fill(null);
    active = true;
    current = playerXSymbol;
    document.getElementById('status').innerText = '準備好了嗎？玩家 (' + playerXSymbol + ') 先手！';

    for (var i = 0; i < 9; i++) {
        var cell = document.createElement('div');
        cell.classList.add('cell');
        
        cell.setAttribute('data-index', i);
        cell.onclick = handleCellClick;
        
        boardEl.appendChild(cell);
    }
}

// 玩家下棋 (🍓)
function playerMove(i) {
    if (!active || board[i]) return;

    board[i] = playerXSymbol;
    updateBoard();

    if (checkWin(playerXSymbol)) {
        endGame('恭喜！玩家 (' + playerXSymbol + ') 贏得了這場甜點大戰！'); 
        return;
    } else if (isFull()) {
        endGame('哇喔！這局甜點平手了！');
        return;
    }

    current = playerOSymbol;
    document.getElementById('status').innerText = '🍩 電腦正在思考下一塊甜點...';
    setTimeout(computerMove, 700); 
}

// ======================================================
// 🍩 電腦 (O) 必勝 AI 邏輯 (最終戰略調整) 🍩
// ======================================================

function computerMove() {
    var move = null;

    // 1. 獲勝：如果能一步贏，立刻贏
    move = findWinningMove(playerOSymbol);
    if (move !== null) {
        board[move] = playerOSymbol;
        processComputerOutcome();
        return;
    }

    // 2. 阻擋玩家獲勝：這是最高優先級的防禦
    move = findWinningMove(playerXSymbol);
    if (move !== null) {
        board[move] = playerOSymbol;
        processComputerOutcome();
        return;
    }
    
    // 3. 創造雙重威脅 (Fork)：電腦的核心攻擊
    move = findForkMove(playerOSymbol);
    if (move !== null) {
        board[move] = playerOSymbol;
        processComputerOutcome();
        return;
    }

    // 4. 阻擋玩家的雙重威脅 (最複雜的防禦，這裡不再使用 findForkMove，直接使用 findSafeBlockFork)
    move = findSafeBlockFork(playerXSymbol);
    if (move !== null) {
        board[move] = playerOSymbol;
        processComputerOutcome();
        return;
    }
    
    // 5. 佔據中心 (如果可用)
    if (board[4] === null) {
        board[4] = playerOSymbol;
        processComputerOutcome();
        return;
    }

    // 6. 佔據角位 (如果可用)
    var corners = [0, 2, 6, 8];
    for (var i = 0; i < corners.length; i++) {
        if (board[corners[i]] === null) {
            board[corners[i]] = playerOSymbol;
            processComputerOutcome();
            return;
        }
    }
    
    // 7. 佔據邊位 (作為最後手段)
    move = getRandomMove();
    if (move !== null) {
        board[move] = playerOSymbol;
        processComputerOutcome();
        return;
    }
    
    processComputerOutcome();
}

// 處理電腦下棋後的結果
function processComputerOutcome() {
    updateBoard();
    if (checkWin(playerOSymbol)) {
        endGame('🎊 太棒了！電腦 (' + playerOSymbol + ') 贏得了這場甜點派對！');
        return;
    } else if (isFull()) {
        endGame('哇喔！這局甜點平手了！');
        return;
    }
    current = playerXSymbol;
    document.getElementById('status').innerText = '輪到玩家 (' + playerXSymbol + ') 囉！該你選甜點了！';
}


/**
 * 🚨 新增函數：最安全的 Fork 阻擋策略 🚨
 * 尋找所有可以阻擋玩家 Fork 的點，並選擇最安全的阻擋點。
 * @param {string} opponentSymbol - 對手的符號 ('🍓')
 * @returns {number|null} - 最安全的阻擋位置
 */
function findSafeBlockFork(opponentSymbol) {
    var possibleMoves = [];
    var emptyIndices = [];
    for (var i = 0; i < board.length; i++) {
        if (board[i] === null) {
            emptyIndices.push(i);
        }
    }
    
    // 找出所有能創造 Fork 的點 (玩家的 Fork)
    var opponentForks = findForkMove(opponentSymbol);

    // 如果玩家沒有 Fork，則這個函數不執行任何操作
    if (opponentForks === null) {
        return null;
    }

    // 找到所有可以阻擋這個 Fork 的點
    // 為了簡化，我們採用最保守的策略：找到所有可以阻擋的點，並檢查是否會讓玩家下一步贏
    
    for (var i = 0; i < emptyIndices.length; i++) {
        var move = emptyIndices[i];
        
        var tempBoard = board.slice();
        tempBoard[move] = playerOSymbol; // 模擬電腦下棋進行阻擋
        
        // 檢查如果電腦下了這顆棋，是否成功消除了玩家的 Fork
        // 如果 findForkMove(opponentSymbol) 在這個 tempBoard 上返回 null，則阻擋成功
        
        // 檢查阻擋後，玩家是否有下一步獲勝的機會
        var immediateWinForOpponent = checkSimulatedWin(tempBoard, opponentSymbol);
        
        if (!immediateWinForOpponent && !checkIfForkIsCreated(tempBoard, move, opponentSymbol)) {
             possibleMoves.push(move);
        }
    }

    // 如果找到了安全的阻擋點，返回第一個
    if (possibleMoves.length > 0) {
        return possibleMoves[0]; 
    }
    
    // 如果找不到安全的阻擋點，則返回 null，讓程式往下執行（找中心/角位）
    return null;
}

// 輔助函數：檢查模擬棋盤上是否有玩家立即獲勝的機會
function checkSimulatedWin(tempBoard, playerSymbol) {
    var wins = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
    ];
    
    for (var i = 0; i < wins.length; i++) {
        var a = wins[i][0];
        var b = wins[i][1];
        var c = wins[i][2];
        
        if (tempBoard[a] === playerSymbol && tempBoard[b] === playerSymbol && tempBoard[c] === playerSymbol) {
            return true;
        }
    }
    return false;
}

// 輔助函數：檢查模擬下棋後是否創造了 Fork
function checkIfForkIsCreated(currentBoard, lastMove, playerSymbol) {
    var wins = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
    ];
    var winCount = 0;

    for (var j = 0; j < wins.length; j++) {
        if (isWinningLineOpen(currentBoard, wins[j], playerSymbol)) {
            winCount++;
        }
    }
    return winCount >= 2;
}

// 尋找一步能獲勝或阻擋的移動位置
function findWinningMove(playerSymbol) {
    var wins = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
    ];
    
    for (var j = 0; j < wins.length; j++) {
        var a = wins[j][0];
        var b = wins[j][1];
        var c = wins[j][2];
        
        var line = [board[a], board[b], board[c]];
        
        var playerCount = 0;
        var nullIndexInLine = -1;
        
        for (var k = 0; k < 3; k++) {
            if (line[k] === playerSymbol) {
                playerCount++;
            } else if (line[k] === null) {
                nullIndexInLine = k;
            }
        }
        
        var opponentSymbol = (playerSymbol === playerXSymbol) ? playerOSymbol : playerXSymbol;
        var opponentCount = 0;
        for (var k = 0; k < 3; k++) {
             if (line[k] === opponentSymbol) opponentCount++;
        }

        if (playerCount === 2 && nullIndexInLine !== -1 && opponentCount === 0) {
            return wins[j][nullIndexInLine]; 
        }
    }
    return null;
}


// 檢查某條線是否是開放獲勝線 (沒有被對手阻擋)
function isWinningLineOpen(currentBoard, lineIndices, playerSymbol) {
    var count = 0;
    var nullCount = 0;
    var opponentSymbol = (playerSymbol === playerXSymbol) ? playerOSymbol : playerXSymbol;

    for (var i = 0; i < 3; i++) {
        var index = lineIndices[i];
        if (currentBoard[index] === playerSymbol) {
            count++;
        } else if (currentBoard[index] === null) {
            nullCount++;
        } else if (currentBoard[index] === opponentSymbol) {
            return false;
        }
    }
    
    return count === 2 && nullCount === 1;
}


// 尋找創造雙重威脅的位置 (Fork)。
function findForkMove(playerSymbol) {
    var emptyIndices = [];
    for (var i = 0; i < board.length; i++) {
        if (board[i] === null) {
            emptyIndices.push(i);
        }
    }

    var wins = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
    ];

    for (var i = 0; i < emptyIndices.length; i++) {
        var tempBoard = board.slice();
        var move = emptyIndices[i];
        
        tempBoard[move] = playerSymbol;
        
        var winCount = 0;

        for (var j = 0; j < wins.length; j++) {
            if (isWinningLineOpen(tempBoard, wins[j], playerSymbol)) {
                winCount++;
            }
        }
        
        if (winCount >= 2) {
            return move;
        }
    }
    return null;
}


// ======================================================
// 保持不變的輔助函數
// ======================================================

function getRandomMove() {
    var empty = [];
    for (var i = 0; i < board.length; i++) {
        if (board[i] === null) {
            empty.push(i);
        }
    }
    return empty.length > 0 ? empty[Math.floor(Math.random() * empty.length)] : null;
}

function updateBoard() {
    var cells = document.getElementsByClassName('cell');
    for (var i = 0; i < 9; i++) {
        cells[i].innerText = board[i] || '';
        
        cells[i].classList.remove('X-player', 'O-player');
        if (board[i] === playerXSymbol) {
            cells[i].classList.add('X-player');
        } else if (board[i] === playerOSymbol) {
            cells[i].classList.add('O-player');
        }
    }
}

function checkWin(playerSymbol) {
    var wins = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
    ];
    
    for (var i = 0; i < wins.length; i++) {
        var a = wins[i][0];
        var b = wins[i][1];
        var c = wins[i][2];
        
        if (board[a] === playerSymbol && board[b] === playerSymbol && board[c] === playerSymbol) {
            return true;
        }
    }
    return false;
}

function isFull() {
    for (var i = 0; i < board.length; i++) {
        if (board[i] === null) {
            return false;
        }
    }
    return true;
}

function endGame(message) {
    document.getElementById('status').innerText = message;
    active = false;
}

function resetGame() {
    init();
}

init();

// 讓 jshint 忽略對 document.getElementById/getElementsByClassName 的警告
/* jshint -W069 */ 

var board = Array(9).fill(null); 
var current = 'X'; 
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
    current = 'X';
    document.getElementById('status').innerText = '玩家 (X) 先手';

    for (var i = 0; i < 9; i++) {
        var cell = document.createElement('div');
        cell.classList.add('cell');
        
        cell.setAttribute('data-index', i);
        cell.onclick = handleCellClick;
        
        boardEl.appendChild(cell);
    }
}

// 玩家下棋
function playerMove(i) {
    if (!active || board[i]) return;

    board[i] = 'X';
    updateBoard();

    if (checkWin('X')) {
        endGame('玩家 (X) 勝利！');
        return;
    } else if (isFull()) {
        endGame('平手！');
        return;
    }

    current = 'O';
    document.getElementById('status').innerText = '電腦思考中...';
    setTimeout(computerMove, 700); 
}

// ======================================================
// 🚨 電腦 (O) 必贏 AI 邏輯修改區 🚨
// ======================================================

// 這是電腦下棋的主函數，實施了勝利策略
function computerMove() {
    var move = null;

    // 1. 嘗試獲勝：尋找一步能直接結束遊戲的機會
    move = findWinningMove('O');
    if (move !== null) {
        board[move] = 'O';
        processComputerOutcome();
        return;
    }

    // 2. 阻擋玩家：尋找並阻擋玩家的獲勝機會
    move = findWinningMove('X');
    if (move !== null) {
        board[move] = 'O';
        processComputerOutcome();
        return;
    }
    
    // 3. 嘗試創造雙重威脅 (Fork)：這是電腦必勝的關鍵
    move = findForkMove('O');
    if (move !== null) {
        board[move] = 'O';
        processComputerOutcome();
        return;
    }

    // 4. 阻擋玩家的雙重威脅
    move = findForkMove('X');
    if (move !== null) {
        // 如果能阻擋玩家的雙重威脅，就佔據那個位置
        board[move] = 'O';
        processComputerOutcome();
        return;
    }

    // 5. 佔據中心 (如果可用)
    if (board[4] === null) {
        board[4] = 'O';
        processComputerOutcome();
        return;
    }

    // 6. 佔據角位 (如果可用)
    var corners = [0, 2, 6, 8];
    for (var i = 0; i < corners.length; i++) {
        if (board[corners[i]] === null) {
            board[corners[i]] = 'O';
            processComputerOutcome();
            return;
        }
    }
    
    // 7. 佔據邊位 (作為最後手段)
    move = getRandomMove();
    if (move !== null) {
        board[move] = 'O';
        processComputerOutcome();
        return;
    }
    
    // 如果棋盤滿了，則處理平局
    processComputerOutcome();
}

// 處理電腦下棋後的結果（檢查勝利/平局並更新狀態）
function processComputerOutcome() {
    updateBoard();
    if (checkWin('O')) {
        endGame('電腦 (O) 勝利！');
        return;
    } else if (isFull()) {
        endGame('平手！');
        return;
    }
    current = 'X';
    document.getElementById('status').innerText = '輪到玩家 (X)';
}


/**
 * 尋找一步棋後，是否會創造兩個（或多個）獨立的獲勝機會。
 * @param {string} player - 玩家標記 ('X' 或 'O')
 * @returns {number|null} - 創造 Fork 的位置索引，或 null
 */
function findForkMove(player) {
    var emptyIndices = [];
    for (var i = 0; i < board.length; i++) {
        if (board[i] === null) {
            emptyIndices.push(i);
        }
    }

    for (var i = 0; i < emptyIndices.length; i++) {
        var tempBoard = board.slice();
        var move = emptyIndices[i];
        
        // 模擬下棋
        tempBoard[move] = player;
        
        var winCount = 0;
        var wins = [
            [0, 1, 2], [3, 4, 5], [6, 7, 8],
            [0, 3, 6], [1, 4, 7], [2, 5, 8],
            [0, 4, 8], [2, 4, 6]
        ];

        // 檢查模擬下棋後是否創造了兩個以上的獲勝線
        for (var j = 0; j < wins.length; j++) {
            var [a, b, c] = wins[j]; // 這裡暫時使用 ES6 解構以簡化代碼
            
            // 使用臨時 board 檢查是否形成勝利線
            if (tempBoard[a] === player && tempBoard[b] === player && tempBoard[c] === null) {
                 winCount++;
            } else if (tempBoard[a] === player && tempBoard[b] === null && tempBoard[c] === player) {
                 winCount++;
            } else if (tempBoard[a] === null && tempBoard[b] === player && tempBoard[c] === player) {
                 winCount++;
            }
        }
        
        if (winCount >= 2) {
            return move; // 找到雙重威脅
        }
    }
    return null;
}

// ======================================================
// 🚨 其餘輔助函數 (保持不變) 🚨
// ======================================================

// 尋找一步能獲勝或阻擋的移動位置 (已在 findWinningMove() 中使用)
function findWinningMove(player) {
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
        var nullIndex = -1;
        
        for (var k = 0; k < 3; k++) {
            if (line[k] === player) {
                playerCount++;
            } else if (line[k] === null) {
                nullIndex = k;
            }
        }
        
        if (playerCount === 2 && nullIndex !== -1) {
            // 返回獲勝位置在棋盤中的索引
            return wins[j][line.indexOf(null)]; 
        }
    }
    return null;
}

// 隨機獲取一個空閒位置
function getRandomMove() {
    var empty = [];
    for (var i = 0; i < board.length; i++) {
        if (board[i] === null) {
            empty.push(i);
        }
    }
    return empty.length > 0 ? empty[Math.floor(Math.random() * empty.length)] : null;
}

// 更新畫面上棋盤的內容
function updateBoard() {
    var cells = document.getElementsByClassName('cell');
    for (var i = 0; i < 9; i++) {
        cells[i].innerText = board[i] || '';
    }
}

// 檢查是否有玩家獲勝
function checkWin(player) {
    var wins = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
    ];
    
    for (var i = 0; i < wins.length; i++) {
        var a = wins[i][0];
        var b = wins[i][1];
        var c = wins[i][2];
        
        if (board[a] === player && board[b] === player && board[c] === player) {
            return true;
        }
    }
    return false;
}

// 檢查棋盤是否已滿
function isFull() {
    for (var i = 0; i < board.length; i++) {
        if (board[i] === null) {
            return false;
        }
    }
    return true;
}

// 結束遊戲
function endGame(message) {
    document.getElementById('status').innerText = message;
    active = false;
}

// 重開一局
function resetGame() {
    init();
}

// 初始化遊戲
init();
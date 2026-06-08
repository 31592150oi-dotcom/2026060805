/**
 * 倉鼠避障大冒險 - 手勢控制遊戲
 * 風格：Google 恐龍遊戲的經典黑灰白像素風格
 * * 控制方式：
 * - 握拳：蹲下
 * - 張掌：跳躍
 * - 鍵盤備選：Space/W 跳躍、S 蹲下
 */

// ===== 常數配置 =====
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 400;
const GROUND_Y = CANVAS_HEIGHT - 80;
const GRAVITY = 0.5;
const JUMP_STRENGTH = -11;
const HAMSTER_WIDTH = 44;
const HAMSTER_HEIGHT = 44;
const GAME_SPEED = 4;
const OBSTACLE_SPAWN_RATE = 0.008;

// 色彩配置
const COLORS = {
    bg: '#ffffff',
    ground: '#000000',
    text: '#000000',
    obstacle: '#000000',
    particle: '#cccccc',
};

// ===== 全局變數 =====
const modeSelector = document.getElementById('modeSelector');
const gameContainer = document.getElementById('gameContainer');
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const video = document.getElementById('video');
const instructionsEl = document.getElementById('instructions');
const controlModeEl = document.getElementById('controlMode');
const gestureBtn = document.getElementById('gestureBtn');
const keyboardBtn = document.getElementById('keyboardBtn');
const restartBtn = document.getElementById('restartBtn');
const changeModeBtn = document.getElementById('changeModeBtn');

let gameState = {
    hamster: {
        x: 50,
        y: GROUND_Y,
        width: HAMSTER_WIDTH,
        height: HAMSTER_HEIGHT,
        velocityY: 0,
        isJumping: false,
        isCrouching: false,
        hitTime: 0,
    },
    obstacles: [],
    particles: [],
    score: 0,
    frameCount: 0,
    obstacleId: 0,
    particleId: 0,
    gameRunning: true,
};

let keyState = {
    space: false,
    s: false,
};

let gestureState = {
    currentGesture: 'none',
    lastGesture: 'none',
    gestureBuffer: [],
    gestureConfidence: 0,
};

let controlMode = 'keyboard'; // 'keyboard' 或 'gesture'
let highScore = localStorage.getItem('hamsterHighScore') || 0;
let gameStatus = 'playing'; // 'playing' 或 'gameOver'
let animationId = null;
let hands = null;
let camera = null;

// ===== 手勢識別函式 =====
function classifyGesture(landmarks) {
    if (!landmarks || landmarks.length < 21) return 'none';

    const tips = [8, 12, 16, 20];
    const pips = [6, 10, 14, 18];

    const extended = tips.map((t, i) => landmarks[t].y < landmarks[pips[i]].y);
    const extendedCount = extended.filter(Boolean).length;

    if (extendedCount === 0) return 'fist';
    if (extendedCount >= 3) return 'open';
    return 'unknown';
}

function getStableGesture(gesture) {
    gestureState.gestureBuffer.push(gesture);

    if (gestureState.gestureBuffer.length > 10) {
        gestureState.gestureBuffer.shift();
    }

    if (gestureState.gestureBuffer.length < 5) return 'none';

    const counts = {};
    gestureState.gestureBuffer.forEach((g) => {
        counts[g] = (counts[g] || 0) + 1;
    });

    let best = 'none';
    let maxCount = 0;

    for (const g in counts) {
        if (g !== 'unknown' && g !== 'none' && counts[g] > maxCount) {
            maxCount = counts[g];
            best = g;
        }
    }

    if (maxCount / gestureState.gestureBuffer.length >= 0.6) {
        gestureState.gestureConfidence = maxCount / gestureState.gestureBuffer.length;
        return best;
    }

    return 'none';
}

// ===== MediaPipe 初始化 =====
function initMediaPipe() {
    const Hands = window.Hands;
    const Camera = window.Camera;

    if (!Hands || !Camera) {
        console.warn('MediaPipe 未完全載入');
        return false;
    }

    hands = new Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
    });

    hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.5,
    });

    hands.onResults((results) => {
        if (results.multiHandLandmarks && results.multiHandLandmarks[0]) {
            const landmarks = results.multiHandLandmarks[0];
            const detected = classifyGesture(landmarks);
            const stable = getStableGesture(detected);

            gestureState.currentGesture = stable;
            gestureState.lastGesture = detected;

            if (stable !== 'none') {
                const gestureText = stable === 'fist' ? '✊ 握拳' : '✋ 張掌';
                const confidence = Math.round(gestureState.gestureConfidence * 100);
                instructionsEl.textContent = `${gestureText} (${confidence}%)`;
            } else {
                instructionsEl.textContent = '未檢測到手勢';
            }
        } else {
            gestureState.currentGesture = 'none';
            instructionsEl.textContent = '未檢測到手勢';
        }
    });

    camera = new Camera(video, {
        onFrame: async () => {
            await hands.send({ image: video });
        },
        width: 320,
        height: 240,
    });

    return true;
}

function startCamera() {
    if (!camera) return false;

    return camera.start()
        .then(() => {
            controlMode = 'gesture';
            updateControlModeDisplay();
            instructionsEl.textContent = '✊ 握拳蹲下 | ✋ 張掌跳躍';
            
            // 開啟攝影機時顯示畫面
            video.style.display = 'block'; 
            
            return true;
        })
        .catch((error) => {
            console.warn('攝影機存取失敗:', error);
            return false;
        });
}

function stopCamera() {
    if (camera) {
        try {
            camera.stop();
            
            // 關閉攝影機時隱藏畫面
            video.style.display = 'none'; 
            
        } catch (e) {
            console.warn('停止攝影機失敗:', e);
        }
    }
}

function updateControlModeDisplay() {
    if (controlMode === 'gesture') {
        controlModeEl.textContent = '🎥 手勢模式';
    } else {
        controlModeEl.textContent = '⌨️ 鍵盤模式';
    }
}

// ===== 模式選擇 =====
gestureBtn.addEventListener('click', async () => {
    const mediaPixeInitialized = initMediaPipe();
    if (mediaPixeInitialized) {
        const cameraStarted = await startCamera();
        if (cameraStarted) {
            startGame();
        } else {
            alert('無法存取攝影機，請檢查權限設定');
        }
    } else {
        alert('MediaPipe 載入失敗，請使用鍵盤模式');
    }
});

keyboardBtn.addEventListener('click', () => {
    controlMode = 'keyboard';
    updateControlModeDisplay();
    instructionsEl.textContent = 'Space/W 跳躍 | S 蹲下';
    startGame();
});

// ===== 碰撞檢測 =====
function checkCollision(hamster, obstacle) {
    const hamsterBottom = hamster.y + hamster.height;
    const obstacleBottom = obstacle.y + obstacle.height;

    return (
        hamster.x < obstacle.x + obstacle.width &&
        hamster.x + hamster.width > obstacle.x &&
        hamster.y < obstacleBottom &&
        hamsterBottom > obstacle.y
    );
}

// ===== 粒子效果 =====
function createExplosion(x, y) {
    for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 * i) / 8;
        const speed = 2 + Math.random() * 2;
        gameState.particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1,
            life: 30,
            maxLife: 30,
        });
    }
}

// ===== 繪製函式 =====
function drawHamster(hamster) {
    ctx.save();

    if (hamster.hitTime > 0) {
        ctx.globalAlpha = hamster.hitTime % 6 > 3 ? 0.3 : 1;
    }

    ctx.fillStyle = COLORS.text;

    if (hamster.isCrouching) {
        const crouchWidth = HAMSTER_WIDTH;
        const crouchHeight = HAMSTER_HEIGHT / 2;
        ctx.fillRect(hamster.x, hamster.y + hamster.height - crouchHeight, crouchWidth, crouchHeight);

        ctx.fillStyle = COLORS.bg;
        ctx.fillRect(hamster.x + 8, hamster.y + hamster.height - crouchHeight + 4, 4, 4);
        ctx.fillRect(hamster.x + 20, hamster.y + hamster.height - crouchHeight + 4, 4, 4);
    } else {
        ctx.fillRect(hamster.x + 4, hamster.y + 4, 36, 32);
        ctx.fillRect(hamster.x + 8, hamster.y, 28, 8);

        ctx.fillStyle = COLORS.bg;
        ctx.fillRect(hamster.x + 12, hamster.y + 2, 4, 4);
        ctx.fillRect(hamster.x + 28, hamster.y + 2, 4, 4);

        ctx.fillStyle = COLORS.text;
        ctx.fillRect(hamster.x + 13, hamster.y + 3, 2, 2);
        ctx.fillRect(hamster.x + 29, hamster.y + 3, 2, 2);
    }

    ctx.restore();
}

function drawEagle(eagle) {
    ctx.fillStyle = COLORS.obstacle;

    ctx.fillRect(eagle.x + 8, eagle.y + 8, 34, 24);
    ctx.fillRect(eagle.x, eagle.y + 12, 8, 16);
    ctx.fillRect(eagle.x + 42, eagle.y + 12, 8, 16);
    ctx.fillRect(eagle.x + 16, eagle.y, 18, 8);

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(eagle.x + 20, eagle.y + 2, 4, 4);

    ctx.fillStyle = COLORS.obstacle;
    ctx.beginPath();
    ctx.moveTo(eagle.x + 34, eagle.y + 4);
    ctx.lineTo(eagle.x + 42, eagle.y + 4);
    ctx.lineTo(eagle.x + 38, eagle.y + 6);
    ctx.closePath();
    ctx.fill();
}

function drawSpike(spike) {
    ctx.fillStyle = COLORS.obstacle;

    ctx.beginPath();
    ctx.moveTo(spike.x + spike.width / 2, spike.y);
    ctx.lineTo(spike.x + spike.width, spike.y + spike.height);
    ctx.lineTo(spike.x, spike.y + spike.height);
    ctx.closePath();
    ctx.fill();

    ctx.fillRect(spike.x + 4, spike.y + spike.height - 4, spike.width - 8, 4);
}

function drawGround(offset) {
    ctx.strokeStyle = COLORS.ground;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(CANVAS_WIDTH, GROUND_Y);
    ctx.stroke();

    ctx.strokeStyle = COLORS.ground;
    ctx.lineWidth = 1;
    ctx.setLineDash([20, 10]);
    ctx.lineDashOffset = -offset;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y + 10);
    ctx.lineTo(CANVAS_WIDTH, GROUND_Y + 10);
    ctx.stroke();
    ctx.setLineDash([]);
}

function renderGame(offset) {
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    drawGround(offset);

    drawHamster(gameState.hamster);

    gameState.obstacles.forEach((obs) => {
        if (obs.type === 'eagle') {
            drawEagle(obs);
        } else {
            drawSpike(obs);
        }
    });

    gameState.particles.forEach((p) => {
        ctx.fillStyle = COLORS.particle;
        ctx.fillRect(p.x, p.y, 4, 4);
    });

    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 24px Courier New';
    ctx.textAlign = 'right';
    ctx.fillText(`${String(Math.floor(gameState.score / 10)).padStart(6, '0')}`, CANVAS_WIDTH - 20, 40);

    if (highScore > 0) {
        ctx.font = 'bold 16px Courier New';
        ctx.fillText(`HI ${String(highScore).padStart(6, '0')}`, CANVAS_WIDTH - 20, 65);
    }
}

// ===== 鍵盤事件 =====
document.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (key === ' ' || key === 'w') {
        keyState.space = true;
        e.preventDefault();
    }
    if (key === 's') {
        keyState.s = true;
        e.preventDefault();
    }
});

document.addEventListener('keyup', (e) => {
    const key = e.key.toLowerCase();
    if (key === ' ' || key === 'w') {
        keyState.space = false;
    }
    if (key === 's') {
        keyState.s = false;
    }
});

// ===== 遊戲主循環 =====
let offset = 0;
let lastJumpTime = 0;
let gameLoopRunning = false;

function gameLoop() {
    if (gameLoopRunning) return; // 防止多個遊戲循環同時運行
    gameLoopRunning = true;
    if (gameStatus !== 'playing') {
        renderGame(offset);
        animationId = requestAnimationFrame(gameLoop);
        return;
    }

    const now = Date.now();

    // 控制邏輯
    if (controlMode === 'gesture') {
        const gesture = gestureState.currentGesture;

        if (gesture === 'fist' && !gameState.hamster.isCrouching && !gameState.hamster.isJumping) {
            gameState.hamster.isCrouching = true;
        } else if (gesture !== 'fist' && gameState.hamster.isCrouching) {
            gameState.hamster.isCrouching = false;
        }

        if (gesture === 'open' && !gameState.hamster.isJumping && !gameState.hamster.isCrouching && gameState.hamster.y >= GROUND_Y - 1) {
            if (now - lastJumpTime > 200) {
                gameState.hamster.velocityY = JUMP_STRENGTH;
                gameState.hamster.isJumping = true;
                lastJumpTime = now;
            }
        }
    } else {
        // 鍵盤控制
        if (keyState.s && !gameState.hamster.isCrouching && !gameState.hamster.isJumping) {
            gameState.hamster.isCrouching = true;
        } else if (!keyState.s && gameState.hamster.isCrouching) {
            gameState.hamster.isCrouching = false;
        }

        if (keyState.space && !gameState.hamster.isJumping && !gameState.hamster.isCrouching && gameState.hamster.y >= GROUND_Y - 1) {
            gameState.hamster.velocityY = JUMP_STRENGTH;
            gameState.hamster.isJumping = true;
            keyState.space = false;
        }
    }

    // 物理更新
    if (gameState.hamster.isJumping) {
        gameState.hamster.velocityY += GRAVITY;
        gameState.hamster.y += gameState.hamster.velocityY;

        if (gameState.hamster.y >= GROUND_Y) {
            gameState.hamster.y = GROUND_Y;
            gameState.hamster.velocityY = 0;
            gameState.hamster.isJumping = false;
        }
    }

    // 生成障礙物 - 防止重疊
    if (Math.random() < OBSTACLE_SPAWN_RATE) {
        // 檢查最後一個障礙物是否存在且距離足夠遠
        let canSpawn = true;
        if (gameState.obstacles.length > 0) {
            const lastObstacle = gameState.obstacles[gameState.obstacles.length - 1];
            // 如果最後一個障礙物還在螢幕上且距離太近，不生成新的
            if (lastObstacle.x > 100) {
                canSpawn = false;
            }
        }
        
        if (canSpawn) {
            const type = Math.random() > 0.5 ? 'eagle' : 'spike';
            gameState.obstacles.push({
                x: CANVAS_WIDTH,
                y: type === 'eagle' ? GROUND_Y - 60 : GROUND_Y - 15,
                width: type === 'eagle' ? 50 : 20,
                height: type === 'eagle' ? 40 : 20,
                type,
                id: gameState.obstacleId++,
            });
        }
    }

    // 更新障礙物
    gameState.obstacles = gameState.obstacles.filter((obs) => {
        obs.x -= GAME_SPEED;
        return obs.x > -obs.width;
    });

    // 碰撞檢測
    gameState.obstacles.forEach((obs) => {
        if (checkCollision(gameState.hamster, obs) && gameState.hamster.hitTime === 0) {
            gameState.hamster.hitTime = 30;
            createExplosion(
                gameState.hamster.x + gameState.hamster.width / 2,
                gameState.hamster.y + gameState.hamster.height / 2
            );
            gameStatus = 'gameOver';

            const finalScore = Math.floor(gameState.score / 10);
            if (finalScore > highScore) {
                highScore = finalScore;
                localStorage.setItem('hamsterHighScore', finalScore.toString());
            }

            showGameOver(finalScore);
        }
    });

    // 計分
    if (gameStatus === 'playing') {
        gameState.score += 1;
    }

    // 更新粒子
    gameState.particles = gameState.particles.filter((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.2;
        p.life--;
        return p.life > 0;
    });

    // 更新擊中計時
    if (gameState.hamster.hitTime > 0) {
        gameState.hamster.hitTime--;
    }

    offset = (offset + GAME_SPEED) % 30;

    renderGame(offset);
    gameLoopRunning = false;
    animationId = requestAnimationFrame(gameLoop);
}

// ===== 遊戲結束 =====
function showGameOver(finalScore) {
    const gameOverHTML = `
        <div class="game-over">
            <h2>GAME OVER</h2>
            <p>分數: ${finalScore}</p>
        </div>
    `;
    instructionsEl.innerHTML = gameOverHTML;
}

// ===== 重新開始 =====
restartBtn.addEventListener('click', () => {
    restartGame();
});

// ===== 切換模式 =====
changeModeBtn.addEventListener('click', () => {
    stopCamera();
    if (animationId) {
        cancelAnimationFrame(animationId);
    }
    modeSelector.style.display = 'flex';
    gameContainer.style.display = 'none';
    gameStatus = 'playing';
});

function restartGame() {
    // 取消當前的遊戲循環
    if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }
    gameLoopRunning = false;
    
    gameState = {
        hamster: {
            x: 50,
            y: GROUND_Y,
            width: HAMSTER_WIDTH,
            height: HAMSTER_HEIGHT,
            velocityY: 0,
            isJumping: false,
            isCrouching: false,
            hitTime: 0,
        },
        obstacles: [],
        particles: [],
        score: 0,
        frameCount: 0,
        obstacleId: 0,
        particleId: 0,
        gameRunning: true,
    };
    gameStatus = 'playing';
    offset = 0;
    lastJumpTime = 0;

    if (controlMode === 'gesture') {
        instructionsEl.textContent = '✊ 握拳蹲下 | ✋ 張掌跳躍';
    } else {
        instructionsEl.textContent = 'Space/W 跳躍 | S 蹲下';
    }

    gameLoop();
}

// ===== 開始遊戲 =====
function startGame() {
    modeSelector.style.display = 'none';
    gameContainer.style.display = 'flex';
    gameStatus = 'playing';
    gameLoop();
}

// ===== 初始化 =====
window.addEventListener('load', () => {
    // 顯示模式選擇界面
    modeSelector.style.display = 'flex';
    gameContainer.style.display = 'none';
});

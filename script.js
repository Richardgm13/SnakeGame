// 获取DOM元素
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('high-score');
const gameOverElement = document.getElementById('gameOver');
const startScreenElement = document.getElementById('startScreen');
const pauseScreenElement = document.getElementById('pauseScreen');
const finalScoreElement = document.getElementById('final-score');
const restartButton = document.getElementById('restart-button');
const startButton = document.getElementById('start-button');
const resumeButton = document.getElementById('resume-button');
const upButton = document.getElementById('up');
const leftButton = document.getElementById('left');
const downButton = document.getElementById('down');
const rightButton = document.getElementById('right');
const speedRange = document.getElementById('speedRange');
const currentSpeedDisplay = document.getElementById('currentSpeed');

// 设置画布尺寸
const setCanvasSize = () => {
    const containerWidth = canvas.parentElement.clientWidth;
    const size = Math.min(containerWidth - 40, 600); // 留出边距并限制最大尺寸
    canvas.width = size;
    canvas.height = size;
};

// 初始化时设置一次，然后监听窗口大小变化
setCanvasSize();
window.addEventListener('resize', setCanvasSize);

// 游戏常量
const GRID_SIZE = 20; // 网格大小
const INITIAL_SPEED = 150; // 初始速度（毫秒）
const SPEED_INCREASE = 5; // 每次加速减少的毫秒数
const MIN_SPEED = 60; // 最小速度
const MAX_SPEED = 300; // 最大速度（毫秒）

// 游戏变量
let snake = [];
let food = {};
let direction = '';
let nextDirection = '';
let score = 0;
let highScore = localStorage.getItem('snakeHighScore') || 0;
let gameInterval = null;
let gameSpeed = INITIAL_SPEED;
let isGameRunning = false;
let isPaused = false;
let isAutoSpeedEnabled = true; // 自动速度调节开关

// 更新最高分显示
highScoreElement.textContent = highScore;

// 初始化游戏
const initGame = () => {
    // 重置蛇的位置和方向
    const centerX = Math.floor(canvas.width / (2 * GRID_SIZE)) * GRID_SIZE;
    const centerY = Math.floor(canvas.height / (2 * GRID_SIZE)) * GRID_SIZE;
    
    snake = [
        { x: centerX, y: centerY },
        { x: centerX - GRID_SIZE, y: centerY },
        { x: centerX - 2 * GRID_SIZE, y: centerY }
    ];
    
    direction = 'right';
    nextDirection = 'right';
    score = 0;
    gameSpeed = INITIAL_SPEED;
    isPaused = false;
    isAutoSpeedEnabled = true;
    scoreElement.textContent = score;
    
    // 生成第一个食物
    generateFood();
    
    // 隐藏游戏结束画面和暂停画面
    gameOverElement.style.display = 'none';
    pauseScreenElement.style.display = 'none';
    
    // 更新速度显示
    updateSpeedDisplay();
};

// 生成食物
const generateFood = () => {
    let newFood;
    let onSnake;
    
    // 确保食物不会生成在蛇身上
    do {
        onSnake = false;
        newFood = {
            x: Math.floor(Math.random() * (canvas.width / GRID_SIZE)) * GRID_SIZE,
            y: Math.floor(Math.random() * (canvas.height / GRID_SIZE)) * GRID_SIZE
        };
        
        // 检查是否与蛇重叠
        for (let segment of snake) {
            if (segment.x === newFood.x && segment.y === newFood.y) {
                onSnake = true;
                break;
            }
        }
    } while (onSnake);
    
    food = newFood;
};

// 绘制游戏
const draw = () => {
    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 绘制蛇
    snake.forEach((segment, index) => {
        // 蛇头颜色不同
        if (index === 0) {
            ctx.fillStyle = '#667eea';
        } else {
            // 蛇身颜色渐变
            const alpha = 1 - (index * 0.05);
            ctx.fillStyle = `rgba(102, 126, 234, ${alpha})`;
        }
        
        // 绘制圆角矩形作为蛇的身体部分
        ctx.beginPath();
        ctx.roundRect(segment.x, segment.y, GRID_SIZE, GRID_SIZE, 5);
        ctx.fill();
        
        // 如果是头部，绘制眼睛
        if (index === 0) {
            ctx.fillStyle = 'white';
            const eyeSize = GRID_SIZE / 6;
            
            // 根据方向确定眼睛位置
            if (direction === 'right') {
                ctx.beginPath();
                ctx.arc(segment.x + GRID_SIZE * 0.75, segment.y + GRID_SIZE * 0.3, eyeSize, 0, Math.PI * 2);
                ctx.arc(segment.x + GRID_SIZE * 0.75, segment.y + GRID_SIZE * 0.7, eyeSize, 0, Math.PI * 2);
                ctx.fill();
            } else if (direction === 'left') {
                ctx.beginPath();
                ctx.arc(segment.x + GRID_SIZE * 0.25, segment.y + GRID_SIZE * 0.3, eyeSize, 0, Math.PI * 2);
                ctx.arc(segment.x + GRID_SIZE * 0.25, segment.y + GRID_SIZE * 0.7, eyeSize, 0, Math.PI * 2);
                ctx.fill();
            } else if (direction === 'up') {
                ctx.beginPath();
                ctx.arc(segment.x + GRID_SIZE * 0.3, segment.y + GRID_SIZE * 0.25, eyeSize, 0, Math.PI * 2);
                ctx.arc(segment.x + GRID_SIZE * 0.7, segment.y + GRID_SIZE * 0.25, eyeSize, 0, Math.PI * 2);
                ctx.fill();
            } else if (direction === 'down') {
                ctx.beginPath();
                ctx.arc(segment.x + GRID_SIZE * 0.3, segment.y + GRID_SIZE * 0.75, eyeSize, 0, Math.PI * 2);
                ctx.arc(segment.x + GRID_SIZE * 0.7, segment.y + GRID_SIZE * 0.75, eyeSize, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    });
    
    // 绘制食物
    ctx.fillStyle = '#e53e3e';
    ctx.beginPath();
    ctx.arc(food.x + GRID_SIZE / 2, food.y + GRID_SIZE / 2, GRID_SIZE / 2, 0, Math.PI * 2);
    ctx.fill();
};

// 更新游戏状态
const update = () => {
    // 检查游戏是否暂停
    if (isPaused) return;
    
    // 更新方向
    direction = nextDirection;
    
    // 获取蛇头
    const head = { x: snake[0].x, y: snake[0].y };
    
    // 根据方向移动蛇头
    switch (direction) {
        case 'up':
            head.y -= GRID_SIZE;
            break;
        case 'down':
            head.y += GRID_SIZE;
            break;
        case 'left':
            head.x -= GRID_SIZE;
            break;
        case 'right':
            head.x += GRID_SIZE;
            break;
    }
    
    // 实现穿墙而过：当蛇头超出边界时，从另一边重新进入
    if (head.x < 0) {
        head.x = canvas.width - GRID_SIZE;
    } else if (head.x >= canvas.width) {
        head.x = 0;
    }
    
    if (head.y < 0) {
        head.y = canvas.height - GRID_SIZE;
    } else if (head.y >= canvas.height) {
        head.y = 0;
    }
    
    // 检查是否碰撞自己
    for (let i = 0; i < snake.length; i++) {
        if (snake[i].x === head.x && snake[i].y === head.y) {
            gameOver();
            return;
        }
    }
    
    // 将新头部添加到蛇身体
    snake.unshift(head);
    
    // 检查是否吃到食物
    if (head.x === food.x && head.y === food.y) {
        // 增加分数
        score += 10;
        scoreElement.textContent = score;
        
        // 生成新食物
        generateFood();
        
        // 加快游戏速度（仅在自动速度调节开启时）
        if (gameSpeed > MIN_SPEED && isAutoSpeedEnabled) {
            gameSpeed -= SPEED_INCREASE;
            clearInterval(gameInterval);
            gameInterval = setInterval(gameLoop, gameSpeed);
            updateSpeedDisplay();
        }
    } else {
        // 如果没吃到食物，移除尾部
        snake.pop();
    }
    
    // 绘制更新后的游戏
    draw();
};

// 游戏主循环
const gameLoop = () => {
    update();
};

// 暂停/继续游戏
const togglePause = () => {
    if (!isGameRunning) return;
    
    isPaused = !isPaused;
    
    if (isPaused) {
        clearInterval(gameInterval);
        pauseScreenElement.style.display = 'flex';
    } else {
        pauseScreenElement.style.display = 'none';
        gameInterval = setInterval(gameLoop, gameSpeed);
    }
};

// 更新速度显示
const updateSpeedDisplay = () => {
    // 将速度值（毫秒）转换为更直观的速度等级（1-10）
    const speedLevel = Math.round(((MAX_SPEED - gameSpeed) / (MAX_SPEED - MIN_SPEED)) * 10);
    currentSpeedDisplay.textContent = speedLevel;
    
    // 更新滑块位置
    const percentage = ((MAX_SPEED - gameSpeed) / (MAX_SPEED - MIN_SPEED)) * 100;
    speedRange.value = percentage;
};

// 调整游戏速度
const adjustSpeed = (speedPercentage) => {
    // 将百分比转换为实际速度值
    const newSpeed = MAX_SPEED - (speedPercentage / 100) * (MAX_SPEED - MIN_SPEED);
    gameSpeed = Math.max(MIN_SPEED, Math.min(MAX_SPEED, newSpeed));
    
    // 关闭自动速度调节
    isAutoSpeedEnabled = false;
    
    // 更新速度显示
    updateSpeedDisplay();
    
    // 如果游戏正在运行且未暂停，更新游戏间隔
    if (isGameRunning && !isPaused) {
        clearInterval(gameInterval);
        gameInterval = setInterval(gameLoop, gameSpeed);
    }
};

// 游戏结束
const gameOver = () => {
    isGameRunning = false;
    clearInterval(gameInterval);
    
    // 检查是否刷新最高分
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('snakeHighScore', highScore);
        highScoreElement.textContent = highScore;
    }
    
    // 显示游戏结束画面
    finalScoreElement.textContent = score;
    gameOverElement.style.display = 'flex';
};

// 开始游戏
const startGame = () => {
    if (isGameRunning) return;
    
    initGame();
    isGameRunning = true;
    
    // 隐藏开始画面
    startScreenElement.style.display = 'none';
    
    // 启动游戏循环
    gameInterval = setInterval(gameLoop, gameSpeed);
};

// 监听键盘事件
const handleKeyDown = (e) => {
    // 阻止方向键滚动页面
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
    }
    
    // 控制方向，确保不能直接反向移动
    switch (e.key) {
        case 'ArrowUp':
            if (direction !== 'down') {
                nextDirection = 'up';
            }
            break;
        case 'ArrowDown':
            if (direction !== 'up') {
                nextDirection = 'down';
            }
            break;
        case 'ArrowLeft':
            if (direction !== 'right') {
                nextDirection = 'left';
            }
            break;
        case 'ArrowRight':
            if (direction !== 'left') {
                nextDirection = 'right';
            }
            break;
        case ' ': // 空格键开始/暂停游戏
            if (startScreenElement.style.display !== 'none') {
                startGame();
            } else if (isGameRunning) {
                togglePause();
            }
            break;
        case 'r': // R键重新开始
            if (!isGameRunning) {
                startGame();
            }
            break;
        case '1': // 数字键1-9控制速度
        case '2':
        case '3':
        case '4':
        case '5':
        case '6':
        case '7':
        case '8':
        case '9':
            const speedLevel = parseInt(e.key);
            const speedPercentage = (speedLevel / 9) * 100;
            adjustSpeed(speedPercentage);
            break;
        case '0': // 数字键0恢复初始速度
            gameSpeed = INITIAL_SPEED;
            isAutoSpeedEnabled = true;
            updateSpeedDisplay();
            if (isGameRunning && !isPaused) {
                clearInterval(gameInterval);
                gameInterval = setInterval(gameLoop, gameSpeed);
            }
            break;
    }
};

// 添加触摸控制支持
let touchStartX = 0;
let touchStartY = 0;

const handleTouchStart = (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
};

const handleTouchMove = (e) => {
    if (!touchStartX || !touchStartY) return;
    
    const touchEndX = e.touches[0].clientX;
    const touchEndY = e.touches[0].clientY;
    
    const diffX = touchStartX - touchEndX;
    const diffY = touchStartY - touchEndY;
    
    // 确定滑动方向
    if (Math.abs(diffX) > Math.abs(diffY)) {
        // 水平滑动
        if (diffX > 0 && direction !== 'right') {
            nextDirection = 'left';
        } else if (diffX < 0 && direction !== 'left') {
            nextDirection = 'right';
        }
    } else {
        // 垂直滑动
        if (diffY > 0 && direction !== 'down') {
            nextDirection = 'up';
        } else if (diffY < 0 && direction !== 'up') {
            nextDirection = 'down';
        }
    }
    
    // 重置触摸起始位置
    touchStartX = touchEndX;
    touchStartY = touchEndY;
};

// 按钮控制事件监听
upButton.addEventListener('click', () => {
    if (direction !== 'down') {
        nextDirection = 'up';
    }
});

leftButton.addEventListener('click', () => {
    if (direction !== 'right') {
        nextDirection = 'left';
    }
});

downButton.addEventListener('click', () => {
    if (direction !== 'up') {
        nextDirection = 'down';
    }
});

rightButton.addEventListener('click', () => {
    if (direction !== 'left') {
        nextDirection = 'right';
    }
});

// 继续按钮事件监听
resumeButton.addEventListener('click', togglePause);

// 速度控制滑块事件监听
speedRange.addEventListener('input', (e) => {
    adjustSpeed(e.target.value);
});

// 其他事件监听
window.addEventListener('keydown', handleKeyDown);
canvas.addEventListener('touchstart', handleTouchStart, false);
canvas.addEventListener('touchmove', handleTouchMove, false);
restartButton.addEventListener('click', startGame);
startButton.addEventListener('click', startGame);

// 初始绘制开始画面
ctx.fillStyle = '#f7fafc';
ctx.fillRect(0, 0, canvas.width, canvas.height);
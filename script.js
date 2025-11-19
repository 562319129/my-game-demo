// 游戏配置
const config = {
    tileSize: 40,
    canvasSize: 350,
    floors: 100,
    moveSpeed: 200, // 移动速度（毫秒）
    maxStepsPerFloor: 30 // 每层最大步数增加到30
};

// 游戏状态
const gameState = {
    currentFloor: 1,
    stepsRemaining: config.maxStepsPerFloor,
    player: {
        x: 1,
        y: 1,
        hp: 100,
        maxHp: 100,
        attack: 10,
        defense: 5,
        gold: 0,
        keys: 0,
        level: 1,
        exp: 0,
        expToNextLevel: 30
    },
    // 游戏地图数据 - 现在使用函数生成地图
    maps: {},
    // 怪物数据 - 根据楼层动态计算属性
    monsters: {
        7: { name: "小蝙蝠" },
        8: { name: "骷髅兵" },
        9: { name: "魔法师" },
        10: { name: "石像鬼" },
        11: { name: "恶魔" },
        12: { name: "巨龙" }
    },
    // 物品效果
    items: {
        3: { type: "key", name: "钥匙" },
        4: { type: "potion", name: "血瓶" },
        5: { type: "attack", name: "攻击宝石" },
        6: { type: "defense", name: "防御宝石" }
    },
    // 寻路相关
    isMoving: false,
    path: [],
    isGameOver: false // 添加游戏结束状态
};

// 根据楼层计算怪物属性
function getMonsterStats(monsterType, floor) {
    // 根据楼层设置不同的基础属性
    let baseStats;
    
    if (floor <= 10) {
        // 1-10关：低难度
        baseStats = {
            7: { hp: 30, attack: 5, defense: 2, gold: 3, exp: 8 },
            8: { hp: 50, attack: 8, defense: 4, gold: 5, exp: 12 },
            9: { hp: 80, attack: 12, defense: 6, gold: 8, exp: 18 },
            10: { hp: 120, attack: 15, defense: 8, gold: 12, exp: 25 },
            11: { hp: 180, attack: 20, defense: 12, gold: 18, exp: 35 },
            12: { hp: 250, attack: 25, defense: 15, gold: 25, exp: 50 }
        };
    } else if (floor <= 20) {
        // 11-20关：中等难度，梯度性增加
        const difficultyFactor = 1 + (floor - 10) * 0.1; // 每关增加10%难度
        baseStats = {
            7: { hp: Math.floor(40 * difficultyFactor), attack: Math.floor(8 * difficultyFactor), defense: Math.floor(3 * difficultyFactor), gold: 3, exp: 10 },
            8: { hp: Math.floor(70 * difficultyFactor), attack: Math.floor(12 * difficultyFactor), defense: Math.floor(6 * difficultyFactor), gold: 5, exp: 15 },
            9: { hp: Math.floor(100 * difficultyFactor), attack: Math.floor(18 * difficultyFactor), defense: Math.floor(8 * difficultyFactor), gold: 8, exp: 22 },
            10: { hp: Math.floor(150 * difficultyFactor), attack: Math.floor(22 * difficultyFactor), defense: Math.floor(12 * difficultyFactor), gold: 12, exp: 30 },
            11: { hp: Math.floor(220 * difficultyFactor), attack: Math.floor(28 * difficultyFactor), defense: Math.floor(16 * difficultyFactor), gold: 18, exp: 40 },
            12: { hp: Math.floor(300 * difficultyFactor), attack: Math.floor(35 * difficultyFactor), defense: Math.floor(20 * difficultyFactor), gold: 25, exp: 55 }
        };
    } else {
        // 21关及以上：高难度
        baseStats = {
            7: { hp: 50, attack: 15, defense: 5, gold: 3, exp: 8 },
            8: { hp: 80, attack: 20, defense: 8, gold: 5, exp: 12 },
            9: { hp: 120, attack: 28, defense: 12, gold: 8, exp: 18 },
            10: { hp: 180, attack: 38, defense: 18, gold: 12, exp: 25 },
            11: { hp: 250, attack: 50, defense: 25, gold: 18, exp: 35 },
            12: { hp: 350, attack: 65, defense: 35, gold: 25, exp: 50 }
        };
    }
    
    const stats = baseStats[monsterType];
    if (!stats) return baseStats[7];
    
    // 根据楼层增加属性 - 提高增长幅度
    const floorMultiplier = 1 + (floor - 1) * 0.05;
    
    // 每10层额外增加0.5倍属性
    const tenFloorMultiplier = 1 + Math.floor((floor - 1) / 10) * 0.5;
    
    return {
        hp: Math.floor(stats.hp * floorMultiplier * tenFloorMultiplier),
        attack: Math.floor(stats.attack * floorMultiplier * tenFloorMultiplier),
        defense: Math.floor(stats.defense * floorMultiplier * tenFloorMultiplier),
        gold: Math.floor(stats.gold * floorMultiplier),
        exp: Math.floor(stats.exp * floorMultiplier)
    };
}

// 根据楼层获取应该出现的怪物类型
function getMonsterTypeForFloor(floor) {
    if (floor <= 8) return 7; // 1-8层：小蝙蝠
    if (floor <= 20) return 8; // 9-20层：骷髅兵
    if (floor <= 35) return 9; // 21-35层：魔法师
    if (floor <= 55) return 10; // 36-55层：石像鬼
    if (floor <= 80) return 11; // 56-80层：恶魔
    return 12; // 81-100层：巨龙
}

// 根据楼层计算物品效果
function getItemStats(itemType, floor) {
    const baseStats = {
        4: { value: 30 }, // 血瓶
        5: { value: 4 }, // 攻击宝石
        6: { value: 3 }  // 防御宝石
    };
    
    const stats = baseStats[itemType];
    if (!stats) return stats;
    
    // 根据楼层增加效果 - 提高增长幅度
    const floorMultiplier = 1 + (floor - 1) * 0.03;
    
    return {
        value: Math.floor(stats.value * floorMultiplier)
    };
}

// 获取怪物颜色 - 根据楼层变化颜色
function getMonsterColor(floor) {
    // 根据楼层返回不同颜色，越高的楼层颜色越亮
    const colors = [
        "#8B0000", // 暗红色 - 低层
        "#A52A2A", // 棕色
        "#B22222", // 砖红色
        "#DC143C", // 深红色
        "#FF0000", // 红色
        "#FF4500", // 橙红色
        "#FF6347", // 番茄红
        "#FF7F50", // 珊瑚红
        "#FF8C00", // 深橙色
        "#FFA500", // 橙色
        "#FFD700", // 金色 - 高层
    ];
    
    // 根据楼层选择颜色，越高的楼层使用越亮的颜色
    const colorIndex = Math.min(Math.floor(floor / 10), colors.length - 1);
    return colors[colorIndex];
}

// 生成地图的函数
function generateMap(floor) {
    // 基础地图模板 - 确保门的位置固定且不会被覆盖
    const baseMap = [
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 1, 1, 0, 1, 0, 0, 0, 1],
        [1, 0, 1, 0, 0, 1, 0, 1, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 1, 0, 1, 1, 1, 0, 1, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 1, 1, 0, 1, 2, 1, 0, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
    ];
    
    // 深拷贝基础地图
    const map = JSON.parse(JSON.stringify(baseMap));
    
    // 根据楼层决定怪物类型
    const monsterType = getMonsterTypeForFloor(floor);
    
    // 根据楼层决定物品和怪物数量 - 前20关减少怪物数量
    let itemCount, monsterCount;
    
    if (floor <= 20) {
        itemCount = 4; // 增加物品数量
        monsterCount = 4; // 减少怪物数量
    } else if (floor <= 50) {
        itemCount = 4;
        monsterCount = 6;
    } else if (floor <= 80) {
        itemCount = 5;
        monsterCount = 7;
    } else {
        itemCount = 6;
        monsterCount = 8;
    }
    
    // 放置物品和怪物
    const emptyTiles = [];
    for (let y = 1; y < 9; y++) {
        for (let x = 1; x < 9; x++) {
            // 确保门的位置(5,7)不会被覆盖
            if (map[y][x] === 0 && !(x === 5 && y === 7)) {
                emptyTiles.push({x, y});
            }
        }
    }
    
    // 随机打乱空瓷砖
    for (let i = emptyTiles.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [emptyTiles[i], emptyTiles[j]] = [emptyTiles[j], emptyTiles[i]];
    }
    
    // 确保至少有一把钥匙
    let hasKey = false;
    
    // 放置物品
    for (let i = 0; i < itemCount && i < emptyTiles.length; i++) {
        const tile = emptyTiles[i];
        // 随机选择物品类型：3钥匙, 4血瓶, 5攻击宝石, 6防御宝石
        let itemType;
        
        // 确保至少有一把钥匙
        if (i === 0 || !hasKey) {
            itemType = 3; // 钥匙
            hasKey = true;
        } else {
            itemType = Math.floor(Math.random() * 3) + 4; // 4-6: 血瓶、攻击宝石、防御宝石
        }
        
        map[tile.y][tile.x] = itemType;
    }
    
    // 放置怪物
    for (let i = itemCount; i < itemCount + monsterCount && i < emptyTiles.length; i++) {
        const tile = emptyTiles[i];
        map[tile.y][tile.x] = monsterType;
    }
    
    return map;
}

// 初始化所有地图
function initializeMaps() {
    for (let floor = 1; floor <= config.floors; floor++) {
        gameState.maps[floor] = generateMap(floor);
    }
}

// 初始化游戏
function initGame() {
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    
    // 初始化地图
    initializeMaps();
    
    // 设置Canvas大小
    canvas.width = config.canvasSize;
    canvas.height = config.canvasSize;
    
    // 设置控制按钮事件
    setupControls();
    
    // 设置Canvas点击事件
    setupCanvasClick(canvas);
    
    // 设置商店按钮事件
    setupShop();
    
    // 开始游戏循环
    gameLoop(ctx);
    
    // 显示初始消息
    showMessage(`欢迎来到魔塔！每层有${config.maxStepsPerFloor}步，请谨慎规划路线！`);
}

// 设置商店按钮
function setupShop() {
    document.getElementById('buyAttack').addEventListener('click', () => buyItem('attack'));
    document.getElementById('buyDefense').addEventListener('click', () => buyItem('defense'));
    document.getElementById('buyHealth').addEventListener('click', () => buyItem('health'));
}

// 购买物品
function buyItem(type) {
    if (gameState.player.gold < 10) {
        showMessage("金币不足！需要10金币。");
        return;
    }
    
    gameState.player.gold -= 10;
    
    switch(type) {
        case 'attack':
            gameState.player.attack += 5;
            showMessage("购买了攻击提升！攻击力+5");
            break;
        case 'defense':
            gameState.player.defense += 3;
            showMessage("购买了防御提升！防御力+3");
            break;
        case 'health':
            const healAmount = Math.min(50, gameState.player.maxHp - gameState.player.hp);
            gameState.player.hp += healAmount;
            showMessage(`购买了生命恢复！恢复了${healAmount}点生命值`);
            break;
    }
    
    updateStatusDisplay();
    updateShopDisplay();
}

// 更新商店显示
function updateShopDisplay() {
    document.getElementById('shop-gold').textContent = gameState.player.gold;
    
    // 更新按钮状态
    const canAfford = gameState.player.gold >= 10;
    document.getElementById('buyAttack').disabled = !canAfford;
    document.getElementById('buyDefense').disabled = !canAfford;
    document.getElementById('buyHealth').disabled = !canAfford;
}

// 设置控制按钮
function setupControls() {
    // 方向键控制
    document.getElementById('upBtn').addEventListener('click', () => movePlayer(0, -1));
    document.getElementById('downBtn').addEventListener('click', () => movePlayer(0, 1));
    document.getElementById('leftBtn').addEventListener('click', () => movePlayer(-1, 0));
    document.getElementById('rightBtn').addEventListener('click', () => movePlayer(1, 0));
    
    // 交互按钮
    document.getElementById('interactBtn').addEventListener('click', interact);
    
    // 重新开始按钮
    document.getElementById('restartBtn').addEventListener('click', restartGame);
    
    // 帮助按钮
    document.getElementById('helpBtn').addEventListener('click', showHelp);
    
    // 关闭模态框
    document.querySelector('.close').addEventListener('click', closeHelp);
    
    // 点击模态框外部关闭
    window.addEventListener('click', (e) => {
        const modal = document.getElementById('helpModal');
        if (e.target === modal) {
            closeHelp();
        }
    });
    
    // 键盘控制
    document.addEventListener('keydown', (e) => {
        if (gameState.isMoving || gameState.isGameOver) return;
        
        switch(e.key) {
            case 'ArrowUp': 
            case 'w':
            case 'W': 
                movePlayer(0, -1); 
                break;
            case 'ArrowDown': 
            case 's':
            case 'S': 
                movePlayer(0, 1); 
                break;
            case 'ArrowLeft': 
            case 'a':
            case 'A': 
                movePlayer(-1, 0); 
                break;
            case 'ArrowRight': 
            case 'd':
            case 'D': 
                movePlayer(1, 0); 
                break;
            case 'f':
            case 'F': 
                interact(); 
                break;
            case 'r':
            case 'R': 
                restartGame(); 
                break;
            case 'h':
            case 'H': 
                showHelp(); 
                break;
        }
    });
}

// 设置Canvas点击事件
function setupCanvasClick(canvas) {
    canvas.addEventListener('click', (e) => {
        if (gameState.isMoving || gameState.isGameOver) return;
        
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        // 转换为地图坐标
        const tileX = Math.floor(x / (config.canvasSize / 10));
        const tileY = Math.floor(y / (config.canvasSize / 10));
        
        // 寻路到目标位置
        findPath(tileX, tileY);
    });
    
    // 阻止触摸默认行为（防止滚动）
    canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (gameState.isMoving || gameState.isGameOver) return;
        
        const rect = canvas.getBoundingClientRect();
        const touch = e.touches[0];
        const x = touch.clientX - rect.left;
        const y = touch.clientY - rect.top;
        
        // 转换为地图坐标
        const tileX = Math.floor(x / (config.canvasSize / 10));
        const tileY = Math.floor(y / (config.canvasSize / 10));
        
        // 寻路到目标位置
        findPath(tileX, tileY);
    }, { passive: false });
}

// 移动玩家
function movePlayer(dx, dy) {
    if (gameState.isMoving || gameState.isGameOver) return;
    
    const newX = gameState.player.x + dx;
    const newY = gameState.player.y + dy;
    
    // 获取当前楼层地图
    const map = gameState.maps[gameState.currentFloor];
    
    // 检查是否超出地图边界
    if (newX < 0 || newX >= map[0].length || newY < 0 || newY >= map.length) {
        showMessage("不能移动到地图外！");
        return;
    }
    
    // 获取目标位置的图块
    const targetTile = map[newY][newX];
    
    // 检查是否可以移动到目标位置
    if (targetTile === 1) {
        showMessage("前面是墙，无法通过。");
        return;
    }
    
    // 检查步数是否用完
    if (gameState.stepsRemaining <= 0) {
        gameOver("步数已用完！");
        return;
    }
    
    if (targetTile === 2) {
        if (gameState.player.keys > 0) {
            gameState.player.keys--;
            map[newY][newX] = 0;
            gameState.player.x = newX;
            gameState.player.y = newY;
            gameState.stepsRemaining--; // 减少步数
            showMessage("使用了一把钥匙打开了门！");
            
            // 检查是否进入下一层
            if (gameState.currentFloor < config.floors) {
                setTimeout(() => {
                    gameState.currentFloor++;
                    gameState.player.x = 1;
                    gameState.player.y = 1;
                    gameState.stepsRemaining = config.maxStepsPerFloor; // 重置步数
                    updateStatusDisplay();
                    updateShopDisplay();
                    showMessage(`进入了第${gameState.currentFloor}层！剩余步数：${gameState.stepsRemaining}`);
                }, 500);
            } else {
                showMessage("恭喜！你通关了魔塔！");
            }
        } else {
            showMessage("需要钥匙才能打开这扇门！");
        }
        return;
    }
    
    if (targetTile >= 7 && targetTile <= 12) {
        // 与怪物战斗
        fightMonster(newX, newY, targetTile);
        return;
    }
    
    // 移动到空地或物品位置
    gameState.player.x = newX;
    gameState.player.y = newY;
    gameState.stepsRemaining--; // 减少步数
    
    // 检查是否拾取物品
    if (targetTile >= 3 && targetTile <= 6) {
        collectItem(targetTile, newX, newY);
    }
    
    updateStatusDisplay();
    updateShopDisplay();
    
    // 检查步数是否用完
    if (gameState.stepsRemaining <= 0) {
        gameOver("步数已用完！");
    }
}

// 寻路算法
function findPath(targetX, targetY) {
    const map = gameState.maps[gameState.currentFloor];
    
    // 检查目标位置是否有效
    if (targetX < 0 || targetX >= map[0].length || targetY < 0 || targetY >= map.length) {
        return;
    }
    
    // 如果目标位置是墙，直接返回
    if (map[targetY][targetX] === 1) {
        showMessage("无法移动到墙壁位置。");
        return;
    }
    
    // 检查步数是否足够
    const pathLength = calculatePathLength(gameState.player.x, gameState.player.y, targetX, targetY);
    if (pathLength > gameState.stepsRemaining) {
        showMessage(`步数不足！需要${pathLength}步，但只剩${gameState.stepsRemaining}步。`);
        return;
    }
    
    // 使用BFS寻找路径
    const path = bfs(gameState.player.x, gameState.player.y, targetX, targetY);
    
    if (path.length > 0) {
        gameState.path = path;
        gameState.isMoving = true;
        moveAlongPath();
    } else {
        showMessage("无法到达该位置。");
    }
}

// 计算路径长度
function calculatePathLength(startX, startY, targetX, targetY) {
    const map = gameState.maps[gameState.currentFloor];
    const queue = [{x: startX, y: startY, distance: 0}];
    const visited = new Set();
    visited.add(`${startX},${startY}`);
    
    const directions = [
        {dx: 0, dy: -1}, // 上
        {dx: 1, dy: 0},  // 右
        {dx: 0, dy: 1},  // 下
        {dx: -1, dy: 0}  // 左
    ];
    
    while (queue.length > 0) {
        const {x, y, distance} = queue.shift();
        
        // 如果到达目标位置
        if (x === targetX && y === targetY) {
            return distance;
        }
        
        // 探索四个方向
        for (const dir of directions) {
            const newX = x + dir.dx;
            const newY = y + dir.dy;
            
            // 检查新位置是否有效
            if (newX >= 0 && newX < map[0].length && newY >= 0 && newY < map.length) {
                const tile = map[newY][newX];
                
                // 检查是否可通行
                if (tile !== 1 && !visited.has(`${newX},${newY}`)) {
                    visited.add(`${newX},${newY}`);
                    queue.push({
                        x: newX,
                        y: newY,
                        distance: distance + 1
                    });
                }
            }
        }
    }
    
    return -1; // 没有找到路径
}

// 广度优先搜索
function bfs(startX, startY, targetX, targetY) {
    const map = gameState.maps[gameState.currentFloor];
    const queue = [{x: startX, y: startY, path: []}];
    const visited = new Set();
    visited.add(`${startX},${startY}`);
    
    const directions = [
        {dx: 0, dy: -1}, // 上
        {dx: 1, dy: 0},  // 右
        {dx: 0, dy: 1},  // 下
        {dx: -1, dy: 0}  // 左
    ];
    
    while (queue.length > 0) {
        const {x, y, path} = queue.shift();
        
        // 如果到达目标位置
        if (x === targetX && y === targetY) {
            return path;
        }
        
        // 探索四个方向
        for (const dir of directions) {
            const newX = x + dir.dx;
            const newY = y + dir.dy;
            
            // 检查新位置是否有效
            if (newX >= 0 && newX < map[0].length && newY >= 0 && newY < map.length) {
                const tile = map[newY][newX];
                
                // 检查是否可通行
                if (tile !== 1 && !visited.has(`${newX},${newY}`)) {
                    visited.add(`${newX},${newY}`);
                    queue.push({
                        x: newX,
                        y: newY,
                        path: [...path, {x: newX, y: newY}]
                    });
                }
            }
        }
    }
    
    return []; // 没有找到路径
}

// 沿着路径移动
function moveAlongPath() {
    if (gameState.path.length === 0) {
        gameState.isMoving = false;
        return;
    }
    
    const nextStep = gameState.path.shift();
    const dx = nextStep.x - gameState.player.x;
    const dy = nextStep.y - gameState.player.y;
    
    // 移动到下一步
    moveTo(nextStep.x, nextStep.y);
    
    // 继续移动
    if (gameState.path.length > 0) {
        setTimeout(moveAlongPath, config.moveSpeed);
    } else {
        gameState.isMoving = false;
    }
}

// 移动到指定位置
function moveTo(x, y) {
    const map = gameState.maps[gameState.currentFloor];
    const targetTile = map[y][x];
    
    // 检查目标位置
    if (targetTile === 2) {
        if (gameState.player.keys > 0) {
            gameState.player.keys--;
            map[y][x] = 0;
            gameState.player.x = x;
            gameState.player.y = y;
            gameState.stepsRemaining--; // 减少步数
            showMessage("使用了一把钥匙打开了门！");
            
            // 检查是否进入下一层
            if (gameState.currentFloor < config.floors) {
                setTimeout(() => {
                    gameState.currentFloor++;
                    gameState.player.x = 1;
                    gameState.player.y = 1;
                    gameState.stepsRemaining = config.maxStepsPerFloor; // 重置步数
                    updateStatusDisplay();
                    updateShopDisplay();
                    showMessage(`进入了第${gameState.currentFloor}层！剩余步数：${gameState.stepsRemaining}`);
                }, 500);
            } else {
                showMessage("恭喜！你通关了魔塔！");
            }
        } else {
            showMessage("需要钥匙才能打开这扇门！");
            gameState.isMoving = false;
            gameState.path = [];
        }
        return;
    }
    
    if (targetTile >= 7 && targetTile <= 12) {
        // 与怪物战斗
        fightMonster(x, y, targetTile);
        gameState.isMoving = false;
        gameState.path = [];
        return;
    }
    
    // 移动到空地或物品位置
    gameState.player.x = x;
    gameState.player.y = y;
    gameState.stepsRemaining--; // 减少步数
    
    // 检查是否拾取物品
    if (targetTile >= 3 && targetTile <= 6) {
        collectItem(targetTile, x, y);
    }
    
    updateStatusDisplay();
    updateShopDisplay();
    
    // 检查步数是否用完
    if (gameState.stepsRemaining <= 0) {
        gameOver("步数已用完！");
    }
}

// 游戏结束
function gameOver(reason) {
    if (gameState.isGameOver) return; // 防止重复触发
    
    gameState.isGameOver = true;
    showMessage(`游戏结束！${reason} 你在第${gameState.currentFloor}层失败了。`);
    
    // 创建游戏结束模态框
    const gameOverModal = document.createElement('div');
    gameOverModal.id = 'gameOverModal';
    gameOverModal.className = 'modal';
    gameOverModal.style.display = 'block';
    gameOverModal.style.zIndex = '1000';
    
    gameOverModal.innerHTML = `
        <div class="modal-content" style="text-align: center;">
            <h2 style="color: #e94560; margin-bottom: 20px;">游戏结束</h2>
            <p style="margin-bottom: 10px;">${reason}</p>
            <p style="margin-bottom: 20px;">你在第${gameState.currentFloor}层失败了</p>
            <div style="display: flex; justify-content: center; gap: 15px;">
                <button id="restartConfirmBtn" class="action-btn danger" style="padding: 10px 20px;">重新开始</button>
                <button id="closeGameBtn" class="action-btn secondary" style="padding: 10px 20px;">退出游戏</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(gameOverModal);
    
    // 添加事件监听器
    document.getElementById('restartConfirmBtn').addEventListener('click', () => {
        document.body.removeChild(gameOverModal);
        restartGame();
    });
    
    document.getElementById('closeGameBtn').addEventListener('click', () => {
        document.body.removeChild(gameOverModal);
        // 可以添加更多退出游戏的操作
    });
    
    // 点击模态框外部关闭
    gameOverModal.addEventListener('click', (e) => {
        if (e.target === gameOverModal) {
            document.body.removeChild(gameOverModal);
        }
    });
}

// 与怪物战斗
function fightMonster(x, y, monsterType) {
    const monsterStats = getMonsterStats(monsterType, gameState.currentFloor);
    const monsterName = gameState.monsters[monsterType].name;
    
    // 计算战斗结果
    const playerDamage = Math.max(1, gameState.player.attack - monsterStats.defense);
    const monsterDamage = Math.max(1, monsterStats.attack - gameState.player.defense);
    
    // 如果玩家无法对怪物造成有效伤害
    if (playerDamage <= 0) {
        showMessage(`${monsterName}的防御太高了！你无法对它造成伤害。`);
        return;
    }
    
    // 如果怪物无法对玩家造成有效伤害
    if (monsterDamage <= 0) {
        monsterDamage = 1; // 至少造成1点伤害
    }
    
    const roundsToKillMonster = Math.ceil(monsterStats.hp / playerDamage);
    const playerHPLoss = (roundsToKillMonster - 1) * monsterDamage;
    
    if (playerHPLoss < gameState.player.hp) {
        // 玩家胜利
        gameState.player.hp -= playerHPLoss;
        gameState.player.gold += monsterStats.gold;
        gameState.player.exp += monsterStats.exp;
        
        // 检查升级
        checkLevelUp();
        
        // 移除怪物
        gameState.maps[gameState.currentFloor][y][x] = 0;
        
        showMessage(`击败了${monsterName}！损失了${playerHPLoss}点生命值，获得${monsterStats.gold}金币和${monsterStats.exp}经验。`);
        
        // 移动到怪物位置
        gameState.player.x = x;
        gameState.player.y = y;
        gameState.stepsRemaining--; // 减少步数
        
        // 检查步数是否用完
        if (gameState.stepsRemaining <= 0) {
            gameOver("步数已用完！");
        }
        
        // 检查玩家是否死亡
        if (gameState.player.hp <= 0) {
            gameOver("生命值耗尽！");
        }
    } else {
        // 玩家失败
        gameOver(`${monsterName}太强了！你被击败了。`);
    }
    
    updateStatusDisplay();
    updateShopDisplay();
}

// 检查升级
function checkLevelUp() {
    while (gameState.player.exp >= gameState.player.expToNextLevel) {
        gameState.player.level++;
        gameState.player.exp -= gameState.player.expToNextLevel;
        gameState.player.expToNextLevel = Math.floor(gameState.player.expToNextLevel * 1.4);
        
        // 提升属性 - 更合理的成长
        gameState.player.maxHp += 20;
        gameState.player.hp = gameState.player.maxHp; // 升级时恢复全部生命
        gameState.player.attack += 3;
        gameState.player.defense += 2;
        
        showMessage(`恭喜升级！当前等级：${gameState.player.level}。生命、攻击和防御提升了！`);
    }
}

// 收集物品
function collectItem(itemType, x, y) {
    const item = gameState.items[itemType];
    
    if (!item) return;
    
    const itemStats = getItemStats(itemType, gameState.currentFloor);
    
    switch(item.type) {
        case 'key':
            gameState.player.keys++;
            showMessage(`获得了一把${item.name}！`);
            break;
        case 'potion':
            const healAmount = Math.min(itemStats.value, gameState.player.maxHp - gameState.player.hp);
            gameState.player.hp += healAmount;
            showMessage(`使用了${item.name}，恢复了${healAmount}点生命值！`);
            break;
        case 'attack':
            gameState.player.attack += itemStats.value;
            showMessage(`获得了${item.name}，攻击力提升了${itemStats.value}点！`);
            break;
        case 'defense':
            gameState.player.defense += itemStats.value;
            showMessage(`获得了${item.name}，防御力提升了${itemStats.value}点！`);
            break;
    }
    
    // 移除地图上的物品
    gameState.maps[gameState.currentFloor][y][x] = 0;
    
    updateShopDisplay();
}

// 交互功能
function interact() {
    showMessage(`当前楼层：${gameState.currentFloor}，剩余步数：${gameState.stepsRemaining}/${config.maxStepsPerFloor}`);
}

// 游戏主循环
function gameLoop(ctx) {
    // 清空画布
    ctx.clearRect(0, 0, config.canvasSize, config.canvasSize);
    
    // 绘制地图
    drawMap(ctx);
    
    // 绘制玩家
    drawPlayer(ctx);
    
    // 绘制步数信息
    drawStepInfo(ctx);
    
    // 继续循环
    requestAnimationFrame(() => gameLoop(ctx));
}

// 绘制步数信息
function drawStepInfo(ctx) {
    const ts = config.canvasSize / 10;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`步数: ${gameState.stepsRemaining}/${config.maxStepsPerFloor}`, 5, 5);
}

// 绘制地图
function drawMap(ctx) {
    const map = gameState.maps[gameState.currentFloor];
    const ts = config.canvasSize / 10; // 每个图块的大小
    
    for (let y = 0; y < map.length; y++) {
        for (let x = 0; x < map[y].length; x++) {
            const tile = map[y][x];
            
            // 设置绘制位置
            const drawX = x * ts;
            const drawY = y * ts;
            
            // 绘制背景
            ctx.fillStyle = '#1a1a2e';
            ctx.fillRect(drawX, drawY, ts, ts);
            
            // 绘制不同的地图元素
            switch(tile) {
                case 0: // 空地
                    ctx.fillStyle = '#2d3047';
                    ctx.fillRect(drawX, drawY, ts, ts);
                    break;
                case 1: // 墙
                    ctx.fillStyle = '#6c757d';
                    ctx.fillRect(drawX, drawY, ts, ts);
                    
                    // 墙的纹理
                    ctx.strokeStyle = '#5a6268';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(drawX + 2, drawY + 2, ts - 4, ts - 4);
                    break;
                case 2: // 门
                    ctx.fillStyle = '#8B4513';
                    ctx.fillRect(drawX, drawY, ts, ts);
                    
                    ctx.fillStyle = '#FFD700';
                    ctx.font = 'bold 18px Arial';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('门', drawX + ts/2, drawY + ts/2);
                    break;
                case 3: // 钥匙
                    ctx.fillStyle = '#2d3047';
                    ctx.fillRect(drawX, drawY, ts, ts);
                    
                    ctx.fillStyle = '#FFD700';
                    ctx.font = 'bold 18px Arial';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('钥', drawX + ts/2, drawY + ts/2);
                    break;
                case 4: // 血瓶
                    ctx.fillStyle = '#2d3047';
                    ctx.fillRect(drawX, drawY, ts, ts);
                    
                    ctx.fillStyle = '#DC143C';
                    ctx.font = 'bold 18px Arial';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('血', drawX + ts/2, drawY + ts/2);
                    break;
                case 5: // 攻击宝石
                    ctx.fillStyle = '#2d3047';
                    ctx.fillRect(drawX, drawY, ts, ts);
                    
                    ctx.fillStyle = '#FF4500';
                    ctx.font = 'bold 18px Arial';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('攻', drawX + ts/2, drawY + ts/2);
                    break;
                case 6: // 防御宝石
                    ctx.fillStyle = '#2d3047';
                    ctx.fillRect(drawX, drawY, ts, ts);
                    
                    ctx.fillStyle = '#1E90FF';
                    ctx.font = 'bold 18px Arial';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('防', drawX + ts/2, drawY + ts/2);
                    break;
                case 7: // 小蝙蝠
                case 8: // 骷髅兵
                case 9: // 魔法师
                case 10: // 石像鬼
                case 11: // 恶魔
                case 12: // 巨龙
                    ctx.fillStyle = '#2d3047';
                    ctx.fillRect(drawX, drawY, ts, ts);
                    
                    // 根据楼层获取怪物颜色
                    const monsterColor = getMonsterColor(gameState.currentFloor);
                    ctx.fillStyle = monsterColor;
                    
                    // 获取怪物名称
                    const monsterName = gameState.monsters[tile].name;
                    
                    // 根据名称长度调整字体大小
                    let fontSize = 14;
                    if (monsterName.length > 2) {
                        fontSize = 12;
                    }
                    if (monsterName.length > 3) {
                        fontSize = 10;
                    }
                    
                    ctx.font = `bold ${fontSize}px Arial`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(monsterName, drawX + ts/2, drawY + ts/2);
                    break;
            }
            
            // 绘制网格线
            ctx.strokeStyle = '#16213e';
            ctx.lineWidth = 1;
            ctx.strokeRect(drawX, drawY, ts, ts);
        }
    }
}

// 绘制玩家
function drawPlayer(ctx) {
    const ts = config.canvasSize / 10;
    const x = gameState.player.x * ts;
    const y = gameState.player.y * ts;
    
    // 绘制玩家
    ctx.fillStyle = '#00FF00';
    ctx.beginPath();
    ctx.arc(x + ts/2, y + ts/2, ts/2 - 4, 0, Math.PI * 2);
    ctx.fill();
    
    // 玩家边框
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();
}

// 更新状态显示
function updateStatusDisplay() {
    document.getElementById('floor').textContent = gameState.currentFloor;
    
    // 更新HP条
    const hpPercent = (gameState.player.hp / gameState.player.maxHp) * 100;
    document.getElementById('hp-bar').style.width = `${hpPercent}%`;
    document.getElementById('hp-value').textContent = `${gameState.player.hp}/${gameState.player.maxHp}`;
    
    // 更新其他属性
    document.getElementById('attack').textContent = gameState.player.attack;
    document.getElementById('defense').textContent = gameState.player.defense;
    document.getElementById('gold').textContent = gameState.player.gold;
    document.getElementById('keys').textContent = gameState.player.keys;
    document.getElementById('level').textContent = gameState.player.level;
}

// 显示消息
function showMessage(message) {
    const messageBox = document.getElementById('messageBox');
    messageBox.innerHTML = `<p>${message}</p>`;
}

// 显示帮助
function showHelp() {
    document.getElementById('helpModal').style.display = 'block';
}

// 关闭帮助
function closeHelp() {
    document.getElementById('helpModal').style.display = 'none';
}

// 重新开始游戏
function restartGame() {
    location.reload();
}

// 页面加载完成后初始化游戏
window.addEventListener('load', initGame);

// 防止页面滚动
document.addEventListener('touchmove', function(e) {
    e.preventDefault();
}, { passive: false });

// 防止页面缩放
document.addEventListener('gesturestart', function(e) {
    e.preventDefault();
});
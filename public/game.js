// Game variables
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const gameState = {
    score: 0,
    highScore: localStorage.getItem('catFishingHighScore') || 0,
    level: 1,
    fishing: false,
    biteTime: null,
    animationFrame: null,
    waterAnimation: 0,
    catAnimation: 0,
    shrimpVisible: false,
    shrimpAnimation: 0,
    fishingLineY: 200,
    successAnimation: 0,
    gamesPlayed: localStorage.getItem('catFishingGamesPlayed') || 0,
    successfulCatches: localStorage.getItem('catFishingSuccesses') || 0,
    totalReactionTime: localStorage.getItem('catFishingTotalReaction') || 0,
    reactionTimes: [],
    // New casting system variables
    castPower: 0,
    castCharging: false,
    castStartTime: 0,
    maxCastPower: 100,
    castDistance: 0,
    shrimpZones: [],
    currentShrimpZone: null,
    missedCasts: 0
};

const difficultyLevels = {
    1: { 
        name: "Easy", 
        reaction: 2000, 
        biteTime: [2000, 5000], 
        color: "#4CAF50", 
        points: 1,
        shrimpZones: 3,
        zoneSize: 80,
        perfectZoneBonus: 1.5
    },
    2: { 
        name: "Medium", 
        reaction: 1500, 
        biteTime: [1500, 4000], 
        color: "#FF9800", 
        points: 2,
        shrimpZones: 4,
        zoneSize: 60,
        perfectZoneBonus: 2
    },
    3: { 
        name: "Hard", 
        reaction: 1000, 
        biteTime: [1000, 3000], 
        color: "#F44336", 
        points: 3,
        shrimpZones: 5,
        zoneSize: 40,
        perfectZoneBonus: 2.5
    },
    4: { 
        name: "Expert", 
        reaction: 700, 
        biteTime: [700, 2000], 
        color: "#9C27B0", 
        points: 5,
        shrimpZones: 6,
        zoneSize: 30,
        perfectZoneBonus: 3
    }
};

// Sound effects (using Web Audio API)
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

function playSound(frequency, duration, type = 'sine') {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = frequency;
    oscillator.type = type;
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
}

// Initialize shrimp zones based on difficulty
function initializeShrimpZones() {
    const level = difficultyLevels[gameState.level];
    gameState.shrimpZones = [];
    
    const waterStart = 200;
    const waterEnd = canvas.width - 100;
    const zoneWidth = (waterEnd - waterStart) / level.shrimpZones;
    
    for (let i = 0; i < level.shrimpZones; i++) {
        const zone = {
            x: waterStart + (i * zoneWidth),
            width: zoneWidth,
            shrimpCount: Math.floor(Math.random() * 3) + 1, // 1-3 shrimp per zone
            difficulty: Math.random() * 0.5 + 0.5, // 0.5-1.0 difficulty multiplier
            isPerfectZone: Math.random() < 0.3 // 30% chance for perfect zone
        };
        gameState.shrimpZones.push(zone);
    }
}

// Calculate cast distance based on power and add randomness
function calculateCastDistance(power) {
    const baseDistance = 200; // Minimum cast distance
    const maxDistance = canvas.width - 150; // Maximum cast distance
    
    // Add some randomness to make it more challenging
    const randomFactor = (Math.random() - 0.5) * 0.3; // ±15% randomness
    const powerFactor = (power / 100) * (1 + randomFactor);
    
    return Math.min(maxDistance, baseDistance + (maxDistance - baseDistance) * powerFactor);
}

// Find which zone the cast landed in
function findCastZone(distance) {
    for (let zone of gameState.shrimpZones) {
        if (distance >= zone.x && distance <= zone.x + zone.width) {
            return zone;
        }
    }
    return null;
}

// Draw functions
function drawWater() {
    const waveOffset = Math.sin(gameState.waterAnimation * 0.1) * 10;
    
    // Water surface
    const waterGradient = ctx.createLinearGradient(0, 300, 0, canvas.height);
    waterGradient.addColorStop(0, '#4682B4');
    waterGradient.addColorStop(1, '#191970');
    ctx.fillStyle = waterGradient;
    ctx.fillRect(0, 300, canvas.width, canvas.height - 300);
    
    // Draw shrimp zones
    if (gameState.shrimpZones.length > 0) {
        gameState.shrimpZones.forEach((zone, index) => {
            // Zone background
            const alpha = zone.isPerfectZone ? 0.3 : 0.15;
            const color = zone.isPerfectZone ? '255, 215, 0' : '173, 216, 230'; // Gold for perfect, light blue for normal
            
            ctx.fillStyle = `rgba(${color}, ${alpha})`;
            ctx.fillRect(zone.x, 300, zone.width, canvas.height - 300);
            
            // Zone border
            ctx.strokeStyle = zone.isPerfectZone ? '#FFD700' : '#87CEEB';
            ctx.lineWidth = 2;
            ctx.strokeRect(zone.x, 300, zone.width, canvas.height - 300);
            
            // Zone label
            ctx.fillStyle = zone.isPerfectZone ? '#FFD700' : '#4682B4';
            ctx.font = 'bold 12px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(
                zone.isPerfectZone ? '★ PERFECT ★' : `Zone ${index + 1}`,
                zone.x + zone.width / 2,
                320
            );
            
            // Shrimp count indicator
            ctx.fillStyle = '#FF6B6B';
            for (let i = 0; i < zone.shrimpCount; i++) {
                ctx.beginPath();
                ctx.arc(zone.x + 20 + i * 15, 340, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        });
    }
    
    // Water waves
    ctx.strokeStyle = '#87CEEB';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x < canvas.width; x += 20) {
        const y = 300 + Math.sin((x + waveOffset) * 0.02) * 5;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.stroke();
    
    // Underwater bubbles
    for (let i = 0; i < 5; i++) {
        const bubbleX = (gameState.waterAnimation * 2 + i * 150) % canvas.width;
        const bubbleY = 350 + Math.sin(gameState.waterAnimation * 0.05 + i) * 20;
        
        ctx.fillStyle = 'rgba(173, 216, 230, 0.6)';
        ctx.beginPath();
        ctx.arc(bubbleX, bubbleY, 3 + Math.sin(gameState.waterAnimation * 0.1 + i) * 2, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawCastPowerMeter() {
    if (!gameState.castCharging) return;
    
    const meterX = 50;
    const meterY = 50;
    const meterWidth = 200;
    const meterHeight = 20;
    
    // Meter background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(meterX - 5, meterY - 5, meterWidth + 10, meterHeight + 10);
    
    // Meter border
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.strokeRect(meterX, meterY, meterWidth, meterHeight);
    
    // Power fill
    const powerWidth = (gameState.castPower / gameState.maxCastPower) * meterWidth;
    const powerColor = gameState.castPower < 30 ? '#FF4444' : 
                      gameState.castPower < 70 ? '#FFAA00' : '#44FF44';
    
    ctx.fillStyle = powerColor;
    ctx.fillRect(meterX, meterY, powerWidth, meterHeight);
    
    // Sweet spot indicator (70-90% power)
    const sweetSpotStart = meterX + (70 / 100) * meterWidth;
    const sweetSpotEnd = meterX + (90 / 100) * meterWidth;
    
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.fillRect(sweetSpotStart, meterY, sweetSpotEnd - sweetSpotStart, meterHeight);
    
    // Labels
    ctx.fillStyle = '#000';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('Cast Power', meterX, meterY - 10);
    
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(gameState.castPower)}%`, meterX + meterWidth, meterY - 10);
}

function drawCat() {
    const catX = 100;
    const catY = 200;
    const bounce = Math.sin(gameState.catAnimation * 0.05) * 2;
    
    // Cat shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.ellipse(catX + 30, catY + 45 + bounce, 35, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Cat body
    ctx.fillStyle = '#FFA500';
    ctx.fillRect(catX, catY + bounce, 60, 40);
    
    // Cat stripes
    ctx.fillStyle = '#FF8C00';
    for (let i = 0; i < 3; i++) {
        ctx.fillRect(catX + 10 + i * 15, catY + bounce, 8, 40);
    }
    
    // Cat head
    ctx.fillStyle = '#FFA500';
    ctx.beginPath();
    ctx.arc(catX + 30, catY - 10 + bounce, 25, 0, Math.PI * 2);
    ctx.fill();
    
    // Cat ears
    ctx.fillStyle = '#FF8C00';
    ctx.beginPath();
    ctx.moveTo(catX + 15, catY - 25 + bounce);
    ctx.lineTo(catX + 25, catY - 35 + bounce);
    ctx.lineTo(catX + 35, catY - 25 + bounce);
    ctx.fill();
    
    ctx.beginPath();
    ctx.moveTo(catX + 25, catY - 25 + bounce);
    ctx.lineTo(catX + 35, catY - 35 + bounce);
    ctx.lineTo(catX + 45, catY - 25 + bounce);
    ctx.fill();
    
    // Inner ears
    ctx.fillStyle = '#FFB347';
    ctx.beginPath();
    ctx.moveTo(catX + 18, catY - 28 + bounce);
    ctx.lineTo(catX + 25, catY - 32 + bounce);
    ctx.lineTo(catX + 32, catY - 28 + bounce);
    ctx.fill();
    
    ctx.beginPath();
    ctx.moveTo(catX + 28, catY - 28 + bounce);
    ctx.lineTo(catX + 35, catY - 32 + bounce);
    ctx.lineTo(catX + 42, catY - 28 + bounce);
    ctx.fill();
    
    // Cat face
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(catX + 22, catY - 15 + bounce, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(catX + 38, catY - 15 + bounce, 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Cat nose
    ctx.fillStyle = '#FF69B4';
    ctx.beginPath();
    ctx.moveTo(catX + 30, catY - 8 + bounce);
    ctx.lineTo(catX + 27, catY - 5 + bounce);
    ctx.lineTo(catX + 33, catY - 5 + bounce);
    ctx.fill();
    
    // Cat whiskers
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(catX + 10, catY - 10 + bounce);
    ctx.lineTo(catX + 20, catY - 8 + bounce);
    ctx.moveTo(catX + 10, catY - 5 + bounce);
    ctx.lineTo(catX + 20, catY - 5 + bounce);
    ctx.moveTo(catX + 40, catY - 8 + bounce);
    ctx.lineTo(catX + 50, catY - 10 + bounce);
    ctx.moveTo(catX + 40, catY - 5 + bounce);
    ctx.lineTo(catX + 50, catY - 5 + bounce);
    ctx.stroke();
    
    // Cat tail (animated based on excitement)
    const tailExcitement = gameState.castCharging ? 2 : 1;
    ctx.strokeStyle = '#FFA500';
    ctx.lineWidth = 8;
    ctx.beginPath();
    const tailWave = Math.sin(gameState.catAnimation * 0.1 * tailExcitement) * 15;
    ctx.moveTo(catX + 60, catY + 20 + bounce);
    ctx.quadraticCurveTo(catX + 80 + tailWave, catY + bounce, catX + 90, catY - 10 + bounce);
    ctx.stroke();
}

function drawFishingLine() {
    if (!gameState.fishing) return;
    
    const catX = 160;
    const catY = 200;
    const lineEndX = gameState.castDistance;
    const lineEndY = gameState.fishingLineY;
    
    // Fishing rod
    ctx.strokeStyle = '#8B4513';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(catX, catY);
    ctx.lineTo(catX + 100, catY - 50);
    ctx.stroke();
    
    // Rod details
    ctx.strokeStyle = '#654321';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
        const x = catX + i * 20;
        const y = catY - i * 10;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 15, y - 7.5);
        ctx.stroke();
    }
    
    // Fishing line
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(catX + 100, catY - 50);
    ctx.lineTo(lineEndX, lineEndY);
    ctx.stroke();
    
    // Hook
    ctx.fillStyle = '#C0C0C0';
    ctx.beginPath();
    ctx.arc(lineEndX, lineEndY, 4, 0, Math.PI * 2);
    ctx.fill();
    
    // Hook curve
    ctx.strokeStyle = '#C0C0C0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(lineEndX, lineEndY, 6, 0, Math.PI);
    ctx.stroke();
    
    // Cast distance indicator
    if (gameState.currentShrimpZone) {
        ctx.fillStyle = gameState.currentShrimpZone.isPerfectZone ? '#FFD700' : '#4682B4';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(`Distance: ${Math.round(lineEndX)}m`, lineEndX, lineEndY - 20);
    }
}

function drawShrimp() {
    if (!gameState.shrimpVisible || !gameState.currentShrimpZone) return;
    
    // Draw multiple shrimp based on zone
    for (let i = 0; i < gameState.currentShrimpZone.shrimpCount; i++) {
        const shrimpX = gameState.castDistance - 30 + i * 20 + Math.sin(gameState.shrimpAnimation * 0.2 + i) * 10;
        const shrimpY = 350 + Math.sin(gameState.shrimpAnimation * 0.15 + i) * 8;
        
        drawSingleShrimp(shrimpX, shrimpY, i);
    }
}

function drawSingleShrimp(shrimpX, shrimpY, index) {
    // Shrimp shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.ellipse(shrimpX + 15, shrimpY + 15, 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Shrimp body
    ctx.fillStyle = '#FF6B6B';
    ctx.beginPath();
    ctx.ellipse(shrimpX + 15, shrimpY + 5, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Shrimp segments
    ctx.strokeStyle = '#FF4444';
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(shrimpX + 5 + i * 5, shrimpY);
        ctx.lineTo(shrimpX + 5 + i * 5, shrimpY + 10);
        ctx.stroke();
    }
    
    // Shrimp tail
    ctx.fillStyle = '#FF8E8E';
    ctx.beginPath();
    ctx.moveTo(shrimpX + 30, shrimpY + 5);
    ctx.lineTo(shrimpX + 45, shrimpY - 2);
    ctx.lineTo(shrimpX + 45, shrimpY + 12);
    ctx.fill();
    
    // Shrimp antennae
    ctx.strokeStyle = '#FF4444';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(shrimpX, shrimpY + 3);
    ctx.lineTo(shrimpX - 10, shrimpY - 5);
    ctx.moveTo(shrimpX, shrimpY + 7);
    ctx.lineTo(shrimpX - 8, shrimpY + 15);
    ctx.stroke();
    
    // Shrimp eyes
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(shrimpX + 3, shrimpY + 3, 1.5, 0, Math.PI * 2);
    ctx.fill();
    
    // Bite splash effect
    if (gameState.biteTime) {
        const splashSize = 20 + Math.sin(gameState.shrimpAnimation * 0.5 + index) * 8;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.beginPath();
        ctx.arc(shrimpX + 15, shrimpY + 5, splashSize, 0, Math.PI * 2);
        ctx.fill();
        
        // Splash particles
        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2;
            const particleX = shrimpX + 15 + Math.cos(angle) * splashSize;
            const particleY = shrimpY + 5 + Math.sin(angle) * splashSize;
            
            ctx.fillStyle = 'rgba(173, 216, 230, 0.8)';
            ctx.beginPath();
            ctx.arc(particleX, particleY, 2, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

function drawSuccessEffect() {
    if (gameState.successAnimation <= 0) return;
    
    const alpha = gameState.successAnimation / 60;
    const scale = 1 + (60 - gameState.successAnimation) / 60;
    
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(scale, scale);
    
    ctx.fillStyle = `rgba(76, 175, 80, ${alpha})`;
    ctx.font = 'bold 48px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('SUCCESS! 🎉', 0, 0);
    
    ctx.restore();
    gameState.successAnimation--;
}

function drawBackground() {
    // Sky gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, '#87CEEB');
    gradient.addColorStop(0.5, '#98D8E8');
    gradient.addColorStop(1, '#4682B4');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, 300);
    
    // Sun
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.arc(700, 80, 40, 0, Math.PI * 2);
    ctx.fill();
    
    // Sun rays
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(700 + Math.cos(angle) * 50, 80 + Math.sin(angle) * 50);
        ctx.lineTo(700 + Math.cos(angle) * 70, 80 + Math.sin(angle) * 70);
        ctx.stroke();
    }
    
    // Clouds
    drawCloud(150, 80, 1);
    drawCloud(500, 60, 0.8);
    drawCloud(350, 100, 0.6);
}

function drawCloud(x, y, scale) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.arc(x - 20 * scale, y, 20 * scale, 0, Math.PI * 2);
    ctx.arc(x, y, 30 * scale, 0, Math.PI * 2);
    ctx.arc(x + 20 * scale, y, 20 * scale, 0, Math.PI * 2);
    ctx.fill();
}

function gameLoop() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Update cast power if charging
    if (gameState.castCharging) {
        const elapsed = Date.now() - gameState.castStartTime;
        gameState.castPower = Math.min(gameState.maxCastPower, (elapsed / 20) % (gameState.maxCastPower * 2));
        
        // Make power oscillate for added difficulty
        if (gameState.castPower > gameState.maxCastPower) {
            gameState.castPower = gameState.maxCastPower * 2 - gameState.castPower;
        }
    }
    
    // Draw everything
    drawBackground();
    drawWater();
    drawCat();
    drawFishingLine();
    drawShrimp();
    drawCastPowerMeter();
    drawSuccessEffect();
    
    // Update animations
    gameState.waterAnimation++;
    gameState.catAnimation++;
    gameState.shrimpAnimation++;
    
    // Continue animation
    gameState.animationFrame = requestAnimationFrame(gameLoop);
}

function startCastCharging() {
    if (gameState.fishing || gameState.castCharging) return;
    
    gameState.castCharging = true;
    gameState.castStartTime = Date.now();
    gameState.castPower = 0;
    
    updateMessage("🎯 Hold to charge cast power! Release to cast!");
    document.getElementById('castBtn').textContent = "🔄 Charging...";
    document.getElementById('castBtn').disabled = true;
    
    // Play charging sound
    playSound(300, 0.1, 'sine');
}

function releaseCast() {
    if (!gameState.castCharging) return;
    
    gameState.castCharging = false;
    
    // Calculate cast distance based on power
    gameState.castDistance = calculateCastDistance(gameState.castPower);
    
    // Find which zone the cast landed in
    gameState.currentShrimpZone = findCastZone(gameState.castDistance);
    
    if (!gameState.currentShrimpZone) {
        // Missed all zones
        gameState.missedCasts++;
        updateMessage("😿 Cast missed all fishing zones! Try again!");
        document.getElementById('castBtn').textContent = "🎣 Cast Line";
        document.getElementById('castBtn').disabled = false;
        
        // Play miss sound
        playSound(150, 0.5, 'sawtooth');
        return;
    }
    
    // Start fishing in the zone
    gameState.fishing = true;
    gameState.shrimpVisible = false;
    gameState.biteTime = null;
    gameState.fishingLineY = 350;
    
    const powerText = gameState.castPower >= 70 && gameState.castPower <= 90 ? "Perfect cast!" : "Good cast!";
    const zoneText = gameState.currentShrimpZone.isPerfectZone ? "★ PERFECT ZONE ★" : "fishing zone";
    
    updateMessage(`🎣 ${powerText} Line cast to ${zoneText}! Wait for the shrimp...`);
    
    // Play cast sound
    playSound(400, 0.3, 'sawtooth');
    
    // Random bite time based on level and zone difficulty
    const level = difficultyLevels[gameState.level];
    const baseBiteTime = level.biteTime[0] + Math.random() * (level.biteTime[1] - level.biteTime[0]);
    const zoneDifficultyMultiplier = gameState.currentShrimpZone.difficulty;
    const finalBiteTime = baseBiteTime * zoneDifficultyMultiplier;
    
    setTimeout(() => {
        if (gameState.fishing) {
            gameState.shrimpVisible = true;
            gameState.biteTime = Date.now();
            
            const shrimpCount = gameState.currentShrimpZone.shrimpCount;
            const shrimpText = shrimpCount > 1 ? `${shrimpCount} SHRIMP` : "SHRIMP";
            
            updateMessage(`🦐 ${shrimpText} BITING! Click the canvas quickly! 🦐`);
            
            // Play bite sound
            playSound(800, 0.2, 'sine');
        }
    }, finalBiteTime);
}

function handleCanvasClick() {
    if (!gameState.fishing || !gameState.biteTime) return;
    
    const reaction = Date.now() - gameState.biteTime;
    const level = difficultyLevels[gameState.level];
    const zone = gameState.currentShrimpZone;
    
    gameState.gamesPlayed++;
    gameState.reactionTimes.push(reaction);
    
    // Calculate adjusted reaction time based on zone difficulty
    const adjustedReactionTime = level.reaction * zone.difficulty;
    
    if (reaction < adjustedReactionTime) {
        // Calculate points based on multiple factors
        let points = level.points * zone.shrimpCount;
        
        // Perfect zone bonus
        if (zone.isPerfectZone) {
            points = Math.floor(points * level.perfectZoneBonus);
        }
        
        // Perfect cast bonus (70-90% power)
        if (gameState.castPower >= 70 && gameState.castPower <= 90) {
            points = Math.floor(points * 1.5);
        }
        
        // Quick reaction bonus
        if (reaction < adjustedReactionTime * 0.5) {
            points = Math.floor(points * 1.3);
        }
        
        gameState.score += points;
        gameState.successfulCatches++;
        gameState.successAnimation = 60;
        
        // Update high score
        if (gameState.score > gameState.highScore) {
            gameState.highScore = gameState.score;
            localStorage.setItem('catFishingHighScore', gameState.highScore);
        }
        
        let message = `🎉 SUCCESS! Caught ${zone.shrimpCount} shrimp in ${reaction}ms! +${points} points`;
        if (zone.isPerfectZone) message += " ★ PERFECT ZONE BONUS! ★";
        
        updateMessage(message);
        updateScore();
        
        // Play success sound sequence
        playSound(523, 0.2, 'sine'); // C note
        setTimeout(() => playSound(659, 0.2, 'sine'), 100); // E note
        setTimeout(() => playSound(784, 0.3, 'sine'), 200); // G note
        
    } else {
        updateMessage(`😿 Too slow! (${reaction}ms) Shrimp escaped... Need < ${Math.round(adjustedReactionTime)}ms`);
        
        // Play fail sound
        playSound(150, 0.5, 'sawtooth');
    }
    
    // Save stats
    localStorage.setItem('catFishingGamesPlayed', gameState.gamesPlayed);
    localStorage.setItem('catFishingSuccesses', gameState.successfulCatches);
    updateStats();
    
    resetFishing();
}

function resetFishing() {
    gameState.fishing = false;
    gameState.shrimpVisible = false;
    gameState.biteTime = null;
    gameState.fishingLineY = 200;
    gameState.castDistance = 0;
    gameState.currentShrimpZone = null;
    gameState.castPower = 0;
    
    document.getElementById('castBtn').textContent = "🎣 Cast Line";
    document.getElementById('castBtn').disabled = false;
}

function changeLevel() {
    const levelNames = Object.values(difficultyLevels).map(l => l.name);
    const currentIndex = gameState.level - 1;
    const nextIndex = (currentIndex + 1) % levelNames.length;
    
    gameState.level = nextIndex + 1;
    initializeShrimpZones();
    updateLevelInfo();
    updateMessage(`Level changed to: ${difficultyLevels[gameState.level].name}`);
    
    resetFishing();
    
    // Play level change sound
    playSound(440, 0.2, 'square');
}

function resetGame() {
    gameState.score = 0;
    gameState.gamesPlayed = 0;
    gameState.successfulCatches = 0;
    gameState.reactionTimes = [];
    gameState.missedCasts = 0;
    
    localStorage.removeItem('catFishingGamesPlayed');
    localStorage.removeItem('catFishingSuccesses');
    
    initializeShrimpZones();
    updateScore();
    updateStats();
    updateMessage("Game reset! Start fishing again! 🎣");
    
    resetFishing();
}

function updateMessage(message) {
    const messageEl = document.getElementById('gameMessage');
    messageEl.innerHTML = message;
    
    // Add animation class based on message type
    messageEl.className = '';
    if (message.includes('SUCCESS') || message.includes('🎉')) {
        messageEl.className = 'success-message';
    } else if (message.includes('Too slow') || message.includes('😿')) {
        messageEl.className = 'error-message';
    }
}

function updateScore() {
    document.getElementById('scoreDisplay').innerHTML = `Score: ${gameState.score}`;
    document.getElementById('highScoreDisplay').innerHTML = `High Score: ${gameState.highScore}`;
}

function updateLevelInfo() {
    const level = difficultyLevels[gameState.level];
    document.getElementById('levelInfo').innerHTML = 
        `Level: ${level.name} | Zones: ${level.shrimpZones} | Reaction: ${level.reaction}ms | Points: ${level.points}x`;
    document.getElementById('levelInfo').style.backgroundColor = level.color + '20';
    document.getElementById('levelInfo').style.borderLeft = `5px solid ${level.color}`;
}

function updateStats() {
    document.getElementById('gamesPlayed').textContent = gameState.gamesPlayed;
    
    const successRate = gameState.gamesPlayed > 0 ? 
        Math.round((gameState.successfulCatches / gameState.gamesPlayed) * 100) : 0;
    document.getElementById('successRate').textContent = `${successRate}%`;
    
    const avgReaction = gameState.reactionTimes.length > 0 ?
        Math.round(gameState.reactionTimes.reduce((a, b) => a + b, 0) / gameState.reactionTimes.length) : 0;
    document.getElementById('avgReaction').textContent = `${avgReaction}ms`;
}

// Event listeners
let castButton = document.getElementById('castBtn');

// Mouse events for cast button
castButton.addEventListener('mousedown', startCastCharging);
castButton.addEventListener('mouseup', releaseCast);
castButton.addEventListener('mouseleave', releaseCast); // Release if mouse leaves button

// Touch events for mobile
castButton.addEventListener('touchstart', (e) => {
    e.preventDefault();
    startCastCharging();
});
castButton.addEventListener('touchend', (e) => {
    e.preventDefault();
    releaseCast();
});

document.getElementById('levelBtn').addEventListener('click', changeLevel);
document.getElementById('resetBtn').addEventListener('click', resetGame);
canvas.addEventListener('click', handleCanvasClick);

// Keyboard controls
let spacePressed = false;

document.addEventListener('keydown', (e) => {
    switch(e.code) {
        case 'Space':
            e.preventDefault();
            if (!spacePressed) {
                spacePressed = true;
                startCastCharging();
            }
            break;
        case 'KeyR':
            resetGame();
            break;
        case 'KeyL':
            changeLevel();
            break;
    }
});

document.addEventListener('keyup', (e) => {
    switch(e.code) {
        case 'Space':
            e.preventDefault();
            if (spacePressed) {
                spacePressed = false;
                releaseCast();
            }
            break;
    }
});

// Initialize game
initializeShrimpZones();
updateLevelInfo();
updateScore();
updateStats();
gameLoop();

// Enable audio context on first user interaction
document.addEventListener('click', () => {
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
}, { once: true });

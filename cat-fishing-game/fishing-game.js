cat > fishing-game.js << 'EOF'
const readline = require('readline');

// Setup readline
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Characters and animations
const cat = "(=^･ω･^=)";
const shrimp = ">°)))彡";
const fishingRod = "---<";

// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

// Water animation frames
const waterFrames = [
  "~~~~~",
  "~ ~ ~",
  " ~~~ ",
  "~   ~"
];

// Game state
const gameState = {
  score: 0,
  level: 1,
  fishing: false,
  biteTimer: null,
  animationInterval: null,
  biteTime: null,
  shrimpAnimationInterval: null
};

// Difficulty levels
const difficultyLevels = {
  1: { name: "Easy", reaction: 2000, biteTime: [2000, 5000] },
  2: { name: "Medium", reaction: 1500, biteTime: [1500, 4000] },
  3: { name: "Hard", reaction: 1000, biteTime: [1000, 3000] },
  4: { name: "Expert", reaction: 700, biteTime: [700, 2000] }
};

// Color helper
function colorText(text, color) {
  return colors[color] + text + colors.reset;
}

// Clear line
function clearLine() {
  process.stdout.write('\r\x1b[K');
}

// Fishing animation
function animateFishing() {
  let frame = 0;
  console.log('');
  
  gameState.animationInterval = setInterval(() => {
    clearLine();
    const water = waterFrames[frame % waterFrames.length];
    const rodPosition = frame % 2 === 0 ? fishingRod : "---<";
    process.stdout.write(colorText(`   ${water} ${rodPosition}~~~~ ${water}`, 'blue'));
    frame++;
  }, 300);
}

// Shrimp animation
function animateShrimp() {
  const shrimpFrames = [" >°)))彡 ", "  >°)))彡", "   >°)))彡", "  >°)))彡 "];
  let frame = 0;
  console.log('\n');
  
  gameState.shrimpAnimationInterval = setInterval(() => {
    clearLine();
    const shrimpFrame = shrimpFrames[frame % shrimpFrames.length];
    process.stdout.write(colorText(`${shrimpFrame} SHRIMP BITING! Press [ENTER] quickly! ${shrimpFrame}`, 'yellow'));
    frame++;
  }, 100);
}

// Success animation
function showSuccessAnimation() {
  const hearts = ['♥', '♡'];
  let frame = 0;
  
  const successInterval = setInterval(() => {
    clearLine();
    const heart = hearts[frame % hearts.length];
    process.stdout.write(colorText(`${heart} ${shrimp} CAUGHT SHRIMP! ${shrimp} ${heart}`, 'green'));
    frame++;
  }, 200);
  
  setTimeout(() => {
    clearInterval(successInterval);
    console.log('');
  }, 1000);
}

// Start fishing
function startFishing() {
  if (gameState.fishing) {
    console.log(colorText("The cat is already fishing!", 'yellow'));
    return;
  }

  console.log(`\n${cat} casting line...`);
  gameState.fishing = true;
  
  const level = difficultyLevels[gameState.level];
  const biteTime = Math.floor(Math.random() * (level.biteTime[1] - level.biteTime[0])) + level.biteTime[0];
  
  animateFishing();
  
  gameState.biteTimer = setTimeout(() => {
    clearInterval(gameState.animationInterval);
    clearLine();
    console.log('');
    gameState.biteTime = Date.now();
    animateShrimp();
  }, biteTime);
}

// Reset fishing
function resetFishing() {
  gameState.fishing = false;
  gameState.biteTime = null;
  clearTimeout(gameState.biteTimer);
  clearInterval(gameState.animationInterval);
  clearInterval(gameState.shrimpAnimationInterval);
  clearLine();
  console.log('');
}

// Ask question
function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
}

// Main game
async function main() {
  console.log(colorText("🎮 CAT FISHING GAME 🎮", 'bright'));
  console.log(colorText(`${cat} is ready to catch shrimp ${shrimp}`, 'cyan'));
  console.log(colorText("Current level: ", 'reset') + colorText(difficultyLevels[gameState.level].name, 'yellow'));
  console.log(colorText("Reaction time needed: ", 'reset') + colorText(`${difficultyLevels[gameState.level].reaction}ms`, 'yellow'));
  console.log("\nCommands:");
  console.log("- Type 'cast' to cast your line");
  console.log("- Type 'level' to change difficulty");
  console.log("- Type 'quit' to exit");
  
  while (true) {
    const answer = await askQuestion("\nWhat would you like to do? ");
    const command = answer.trim().toLowerCase();

    if (command === 'cast') {
      startFishing();
    } 
    else if (command === '' && gameState.fishing) {
      if (gameState.biteTime) {
        const reaction = Date.now() - gameState.biteTime;
        const level = difficultyLevels[gameState.level];
        
        clearInterval(gameState.shrimpAnimationInterval);
        clearLine();
        
        if (reaction < level.reaction) {
          gameState.score += gameState.level;
          console.log(colorText(`\n${cat} SUCCESS! Caught shrimp in ${reaction}ms!`, 'green'));
          console.log(colorText(`Score: +${gameState.level} (Total: ${gameState.score})`, 'green'));
          showSuccessAnimation();
        } else {
          console.log(colorText(`\nToo slow! (${reaction}ms) Shrimp got away...`, 'red'));
        }
        resetFishing();
      }
    }
    else if (command === 'level') {
      const newLevel = await askQuestion(`Current level: ${gameState.level}\nSelect new level (1-4): `);
      const levelNum = parseInt(newLevel);
      
      if (levelNum >= 1 && levelNum <= 4) {
        gameState.level = levelNum;
        console.log(colorText(`Level changed to: ${difficultyLevels[gameState.level].name}`, 'yellow'));
        console.log(colorText(`Reaction time: ${difficultyLevels[gameState.level].reaction}ms`, 'yellow'));
      } else {
        console.log(colorText("Invalid level!", 'red'));
      }
    }
    else if (command === 'quit') {
      console.log(colorText(`\nGame over! Final score: ${gameState.score}`, 'magenta'));
      break;
    }
    else {
      console.log("Invalid command. Use 'cast', 'level', or 'quit'");
    }
  }

  rl.close();
}

// Handle Ctrl+C
process.on('SIGINT', () => {
  console.log(colorText('\n\nGame interrupted! Thanks for playing!', 'yellow'));
  rl.close();
  process.exit(0);
});

// Start game
main();
EOF

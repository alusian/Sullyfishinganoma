const readline = require("readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const cat = "(=^･ω･^=)";
const shrimp = ">°)))彡";

const gameState = {
  score: 0,
  level: 1,
  fishing: false,
  biteTimer: null,
  biteTime: null
};

const difficultyLevels = {
  1: { name: "Easy", reaction: 2000, biteTime: [2000, 5000] },
  2: { name: "Medium", reaction: 1500, biteTime: [1500, 4000] },
  3: { name: "Hard", reaction: 1000, biteTime: [1000, 3000] },
  4: { name: "Expert", reaction: 700, biteTime: [700, 2000] }
};

function startFishing() {
  if (gameState.fishing) {
    console.log("The cat is already fishing!");
    return;
  }

  console.log(`\n${cat} casting line... Wait for the shrimp!`);
  gameState.fishing = true;
  
  const level = difficultyLevels[gameState.level];
  const biteTime = Math.floor(Math.random() * (level.biteTime[1] - level.biteTime[0])) + level.biteTime[0];
  
  gameState.biteTimer = setTimeout(() => {
    console.log(`\n${shrimp} SHRIMP BITING! Press [ENTER] quickly! ${shrimp}`);
    gameState.biteTime = Date.now();
  }, biteTime);
}

function resetFishing() {
  gameState.fishing = false;
  gameState.biteTime = null;
  clearTimeout(gameState.biteTimer);
}

function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
}

async function main() {
  console.log("🎮 CAT FISHING GAME 🎮");
  console.log(`${cat} is ready to catch shrimp ${shrimp}`);
  console.log(`Current level: ${difficultyLevels[gameState.level].name}`);
  console.log("Commands: cast, level, quit");
  
  while (true) {
    const answer = await askQuestion("\nWhat to do? > ");
    const command = answer.trim().toLowerCase();

    if (command === "cast") {
      startFishing();
    } 
    else if (command === "" && gameState.fishing && gameState.biteTime) {
      const reaction = Date.now() - gameState.biteTime;
      const level = difficultyLevels[gameState.level];
      
      if (reaction < level.reaction) {
        gameState.score += gameState.level;
        console.log(`SUCCESS! Caught in ${reaction}ms! Score: ${gameState.score}`);
      } else {
        console.log(`Too slow! (${reaction}ms) Shrimp escaped!`);
      }
      resetFishing();
    }
    else if (command === "level") {
      const newLevel = await askQuestion(`Current: ${gameState.level}. New level (1-4): `);
      const levelNum = parseInt(newLevel);
      
      if (levelNum >= 1 && levelNum <= 4) {
        gameState.level = levelNum;
        console.log(`Level: ${difficultyLevels[gameState.level].name}`);
      }
    }
    else if (command === "quit") {
      console.log(`Game over! Final score: ${gameState.score}`);
      break;
    }
  }

  rl.close();
}

main();

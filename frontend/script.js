let word = "";
let guessedLetters = [];
let attemptsLeft = 6;
let wordState = [];
let gameOver = false;

const clickSound = new Audio('sounds/click.mp3');
const winSound = new Audio('sounds/win.mp3');
const loseSound = new Audio('sounds/lose.mp3');
const correctSound = new Audio('sounds/correct.mp3');
const wrongSound = new Audio('sounds/wrong.mp3');

const wordDisplay = document.getElementById("word-display");
const attemptsLeftDisplay = document.getElementById("attempts-left");
const letterButtons = document.getElementById("letter-buttons");
const canvas = document.getElementById("hangmanCanvas");
const ctx = canvas.getContext("2d");
const messageDisplay = document.getElementById("game-message");

document.addEventListener("DOMContentLoaded", () => {
    fetchWord();
});

document.addEventListener("keydown", function(event) {
    const key = event.key.toLowerCase();  // match the case used in handleGuess
    if (key.match(/^[a-z]$/)) {
        handleGuess(key);
    }
});

let hintUsed = false;

function handleHint() {
    if (gameOver) return; // removed "|| hintUsed"

    fetch("http://localhost:5000/hint")
        .then((response) => response.json())
        .then((data) => {
            const hintLetter = data.hint;
            // removed "hintUsed = true"

            showHint(`"${hintLetter.toUpperCase()}" is in the word!`);
        })
        .catch((error) => {
            console.error("Error fetching hint:", error);
        });
}


function showHint(letter) {
  const hintBox = document.getElementById('hint-box');
  hintBox.textContent = `Hint: ${letter}`;
  hintBox.style.display = 'block';

  setTimeout(() => {
    hintBox.style.display = 'none';
  }, 5000); // Hide after 5 seconds
}

function toggleMenu() {
  const menu = document.getElementById('menu-options');
  menu.style.display = (menu.style.display === 'block') ? 'none' : 'block';
}

function fetchWord() {
    const categorySelect = document.getElementById("category");
    const difficultySelect = document.getElementById("difficulty");

    const selectedCategory = categorySelect.value;
    const selectedDifficulty = difficultySelect.value;

    fetch(`http://localhost:5000/new-game?category=${selectedCategory}&difficulty=${selectedDifficulty}`)
        .then((response) => response.json())
        .then((data) => {
            word = data.wordState.replace(/\s+/g, "");
            wordState = data.wordState.split(" ");
            attemptsLeft = data.attemptsLeft;
            guessedLetters = [];
            gameOver = false;
            updateWordDisplay();
            updateAttemptsLeft();
            messageDisplay.textContent = ""; // clear previous message
            letterButtons.innerHTML = "";
            createLetterButtons();
            drawBase();
        })
        .catch((error) => {
            console.error("Error fetching word:", error);
        });
}

document.getElementById("apply-settings-btn").addEventListener("click", () => {
    fetchWord();           // Fetch new word based on selected options
    toggleMenu();          // Close the menu if it's open
});


function updateWordDisplay() {
    wordDisplay.textContent = wordState.join(" ");
}

function updateAttemptsLeft() {
    attemptsLeftDisplay.textContent = attemptsLeft;
}

function createLetterButtons() {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    alphabet.forEach((letter) => {
        const button = document.createElement("button");
        button.textContent = letter;
        button.id = `btn-${letter}`;
        button.onclick = () => handleGuess(letter.toLowerCase());
        letterButtons.appendChild(button);
    });
}

function showMessage(text, color = "black") {
    messageDisplay.textContent = text;
    messageDisplay.style.color = color;
}

function handleGuess(letter) {
    if (gameOver || guessedLetters.includes(letter)) return;

    clickSound.currentTime = 0;
    clickSound.play();

    guessedLetters.push(letter);

    const button = document.getElementById(`btn-${letter.toUpperCase()}`);
    button.disabled = true;

    fetch("http://localhost:5000/guess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ letter }),
    })
    .then((response) => response.json())
    .then((data) => {
        wordState = data.wordState.split(" ");
        attemptsLeft = data.attemptsLeft;
        updateWordDisplay();
        updateAttemptsLeft();

        const correct = data.correct; // Use backend flag
        button.style.backgroundColor = correct ? "#28a745" : "#dc3545";
        button.style.color = "white";

        // Play correct or wrong sound
        if (correct) {
            correctSound.currentTime = 0;
            correctSound.play();
        } else {
            wrongSound.currentTime = 0;
            wrongSound.play();
            drawHangman(attemptsLeft);
        }

        if (data.gameOver) {
            gameOver = true;
            disableAllButtons();

            if (data.won) {
                winSound.currentTime = 0;
                winSound.play();
                showMessage("🎉 You Win!", "green");
            } else {
                loseSound.currentTime = 0;
                loseSound.play();
                drawHangman(0);
                showMessage(`You Lose! 🥺`, "red");
            }
        }
    })
    .catch((error) => {
        console.error("Error during guess submission:", error);
    });
}


function disableAllButtons() {
    const buttons = letterButtons.querySelectorAll("button");
    buttons.forEach(button => button.disabled = true);
}

function restartGame() {
    fetchWord();
}

function drawBase() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 3;

    ctx.beginPath(); ctx.moveTo(50, 250); ctx.lineTo(150, 250); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(100, 250); ctx.lineTo(100, 50); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(100, 50); ctx.lineTo(200, 50); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(200, 50); ctx.lineTo(200, 80); ctx.stroke();
}

function animateHead(callback) {
    let startAngle = 0;
    const endAngle = Math.PI * 2;
    const centerX = 200, centerY = 100, radius = 20;

    function drawFrame() {
        ctx.strokeStyle = "#000";
        ctx.lineWidth = 3;

        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, startAngle);
        ctx.stroke();

        if (startAngle < endAngle) {
            startAngle += 0.1;
            requestAnimationFrame(drawFrame);
        } else if (callback) {
            callback();
        }
    }

    drawFrame();
}

function animateBody(callback) {
    let startY = 120;
    const endY = 180;
    const x = 200;

    function drawFrame() {
        ctx.strokeStyle = "#000";
        ctx.lineWidth = 3;

        ctx.clearRect(x - 2, startY - 2, 5, endY - startY + 4); // optional: clear line
        ctx.beginPath();
        ctx.moveTo(x, 120);
        ctx.lineTo(x, startY);
        ctx.stroke();

        if (startY < endY) {
            startY += 2;
            requestAnimationFrame(drawFrame);
        } else if (callback) {
            callback();
        }
    }

    drawFrame();
}

function animateLeftArm(callback) {
    let startX = 200, startY = 140;
    let endX = 170, endY = 160;

    let currentX = startX, currentY = startY;
    const steps = 20;
    let step = 0;

    function drawFrame() {
        ctx.strokeStyle = "#000";
        ctx.lineWidth = 3;

        const progress = step / steps;
        const x = startX + (endX - startX) * progress;
        const y = startY + (endY - startY) * progress;

        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(x, y);
        ctx.stroke();

        if (step < steps) {
            step++;
            requestAnimationFrame(drawFrame);
        } else if (callback) {
            callback();
        }
    }

    drawFrame();
}

function animateRightArm(callback) {
    let startX = 200, startY = 140;
    let endX = 230, endY = 160;

    let currentX = startX, currentY = startY;
    const steps = 20;
    let step = 0;

    function drawFrame() {
        ctx.strokeStyle = "#000";
        ctx.lineWidth = 3;

        const progress = step / steps;
        const x = startX + (endX - startX) * progress;
        const y = startY + (endY - startY) * progress;

        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(x, y);
        ctx.stroke();

        if (step < steps) {
            step++;
            requestAnimationFrame(drawFrame);
        } else if (callback) {
            callback();
        }
    }

    drawFrame();
}

function animateLeftLeg(callback) {
    let startX = 200, startY = 180;
    let endX = 170, endY = 210;

    let currentX = startX, currentY = startY;
    const steps = 20;
    let step = 0;

    function drawFrame() {
        ctx.strokeStyle = "#000";
        ctx.lineWidth = 3;

        const progress = step / steps;
        const x = startX + (endX - startX) * progress;
        const y = startY + (endY - startY) * progress;

        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(x, y);
        ctx.stroke();

        if (step < steps) {
            step++;
            requestAnimationFrame(drawFrame);
        } else if (callback) {
            callback();
        }
    }

    drawFrame();
}

function animateRightLeg(callback) {
    let startX = 200, startY = 180;
    let endX = 230, endY = 210;

    let currentX = startX, currentY = startY;
    const steps = 20;
    let step = 0;

    function drawFrame() {
        ctx.strokeStyle = "#000";
        ctx.lineWidth = 3;

        const progress = step / steps;
        const x = startX + (endX - startX) * progress;
        const y = startY + (endY - startY) * progress;

        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(x, y);
        ctx.stroke();

        if (step < steps) {
            step++;
            requestAnimationFrame(drawFrame);
        } else if (callback) {
            callback();
        }
    }

    drawFrame();
}

function drawHangman(attemptsLeft) {
    const step = 6 - attemptsLeft;
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 3;

    switch (step) {
        case 1: animateHead(); break;
        case 2: animateBody(); break;
        case 3: animateLeftArm(); break;
        case 4: animateRightArm(); break;
        case 5: animateRightLeg(); break;
        case 6: animateLeftLeg(); break;
        default: break;
    }
}

let isMuted = false;

// Mute button logic
const muteBtn = document.getElementById("muteBtn");
muteBtn.addEventListener("click", () => {
    isMuted = !isMuted;
    updateMuteState();
});

function updateMuteState() {
    const volume = isMuted ? 0 : 1;

    // Set volume for all sound effects
    clickSound.volume = volume;
    correctSound.volume = volume;
    wrongSound.volume = volume;
    winSound.volume = volume;
    loseSound.volume = volume;

    // Update icon
    muteBtn.textContent = isMuted ? "🔇" : "🔊";
}

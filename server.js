const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../frontend")));

// Categorized word list
const categorizedWords = {
    animals: [
        "cat", "dog", "lion", "tiger", "eagle", "zebra", "giraffe", "elephant", "kangaroo", "rhinoceros", "penguin"
    ],
    movies: [
        "krrish", "raid", "joker", "dangal", "avatar", "frozen", "bahubali", "interstellar", "parasite", "shershah"
    ],
    fruits: [
        "fig", "kiwi", "apple", "grape", "banana", "papaya", "blueberry", "watermelon", "pineapple"
    ],
    sports: [
        "golf", "cricket", "tennis", "football", "baseball", "badminton", "basketball", "wrestling"
    ],
    country: [
        "india", "china", "nepal", "brazil", "germany", "argentina", "australia", "portugal", "netherlands"
    ],
    tech: [
        "java", "react", "python", "php", "kotlin", "golang", "typescript", "javascript"
    ]
};

let selectedWord = "";
let guessedLetters = [];
let attemptsLeft = 6;

function getDifficultyLevel(word) {
    const length = word.length;
    if (length < 5) return "easy";
    if (length <= 7) return "hard";      // maps to "medium" from frontend
    return "timed";                      // maps to "hard" from frontend
}

function chooseRandomWord(category, difficulty) {
    const catKeys = Object.keys(categorizedWords);
    let words;

    if (category === "random" || !catKeys.includes(category)) {
        words = catKeys.flatMap(key => categorizedWords[key]);
    } else {
        words = categorizedWords[category];
    }

    const filtered = words.filter(word => getDifficultyLevel(word) === difficulty);
    const finalWords = filtered.length ? filtered : words; // fallback to full category

    const randomIndex = Math.floor(Math.random() * finalWords.length);
    return finalWords[randomIndex];
}

function getWordState() {
    return selectedWord
        .split("")
        .map(letter => (guessedLetters.includes(letter) ? letter : "_"))
        .join(" ");
}

function startNewGame(category = "random", difficulty = "easy") {
    selectedWord = chooseRandomWord(category, difficulty);
    guessedLetters = [];
    attemptsLeft = 6;
}

app.get('/hint', (req, res) => {
    const word = selectedWord; // Your current word
    const unrevealedLetters = word.split('').filter(letter => !guessedLetters.includes(letter));
    const hint = unrevealedLetters[Math.floor(Math.random() * unrevealedLetters.length)];
    res.json({ hint });
});

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "../frontend", "main.html"));
});

// Accepts category and difficulty as query params: ?category=animals&difficulty=easy
app.get("/new-game", (req, res) => {
    const category = req.query.category || "random";
    const difficulty = req.query.difficulty || "easy";

    startNewGame(category.toLowerCase(), difficulty.toLowerCase());

    res.json({
        message: "New game started!",
        wordState: getWordState(),
        attemptsLeft: attemptsLeft,
    });
});

app.post("/guess", (req, res) => {
    let { letter } = req.body;

    if (!letter || letter.length !== 1 || !/[a-zA-Z]/.test(letter)) {
        return res.status(400).json({ message: "Invalid input. Please guess a single letter." });
    }

    letter = letter.toLowerCase();

    if (guessedLetters.includes(letter)) {
        return res.status(400).json({ message: "You already guessed that letter." });
    }

    guessedLetters.push(letter);

    const isCorrect = selectedWord.includes(letter);

    if (!isCorrect) {
        attemptsLeft--;
    }

    const wordState = getWordState();

    if (attemptsLeft <= 0) {
        return res.json({
            message: `Game Over! The word was: ${selectedWord}`,
            wordState: selectedWord.split("").join(" "),
            attemptsLeft: 0,
            gameOver: true,
            won: false,
            correct: isCorrect
        });
    }

    if (!wordState.includes("_")) {
        return res.json({
            message: "Congratulations! You've guessed the word!",
            wordState: wordState,
            attemptsLeft,
            gameOver: true,
            won: true,
            correct: isCorrect
        });
    }

    res.json({
        message: `Keep guessing! (${attemptsLeft} attempts left)`,
        wordState: wordState,
        attemptsLeft,
        gameOver: false,
        won: false,
        correct: isCorrect
    });
});


app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});

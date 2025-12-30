const API_URL = 'http://localhost:5000/api';

// DOM Elements
const authSection = document.getElementById('auth-section');
const gameInterface = document.getElementById('game-interface');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const authTitle = document.getElementById('auth-title');
const wordDisplay = document.getElementById('word-display');
const timeSelect = document.getElementById('time-select');
const timerElement = document.getElementById('timer');
const wpmElement = document.getElementById('wpm');
const accuracyElement = document.getElementById('accuracy');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const finishBtn = document.getElementById('finish-btn'); // Added Finish Button
const exitBtn = document.getElementById('exit-btn');
const displayUsername = document.getElementById('display-username');
const userAvatar = document.getElementById('user-avatar');

// State
let currentUser = null;
let gameActive = false;
let startTime = null;
let timerInterval = null;
let words = [];
let wordIndex = 0;
let charIndex = 0;
let correctChars = 0;
let totalCharsTyped = 0;
let errors = 0;
let gameDuration = 60; // seconds

const textSamples = [
    "The quick brown fox jumps over the lazy dog. Programming is the art of telling another human what one wants the computer to do. Creativity is just connecting things. When you ask creative people how they did something, they feel a little guilty because they didn't really do it, they just saw something.",
    "It seemed obvious to them after a while. That's because they were able to connect experiences they've had and synthesize new things. Design is not just what it looks like and feels like. Design is how it works. Innovation distinguishes between a leader and a follower. Your time is limited, so don't waste it living someone else's life.",
    "Stay hungry, stay foolish. Technology is best when it brings people together. It's not a faith in technology. It's faith in people. The advance of technology is based on making it fit in so that you don't really even notice it, so it's part of everyday life.",
    "The Web as I envisaged it, we have not seen it yet. The future is still so much bigger than the past. If you think technology can solve your security problems, then you don't understand the problems and you don't understand the technology. Security is a process, not a product.",
    "Any sufficiently advanced technology is indistinguishable from magic. The science of today is the technology of tomorrow. We are stuck with technology when what we really want is just stuff that works. The great growling engine of change - technology.",
    "Software is a great combination between artistry and engineering. The function of good software is to make the complex appear to be simple. Walking on water and developing software from a specification are easy if both are frozen. It's hardware that makes a machine fast. It's software that makes a fast machine slow.",
    "First, solve the problem. Then, write the code. Experience is the name everyone gives to their mistakes. Java is to JavaScript what car is to Carpet. Knowledge is power. Information is liberating. Education is the premise of progress, in every society, in every family.",
    "Simplicity is the soul of efficiency. Before software can be reusable it first has to be usable. Make it work, make it right, make it fast. The only way to go fast, is to go well. Truth can only be found in one place: the code.",
    "Debugging is twice as hard as writing the code in the first place. Therefore, if you write the code as cleverly as possible, you are, by definition, not smart enough to debug it. Measuring programming progress by lines of code is like measuring aircraft building progress by weight.",
    "There are two ways to write error-free programs; only the third one works. Programmers seem to be a huge semi-optuist group of people who simply ignore the fact that everything is absolutely broken. If debugging is the process of removing software bugs, then programming must be the process of putting them in."
];

// --- Auth Functions --- //

function showLogin() {
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
    authTitle.textContent = 'Welcome Back';
}

function showRegister() {
    loginForm.classList.add('hidden');
    registerForm.classList.remove('hidden');
    authTitle.textContent = 'Create Account';
}

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const identifier = document.getElementById('login-identifier').value;
    const password = document.getElementById('login-password').value;

    try {
        const res = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ identifier, password })
        });
        const data = await res.json();

        if (res.ok) {
            currentUser = data.user;
            startGameSession();
        } else {
            alert(data.error);
        }
    } catch (err) {
        alert('Server connection failed. Is the backend running?');
    }
});

registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('reg-username').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const confirmPassword = document.getElementById('reg-confirm-password').value;

    if (password !== confirmPassword) {
        alert("Passwords do not match!");
        return;
    }

    try {
        const res = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });
        const data = await res.json();

        if (res.ok) {
            alert('Registration successful! Please login.');
            showLogin();
        } else {
            alert(data.error);
        }
    } catch (err) {
        alert('Server connection failed.');
    }
});

// --- Game Logic --- //

function startGameSession() {
    try {
        console.log("Starting game session...");
        authSection.classList.add('hidden');
        gameInterface.classList.remove('hidden');

        if (currentUser && currentUser.username) {
            displayUsername.textContent = currentUser.username;
            userAvatar.textContent = currentUser.username[0].toUpperCase();
        } else {
            console.error("No current user found!");
        }

        resetGame();
    } catch (err) {
        console.error("Error starting game session:", err);
        alert("An error occurred while starting the game: " + err.message);
        authSection.classList.remove('hidden');
        gameInterface.classList.add('hidden');
    }
}

function generateWords() {
    // Pick a random text sample
    const randomIndex = Math.floor(Math.random() * textSamples.length);
    let sampleText = textSamples[randomIndex];

    // Repeat it a couple of times if it's short, or to ensure enough words for longer durations
    let text = "";
    for (let i = 0; i < 20; i++) text += sampleText + " ";

    words = text.split(' ').filter(w => w.length > 0);

    wordDisplay.innerHTML = '';
    words.forEach((word) => {
        const wordSpan = document.createElement('div');
        wordSpan.classList.add('word');
        word.split('').forEach(char => {
            const charSpan = document.createElement('span');
            charSpan.innerText = char;
            charSpan.classList.add('letter');
            wordSpan.appendChild(charSpan);
        });
        wordDisplay.appendChild(wordSpan);
    });

    wordIndex = 0;
    charIndex = 0;
    updateActiveWord();
}

function updateActiveWord() {
    Array.from(wordDisplay.children).forEach(c => c.classList.remove('active'));
    if (wordDisplay.children[wordIndex]) {
        wordDisplay.children[wordIndex].classList.add('active');
        const activeEl = wordDisplay.children[wordIndex];
        const containerTop = wordDisplay.scrollTop;
        const containerHeight = wordDisplay.clientHeight;
        if (activeEl.offsetTop - containerTop > containerHeight - 50) {
            wordDisplay.scrollTop = activeEl.offsetTop - 100;
        }
    }
}

function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function startTimer() {
    if (gameActive) return; // Prevent double start

    const mins = parseInt(timeSelect.value);
    gameDuration = mins * 60;
    let timeLeft = gameDuration;

    timerElement.textContent = formatTime(timeLeft);
    gameActive = true;
    startBtn.classList.add('hidden');
    finishBtn.classList.remove('hidden'); // Show finish button when game starts
    restartBtn.classList.remove('hidden');
    wordDisplay.focus();

    startTime = Date.now();
    timerInterval = setInterval(() => {
        timeLeft--;
        timerElement.textContent = formatTime(timeLeft);

        calculateStats();

        if (timeLeft <= 0) {
            endGame();
        }
    }, 1000);
}

function calculateStats() {
    const timeElapsedMin = (Date.now() - startTime) / 60000;
    if (timeElapsedMin <= 0) return { wpm: 0, accuracy: 100 };

    const grossWPM = Math.round((totalCharsTyped / 5) / timeElapsedMin);
    const netWPM = Math.round(((totalCharsTyped - errors) / 5) / timeElapsedMin);
    const accuracy = totalCharsTyped > 0 ? Math.round(((totalCharsTyped - errors) / totalCharsTyped) * 100) : 100;

    wpmElement.textContent = netWPM > 0 ? netWPM : 0;
    accuracyElement.textContent = (accuracy > 0 ? accuracy : 0) + '%';

    return { wpm: netWPM > 0 ? netWPM : 0, accuracy: accuracy > 0 ? accuracy : 0 };
}

function endGame() {
    clearInterval(timerInterval);
    if (!gameActive) return; // Prevent multiple endgame calls

    gameActive = false;
    const stats = calculateStats();

    // Better alert using a small timeout to allow UI to update
    setTimeout(() => {
        alert(`Test Finished!\nWPM: ${stats.wpm}\nAccuracy: ${stats.accuracy}%`);
        saveScore(stats);
        startBtn.classList.remove('hidden');
        finishBtn.classList.add('hidden');
    }, 100);
}

async function saveScore(stats) {
    if (!currentUser) return;
    try {
        await fetch(`${API_URL}/score`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                userId: currentUser.id,
                wpm: stats.wpm,
                accuracy: stats.accuracy,
                duration: parseInt(timeSelect.value)
            })
        });
    } catch (err) {
        console.error('Failed to save score', err);
    }
}

function resetGame() {
    clearInterval(timerInterval);
    gameActive = false;
    timerElement.textContent = formatTime(parseInt(timeSelect.value) * 60);
    wpmElement.textContent = '0';
    accuracyElement.textContent = '100%';
    correctChars = 0;
    totalCharsTyped = 0;
    errors = 0;

    startBtn.classList.remove('hidden');
    finishBtn.classList.add('hidden'); // Ensure finish button is hidden on reset
    restartBtn.classList.remove('hidden');

    wordDisplay.scrollTop = 0;
    generateWords();
}

// Event Listeners

startBtn.addEventListener('click', () => {
    wordDisplay.focus();
    startTimer();
});

restartBtn.addEventListener('click', resetGame);

// Finish Button Listener
finishBtn.addEventListener('click', () => {
    if (gameActive) {
        endGame();
    }
});

exitBtn.addEventListener('click', () => {
    clearInterval(timerInterval);
    gameActive = false;
    currentUser = null;
    authSection.classList.remove('hidden');
    gameInterface.classList.add('hidden');
    showLogin();
});

timeSelect.addEventListener('change', resetGame);

// Typing Handler
document.addEventListener('keydown', (e) => {
    if (!gameActive) return;

    if (e.key.length > 1 && e.key !== 'Backspace') return;
    if (e.code === 'Space') e.preventDefault();

    const currentWordDiv = wordDisplay.children[wordIndex];
    const currentWord = words[wordIndex];

    if (e.key === 'Backspace') {
        if (charIndex > 0) {
            charIndex--;
            // totalCharsTyped--; // Usually we don't decrement this for WPM
            const charSpan = currentWordDiv.children[charIndex];
            if (charSpan.classList.contains('incorrect')) errors--;
            charSpan.className = 'letter';
        }
        return;
    }

    if (e.key === ' ') {
        if (charIndex > 0) {
            wordIndex++;
            charIndex = 0;
            if (wordIndex >= words.length) {
                endGame();
            } else {
                updateActiveWord();
            }
        }
        return;
    }

    if (charIndex < currentWord.length) {
        const charSpan = currentWordDiv.children[charIndex];
        totalCharsTyped++;

        if (e.key === currentWord[charIndex]) {
            charSpan.classList.add('correct');
            correctChars++;
        } else {
            charSpan.classList.add('incorrect');
            errors++;
        }
        charIndex++;
    } else {
        errors++;
    }
});

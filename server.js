const express = require('express');
const cors = require('cors');
const db = require('./db');
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Routes

// Register
app.post('/api/register', async (req, res) => {
    const { username, email, password } = req.body;
    try {
        const [existing] = await db.query('SELECT * FROM users WHERE username = ? OR email = ?', [username, email]);
        if (existing.length > 0) {
            return res.status(400).json({ error: 'Username or Email already exists' });
        }

        // In a real app, hash password here
        await db.query('INSERT INTO users (username, email, password) VALUES (?, ?, ?)', [username, email, password]);
        res.status(201).json({ message: 'User registered successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Login
app.post('/api/login', async (req, res) => {
    const { identifier, password } = req.body; // identifier can be username or email
    try {
        const [users] = await db.query('SELECT * FROM users WHERE (username = ? OR email = ?) AND password = ?', [identifier, identifier, password]);
        if (users.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        res.json({ message: 'Login successful', user: { id: users[0].id, username: users[0].username } });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Save Score
app.post('/api/score', async (req, res) => {
    const { userId, wpm, accuracy, duration } = req.body;
    try {
        await db.query('INSERT INTO scores (user_id, wpm, accuracy, duration_min) VALUES (?, ?, ?, ?)', [userId, wpm, accuracy, duration]);
        res.status(201).json({ message: 'Score saved' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Get Leaderboard (Top 10)
app.get('/api/leaderboard', async (req, res) => {
    try {
        const [scores] = await db.query(`
            SELECT u.username, s.wpm, s.accuracy, s.duration_min, s.created_at 
            FROM scores s 
            JOIN users u ON s.user_id = u.id 
            ORDER BY s.wpm DESC 
            LIMIT 10
        `);
        res.json(scores);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const pollRoutes = require('./routes/polls');
const voteRoutes = require('./routes/vote');
const resultsRoutes = require('./routes/results');
const liveResultsRoutes = require('./routes/liveResults');
const authMiddleware = require('./middleware/authMiddleware');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/polls', pollRoutes);
app.use('/api/votes', voteRoutes);
app.use('/api/results', resultsRoutes);
app.use('/api/live-results', liveResultsRoutes);

app.get('/', (req, res) => {
    res.send('QuickPoll Backend is Running!');
});

app.get('/api/protected', authMiddleware, (req, res) => {
    res.status(200).json({
        message: 'Access granted! You are authenticated.',
        user: req.user
    });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`QuickPoll Server running on port ${PORT}`);
});
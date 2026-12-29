
require('dotenv').config();

const express = require('express');
const cors = require('cors');

const app = express();

// Allow deployed and local frontend
const allowedOrigins = [
    'https://quick-poll-sbjc.vercel.app',
    'http://localhost:5173'
];

app.use(cors({
    origin: function (origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true
}));

// Middleware
app.use(express.json());

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/polls', require('./routes/polls'));
app.use('/api/votes', require('./routes/vote'));
app.use('/api/results', require('./routes/results'));
app.use('/api/live-results', require('./routes/liveResults'));

// Home route
app.get('/', (req, res) => {
    res.json({
        message: 'QuickPoll API is running!'
    });
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK'
    });
});

// Start server locally
const PORT = process.env.PORT || 5000;

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

// Export app for deployment
module.exports = app;

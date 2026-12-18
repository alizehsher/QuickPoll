const express = require('express');
const pool = require('../db');
const { addClient } = require('../utils/sse');

const router = express.Router();

// Live Results SSE
router.get('/:poll_id', async (req, res) => {
    try {
        const { poll_id } = req.params;

        const poll = await pool.query(
            'SELECT poll_id FROM polls WHERE poll_id = $1',
            [poll_id]
        );

        if (poll.rows.length === 0) {
            return res.status(404).json({
                message: 'Poll not found'
            });
        }

        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        res.flushHeaders();

        addClient(poll_id, res);

        res.write('data: {"message":"Connected to live results"}\n\n');

    } catch (error) {
        console.error(error);

        if (!res.headersSent) {
            res.status(500).json({
                message: 'Server error'
            });
        }
    }
});

module.exports = router;
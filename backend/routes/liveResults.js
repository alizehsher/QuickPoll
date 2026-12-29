
const express = require('express');
const pool = require('../db');
const { addClient } = require('../utils/sse');

const router = express.Router();

// Public Live Results SSE
router.get('/:poll_id', async (req, res) => {
    try {
        const pollId = Number(req.params.poll_id);

        if (!Number.isInteger(pollId) || pollId <= 0) {
            return res.status(400).json({
                message: 'Invalid poll ID'
            });
        }

        const poll = await pool.query(
            'SELECT poll_id FROM polls WHERE poll_id = $1',
            [pollId]
        );

        if (poll.rows.length === 0) {
            return res.status(404).json({
                message: 'Poll not found'
            });
        }

        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache, no-transform');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no');

        res.flushHeaders();

        addClient(pollId, res);

        res.write(
            `data: ${JSON.stringify({
                message: 'Connected to live results'
            })}\n\n`
        );

        // Keep the SSE connection alive
        const heartbeat = setInterval(() => {
            if (!res.writableEnded) {
                res.write(': heartbeat\n\n');
            }
        }, 25000);

        res.on('close', () => {
            clearInterval(heartbeat);
        });

    } catch (error) {
        console.error('Live results error:', error);

        if (!res.headersSent) {
            res.status(500).json({
                message: 'Could not connect to live results'
            });
        } else {
            res.end();
        }
    }
});

module.exports = router;

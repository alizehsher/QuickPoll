
const express = require('express');
const pool = require('../db');
const authMiddleware = require('../middleware/authMiddleware');
const { sendUpdate } = require('../utils/sse');

const router = express.Router();

// Cast Vote API
router.post('/:poll_id', authMiddleware, async (req, res) => {
    const client = await pool.connect();
    let transactionStarted = false;

    try {
        const { poll_id } = req.params;
        const { option_id } = req.body;
        const user_id = req.user.user_id;

        if (!option_id) {
            return res.status(400).json({
                message: 'Option ID is required'
            });
        }

        await client.query('BEGIN');
        transactionStarted = true;

        // Lock poll while processing vote
        const poll = await client.query(
            `SELECT poll_id, is_closed
             FROM polls
             WHERE poll_id = $1
             FOR UPDATE`,
            [poll_id]
        );

        if (poll.rows.length === 0) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(404).json({
                message: 'Poll not found'
            });
        }

        // Check if poll is manually closed
        if (poll.rows[0].is_closed) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(403).json({
                message: 'This poll is closed. Voting is no longer allowed.'
            });
        }

        // Check whether option belongs to this poll
        const option = await client.query(
            `SELECT option_id
             FROM poll_options
             WHERE option_id = $1 AND poll_id = $2`,
            [option_id, poll_id]
        );

        if (option.rows.length === 0) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(400).json({
                message: 'Invalid option for this poll'
            });
        }

        // Database UNIQUE constraint prevents duplicate votes
        await client.query(
            `INSERT INTO votes (poll_id, option_id, user_id)
             VALUES ($1, $2, $3)`,
            [poll_id, option_id, user_id]
        );

        await client.query('COMMIT');
        transactionStarted = false;

        // Get updated results
        const results = await pool.query(
            `SELECT
                po.option_id,
                po.option_text,
                COUNT(v.vote_id)::INTEGER AS total_votes
             FROM poll_options po
             LEFT JOIN votes v ON po.option_id = v.option_id
             WHERE po.poll_id = $1
             GROUP BY po.option_id, po.option_text
             ORDER BY po.option_id`,
            [poll_id]
        );

        // Update live results
        sendUpdate(poll_id, results.rows);

        return res.status(201).json({
            message: 'Vote submitted successfully!',
            results: results.rows
        });

    } catch (error) {
        if (transactionStarted) {
            await client.query('ROLLBACK');
            transactionStarted = false;
        }

        // PostgreSQL duplicate key error
        if (error.code === '23505') {
            return res.status(409).json({
                message: 'You have already voted in this poll.'
            });
        }

        console.error('Vote Error:', error);

        return res.status(500).json({
            message: 'Server error'
        });

    } finally {
        client.release();
    }
});

module.exports = router;

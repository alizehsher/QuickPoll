
const express = require('express');
const pool = require('../db');

const router = express.Router();

// Get Poll Results - Public API
router.get('/:poll_id', async (req, res) => {
    try {
        const pollId = Number(req.params.poll_id);

        if (!Number.isInteger(pollId) || pollId <= 0) {
            return res.status(400).json({
                message: 'Invalid poll ID'
            });
        }

        const pollResult = await pool.query(
            `SELECT
                poll_id,
                question,
                (
                    is_closed OR
                    (ends_at IS NOT NULL AND ends_at <= NOW())
                ) AS is_closed,
                allow_multiple_votes,
                ends_at
             FROM polls
             WHERE poll_id = $1`,
            [pollId]
        );

        if (pollResult.rows.length === 0) {
            return res.status(404).json({
                message: 'Poll not found'
            });
        }

        const results = await pool.query(
            `SELECT
                po.option_id,
                po.option_text,
                COUNT(v.vote_id)::INTEGER AS total_votes
             FROM poll_options po
             LEFT JOIN votes v
                ON po.option_id = v.option_id
                AND po.poll_id = v.poll_id
             WHERE po.poll_id = $1
             GROUP BY po.option_id, po.option_text
             ORDER BY po.option_id`,
            [pollId]
        );

        res.status(200).json({
            poll: pollResult.rows[0],
            results: results.rows
        });

    } catch (error) {
        console.error('Results error:', error);

        res.status(500).json({
            message: 'Could not fetch poll results'
        });
    }
});

module.exports = router;

const express = require('express');
const pool = require('../db');

const router = express.Router();

// Get Poll Results API
router.get('/:poll_id', async (req, res) => {
    try {
        const { poll_id } = req.params;

        const pollResult = await pool.query(
            `SELECT poll_id, question
             FROM polls
             WHERE poll_id = $1`,
            [poll_id]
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
             WHERE po.poll_id = $1
             GROUP BY po.option_id, po.option_text
             ORDER BY po.option_id`,
            [poll_id]
        );

        res.status(200).json({
            poll: pollResult.rows[0],
            results: results.rows
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Server error'
        });
    }
});

module.exports = router;

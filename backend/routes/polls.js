
const express = require('express');
const pool = require('../db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Reusable query for fetching polls
const getPollsQuery = `
    SELECT
        p.poll_id,
        p.question,
        p.user_id,
        p.is_closed,
        p.allow_multiple_votes,

        (
            SELECT COUNT(*)::INTEGER
            FROM votes v
            WHERE v.poll_id = p.poll_id
        ) AS total_votes,

        COALESCE(
            (
                SELECT json_agg(
                    json_build_object(
                        'option_id', po.option_id,
                        'option_text', po.option_text
                    )
                    ORDER BY po.option_id
                )
                FROM poll_options po
                WHERE po.poll_id = p.poll_id
            ),
            '[]'::json
        ) AS options

    FROM polls p
`;

// GET MY POLLS
router.get('/my-polls', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            `${getPollsQuery}
             WHERE p.user_id = $1
             ORDER BY p.poll_id DESC`,
            [req.user.user_id]
        );

        res.json({
            polls: result.rows
        });

    } catch (error) {
        console.error('My polls error:', error);

        res.status(500).json({
            message: 'Could not fetch your polls'
        });
    }
});


// GET PUBLIC POLLS
router.get('/public', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            `${getPollsQuery}
             ORDER BY p.poll_id DESC
             LIMIT 20`
        );

        res.json({
            polls: result.rows
        });

    } catch (error) {
        console.error('Public polls error:', error);

        res.status(500).json({
            message: 'Could not fetch public polls'
        });
    }
});


// GET TRENDING POLLS
router.get('/trending', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            `${getPollsQuery}
             ORDER BY total_votes DESC, p.poll_id DESC
             LIMIT 20`
        );

        res.json({
            polls: result.rows
        });

    } catch (error) {
        console.error('Trending polls error:', error);

        res.status(500).json({
            message: 'Could not fetch trending polls'
        });
    }
});


// GET POLL BY ID
router.get('/:poll_id', authMiddleware, async (req, res) => {
    try {
        const { poll_id } = req.params;

        const result = await pool.query(
            `SELECT
                p.poll_id,
                p.question,
                p.user_id,
                p.is_closed,
                p.allow_multiple_votes,

                EXISTS (
                    SELECT 1
                    FROM votes v
                    WHERE v.poll_id = p.poll_id
                    AND v.user_id = $2
                ) AS user_has_voted,

                COALESCE(
                    (
                        SELECT json_agg(
                            json_build_object(
                                'option_id', po.option_id,
                                'option_text', po.option_text
                            )
                            ORDER BY po.option_id
                        )
                        FROM poll_options po
                        WHERE po.poll_id = p.poll_id
                    ),
                    '[]'::json
                ) AS options

             FROM polls p
             WHERE p.poll_id = $1`,
            [poll_id, req.user.user_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Poll not found'
            });
        }

        res.json({
            poll: result.rows[0]
        });

    } catch (error) {
        console.error('Get poll error:', error);

        res.status(500).json({
            message: 'Could not fetch poll'
        });
    }
});


// CREATE POLL
router.post('/create', authMiddleware, async (req, res) => {
    const {
        question,
        options,
        allow_multiple_votes = false
    } = req.body;

    if (
        typeof question !== 'string' ||
        !question.trim() ||
        !Array.isArray(options) ||
        options.length < 2 ||
        options.length > 10 ||
        options.some(option =>
            typeof option !== 'string' || !option.trim()
        ) ||
        typeof allow_multiple_votes !== 'boolean'
    ) {
        return res.status(400).json({
            message: 'Question and 2 to 10 valid options are required'
        });
    }

    const client = await pool.connect();
    let transactionStarted = false;

    try {
        await client.query('BEGIN');
        transactionStarted = true;

        const pollResult = await client.query(
            `INSERT INTO polls
                (question, user_id, allow_multiple_votes)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [
                question.trim(),
                req.user.user_id,
                allow_multiple_votes
            ]
        );

        const poll = pollResult.rows[0];

        for (const option of options) {
            await client.query(
                `INSERT INTO poll_options
                    (poll_id, option_text)
                 VALUES ($1, $2)`,
                [poll.poll_id, option.trim()]
            );
        }

        await client.query('COMMIT');
        transactionStarted = false;

        res.status(201).json({
            message: 'Poll created successfully!',
            poll
        });

    } catch (error) {
        if (transactionStarted) {
            await client.query('ROLLBACK');
        }

        console.error('Create poll error:', error);

        res.status(500).json({
            message: 'Server error while creating poll'
        });

    } finally {
        client.release();
    }
});


// CLOSE POLL
router.patch('/:poll_id/close', authMiddleware, async (req, res) => {
    try {
        const { poll_id } = req.params;

        const result = await pool.query(
            `UPDATE polls
             SET is_closed = TRUE
             WHERE poll_id = $1
             AND user_id = $2
             RETURNING poll_id, question, is_closed`,
            [poll_id, req.user.user_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Poll not found or you are not its creator'
            });
        }

        res.json({
            message: 'Poll closed successfully!',
            poll: result.rows[0]
        });

    } catch (error) {
        console.error('Close poll error:', error);

        res.status(500).json({
            message: 'Could not close poll'
        });
    }
});


// DELETE POLL
router.delete('/:poll_id', authMiddleware, async (req, res) => {
    const client = await pool.connect();
    let transactionStarted = false;

    try {
        const { poll_id } = req.params;

        await client.query('BEGIN');
        transactionStarted = true;

        const poll = await client.query(
            `SELECT poll_id
             FROM polls
             WHERE poll_id = $1
             AND user_id = $2
             FOR UPDATE`,
            [poll_id, req.user.user_id]
        );

        if (poll.rows.length === 0) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(404).json({
                message: 'Poll not found or you are not its creator'
            });
        }

        await client.query(
            `DELETE FROM votes
             WHERE poll_id = $1`,
            [poll_id]
        );

        await client.query(
            `DELETE FROM poll_options
             WHERE poll_id = $1`,
            [poll_id]
        );

        await client.query(
            `DELETE FROM polls
             WHERE poll_id = $1
             AND user_id = $2`,
            [poll_id, req.user.user_id]
        );

        await client.query('COMMIT');
        transactionStarted = false;

        res.json({
            message: 'Poll deleted successfully!'
        });

    } catch (error) {
        if (transactionStarted) {
            await client.query('ROLLBACK');
        }

        console.error('Delete poll error:', error);

        res.status(500).json({
            message: 'Could not delete poll'
        });

    } finally {
        client.release();
    }
});

module.exports = router;

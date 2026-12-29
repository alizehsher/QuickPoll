
const express = require('express');
const crypto = require('crypto');
const pool = require('../db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Shared query for poll lists
const getPollsQuery = `
    SELECT
        p.poll_id,
        p.question,
        p.user_id,
        p.is_closed,
        p.allow_multiple_votes,
        p.ends_at,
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

// Automatically close expired polls
async function closeExpiredPolls() {
    await pool.query(`
        UPDATE polls
        SET is_closed = TRUE
        WHERE is_closed = FALSE
          AND ends_at IS NOT NULL
          AND ends_at <= NOW()
    `);
}

// GET MY POLLS
router.get('/my-polls', authMiddleware, async (req, res) => {
    try {
        await closeExpiredPolls();

        const result = await pool.query(
            `${getPollsQuery}
             WHERE p.user_id = $1
             ORDER BY p.poll_id DESC`,
            [req.user.user_id]
        );

        const tokens = await pool.query(
            `SELECT poll_id, admin_token
             FROM polls
             WHERE user_id = $1`,
            [req.user.user_id]
        );

        const tokenMap = new Map(
            tokens.rows.map(p => [p.poll_id, p.admin_token])
        );

        const polls = result.rows.map(poll => ({
            ...poll,
            admin_token: tokenMap.get(poll.poll_id)
        }));

        res.json({ polls });

    } catch (error) {
        console.error('My polls error:', error);
        res.status(500).json({
            message: 'Could not fetch your polls.'
        });
    }
});

// GET PUBLIC POLLS
router.get('/public', async (req, res) => {
    try {
        await closeExpiredPolls();

        const result = await pool.query(
            `${getPollsQuery}
             ORDER BY p.poll_id DESC
             LIMIT 20`
        );

        res.json({ polls: result.rows });

    } catch (error) {
        console.error('Public polls error:', error);
        res.status(500).json({
            message: 'Could not fetch public polls.'
        });
    }
});

// GET TRENDING POLLS
router.get('/trending', async (req, res) => {
    try {
        await closeExpiredPolls();

        const result = await pool.query(
            `${getPollsQuery}
             ORDER BY total_votes DESC, p.poll_id DESC
             LIMIT 20`
        );

        res.json({ polls: result.rows });

    } catch (error) {
        console.error('Trending polls error:', error);
        res.status(500).json({
            message: 'Could not fetch trending polls.'
        });
    }
});

// GET POLL BY ID
router.get('/:poll_id', async (req, res) => {
    try {
        const { poll_id } = req.params;

        if (!/^\d+$/.test(poll_id)) {
            return res.status(400).json({
                message: 'Invalid poll ID.'
            });
        }

        await closeExpiredPolls();

        const result = await pool.query(
            `${getPollsQuery}
             WHERE p.poll_id = $1`,
            [poll_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Poll not found.'
            });
        }

        res.json({ poll: result.rows[0] });

    } catch (error) {
        console.error('Get poll error:', error);
        res.status(500).json({
            message: 'Could not fetch poll.'
        });
    }
});

// CREATE POLL
router.post('/create', authMiddleware, async (req, res) => {
    const {
        question,
        options,
        allow_multiple_votes = false,
        ends_at = null
    } = req.body;

    if (
        typeof question !== 'string' ||
        !question.trim() ||
        question.trim().length > 250 ||
        !Array.isArray(options) ||
        options.length < 2 ||
        options.length > 10 ||
        options.some(option =>
            typeof option !== 'string' || !option.trim()
        ) ||
        typeof allow_multiple_votes !== 'boolean'
    ) {
        return res.status(400).json({
            message: 'Enter a valid question and 2 to 10 options.'
        });
    }

    // Convert incoming expiry to a UTC ISO timestamp.
    let expiryUTC = null;

    if (ends_at !== null && ends_at !== '') {
        const endDate = new Date(ends_at);

        if (
            Number.isNaN(endDate.getTime()) ||
            endDate.getTime() <= Date.now()
        ) {
            return res.status(400).json({
                message: 'Poll end time must be in the future.'
            });
        }

        expiryUTC = endDate.toISOString();
    }

    const client = await pool.connect();
    let transactionStarted = false;

    try {
        await client.query('BEGIN');
        transactionStarted = true;

        const adminToken = crypto.randomBytes(32).toString('hex');

        const pollResult = await client.query(
            `INSERT INTO polls
                (
                    question,
                    user_id,
                    allow_multiple_votes,
                    ends_at,
                    admin_token,
                    is_closed
                )
             VALUES ($1, $2, $3, $4::timestamptz, $5, FALSE)
             RETURNING
                poll_id,
                question,
                user_id,
                is_closed,
                allow_multiple_votes,
                ends_at`,
            [
                question.trim(),
                req.user.user_id,
                allow_multiple_votes,
                expiryUTC,
                adminToken
            ]
        );

        const poll = pollResult.rows[0];

        for (const option of options) {
            await client.query(
                `INSERT INTO poll_options (poll_id, option_text)
                 VALUES ($1, $2)`,
                [poll.poll_id, option.trim()]
            );
        }

        await client.query('COMMIT');
        transactionStarted = false;

        const frontendUrl = (
            process.env.FRONTEND_URL || 'http://localhost:5173'
        ).replace(/\/$/, '');

        const adminLink =
            `${frontendUrl}/poll/${poll.poll_id}?admin_token=${adminToken}`;

        res.status(201).json({
            message: 'Poll created successfully!',
            poll: {
                ...poll,
                admin_token: adminToken
            },
            admin_token: adminToken,
            admin_link: adminLink
        });

    } catch (error) {
        if (transactionStarted) {
            await client.query('ROLLBACK');
        }

        console.error('Create poll error:', error);
        res.status(500).json({
            message: 'Server error while creating poll.'
        });

    } finally {
        client.release();
    }
});

// CLOSE POLL
router.patch('/:poll_id/close', async (req, res) => {
    try {
        const { poll_id } = req.params;
        const adminToken = req.headers['x-admin-token'];

        if (!adminToken) {
            return res.status(401).json({
                message: 'Admin token is required.'
            });
        }

        const result = await pool.query(
            `UPDATE polls
             SET is_closed = TRUE
             WHERE poll_id = $1
               AND admin_token = $2
             RETURNING poll_id, question, is_closed`,
            [poll_id, adminToken]
        );

        if (result.rows.length === 0) {
            return res.status(403).json({
                message: 'Invalid admin link or poll not found.'
            });
        }

        res.json({
            message: 'Poll closed successfully!',
            poll: result.rows[0]
        });

    } catch (error) {
        console.error('Close poll error:', error);
        res.status(500).json({
            message: 'Could not close poll.'
        });
    }
});

// DELETE POLL
router.delete('/:poll_id', async (req, res) => {
    let client;

    try {
        const { poll_id } = req.params;
        const adminToken = req.headers['x-admin-token'];

        if (!adminToken) {
            return res.status(401).json({
                message: 'Admin token is required.'
            });
        }

        client = await pool.connect();

        await client.query('BEGIN');

        const poll = await client.query(
            `SELECT poll_id
             FROM polls
             WHERE poll_id = $1
               AND admin_token = $2
             FOR UPDATE`,
            [poll_id, adminToken]
        );

        if (poll.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(403).json({
                message: 'Invalid admin link or poll not found.'
            });
        }

        await client.query(
            'DELETE FROM votes WHERE poll_id = $1',
            [poll_id]
        );

        await client.query(
            'DELETE FROM poll_options WHERE poll_id = $1',
            [poll_id]
        );

        await client.query(
            'DELETE FROM polls WHERE poll_id = $1',
            [poll_id]
        );

        await client.query('COMMIT');

        res.json({
            message: 'Poll deleted successfully!'
        });

    } catch (error) {
        if (client) {
            await client.query('ROLLBACK').catch(() => {});
        }

        console.error('Delete poll error:', error);
        res.status(500).json({
            message: 'Could not delete poll.'
        });

    } finally {
        if (client) {
            client.release();
        }
    }
});

module.exports = router;

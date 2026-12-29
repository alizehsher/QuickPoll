
const express = require('express');
const crypto = require('crypto');
const router = express.Router();

const pool = require('../db');
const { sendUpdate } = require('../utils/sse');

function getCookie(req, name) {
    const cookies = req.headers.cookie || '';

    const item = cookies
        .split(';')
        .map(cookie => cookie.trim())
        .find(cookie => cookie.startsWith(`${name}=`));

    return item
        ? decodeURIComponent(item.substring(name.length + 1))
        : null;
}

router.post('/:poll_id', async (req, res) => {
    const poll_id = Number(req.params.poll_id);
    const { option_ids } = req.body;

    if (!Number.isInteger(poll_id) || poll_id <= 0) {
        return res.status(400).json({
            error: 'Invalid poll ID.'
        });
    }

    if (
        !Array.isArray(option_ids) ||
        option_ids.length < 1 ||
        option_ids.length > 10 ||
        option_ids.some(
            id => !Number.isInteger(Number(id)) || Number(id) <= 0
        )
    ) {
        return res.status(400).json({
            error: 'Please select valid poll options.'
        });
    }

    const selectedOptions = [...new Set(option_ids.map(Number))];

    if (selectedOptions.length !== option_ids.length) {
        return res.status(400).json({
            error: 'Duplicate options are not allowed.'
        });
    }

    let voterToken = getCookie(req, 'quickpoll_voter');

    if (!voterToken) {
        voterToken = crypto.randomBytes(32).toString('hex');

        res.cookie('quickpoll_voter', voterToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production'
                ? 'none'
                : 'lax',
            maxAge: 365 * 24 * 60 * 60 * 1000,
            path: '/'
        });
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const pollResult = await client.query(
            `SELECT
                poll_id,
                is_closed,
                allow_multiple_votes,
                ends_at
             FROM polls
             WHERE poll_id = $1
             FOR UPDATE`,
            [poll_id]
        );

        if (pollResult.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                error: 'Poll not found.'
            });
        }

        const poll = pollResult.rows[0];

        if (poll.is_closed) {
            await client.query('ROLLBACK');

            return res.status(403).json({
                error: 'This poll is closed.'
            });
        }

        // Automatically close expired polls.
        const expiryResult = await client.query(
            `UPDATE polls
             SET is_closed = TRUE
             WHERE poll_id = $1
               AND ends_at IS NOT NULL
               AND ends_at <= NOW()
             RETURNING poll_id`,
            [poll_id]
        );

        if (expiryResult.rows.length > 0) {
            await client.query('COMMIT');

            return res.status(403).json({
                error: 'This poll has expired. Voting is no longer allowed.'
            });
        }

        // Single-choice polls accept exactly one option.
        if (
            !poll.allow_multiple_votes &&
            selectedOptions.length !== 1
        ) {
            await client.query('ROLLBACK');

            return res.status(400).json({
                error: 'Select exactly one option for this poll.'
            });
        }

        // Validate all selected options.
        const validOptions = await client.query(
            `SELECT option_id
             FROM poll_options
             WHERE poll_id = $1
               AND option_id = ANY($2::int[])`,
            [poll_id, selectedOptions]
        );

        if (validOptions.rows.length !== selectedOptions.length) {
            await client.query('ROLLBACK');

            return res.status(400).json({
                error: 'One or more selected options are invalid.'
            });
        }

        // Prevent a voter from submitting another vote.
        const existingVote = await client.query(
            `SELECT vote_id
             FROM votes
             WHERE poll_id = $1
               AND voter_token = $2
             LIMIT 1`,
            [poll_id, voterToken]
        );

        if (existingVote.rows.length > 0) {
            await client.query('ROLLBACK');

            return res.status(409).json({
                error: 'You have already voted in this poll.'
            });
        }

        // Save selected options.
        for (const option_id of selectedOptions) {
            await client.query(
                `INSERT INTO votes
                    (poll_id, option_id, user_id, voter_token, is_multiple_choice)
                 VALUES ($1, $2, NULL, $3, $4)`,
                [
                    poll_id,
                    option_id,
                    voterToken,
                    poll.allow_multiple_votes
                ]
            );
        }

        await client.query('COMMIT');

        // Fetch updated results.
        const results = await pool.query(
            `SELECT
                po.option_id,
                po.option_text,
                COUNT(v.vote_id)::int AS total_votes
             FROM poll_options po
             LEFT JOIN votes v
                ON v.option_id = po.option_id
                AND v.poll_id = po.poll_id
             WHERE po.poll_id = $1
             GROUP BY po.option_id, po.option_text
             ORDER BY po.option_id`,
            [poll_id]
        );

        sendUpdate(poll_id, results.rows);

        return res.status(201).json({
            message: 'Vote submitted successfully.',
            results: results.rows
        });

    } catch (error) {
        await client.query('ROLLBACK');

        if (error.code === '23505') {
            return res.status(409).json({
                error: 'You have already voted in this poll.'
            });
        }

        console.error('Vote error:', error);

        return res.status(500).json({
            error: 'Unable to submit vote.'
        });

    } finally {
        client.release();
    }
});

module.exports = router;

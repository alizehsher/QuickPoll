import { useEffect, useState } from 'react';

function Voting({ poll, onBack }) {
    const [results, setResults] = useState([]);
    const [selectedOption, setSelectedOption] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    const allowMultipleVotes = poll.allow_multiple_votes === true;
    const [hasVoted, setHasVoted] = useState(Boolean(poll.user_has_voted));
    const isClosed = poll.is_closed === true;

    const fetchResults = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(
                `https://quick-poll-sigma.vercel.app/api/results/${poll.poll_id}`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            const data = await response.json();
            if (response.ok) {
                setResults(Array.isArray(data) ? data : data.results || []);
            }
        } catch (error) {
            console.error('Error fetching results:', error);
        }
    };

    useEffect(() => {
        fetchResults();
        const eventSource = new EventSource(
            `https://quick-poll-sigma.vercel.app/api/live-results/${poll.poll_id}`
        );

        eventSource.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                setResults(Array.isArray(data) ? data : data.results || []);
            } catch (error) {
                console.error('Live results error:', error);
            }
        };

        return () => eventSource.close();
    }, [poll.poll_id]);

    const handleVote = async () => {
        if (!selectedOption || loading || isClosed) return;
        if (!allowMultipleVotes && hasVoted) return;

        setLoading(true);
        setMessage('');

        try {
            const token = localStorage.getItem('token');
            const response = await fetch(
                `https://quick-poll-sigma.vercel.app/api/votes/${poll.poll_id}`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({ option_id: selectedOption })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                if (response.status === 409 && !allowMultipleVotes) {
                    setHasVoted(true);
                }
                setMessage(data.message || 'Unable to submit vote.');
                return;
            }

            if (!allowMultipleVotes) setHasVoted(true);
            setSelectedOption('');
            setMessage('Your vote has been submitted successfully!');
            await fetchResults();
        } catch (error) {
            console.error('Voting error:', error);
            setMessage('Something went wrong. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const totalVotes = results.reduce(
        (sum, item) => sum + Number(item.total_votes || 0),
        0
    );

    const votingDisabled = isClosed || (!allowMultipleVotes && hasVoted);

    return (
        <div className="min-h-screen bg-[#f8f7fc] px-4 py-6 sm:px-6 sm:py-9">
            <div className="mx-auto max-w-4xl">
                <button
                    onClick={onBack}
                    className="mb-6 inline-flex items-center gap-2 rounded-xl border border-violet-100 bg-white px-4 py-2.5 text-sm font-semibold text-violet-700 shadow-sm transition hover:bg-violet-50"
                >
                    <span>←</span> Back to dashboard
                </button>

                <section className="relative mb-6 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#30204c] via-[#52377f] to-[#8062bd] p-7 text-white shadow-[0_18px_50px_rgba(78,53,125,0.16)] sm:p-9">
                    <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full border-[30px] border-white/[0.07]" />
                    <div className="relative">
                        <div className="mb-4 flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-violet-100">
                                Poll #{poll.poll_id}
                            </span>
                            <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${isClosed ? 'bg-rose-300/20 text-rose-100' : 'bg-emerald-300/20 text-emerald-100'}`}>
                                {isClosed ? 'CLOSED' : 'OPEN FOR VOTING'}
                            </span>
                        </div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-violet-200">THE COMMUNITY WANTS TO KNOW</p>
                        <h1 className="mt-3 max-w-3xl text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl md:text-4xl">
                            {poll.question}
                        </h1>
                        <p className="mt-4 text-sm text-violet-100/80">
                            {allowMultipleVotes ? 'Multiple voting is enabled for this poll.' : 'Each participant can vote once in this poll.'}
                        </p>
                    </div>
                    <div className="pointer-events-none absolute bottom-4 right-8 hidden text-6xl text-white/15 sm:block">✳</div>
                </section>

                <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
                    <section className="rounded-3xl border border-violet-100 bg-white p-5 shadow-[0_8px_30px_rgba(76,29,149,0.05)] sm:p-7">
                        <div className="mb-6 flex items-center gap-3">
                            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-xl">🗳️</span>
                            <div>
                                <h2 className="font-extrabold text-slate-800">Cast your vote</h2>
                                <p className="mt-0.5 text-xs text-slate-500">Choose the option that best represents your opinion.</p>
                            </div>
                        </div>

                        <div className="mb-5 space-y-3">
                            {(poll.options || []).map((option, index) => {
                                const selected = String(selectedOption) === String(option.option_id);
                                return (
                                    <label
                                        key={option.option_id}
                                        className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition ${
                                            votingDisabled || loading ? 'cursor-not-allowed opacity-60' : 'hover:border-violet-300 hover:bg-violet-50/50'
                                        } ${
                                            selected ? 'border-violet-400 bg-violet-50 ring-4 ring-violet-100' : 'border-slate-200 bg-white'
                                        }`}
                                    >
                                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${selected ? 'bg-violet-700 text-white' : 'bg-slate-100 text-slate-500'}`}>
                                            {String.fromCharCode(65 + index)}
                                        </span>
                                        <span className="min-w-0 flex-1 text-sm font-semibold text-slate-800">{option.option_text}</span>
                                        <input
                                            type="radio"
                                            name="poll-option"
                                            value={option.option_id}
                                            checked={selected}
                                            onChange={(e) => setSelectedOption(e.target.value)}
                                            disabled={votingDisabled || loading}
                                            className="h-4 w-4 accent-violet-700"
                                        />
                                    </label>
                                );
                            })}
                        </div>

                        {isClosed ? (
                            <div className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">This poll is closed. Voting is no longer available.</div>
                        ) : hasVoted && !allowMultipleVotes ? (
                            <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">You have already voted in this poll. Thank you for participating!</div>
                        ) : null}

                        <button
                            onClick={handleVote}
                            disabled={!selectedOption || votingDisabled || loading}
                            className="w-full rounded-xl bg-violet-700 py-3.5 text-sm font-bold text-white shadow-md shadow-violet-200 transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {loading ? 'Submitting vote...' : 'Submit my vote →'}
                        </button>

                        {message && (
                            <p className={`mt-4 rounded-xl px-4 py-3 text-center text-sm font-semibold ${message.includes('successfully') ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                                {message}
                            </p>
                        )}
                    </section>

                    <section className="rounded-3xl border border-violet-100 bg-white p-5 shadow-[0_8px_30px_rgba(76,29,149,0.05)] sm:p-7">
                        <div className="mb-5 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-fuchsia-50 text-xl">📊</span>
                                <div>
                                    <h2 className="font-extrabold text-slate-800">Live results</h2>
                                    <p className="mt-0.5 text-xs text-slate-500">Updates as people vote.</p>
                                </div>
                            </div>
                            <button onClick={fetchResults} className="rounded-lg px-3 py-2 text-xs font-bold text-violet-700 hover:bg-violet-50">↻ Refresh</button>
                        </div>

                        <div className="mb-5 rounded-2xl bg-violet-50/80 p-4">
                            <p className="text-xs font-semibold text-violet-600">TOTAL PARTICIPATION</p>
                            <p className="mt-1 text-3xl font-extrabold text-violet-900">{totalVotes}</p>
                            <p className="text-xs text-violet-600/70">votes submitted</p>
                        </div>

                        {results.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-violet-200 p-6 text-center">
                                <span className="text-2xl">📈</span>
                                <p className="mt-2 text-sm font-semibold text-slate-700">No votes yet</p>
                                <p className="mt-1 text-xs text-slate-500">Results will appear here after the first vote.</p>
                            </div>
                        ) : (
                            <div className="space-y-5">
                                {results.map((item, index) => {
                                    const votes = Number(item.total_votes || 0);
                                    const percentage = totalVotes > 0 ? (votes / totalVotes) * 100 : 0;
                                    return (
                                        <div key={item.option_id || index}>
                                            <div className="mb-2 flex items-start justify-between gap-3">
                                                <span className="text-sm font-semibold text-slate-700">{item.option_text}</span>
                                                <span className="shrink-0 text-xs font-bold tabular-nums text-violet-700">{percentage.toFixed(1)}%</span>
                                            </div>
                                            <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                                                <div
                                                    className="h-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-400 transition-all duration-500"
                                                    style={{ width: `${percentage}%` }}
                                                />
                                            </div>
                                            <p className="mt-1.5 text-right text-[11px] text-slate-400">{votes} {votes === 1 ? 'vote' : 'votes'}</p>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                        <div className="mt-6 flex items-center gap-2 border-t border-slate-100 pt-4 text-[11px] text-slate-400">
                            <span className="h-2 w-2 rounded-full bg-emerald-400" /> Live connection enabled
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
}

export default Voting;

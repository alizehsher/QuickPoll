
import { useEffect, useState } from 'react';

function Voting({ poll, onBack }) {
    const [results, setResults] = useState([]);
    const [selectedOption, setSelectedOption] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    const allowMultipleVotes = poll.allow_multiple_votes === true;
    const [hasVoted, setHasVoted] = useState(
        Boolean(poll.user_has_voted)
    );

    const isClosed = poll.is_closed === true;

    const fetchResults = async () => {
        try {
            const token = localStorage.getItem('token');

            const response = await fetch(
                `http://localhost:5000/api/results/${poll.poll_id}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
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
            `http://localhost:5000/api/live-results/${poll.poll_id}`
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
                `http://localhost:5000/api/votes/${poll.poll_id}`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        option_id: selectedOption
                    })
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

            if (!allowMultipleVotes) {
                setHasVoted(true);
            }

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
        <div className="min-h-screen bg-[#F5F0EA] p-6">
            <div className="max-w-3xl mx-auto">

                <button
                    onClick={onBack}
                    className="mb-6 text-[#641F36] font-semibold hover:underline"
                >
                    ← Back to Dashboard
                </button>

                <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8">

                    <h1 className="text-2xl md:text-3xl font-bold text-[#32131F] mb-3">
                        {poll.question}
                    </h1>

                    <div className="flex flex-wrap gap-2 mb-6">
                        <span className="bg-[#F5F0EA] text-[#641F36] px-3 py-1 rounded-full text-sm">
                            {allowMultipleVotes
                                ? 'Multiple voting allowed'
                                : 'One vote per user'}
                        </span>

                        {isClosed && (
                            <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-sm">
                                Closed
                            </span>
                        )}
                    </div>

                    <h2 className="font-semibold text-[#32131F] mb-4">
                        {allowMultipleVotes
                            ? 'Select an option to vote.'
                            : 'Select one option below.'}
                    </h2>

                    <div className="space-y-3 mb-6">
                        {(poll.options || []).map((option) => (
                            <label
                                key={option.option_id}
                                className={`flex items-center gap-3 p-4 border rounded-xl transition
                                    ${votingDisabled
                                        ? 'opacity-60 cursor-not-allowed'
                                        : 'cursor-pointer hover:border-[#84334D]'
                                    }
                                    ${String(selectedOption) === String(option.option_id)
                                        ? 'border-[#84334D] bg-[#F5F0EA]'
                                        : 'border-gray-200'
                                    }`}
                            >
                                <input
                                    type="radio"
                                    name="poll-option"
                                    value={option.option_id}
                                    checked={String(selectedOption) === String(option.option_id)}
                                    onChange={(e) => setSelectedOption(e.target.value)}
                                    disabled={votingDisabled || loading}
                                    className="accent-[#641F36]"
                                />

                                <span className="text-[#32131F]">
                                    {option.option_text}
                                </span>
                            </label>
                        ))}
                    </div>

                    {isClosed ? (
                        <p className="text-red-600 font-medium mb-4">
                            This poll is closed. Voting is no longer available.
                        </p>
                    ) : hasVoted && !allowMultipleVotes ? (
                        <p className="text-green-700 font-medium mb-4">
                            You have already voted in this poll.
                        </p>
                    ) : null}

                    <button
                        onClick={handleVote}
                        disabled={!selectedOption || votingDisabled || loading}
                        className="w-full bg-[#641F36] text-white py-3 rounded-xl font-semibold hover:bg-[#84334D] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? 'Submitting...' : 'Submit Vote'}
                    </button>

                    {message && (
                        <p className="mt-4 text-center text-sm font-medium text-[#641F36]">
                            {message}
                        </p>
                    )}

                    <div className="border-t border-gray-200 my-8"></div>

                    <div className="flex justify-between items-center mb-5">
                        <h2 className="text-xl font-bold text-[#32131F]">
                            Live Results
                        </h2>

                        <button
                            onClick={fetchResults}
                            className="text-[#641F36] font-semibold hover:underline"
                        >
                            Refresh
                        </button>
                    </div>

                    <p className="text-sm text-gray-500 mb-4">
                        Total votes: {totalVotes}
                    </p>

                    <div className="space-y-5">
                        {results.map((item, index) => {
                            const votes = Number(item.total_votes || 0);
                            const percentage = totalVotes > 0
                                ? (votes / totalVotes) * 100
                                : 0;

                            return (
                                <div key={item.option_id || index}>
                                    <div className="flex justify-between mb-2">
                                        <span className="font-medium text-[#32131F]">
                                            {item.option_text}
                                        </span>

                                        <span className="text-sm text-gray-600">
                                            {votes} votes ({percentage.toFixed(1)}%)
                                        </span>
                                    </div>

                                    <div className="w-full bg-gray-200 rounded-full h-3">
                                        <div
                                            className="bg-[#84334D] h-3 rounded-full transition-all duration-500"
                                            style={{ width: `${percentage}%` }}
                                        ></div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                </div>
            </div>
        </div>
    );
}

export default Voting;

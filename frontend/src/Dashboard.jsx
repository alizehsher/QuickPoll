
import { useState, useEffect, useCallback } from 'react';
import Voting from './Voting';
import { QRCodeSVG } from 'qrcode.react';

function Dashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [polls, setPolls] = useState([]);
  const [trendingPolls, setTrendingPolls] = useState([]);
  const [publicPolls, setPublicPolls] = useState([]);
  const [selectedPoll, setSelectedPoll] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [creating, setCreating] = useState(false);

  const [sharePoll, setSharePoll] = useState(null);

  // NEW: Enter Poll ID
  const [pollIdInput, setPollIdInput] = useState('');
  const [openingById, setOpeningById] = useState(false);

  const token = localStorage.getItem('token');
  const API = 'http://localhost:5000/api';

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [mine, trending, publicData] = await Promise.all([
        fetch(`${API}/polls/my-polls`, { headers }),
        fetch(`${API}/polls/trending`, { headers }),
        fetch(`${API}/polls/public`, { headers })
      ]);

      const mineData = await mine.json();
      const trendingData = await trending.json();
      const publicDataResult = await publicData.json();

      if (!mine.ok || !trending.ok || !publicData.ok) {
        throw new Error('Unable to load polls.');
      }

      setPolls(Array.isArray(mineData) ? mineData : mineData.polls || []);
      setTrendingPolls(Array.isArray(trendingData) ? trendingData : trendingData.polls || []);
      setPublicPolls(Array.isArray(publicDataResult) ? publicDataResult : publicDataResult.polls || []);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const createPoll = async (e) => {
    e.preventDefault();

    const cleanOptions = options.map(o => o.trim()).filter(Boolean);

    if (!question.trim() || cleanOptions.length < 2) {
      alert('Enter a question and at least two options.');
      return;
    }

    setCreating(true);

    try {
      const response = await fetch(`${API}/polls/create`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          question: question.trim(),
          options: cleanOptions
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not create poll.');
      }

      setQuestion('');
      setOptions(['', '']);

      await loadData();
      setActiveTab('mypolls');

      alert('Poll created successfully!');

    } catch (err) {
      alert(err.message);
    } finally {
      setCreating(false);
    }
  };

  const openPoll = async (poll) => {
    try {
      const response = await fetch(`${API}/polls/${poll.poll_id}`, {
        headers
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not open poll.');
      }

      setSelectedPoll(data.poll || data);

    } catch (err) {
      alert(err.message);
    }
  };

  // NEW: Open poll using entered ID
  const openPollById = async (e) => {
    e.preventDefault();

    const id = pollIdInput.trim();

    if (!id || !/^\d+$/.test(id) || Number(id) < 1) {
      alert('Please enter a valid Poll ID.');
      return;
    }

    setOpeningById(true);

    try {
      const response = await fetch(`${API}/polls/${id}`, {
        headers
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Poll not found.');
      }

      const poll = data.poll || data;

      if (!poll || !poll.poll_id) {
        throw new Error('Poll not found. Please check the Poll ID.');
      }

      setSelectedPoll(poll);
      setPollIdInput('');

    } catch (err) {
      alert(err.message);
    } finally {
      setOpeningById(false);
    }
  };

  const closePoll = async (id) => {
    if (!window.confirm('Are you sure you want to close this poll?')) return;

    try {
      const response = await fetch(`${API}/polls/${id}/close`, {
        method: 'PATCH',
        headers
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not close poll.');
      }

      await loadData();

    } catch (err) {
      alert(err.message);
    }
  };

  const deletePoll = async (id) => {
    if (!window.confirm('Are you sure you want to delete this poll?')) return;

    try {
      const response = await fetch(`${API}/polls/${id}`, {
        method: 'DELETE',
        headers
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not delete poll.');
      }

      await loadData();

    } catch (err) {
      alert(err.message);
    }
  };

  const addOption = () => {
    if (options.length < 10) {
      setOptions([...options, '']);
    }
  };

  const updateOption = (index, value) => {
    setOptions(options.map((o, i) => i === index ? value : o));
  };

  const removeOption = (index) => {
    if (options.length <= 2) return;
    setOptions(options.filter((_, i) => i !== index));
  };

  const getPollName = (poll) =>
    poll.question || poll.title || 'Untitled Poll';

  const renderPollCards = (items, owned = false) => {
    if (loading) return <p className="text-gray-500">Loading polls...</p>;

    if (!items.length) return <p className="text-gray-500">No polls available yet.</p>;

    return (
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
        {items.map(poll => (
          <div key={poll.poll_id} className="bg-white border border-[#E8DFDC] rounded-2xl p-6 shadow-sm hover:shadow-lg transition">

            <div className="flex justify-between items-start gap-3">
              <div>
                <p className="text-xs font-semibold text-[#9A5266] mb-2">
                  Poll ID: #{poll.poll_id}
                </p>

                <h3 className="font-bold text-lg text-[#32131F]">
                  {getPollName(poll)}
                </h3>
              </div>

              <span className={`text-xs px-3 py-1 rounded-full ${
                poll.is_closed ? 'bg-gray-100 text-gray-500' : 'bg-green-50 text-green-700'
              }`}>
                {poll.is_closed ? 'Closed' : 'Active'}
              </span>
            </div>

            <p className="text-sm text-gray-500 mt-3">
              {poll.total_votes || poll.vote_count || 0} votes
            </p>

            <div className="flex flex-wrap gap-2 mt-5">
              <button onClick={() => openPoll(poll)} className="bg-[#641F36] text-white px-4 py-2 rounded-lg text-sm">
                View Poll
              </button>

              <button onClick={() => setSharePoll(poll)} className="border border-[#D9B98B] text-[#641F36] px-4 py-2 rounded-lg text-sm">
                Share
              </button>

              {owned && !poll.is_closed && (
                <button onClick={() => closePoll(poll.poll_id)} className="border border-gray-300 px-4 py-2 rounded-lg text-sm">
                  Close
                </button>
              )}

              {owned && (
                <button onClick={() => deletePoll(poll.poll_id)} className="text-red-600 border border-red-200 px-4 py-2 rounded-lg text-sm">
                  Delete
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const navItems = [
    ['overview', 'Overview'],
    ['create', 'Create Poll'],
    ['mypolls', 'My Polls'],
    ['trending', 'Trending Polls'],
    ['public', 'Public Polls']
  ];

  return (
    <div className="min-h-screen bg-[#F5F0EA] flex">

      <aside className="w-64 bg-[#260B15] text-white min-h-screen p-6 hidden md:flex flex-col">
        <h1 className="text-2xl font-bold mb-2">
          Quick<span className="text-[#D9B98B]">Poll.</span>
        </h1>

        <p className="text-white/50 text-xs mb-10">YOUR VOICE. YOUR CHOICE.</p>

        <nav className="space-y-2 flex-1">
          {navItems.map(([key, label]) => (
            <button
              key={key}
              onClick={() => {
                setSelectedPoll(null);
                setActiveTab(key);
              }}
              className={`w-full text-left px-4 py-3 rounded-xl transition ${
                activeTab === key ? 'bg-[#641F36] text-white' : 'text-white/70 hover:bg-white/10'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="border-t border-white/10 pt-5">
          <p className="text-sm text-white/70 mb-3">{user?.name || user?.email}</p>
          <button onClick={onLogout} className="w-full text-left text-red-300 hover:text-red-200">
            Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-5 md:p-10">

        <div className="flex justify-between items-center mb-8">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#9A5266]">QuickPoll Workspace</p>
            <h2 className="text-3xl font-bold text-[#32131F] mt-2">
              {selectedPoll ? 'Poll Details' : navItems.find(item => item[0] === activeTab)?.[1]}
            </h2>
          </div>

          <button onClick={loadData} className="bg-white border px-4 py-2 rounded-lg text-sm">
            Refresh
          </button>
        </div>

        <div className="flex md:hidden gap-2 overflow-x-auto pb-4 mb-5">
          {navItems.map(([key, label]) => (
            <button
              key={key}
              onClick={() => {
                setSelectedPoll(null);
                setActiveTab(key);
              }}
              className={`whitespace-nowrap px-4 py-2 rounded-lg text-sm ${
                activeTab === key ? 'bg-[#641F36] text-white' : 'bg-white text-[#641F36]'
              }`}
            >
              {label}
            </button>
          ))}

          <button onClick={onLogout} className="whitespace-nowrap bg-white text-red-600 px-4 py-2 rounded-lg text-sm">
            Logout
          </button>
        </div>

        {error && (
          <p className="bg-red-50 text-red-700 p-4 rounded-xl mb-5">{error}</p>
        )}

        {selectedPoll ? (
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <button onClick={() => setSelectedPoll(null)} className="text-[#8B354E] mb-5">
              ← Back
            </button>
            <Voting poll={selectedPoll} />
          </div>

        ) : activeTab === 'overview' ? (
          <>
            {/* NEW: Enter Poll ID section */}
            <div className="bg-white rounded-2xl p-6 shadow-sm mb-8">
              <h3 className="text-xl font-bold text-[#32131F] mb-2">
                Join a Poll
              </h3>

              <p className="text-sm text-gray-500 mb-4">
                Have a Poll ID? Enter it below to participate.
              </p>

              <form onSubmit={openPollById} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="number"
                  min="1"
                  value={pollIdInput}
                  onChange={e => setPollIdInput(e.target.value)}
                  placeholder="Enter Poll ID (e.g. 10)"
                  className="flex-1 border rounded-xl p-3 outline-none focus:border-[#8B354E]"
                  required
                />

                <button
                  type="submit"
                  disabled={openingById}
                  className="bg-[#641F36] text-white px-6 py-3 rounded-xl font-semibold disabled:opacity-60"
                >
                  {openingById ? 'Opening...' : 'Open Poll'}
                </button>
              </form>
            </div>

            <div className="bg-gradient-to-r from-[#35111F] to-[#84334D] text-white p-8 md:p-12 rounded-3xl mb-8">
              <p className="text-[#D9B98B] uppercase tracking-widest text-xs">Welcome back</p>
              <h3 className="text-3xl md:text-4xl font-bold mt-3">{user?.name || 'Poll Creator'}</h3>
              <p className="text-white/70 mt-3">
                Create polls, share opinions and discover what people think.
              </p>
              <button onClick={() => setActiveTab('create')} className="bg-[#D9B98B] text-[#260B15] font-semibold px-6 py-3 rounded-xl mt-6">
                + Create New Poll
              </button>
            </div>

            <div className="grid sm:grid-cols-3 gap-5 mb-8">
              {[
                ['My Polls', polls.length],
                ['Trending Polls', trendingPolls.length],
                ['Public Polls', publicPolls.length]
              ].map(([label, value]) => (
                <div key={label} className="bg-white rounded-2xl p-6 shadow-sm">
                  <p className="text-gray-500 text-sm">{label}</p>
                  <p className="text-3xl font-bold text-[#641F36] mt-2">{value}</p>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-2xl p-6">
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-xl font-bold">Your Recent Polls</h3>
                <button onClick={() => setActiveTab('mypolls')} className="text-[#8B354E] text-sm">
                  View all →
                </button>
              </div>
              {renderPollCards(polls.slice(0, 3), true)}
            </div>
          </>

        ) : activeTab === 'create' ? (
          <div className="max-w-2xl bg-white rounded-2xl p-7 shadow-sm">
            <h3 className="text-2xl font-bold text-[#32131F] mb-2">Create a New Poll</h3>
            <p className="text-gray-500 mb-6">Every participant can vote only once.</p>

            <form onSubmit={createPoll}>
              <label className="block font-semibold mb-2">Poll Question</label>
              <input
                value={question}
                onChange={e => setQuestion(e.target.value)}
                required
                maxLength={250}
                placeholder="What would you like to ask?"
                className="w-full border rounded-xl p-4 mb-6 outline-none focus:border-[#8B354E]"
              />

              <label className="block font-semibold mb-3">Poll Options</label>

              {options.map((option, index) => (
                <div key={index} className="flex gap-2 mb-3">
                  <input
                    value={option}
                    onChange={e => updateOption(index, e.target.value)}
                    required
                    className="flex-1 border rounded-xl p-3 outline-none focus:border-[#8B354E]"
                    placeholder={`Option ${index + 1}`}
                  />

                  {options.length > 2 && (
                    <button type="button" onClick={() => removeOption(index)} className="text-red-600 px-3">
                      ✕
                    </button>
                  )}
                </div>
              ))}

              {options.length < 10 && (
                <button type="button" onClick={addOption} className="text-[#8B354E] font-semibold text-sm mb-6">
                  + Add Option
                </button>
              )}

              <button disabled={creating} className="block w-full bg-[#641F36] text-white rounded-xl py-4 font-semibold disabled:opacity-60">
                {creating ? 'Creating...' : 'Create Poll'}
              </button>
            </form>
          </div>

        ) : activeTab === 'mypolls' ? (
          renderPollCards(polls, true)

        ) : activeTab === 'trending' ? (
          renderPollCards(trendingPolls)

        ) : activeTab === 'public' ? (
          renderPollCards(publicPolls)

        ) : null}
      </main>

      {sharePoll && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-7 max-w-md w-full text-center">
            <h3 className="text-xl font-bold text-[#32131F] mb-3">Share Your Poll</h3>
            <p className="text-sm text-gray-500 mb-5">{getPollName(sharePoll)}</p>
            <p className="text-sm font-semibold text-[#641F36] mb-3">
              Poll ID: #{sharePoll.poll_id}
            </p>

            <div className="flex justify-center mb-5">
              <QRCodeSVG
                value={`${window.location.origin}/?poll=${sharePoll.poll_id}`}
                size={180}
              />
            </div>

            <p className="text-xs text-gray-500 break-all mb-5">
              {`${window.location.origin}/?poll=${sharePoll.poll_id}`}
            </p>

            <button
              onClick={() => {
                navigator.clipboard.writeText(`${window.location.origin}/?poll=${sharePoll.poll_id}`);
                alert('Poll link copied!');
              }}
              className="w-full bg-[#641F36] text-white py-3 rounded-xl mb-3"
            >
              Copy Link
            </button>

            <button onClick={() => setSharePoll(null)} className="w-full border py-3 rounded-xl">
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
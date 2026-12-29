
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

  const [allowMultipleVotes, setAllowMultipleVotes] = useState(false);
  const [endsAt, setEndsAt] = useState('');

  const [sharePoll, setSharePoll] = useState(null);

  const [pollIdInput, setPollIdInput] = useState('');
  const [openingById, setOpeningById] = useState(false);

  const token = localStorage.getItem('token');

  const API = import.meta.env.DEV
    ? 'http://localhost:5000/api'
    : 'https://quick-poll-sigma.vercel.app/api';

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`
  };

  // Format current time in the browser's LOCAL timezone
  const getLocalDateTime = (date) => {
    const offset = date.getTimezoneOffset() * 60000;

    return new Date(date.getTime() - offset)
      .toISOString()
      .slice(0, 16);
  };

  const handleResponse = async (response) => {
    if (response.status === 401) {
      alert('Your session has expired. Please login again.');
      onLogout();
      return false;
    }

    return true;
  };

  // LOAD DATA
  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [mine, trending, publicData] = await Promise.all([
        fetch(`${API}/polls/my-polls`, { headers }),
        fetch(`${API}/polls/trending`, { headers }),
        fetch(`${API}/polls/public`, { headers })
      ]);

      for (const response of [mine, trending, publicData]) {
        if (!(await handleResponse(response))) return;
      }

      const mineData = await mine.json();
      const trendingData = await trending.json();
      const publicDataResult = await publicData.json();

      if (!mine.ok || !trending.ok || !publicData.ok) {
        throw new Error(
          mineData.message ||
          trendingData.message ||
          publicDataResult.message ||
          'Unable to load polls.'
        );
      }

      // Restore the SAME secret admin link from the saved admin_token.
      // Only polls returned by /my-polls receive this link.
      const myPolls = Array.isArray(mineData)
        ? mineData
        : mineData.polls || [];

      const pollsWithAdminLinks = myPolls.map((poll) => ({
        ...poll,
        admin_link: poll.admin_token
          ? `${window.location.origin}/poll/${poll.poll_id}?admin_token=${poll.admin_token}`
          : null
      }));

      setPolls(pollsWithAdminLinks);

      setTrendingPolls(
        Array.isArray(trendingData)
          ? trendingData
          : trendingData.polls || []
      );

      setPublicPolls(
        Array.isArray(publicDataResult)
          ? publicDataResult
          : publicDataResult.polls || []
      );

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [API, token, onLogout]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // CREATE POLL
  const createPoll = async (e) => {
    e.preventDefault();

    const cleanOptions = options.map(o => o.trim()).filter(Boolean);

    if (!question.trim() || cleanOptions.length < 2) {
      alert('Enter a question and at least two options.');
      return;
    }

    // Convert browser-local datetime into an absolute UTC timestamp.
    let expiryUTC = null;

    if (endsAt) {
      const selectedLocalDate = new Date(endsAt);

      if (
        Number.isNaN(selectedLocalDate.getTime()) ||
        selectedLocalDate.getTime() <= Date.now()
      ) {
        alert('Please select a future end date and time.');
        return;
      }

      expiryUTC = selectedLocalDate.toISOString();
    }

    setCreating(true);

    try {
      const response = await fetch(`${API}/polls/create`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          question: question.trim(),
          options: cleanOptions,
          allow_multiple_votes: allowMultipleVotes,
          ends_at: expiryUTC
        })
      });

      const data = await response.json();

      if (!(await handleResponse(response))) return;

      if (!response.ok) {
        throw new Error(data.message || 'Could not create poll.');
      }

      setSharePoll({
        ...data.poll,
        admin_link: data.admin_link,
        public_link: `${window.location.origin}/?poll=${data.poll.poll_id}`
      });

      setQuestion('');
      setOptions(['', '']);
      setAllowMultipleVotes(false);
      setEndsAt('');

      await loadData();
      setActiveTab('mypolls');

      alert('Poll created successfully!');

    } catch (err) {
      alert(err.message);
    } finally {
      setCreating(false);
    }
  };

  // OPEN POLL
  const openPoll = async (poll) => {
    try {
      const response = await fetch(`${API}/polls/${poll.poll_id}`, {
        headers
      });

      if (!(await handleResponse(response))) return;

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not open poll.');
      }

      setSelectedPoll(data.poll || data);

    } catch (err) {
      alert(err.message);
    }
  };

  // OPEN POLL BY ID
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

      if (!(await handleResponse(response))) return;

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

  // CLOSE POLL
  const closePoll = async (poll) => {
    if (!window.confirm('Are you sure you want to close this poll?')) {
      return;
    }

    if (!poll.admin_token) {
      alert('Admin token is missing. Please refresh your dashboard.');
      return;
    }

    try {
      const response = await fetch(
        `${API}/polls/${poll.poll_id}/close`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-token': poll.admin_token
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not close poll.');
      }

      alert('Poll closed successfully!');
      await loadData();

    } catch (err) {
      alert(err.message);
    }
  };

  // DELETE POLL
  const deletePoll = async (poll) => {
    if (!window.confirm('Are you sure you want to delete this poll?')) {
      return;
    }

    if (!poll.admin_token) {
      alert('Admin token is missing. Please refresh your dashboard.');
      return;
    }

    try {
      const response = await fetch(
        `${API}/polls/${poll.poll_id}`,
        {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-token': poll.admin_token
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not delete poll.');
      }

      alert('Poll deleted successfully!');
      await loadData();

    } catch (err) {
      alert(err.message);
    }
  };

  // OPTIONS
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

  // POLL CARDS
  const renderPollCards = (items, owned = false) => {
    if (loading) {
      return (
        <div className="rounded-3xl border border-violet-100 bg-white p-8 text-center text-slate-500">
          Loading polls...
        </div>
      );
    }

    if (!items.length) {
      return (
        <div className="rounded-3xl border border-dashed border-violet-200 bg-white/80 p-10 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-2xl">
            📊
          </div>

          <h3 className="font-bold text-slate-800">
            Nothing here yet
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Polls will appear here when they are available.
          </p>
        </div>
      );
    }

    return (
      <div className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
        {items.map((poll, index) => (
          <article
            key={poll.poll_id}
            className="group rounded-3xl border border-violet-100/90 bg-white p-5 shadow-[0_8px_30px_rgba(76,29,149,0.05)] transition duration-200 hover:-translate-y-1 hover:border-violet-200 hover:shadow-[0_16px_38px_rgba(76,29,149,0.11)]"
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-100 to-fuchsia-50 text-xl">
                {['🗳️', '✨', '💬', '📈'][index % 4]}
              </div>

              <span className={`rounded-full px-3 py-1 text-[11px] font-bold tracking-wide ${
                poll.is_closed
                  ? 'bg-slate-100 text-slate-500'
                  : 'bg-emerald-50 text-emerald-700'
              }`}>
                <span className="mr-1">●</span>
                {poll.is_closed ? 'CLOSED' : 'ACTIVE'}
              </span>
            </div>

            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-violet-500">
              Poll #{poll.poll_id}
            </p>

            <h3 className="mt-2 min-h-[3.5rem] text-lg font-bold leading-snug text-slate-800">
              {getPollName(poll)}
            </h3>

            <div className="mt-4 flex items-center gap-2 text-sm text-slate-500">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                ▤
              </span>

              <span>
                <strong className="text-slate-700">
                  {poll.total_votes || poll.vote_count || 0}
                </strong> votes received
              </span>
            </div>

            <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
              <button
                onClick={() => openPoll(poll)}
                className="rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-800"
              >
                View poll
              </button>

              <button
                onClick={() => setSharePoll(poll)}
                className="rounded-xl border border-violet-200 bg-violet-50/70 px-4 py-2.5 text-sm font-semibold text-violet-700 transition hover:bg-violet-100"
              >
                Share
              </button>

              {owned && !poll.is_closed && (
                <button
                  onClick={() => closePoll(poll)}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                >
                  Close
                </button>
              )}

              {owned && (
                <button
                  onClick={() => deletePoll(poll)}
                  className="rounded-xl border border-rose-100 px-3 py-2.5 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                >
                  Delete
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    );
  };

  const navItems = [
    ['overview', 'Overview', '⌂'],
    ['create', 'Create Poll', '＋'],
    ['mypolls', 'My Polls', '▤'],
    ['trending', 'Trending', '↗'],
    ['public', 'Explore Polls', '◎']
  ];

  const pageTitle = selectedPoll
    ? 'Poll details'
    : navItems.find(item => item[0] === activeTab)?.[1] || 'Overview';

  const changeTab = (key) => {
    setSelectedPoll(null);
    setActiveTab(key);
  };

  return (
    <div className="min-h-screen bg-[#f8f7fc] text-slate-800 md:flex">

      {/* SIDEBAR */}
      <aside className="hidden w-[260px] shrink-0 flex-col bg-[#211638] px-5 py-7 text-white md:flex">
        <div className="mb-10 px-3">
          <div className="text-[26px] font-extrabold tracking-tight">
            Quick<span className="text-[#c9b5f5]">Poll.</span>
          </div>

          <p className="mt-1 text-[10px] font-semibold tracking-[0.25em] text-violet-200/60">
            YOUR VOICE. YOUR CHOICE.
          </p>
        </div>

        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-violet-200/45">
          Workspace
        </p>

        <nav className="flex-1 space-y-2">
          {navItems.map(([key, label, icon]) => (
            <button
              key={key}
              onClick={() => changeTab(key)}
              className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-left text-sm font-semibold transition ${
                activeTab === key && !selectedPoll
                  ? 'bg-[#7654b8] text-white shadow-lg shadow-black/10'
                  : 'text-violet-100/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-lg">
                {icon}
              </span>

              {label}

              {activeTab === key && !selectedPoll && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-violet-200" />
              )}
            </button>
          ))}
        </nav>

        <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.06] p-4">
          <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-violet-300/20 text-sm font-bold text-violet-100">
            {(user?.name || user?.email || 'U').charAt(0).toUpperCase()}
          </div>

          <p className="truncate text-sm font-semibold">
            {user?.name || 'QuickPoll user'}
          </p>

          <p className="mt-0.5 truncate text-xs text-violet-100/50">
            {user?.email || 'Your workspace'}
          </p>

          <button
            onClick={onLogout}
            className="mt-4 w-full rounded-xl border border-white/10 px-3 py-2 text-left text-xs font-semibold text-rose-200 transition hover:bg-rose-400/10"
          >
            ↪ Log out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="min-w-0 flex-1 px-4 py-5 sm:px-7 md:px-9 md:py-8 xl:px-12">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-violet-500">
              QUICKPOLL WORKSPACE
            </p>

            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#2c2041] sm:text-3xl">
              {pageTitle}
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              A clearer way to ask, share and discover opinions.
            </p>
          </div>

          <button
            onClick={loadData}
            className="rounded-xl border border-violet-100 bg-white px-4 py-2.5 text-sm font-semibold text-violet-700 shadow-sm transition hover:border-violet-200 hover:bg-violet-50"
          >
            ↻ Refresh
          </button>
        </header>

        {/* MOBILE NAVIGATION */}
        <div className="mb-6 flex gap-2 overflow-x-auto pb-1 md:hidden">
          {navItems.map(([key, label, icon]) => (
            <button
              key={key}
              onClick={() => changeTab(key)}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
                activeTab === key && !selectedPoll
                  ? 'bg-violet-700 text-white'
                  : 'border border-violet-100 bg-white text-violet-700'
              }`}
            >
              <span>{icon}</span>
              {label}
            </button>
          ))}

          <button
            onClick={onLogout}
            className="shrink-0 rounded-xl border border-rose-100 bg-white px-3.5 py-2.5 text-xs font-semibold text-rose-600"
          >
            Log out
          </button>
        </div>

        {error && (
          <div className="mb-5 rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* SELECTED POLL */}
        {selectedPoll ? (
          <section className="rounded-3xl border border-violet-100 bg-white p-5 shadow-sm sm:p-8">
            <button
              onClick={() => setSelectedPoll(null)}
              className="mb-6 rounded-xl bg-violet-50 px-4 py-2 text-sm font-semibold text-violet-700 hover:bg-violet-100"
            >
              ← Back to workspace
            </button>

            <Voting
              poll={selectedPoll}
              onBack={() => setSelectedPoll(null)}
            />
          </section>

        ) : activeTab === 'overview' ? (
          <>
            <section className="relative mb-6 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#30204c] via-[#52377f] to-[#8062bd] p-7 text-white shadow-[0_18px_50px_rgba(78,53,125,0.18)] sm:p-10">
              <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border-[36px] border-white/[0.07]" />
              <div className="pointer-events-none absolute -bottom-24 right-28 h-48 w-48 rounded-full bg-fuchsia-300/10 blur-2xl" />

              <div className="relative max-w-2xl">
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-violet-200">
                  WELCOME BACK
                </p>

                <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
                  {user?.name || 'Poll Creator'}
                  <span className="text-violet-200">.</span>
                </h2>

                <p className="mt-3 max-w-lg text-sm leading-6 text-violet-100/80">
                  Bring people into the conversation. Create a poll, share it, and discover what everyone thinks.
                </p>

                <button
                  onClick={() => changeTab('create')}
                  className="mt-6 rounded-xl bg-white px-5 py-3 text-sm font-bold text-violet-800 shadow-lg transition hover:-translate-y-0.5 hover:bg-violet-50"
                >
                  ＋ Create a poll
                </button>
              </div>

              <div className="pointer-events-none absolute bottom-5 right-8 hidden rotate-[-8deg] text-7xl opacity-20 sm:block">
                ✳
              </div>
            </section>

            {/* STATISTICS */}
            <section className="mb-6 grid gap-4 sm:grid-cols-3">
              {[
                ['Your polls', polls.length, '▤', 'bg-violet-50 text-violet-700'],
                ['Trending polls', trendingPolls.length, '↗', 'bg-fuchsia-50 text-fuchsia-700'],
                ['Public polls', publicPolls.length, '◎', 'bg-indigo-50 text-indigo-700']
              ].map(([label, value, icon, color]) => (
                <div
                  key={label}
                  className="rounded-3xl border border-violet-100/80 bg-white p-5 shadow-[0_8px_26px_rgba(76,29,149,0.04)]"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-500">
                      {label}
                    </p>

                    <span className={`flex h-10 w-10 items-center justify-center rounded-2xl text-xl ${color}`}>
                      {icon}
                    </span>
                  </div>

                  <p className="mt-3 text-3xl font-extrabold tracking-tight text-[#302344]">
                    {value}
                  </p>
                </div>
              ))}
            </section>

            {/* JOIN POLL */}
            <section className="mb-6 rounded-3xl border border-violet-100 bg-white p-5 shadow-[0_8px_26px_rgba(76,29,149,0.04)] sm:p-6">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-50 text-xl">
                  🔎
                </span>

                <div>
                  <h3 className="font-bold text-slate-800">
                    Join a poll
                  </h3>

                  <p className="text-xs text-slate-500">
                    Enter a Poll ID shared with you.
                  </p>
                </div>
              </div>

              <form onSubmit={openPollById} className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="number"
                  min="1"
                  value={pollIdInput}
                  onChange={e => setPollIdInput(e.target.value)}
                  placeholder="Enter Poll ID (e.g. 10)"
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                  required
                />

                <button
                  type="submit"
                  disabled={openingById}
                  className="rounded-xl bg-violet-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-violet-800 disabled:opacity-60"
                >
                  {openingById ? 'Opening...' : 'Open poll →'}
                </button>
              </form>
            </section>

            {/* RECENT POLLS */}
            <section className="rounded-3xl border border-violet-100 bg-white p-5 shadow-[0_8px_26px_rgba(76,29,149,0.04)] sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-800">
                    Your recent polls
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    A quick look at what you have created.
                  </p>
                </div>

                <button
                  onClick={() => changeTab('mypolls')}
                  className="shrink-0 text-sm font-bold text-violet-700 hover:text-violet-900"
                >
                  View all →
                </button>
              </div>

              {renderPollCards(polls.slice(0, 3), true)}
            </section>
          </>

        ) : activeTab === 'create' ? (
          <section className="max-w-3xl rounded-3xl border border-violet-100 bg-white p-6 shadow-[0_8px_30px_rgba(76,29,149,0.06)] sm:p-9">
            <div className="mb-7 flex items-center gap-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-2xl">
                ✍️
              </span>

              <div>
                <h2 className="text-xl font-extrabold text-slate-800">
                  Create a new poll
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Ask a question and add at least two answer options.
                </p>
              </div>
            </div>

            <form onSubmit={createPoll}>
              <label className="mb-2 block text-sm font-bold text-slate-700">
                Your question
              </label>

              <input
                value={question}
                onChange={e => setQuestion(e.target.value)}
                required
                maxLength={250}
                placeholder="What would you like to ask?"
                className="mb-7 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
              />

              <div className="mb-3 flex items-center justify-between">
                <label className="text-sm font-bold text-slate-700">
                  Answer options
                </label>

                <span className="text-xs text-slate-400">
                  {options.length}/10 options
                </span>
              </div>

              {options.map((option, index) => (
                <div key={index} className="mb-3 flex gap-2">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-sm font-bold text-violet-600">
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <input
                    value={option}
                    onChange={e => updateOption(index, e.target.value)}
                    required
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                    placeholder={`Option ${index + 1}`}
                  />

                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeOption(index)}
                      className="rounded-xl px-3 text-rose-500 hover:bg-rose-50"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}

              {options.length < 10 && (
                <button
                  type="button"
                  onClick={addOption}
                  className="mb-7 mt-2 text-sm font-bold text-violet-700 hover:text-violet-900"
                >
                  ＋ Add another option
                </button>
              )}

              {/* POLL SETTINGS */}
              <div className="mb-6 space-y-4 rounded-2xl border border-violet-100 bg-violet-50/50 p-4">
                <label className="flex items-center gap-3 text-sm font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={allowMultipleVotes}
                    onChange={e => setAllowMultipleVotes(e.target.checked)}
                    className="h-4 w-4 accent-violet-700"
                  />
                  Allow voters to select multiple options
                </label>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Poll end date and time (optional)
                  </label>

                  <input
                    type="datetime-local"
                    value={endsAt}
                    onChange={e => setEndsAt(e.target.value)}
                    min={getLocalDateTime(new Date())}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-400"
                  />

                  <p className="mt-1 text-xs text-slate-500">
                    Time is selected in your local timezone. Polls expire at the same global moment for everyone.
                  </p>
                </div>
              </div>

              <button
                disabled={creating}
                className="w-full rounded-xl bg-violet-700 py-3.5 text-sm font-bold text-white shadow-md shadow-violet-200 transition hover:bg-violet-800 disabled:opacity-60"
              >
                {creating ? 'Creating poll...' : 'Create poll'}
              </button>
            </form>
          </section>

        ) : activeTab === 'mypolls' ? (
          renderPollCards(polls, true)

        ) : activeTab === 'trending' ? (
          renderPollCards(trendingPolls)

        ) : activeTab === 'public' ? (
          renderPollCards(publicPolls)

        ) : null}
      </main>

      {/* SHARE POLL MODAL */}
      {sharePoll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1b1230]/65 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[28px] border border-violet-100 bg-white p-7 text-center shadow-2xl">

            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-2xl">
              🔗
            </div>

            <h3 className="text-xl font-extrabold text-slate-800">
              Share your poll
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {getPollName(sharePoll)}
            </p>

            <p className="mt-4 inline-flex rounded-full bg-violet-50 px-4 py-2 text-xs font-bold text-violet-700">
              Poll ID: #{sharePoll.poll_id}
            </p>

            {/* QR CODE */}
            <div className="my-5 flex justify-center rounded-2xl bg-slate-50 p-5">
              <QRCodeSVG
                value={`${window.location.origin}/?poll=${sharePoll.poll_id}`}
                size={180}
              />
            </div>

            {/* PUBLIC LINK */}
            <div className="mb-4 text-left">
              <p className="mb-2 text-sm font-bold text-slate-700">
                Public Poll Link
              </p>

              <p className="break-all rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                {`${window.location.origin}/?poll=${sharePoll.poll_id}`}
              </p>

              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      `${window.location.origin}/?poll=${sharePoll.poll_id}`
                    );
                    alert('Public poll link copied!');
                  } catch {
                    alert('Could not copy link. Please try again.');
                  }
                }}
                className="mt-2 w-full rounded-xl bg-violet-700 py-3 text-sm font-bold text-white hover:bg-violet-800"
              >
                Copy Public Poll Link
              </button>
            </div>

            {/* SECRET ADMIN LINK - ONLY FOR POLL OWNER */}
            {sharePoll.admin_link && (
              <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-left">
                <p className="mb-2 text-sm font-bold text-amber-800">
                  🔐 Secret Admin Link
                </p>

                <p className="mb-3 break-all text-xs text-amber-700">
                  {sharePoll.admin_link}
                </p>

                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        sharePoll.admin_link
                      );
                      alert('Secret Admin Link copied!');
                    } catch {
                      alert('Could not copy link. Please try again.');
                    }
                  }}
                  className="w-full rounded-xl bg-amber-600 py-3 text-sm font-bold text-white hover:bg-amber-700"
                >
                  Copy Secret Admin Link
                </button>

                <p className="mt-2 text-xs text-amber-700">
                  Keep this link private. Anyone with it may manage your poll.
                </p>
              </div>
            )}

            <button
              onClick={() => setSharePoll(null)}
              className="w-full rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Close
            </button>

          </div>
        </div>
      )}

    </div>
  );
}

export default Dashboard;

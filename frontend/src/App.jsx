
import { useState, useEffect } from 'react';
import Dashboard from './Dashboard';
import Voting from './Voting';
import AdminPanel from './AdminPanel';

const API = import.meta.env.DEV
    ? 'http://localhost:5000/api'
    : 'https://quick-poll-sigma.vercel.app/api';

function App() {
    const [page, setPage] = useState('login');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);

    const [loggedInUser, setLoggedInUser] = useState(() => {
        return JSON.parse(localStorage.getItem('user') || 'null');
    });

    const [path, setPath] = useState(
        window.location.pathname + window.location.search
    );

    const [poll, setPoll] = useState(null);
    const [pollLoading, setPollLoading] = useState(false);
    const [pollError, setPollError] = useState('');

    // Browser back/forward navigation
    useEffect(() => {
        const handlePopState = () => {
            setPath(
                window.location.pathname + window.location.search
            );
        };

        window.addEventListener('popstate', handlePopState);

        return () => {
            window.removeEventListener('popstate', handlePopState);
        };
    }, []);

    // Navigate to a page
    const navigate = (newPath) => {
        window.history.pushState({}, '', newPath);

        setPath(
            window.location.pathname + window.location.search
        );
    };

    // Detect poll URL, including URLs containing query parameters.
    // Supports /poll/17, /poll/17?admin_token=...
    // and /?poll=17.
    const pollMatch = path.match(/^\/poll\/(\d+)\/?(?:\?.*)?$/);
    const queryMatch = path.match(/[?&]poll=(\d+)/);

    const publicPollId = pollMatch
        ? pollMatch[1]
        : queryMatch
            ? queryMatch[1]
            : null;

    // Read secret admin token from the URL.
    const searchParams = new URLSearchParams(
        path.includes('?')
            ? path.split('?').slice(1).join('?')
            : ''
    );

    const adminToken = searchParams.get('admin_token');

    // Fetch poll without requiring login.
    useEffect(() => {
        if (!publicPollId) {
            setPoll(null);
            setPollError('');
            setPollLoading(false);
            return;
        }

        let cancelled = false;

        const fetchPoll = async () => {
            setPollLoading(true);
            setPollError('');
            setPoll(null);

            try {
                const response = await fetch(
                    `${API}/polls/${publicPollId}`,
                    {
                        credentials: 'include'
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || 'Could not load poll.'
                    );
                }

                if (!cancelled) {
                    setPoll(data.poll);
                }
            } catch (error) {
                if (!cancelled) {
                    setPollError(error.message);
                }
            } finally {
                if (!cancelled) {
                    setPollLoading(false);
                }
            }
        };

        fetchPoll();

        return () => {
            cancelled = true;
        };
    }, [publicPollId]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setMessage('');
        setLoading(true);

        try {
            const endpoint =
                page === 'login' ? 'login' : 'register';

            const response = await fetch(
                `${API}/auth/${endpoint}`,
                {
                    method: 'POST',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(
                        page === 'login'
                            ? { email, password }
                            : { name, email, password }
                    )
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Something went wrong'
                );
            }

            if (page === 'register') {
                setMessage(
                    'Registration successful! Please login.'
                );

                setPage('login');
                setName('');
                setPassword('');
            } else {
                localStorage.setItem('token', data.token);

                localStorage.setItem(
                    'user',
                    JSON.stringify(data.user)
                );

                setLoggedInUser(data.user);
            }
        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');

        setLoggedInUser(null);
        setPage('login');
        setEmail('');
        setPassword('');
        setMessage('');

        navigate('/');
    };

    // Public poll and secret admin routes work without login.
    if (publicPollId) {
        if (pollLoading) {
            return (
                <main className="flex min-h-screen items-center justify-center bg-[#f8f7fc]">
                    <p className="font-semibold text-violet-700">
                        Loading poll...
                    </p>
                </main>
            );
        }

        if (pollError) {
            return (
                <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f8f7fc] p-6">
                    <h2 className="text-xl font-bold text-slate-800">
                        Unable to open poll
                    </h2>

                    <p className="text-sm text-rose-600">
                        {pollError}
                    </p>

                    <button
                        onClick={() => navigate('/')}
                        className="rounded-xl bg-violet-700 px-5 py-3 text-white"
                    >
                        Back to home
                    </button>
                </main>
            );
        }

        if (poll) {
            // Secret admin link opens Admin Panel without login.
            if (adminToken) {
                return (
                    <AdminPanel
                        poll={poll}
                        token={adminToken}
                        onBack={() => navigate('/')}
                        onDeleted={() => navigate('/')}
                    />
                );
            }

            // Normal public link opens voting.
            return (
                <Voting
                    poll={poll}
                    onBack={() => navigate('/')}
                />
            );
        }

        return (
            <main className="flex min-h-screen items-center justify-center bg-[#f8f7fc]">
                <p className="font-semibold text-violet-700">
                    Loading poll...
                </p>
            </main>
        );
    }

    // Existing dashboard for logged-in users.
    if (loggedInUser) {
        return (
            <Dashboard
                user={loggedInUser}
                onLogout={handleLogout}
            />
        );
    }

    // Login and registration page.
    return (
        <main className="auth-shell">
            <section className="auth-card">

                <div className="auth-art-panel">
                    <div className="art-orbit art-orbit-one" />
                    <div className="art-orbit art-orbit-two" />
                    <div className="art-glow art-glow-one" />
                    <div className="art-glow art-glow-two" />

                    <div className="brand-lockup">
                        <span className="brand-mark">Q</span>
                        <span>
                            QuickPoll<span className="brand-period">.</span>
                        </span>
                    </div>

                    <div className="auth-art-copy">
                        <span className="eyebrow light-eyebrow">
                            YOUR VOICE, IN FOCUS
                        </span>

                        <h1>
                            Great ideas start with <em>a question.</em>
                        </h1>

                        <p>
                            Bring people together, collect perspectives,
                            and make better decisions with QuickPoll.
                        </p>

                        <div className="floating-poll-card">
                            <div className="floating-card-top">
                                <span className="live-dot" />
                                COMMUNITY POLL
                                <span>•••</span>
                            </div>

                            <strong>
                                What should we explore next?
                            </strong>

                            <div className="mini-option">
                                <span>Design ideas</span>
                                <b>68%</b>
                            </div>

                            <div className="mini-track">
                                <i style={{ width: '68%' }} />
                            </div>

                            <div className="mini-option">
                                <span>New features</span>
                                <b>32%</b>
                            </div>

                            <div className="mini-track">
                                <i style={{ width: '32%' }} />
                            </div>
                        </div>
                    </div>

                    <p className="auth-footnote">
                        Thoughtful questions. Clearer decisions.
                    </p>
                </div>

                <div className="auth-form-panel">
                    <div className="mobile-brand brand-lockup">
                        <span className="brand-mark">Q</span>
                        <span>
                            QuickPoll<span className="brand-period">.</span>
                        </span>
                    </div>

                    <div className="auth-form-wrap">
                        <span className="eyebrow">
                            WELCOME TO QUICKPOLL
                        </span>

                        <h2>
                            {page === 'login'
                                ? 'Welcome back'
                                : 'Create your account'}
                        </h2>

                        <p className="auth-subtitle">
                            {page === 'login'
                                ? 'Sign in to continue to your workspace.'
                                : 'A few details and you’re ready to go.'}
                        </p>

                        <div className="auth-tabs">
                            <button
                                type="button"
                                className={
                                    page === 'login' ? 'active' : ''
                                }
                                onClick={() => {
                                    setPage('login');
                                    setMessage('');
                                }}
                            >
                                Sign in
                            </button>

                            <button
                                type="button"
                                className={
                                    page === 'register' ? 'active' : ''
                                }
                                onClick={() => {
                                    setPage('register');
                                    setMessage('');
                                }}
                            >
                                Create account
                            </button>
                        </div>

                        <form
                            className="auth-form"
                            onSubmit={handleSubmit}
                        >
                            {page === 'register' && (
                                <label>
                                    Full name

                                    <input
                                        required
                                        value={name}
                                        onChange={e =>
                                            setName(e.target.value)
                                        }
                                        type="text"
                                        placeholder="Your name"
                                        autoComplete="name"
                                    />
                                </label>
                            )}

                            <label>
                                Email address

                                <input
                                    required
                                    value={email}
                                    onChange={e =>
                                        setEmail(e.target.value)
                                    }
                                    type="email"
                                    placeholder="you@example.com"
                                    autoComplete="email"
                                />
                            </label>

                            <label>
                                Password

                                <input
                                    required
                                    minLength={8}
                                    value={password}
                                    onChange={e =>
                                        setPassword(e.target.value)
                                    }
                                    type="password"
                                    placeholder="At least 8 characters"
                                    autoComplete={
                                        page === 'login'
                                            ? 'current-password'
                                            : 'new-password'
                                    }
                                />
                            </label>

                            <button
                                className="primary-button auth-submit"
                                type="submit"
                                disabled={loading}
                            >
                                {loading
                                    ? 'Please wait…'
                                    : page === 'login'
                                        ? 'Sign in to QuickPoll'
                                        : 'Create my account'}

                                <span>↗</span>
                            </button>
                        </form>

                        {message && (
                            <p
                                className="form-message"
                                role="status"
                            >
                                {message}
                            </p>
                        )}

                        <p className="auth-small-note">
                            Your opinions deserve to be heard.
                        </p>
                    </div>

                    <p className="auth-copyright">
                        © 2026 QuickPoll. Made for better conversations.
                    </p>
                </div>
            </section>
        </main>
    );
}

export default App;

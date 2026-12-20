import { useState } from 'react';
import Dashboard from './Dashboard';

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setLoading(true);

    try {
      const endpoint = page === 'login' ? 'login' : 'register';
      const response = await fetch(`https://quick-poll-sigma.vercel.app/api/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(page === 'login' ? { email, password } : { name, email, password })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Something went wrong');

      if (page === 'register') {
        setMessage('Registration successful! Please login.');
        setPage('login');
        setName('');
        setPassword('');
      } else {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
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
  };

  if (loggedInUser) return <Dashboard user={loggedInUser} onLogout={handleLogout} />;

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
            <span>QuickPoll<span className="brand-period">.</span></span>
          </div>
          <div className="auth-art-copy">
            <span className="eyebrow light-eyebrow">YOUR VOICE, IN FOCUS</span>
            <h1>Great ideas start with <em>a question.</em></h1>
            <p>Bring people together, collect perspectives, and make better decisions with QuickPoll.</p>
            <div className="floating-poll-card">
              <div className="floating-card-top"><span className="live-dot" /> COMMUNITY POLL <span>•••</span></div>
              <strong>What should we explore next?</strong>
              <div className="mini-option"><span>Design ideas</span><b>68%</b></div>
              <div className="mini-track"><i style={{ width: '68%' }} /></div>
              <div className="mini-option"><span>New features</span><b>32%</b></div>
              <div className="mini-track"><i style={{ width: '32%' }} /></div>
            </div>
          </div>
          <p className="auth-footnote">Thoughtful questions. Clearer decisions.</p>
        </div>

        <div className="auth-form-panel">
          <div className="mobile-brand brand-lockup"><span className="brand-mark">Q</span><span>QuickPoll<span className="brand-period">.</span></span></div>
          <div className="auth-form-wrap">
            <span className="eyebrow">WELCOME TO QUICKPOLL</span>
            <h2>{page === 'login' ? 'Welcome back' : 'Create your account'}</h2>
            <p className="auth-subtitle">{page === 'login' ? 'Sign in to continue to your workspace.' : 'A few details and you’re ready to go.'}</p>

            <div className="auth-tabs">
              <button type="button" className={page === 'login' ? 'active' : ''} onClick={() => { setPage('login'); setMessage(''); }}>Sign in</button>
              <button type="button" className={page === 'register' ? 'active' : ''} onClick={() => { setPage('register'); setMessage(''); }}>Create account</button>
            </div>

            <form className="auth-form" onSubmit={handleSubmit}>
              {page === 'register' && (
                <label>Full name
                  <input required value={name} onChange={e => setName(e.target.value)} type="text" placeholder="Your name" autoComplete="name" />
                </label>
              )}
              <label>Email address
                <input required value={email} onChange={e => setEmail(e.target.value)} type="email" placeholder="you@example.com" autoComplete="email" />
              </label>
              <label>Password
                <input required minLength={8} value={password} onChange={e => setPassword(e.target.value)} type="password" placeholder="At least 8 characters" autoComplete={page === 'login' ? 'current-password' : 'new-password'} />
              </label>
              <button className="primary-button auth-submit" type="submit" disabled={loading}>
                {loading ? 'Please wait…' : page === 'login' ? 'Sign in to QuickPoll' : 'Create my account'} <span>↗</span>
              </button>
            </form>
            {message && <p className="form-message" role="status">{message}</p>}
            <p className="auth-small-note">Your opinions deserve to be heard.</p>
          </div>
          <p className="auth-copyright">© 2026 QuickPoll. Made for better conversations.</p>
        </div>
      </section>
    </main>
  );
}

export default App;

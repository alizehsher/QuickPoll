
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

      const response = await fetch(
        `http://localhost:5000/api/auth/${endpoint}`,
        {
          method: 'POST',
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
        throw new Error(data.message || 'Something went wrong');
      }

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

  if (loggedInUser) {
    return (
      <Dashboard
        user={loggedInUser}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F0EA] flex items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-6xl min-h-[650px] bg-white rounded-3xl overflow-hidden shadow-2xl grid md:grid-cols-2">

        <div className="relative bg-gradient-to-br from-[#260B15] via-[#581B30] to-[#8B354E] text-white p-10 md:p-14 flex flex-col justify-between overflow-hidden">

          <div className="absolute w-80 h-80 rounded-full border border-white/10 -top-24 -right-20"></div>
          <div className="absolute w-96 h-96 rounded-full border border-white/10 -bottom-40 -left-20"></div>

          <div className="relative z-10">
            <h1 className="text-3xl font-bold tracking-wide">
              Quick<span className="text-[#D9B98B]">Poll.</span>
            </h1>
            <p className="text-white/60 text-sm mt-2 tracking-widest uppercase">
              Your voice. Your choice.
            </p>
          </div>

          <div className="relative z-10 my-16">
            <p className="text-[#D9B98B] uppercase tracking-[4px] text-xs mb-5">
              Make every opinion count
            </p>

            <h2 className="text-4xl md:text-5xl font-semibold leading-tight">
              Decisions are better
              <span className="text-[#D9B98B]"> together.</span>
            </h2>

            <p className="text-white/70 mt-6 leading-7 max-w-sm">
              Create polls, share opinions and discover what people really think.
              All in one place.
            </p>
          </div>

          <p className="relative z-10 text-white/50 text-xs">
            © 2026 QuickPoll. All rights reserved.
          </p>
        </div>

        <div className="p-8 md:p-14 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto">

            <p className="text-[#9A5266] uppercase tracking-[3px] text-xs font-semibold mb-3">
              Welcome to QuickPoll
            </p>

            <h2 className="text-3xl font-bold text-[#32131F]">
              {page === 'login' ? 'Welcome back.' : 'Create your account.'}
            </h2>

            <p className="text-gray-500 mt-3 mb-8 text-sm">
              {page === 'login'
                ? 'Sign in to continue to your dashboard.'
                : 'Join QuickPoll and start creating polls.'}
            </p>

            <div className="flex bg-[#F6F1F0] rounded-xl p-1 mb-7">
              <button
                type="button"
                onClick={() => {
                  setPage('login');
                  setMessage('');
                }}
                className={`w-1/2 py-3 rounded-lg text-sm font-semibold transition ${
                  page === 'login'
                    ? 'bg-[#641F36] text-white shadow-md'
                    : 'text-gray-600'
                }`}
              >
                Login
              </button>

              <button
                type="button"
                onClick={() => {
                  setPage('register');
                  setMessage('');
                }}
                className={`w-1/2 py-3 rounded-lg text-sm font-semibold transition ${
                  page === 'register'
                    ? 'bg-[#641F36] text-white shadow-md'
                    : 'text-gray-600'
                }`}
              >
                Register
              </button>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit}>

              {page === 'register' && (
                <div>
                  <label className="block text-sm font-medium text-[#32131F] mb-2">
                    Full Name
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    type="text"
                    placeholder="Enter your full name"
                    className="w-full border border-[#E8DFDC] rounded-xl px-4 py-3.5 outline-none focus:border-[#8B354E]"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-[#32131F] mb-2">
                  Email Address
                </label>
                <input
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  type="email"
                  placeholder="you@example.com"
                  className="w-full border border-[#E8DFDC] rounded-xl px-4 py-3.5 outline-none focus:border-[#8B354E]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#32131F] mb-2">
                  Password
                </label>
                <input
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type="password"
                  placeholder="Enter your password"
                  className="w-full border border-[#E8DFDC] rounded-xl px-4 py-3.5 outline-none focus:border-[#8B354E]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#641F36] hover:bg-[#481426] disabled:opacity-60 text-white py-4 rounded-xl font-semibold tracking-wide shadow-lg transition"
              >
                {loading
                  ? 'Please wait...'
                  : page === 'login'
                    ? 'Sign In →'
                    : 'Create Account →'}
              </button>
            </form>

            {message && (
              <p className="text-center text-sm mt-5 text-[#641F36]">
                {message}
              </p>
            )}

            <p className="text-center text-xs text-gray-400 mt-8">
              Your opinions deserve to be heard.
            </p>

          </div>
        </div>
      </div>
    </div>
  );
}

export default App;

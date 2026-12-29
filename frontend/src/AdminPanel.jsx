import { useState } from 'react';

const API = import.meta.env.DEV
  ? 'http://localhost:5000/api'
  : 'https://quick-poll-sigma.vercel.app/api';

function AdminPanel({ poll, token, onBack, onDeleted }) {
  const [busy, setBusy] = useState(false);

  const managePoll = async (action) => {
    const isDelete = action === 'delete';

    if (!window.confirm(
      isDelete
        ? 'Are you sure you want to permanently delete this poll?'
        : 'Are you sure you want to close this poll?'
    )) return;

    setBusy(true);
    try {
      const response = await fetch(
        isDelete
          ? `${API}/polls/${poll.poll_id}`
          : `${API}/polls/${poll.poll_id}/close`,
        {
          method: isDelete ? 'DELETE' : 'PATCH',
          headers: { 'x-admin-token': token }
        }
      );

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || 'Could not manage this poll. Check that the secret admin link is valid.');
      }

      if (isDelete) {
        alert('Poll deleted successfully.');
        onDeleted?.();
      } else {
        alert('Poll closed successfully.');
        window.location.reload();
      }
    } catch (error) {
      alert(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f8f7fc] p-4 text-slate-800">
      <section className="w-full max-w-xl rounded-3xl border border-violet-100 bg-white p-7 shadow-xl sm:p-9">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-600">
          QUICKPOLL · PRIVATE ADMIN
        </p>
        <h1 className="mt-3 text-2xl font-extrabold text-[#2c2041]">
          Manage your poll
        </h1>
        <p className="mt-3 text-lg font-semibold text-slate-700">
          {poll.question || poll.title || 'Untitled Poll'}
        </p>
        <p className="mt-3 text-sm text-slate-500">
          Poll #{poll.poll_id} · {poll.is_closed ? 'Closed' : 'Active'}
        </p>

        <div className="mt-7 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
          This is a private management page. Anyone who has this secret link can manage this poll. Do not share it publicly.
        </div>

        <div className="mt-7 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={busy || poll.is_closed}
            onClick={() => managePoll('close')}
            className="rounded-xl bg-violet-700 px-5 py-3 font-bold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Please wait...' : 'Close poll'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => managePoll('delete')}
            className="rounded-xl border border-rose-200 px-5 py-3 font-bold text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Please wait...' : 'Delete poll'}
          </button>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="mt-4 w-full rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-600 hover:bg-slate-50"
        >
          Back to QuickPoll
        </button>
      </section>
    </main>
  );
}

export default AdminPanel;

import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

export default function AdminContactInbox() {
  const [page, setPage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api.adminMessages().then(result => { if (active) setPage(result); })
      .catch(failure => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, []);

  async function loadMore() {
    setBusy(true);
    setError('');
    try {
      const result = await api.adminMessages(page.next);
      setPage(previous => ({ messages: [...previous.messages, ...result.messages], next: result.next }));
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function update(id, status) {
    setBusy(true);
    setError('');
    try {
      const saved = await api.updateMessage(id, status);
      setPage(previous => ({ ...previous, messages: previous.messages.map(message => message._id === id ? saved : message) }));
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="white-panel">
    <h2>Contact messages</h2>
    {error && <p className="error-line" role="alert">{error}</p>}
    {!page && !error && <p role="status">Loading messages…</p>}
    {page && !page.messages.length && <p className="bodycopy">No contact messages yet.</p>}
    {page?.messages.map(message => <article className="inbox-message" key={message._id}>
      <h3>{message.subject}</h3>
      <p>{message.name} · {message.email}</p>
      <p>{new Date(message.createdAt).toLocaleString()} · <code>{message.reference}</code></p>
      <p className="event-description">{message.message}</p>
      <label>Message status <select value={message.status} disabled={busy} onChange={event => update(message._id, event.target.value)}>
        <option value="received">Received</option>
        <option value="reviewed">Reviewed</option>
        <option value="resolved">Resolved</option>
      </select></label>
    </article>)}
    {page?.next && <button className="btn btn-muted" disabled={busy} onClick={loadMore}>Load older messages</button>}
  </section>;
}

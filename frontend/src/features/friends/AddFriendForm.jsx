import { useState } from 'react';

// "Add a contact": a request by the exact email address
export default function AddFriendForm({ onSend, onDone }) {
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    if (!email.trim() || sending) return;
    setSending(true);
    setError('');
    setNotice('');
    try {
      const { result } = await onSend(email);
      setNotice(result === 'accepted' ? 'They had already asked you: you are friends now!' : 'Request sent.');
      setEmail('');
    } catch (requestError) {
      setError(requestError?.data?.errors?.email?.[0] ?? (requestError?.status === 429 ? 'Too many requests. Please wait a bit.' : 'Could not send the request.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <form className="add-friend" onSubmit={submit} noValidate>
      <label htmlFor="add-friend-email">Add a contact by email address</label>
      <div className="add-friend__row">
        <input
          id="add-friend-email"
          type="email"
          value={email}
          autoFocus
          placeholder="name@example.com"
          maxLength={255}
          onChange={(event) => setEmail(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.stopPropagation();
              onDone();
            }
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'add-friend-error' : undefined}
        />
        <button type="submit" className="pill-button" disabled={sending || !email.trim()}>
          {sending ? 'Sending…' : 'Send request'}
        </button>
      </div>
      {error && <p id="add-friend-error" className="add-friend__error" role="alert">{error}</p>}
      {notice && <p className="add-friend__notice" role="status">{notice}</p>}
    </form>
  );
}

import { type FormEvent, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authClient } from '../lib/auth-client';

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const session = authClient.useSession();
  const sent = searchParams.get('sent') === '1';
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const next = searchParams.get('next') || '/';

  useEffect(() => {
    if (session.data?.user) {
      navigate(next, { replace: true });
    }
  }, [session.data?.user, navigate, next]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    try {
      await authClient.signIn.magicLink({
        email,
        callbackURL: next,
        errorCallbackURL: '/login',
      });
    } finally {
      window.location.href = `/login?sent=1${next !== '/' ? `&next=${encodeURIComponent(next)}` : ''}`;
    }
  }

  return (
    <div className="login-page" data-testid="page-login">
      <div className="login-card card">
        <h1>Sign in</h1>
        <p className="muted">Bud Balance — magic link only.</p>
        <form onSubmit={onSubmit} className="login-form">
          <label className="field" htmlFor="email">
            Email
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              data-testid="login-email"
            />
          </label>
          <button
            type="submit"
            className="btn primary"
            disabled={pending}
            data-testid="login-submit"
          >
            {pending ? 'Sending…' : 'Send magic link'}
          </button>
        </form>
        {sent ? (
          <p className="login-notice" role="status" data-testid="login-sent">
            If that address is allowed, we sent a sign-in link. Check your inbox.
          </p>
        ) : null}
      </div>
    </div>
  );
}
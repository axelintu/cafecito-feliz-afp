import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLocation } from 'react-router';
import { ERROR_MESSAGES } from '../../constants/errorMessages.js';

function Login() {
  const { login, logout } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const location = useLocation();
  const sessionExpired = location.state?.isExpired;

  // The expired token was kept so the guard could tell "your session expired"
  // from "you never logged in". That is now in location.state (which survives
  // a reload), so the token can go. In an effect, not during render:
  // StrictMode renders twice and the second pass would no longer see it.
  useEffect(() => {
    if (sessionExpired) logout();
  }, [sessionExpired, logout]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage('');

    try {
      await login({ email, password });
    } catch (err) {
      handleLoginError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginError = (err) => {
    if (err.kind === 'UNAUTHORIZED') {
      setErrorMessage(ERROR_MESSAGES.INVALID_CREDENTIALS);
      setPassword('');
    } else {
      setErrorMessage(ERROR_MESSAGES.UNEXPECTED);
    }
  };

  return (
    <>
      <article className="login-container">
        {errorMessage && (
          <article className="login-error" role="alert">
            <strong>{errorMessage}</strong>
          </article>
        )}
        {sessionExpired && !errorMessage && (
          <article className="login-error" role="alert">
            <strong>{ERROR_MESSAGES.SESSION_EXPIRED}</strong>
          </article>
        )}
        <h2>Iniciar Sesión</h2>
        <form onSubmit={onSubmit}>
          <fieldset>
            <label>
              Email
              <input
                name="email"
                type="email"
                value={email}
                placeholder="email@cafecito.com"
                autoComplete="email"
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <label>
              Contraseña
              <input
                type="password"
                name="password"
                value={password}
                placeholder="Contraseña"
                autoComplete="current-password"
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>
          </fieldset>

          <button
            type="submit"
            disabled={!email || !password || submitting}
            aria-busy={submitting}
          >Entrar</button>
        </form>
      </article>
    </>
  );
}

export default Login;

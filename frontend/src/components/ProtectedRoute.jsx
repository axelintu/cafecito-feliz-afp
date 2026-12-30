import { useAuth } from '../context/AuthContext.jsx';
import { Navigate } from 'react-router';
import { PAGE_REDIRECT_TO } from '../constants/pageRedirect.js';
import { isSessionExpired } from '../utils/auth.js';

function ProtectedRoute({
  children,
  redirectTo = '/login',
  guestOnly = false,
  role
}) {
  const isExpired = isSessionExpired();
  const { isAuthenticated, user, endedByExpiry } = useAuth();

  if (!guestOnly && isExpired) {
    return <Navigate to={redirectTo} state={{
      isExpired
    }} replace />;
  }
  if (guestOnly && isAuthenticated && !isExpired)
    return <Navigate to={PAGE_REDIRECT_TO[user.role]}
      replace />;
  if (!guestOnly && !isAuthenticated)
    return <Navigate to={redirectTo} state={{
      isExpired: isExpired || endedByExpiry
    }} replace />;
  // With a session but another role: to their own page, not to /login
  if (role && user.role !== role)
    return <Navigate to={PAGE_REDIRECT_TO[user.role]} replace />;
  return children;
}

export default ProtectedRoute;

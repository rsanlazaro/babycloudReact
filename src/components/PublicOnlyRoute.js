// src/components/PublicOnlyRoute.js
import { Navigate } from 'react-router-dom';
import { CSpinner } from '@coreui/react';
import { useUser, getGuestHomePath } from '../context/AuthContext';

const PublicOnlyRoute = ({ children, redirectTo = '/dashboard' }) => {
  const { user, loading } = useUser();

  // Show loading spinner while checking authentication
  if (loading) {
    return (
      <div className="pt-3 text-center min-vh-100 d-flex align-items-center justify-content-center">
        <CSpinner color="primary" variant="grow" />
      </div>
    );
  }

  if (user) {
    // Guests go to their own home (a Recluta: its form), never to the dashboard
    return <Navigate to={user.isGuest ? getGuestHomePath(user) : redirectTo} replace />;
  }

  return children;
};

export default PublicOnlyRoute;
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { PageLoader } from "../ui/Loading";

export function RequireAuth() {
  const { isAuthenticated, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <PageLoader label="Checking your session" />;
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;
  return <Outlet />;
}

export function RedirectIfAuthed() {
  const { isAuthenticated, user, initializing } = useAuth();

  if (initializing) return <PageLoader label="Checking your session" />;
  if (isAuthenticated) {
    return <Navigate to={user?.onboardingComplete ? "/dashboard" : "/onboarding"} replace />;
  }
  return <Outlet />;
}

export function RequireOnboarding() {
  const { user } = useAuth();
  if (user && !user.onboardingComplete) return <Navigate to="/onboarding" replace />;
  return <Outlet />;
}

"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import LinearProgress from "@mui/material/LinearProgress";
import { ApiError, User, api, setOnLoggedOut } from "@/lib/api";
import { useI18n } from "@/components/I18n";
import LoginForm from "@/components/LoginForm";

interface Auth {
  /** undefined until the server has answered, null when nobody is logged in. */
  user: User | null | undefined;
  setUser: (u: User | null) => void;
  error: string | null;
  retry: () => void;
}

const AuthContext = createContext<Auth>({ user: undefined, setUser: () => {}, error: null, retry: () => {} });

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const [user, setUser] = useState<User | null>();
  const [failure, setFailure] = useState<{ message?: string } | null>(null);

  const load = useCallback(() => {
    setFailure(null);
    api.auth.me().then(setUser).catch((e) => {
      if (e instanceof ApiError && e.status === 401) return; // setOnLoggedOut took care of it
      setFailure({ message: e instanceof ApiError ? e.message : undefined });
    });
  }, []);

  useEffect(() => {
    setOnLoggedOut(() => setUser(null));
    load();
  }, [load]);

  const error = failure && (failure.message ?? t.errors.server);
  const value = useMemo(() => ({ user, setUser, error, retry: load }), [user, error, load]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Shows the login form in place of any page until someone logs in, so the address they opened is kept.
 * This only decides what to show. The server checks every request itself.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const { user, setUser, error, retry } = useAuth();
  if (usePathname() === "/set-password") return children;
  if (user) return children;
  if (user === null) return <LoginForm onLogin={setUser} />;
  if (!error) return <LinearProgress />;
  return (
    <Alert severity="error" action={<Button color="inherit" onClick={retry}>{t.auth.retry}</Button>}>{error}</Alert>
  );
}

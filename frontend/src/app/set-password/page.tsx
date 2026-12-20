"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import LinearProgress from "@mui/material/LinearProgress";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ApiError, User, api } from "@/lib/api";
import { useAuth } from "@/components/Auth";
import { useI18n } from "@/components/I18n";
import { useNotify } from "@/components/Notifier";
import PasswordField from "@/components/PasswordField";

/** Mirrors UserService. */
const MIN_PASSWORD_LENGTH = 10;

/** Opened from the one-time link that an administrator sends, see passwordLink. */
export default function SetPasswordPage() {
  const { t } = useI18n();
  const { setUser } = useAuth();
  const notify = useNotify();
  const router = useRouter();
  const [token, setToken] = useState<string>();
  const [owner, setOwner] = useState<Pick<User, "name" | "email"> | null>(null);
  const [password, setPassword] = useState("");
  const [repeated, setRepeated] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const read = () => setToken(window.location.hash.slice(1));
    read();
    window.addEventListener("hashchange", read); // another link pasted into the same tab
    return () => window.removeEventListener("hashchange", read);
  }, []);

  useEffect(() => {
    if (token === undefined) return;
    let current = true;
    setOwner(null);
    setLinkError(null);
    if (!token) setLinkError(t.auth.incompleteLink);
    else {
      api.auth.linkOwner(token).then((o) => current && setOwner(o)).catch((e) => {
        if (current) setLinkError(e instanceof ApiError ? e.message : t.errors.server);
      });
    }
    return () => { current = false; };
  }, [token, t]);

  const differ = repeated !== "" && repeated !== password;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setError(null);
    try {
      await api.auth.setPassword(token, password);
      // Someone else, such as the administrator, may be logged in here. The next person is the link's owner.
      await api.auth.logout().catch(() => {});
      setUser(null);
      notify(t.auth.passwordSaved);
      router.replace("/");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t.errors.server);
      setSaving(false);
    }
  };

  return (
    <Paper variant="outlined" component="form" onSubmit={save} sx={{ maxWidth: 400, mx: "auto", mt: { xs: 2, sm: 8 }, p: 3 }}>
      <Stack spacing={2}>
        <Typography variant="h5" component="h1" sx={{ fontWeight: 600 }}>{t.auth.choosePassword}</Typography>
        {linkError && (
          <>
            <Alert severity="error">{linkError}</Alert>
            <Button onClick={() => router.replace("/")}>{t.auth.toLogin}</Button>
          </>
        )}
        {!linkError && !owner && <LinearProgress />}
        {owner && (
          <>
            <Typography sx={{ overflowWrap: "anywhere" }}>{t.auth.choosePasswordFor(owner.name, owner.email)}</Typography>
            {error && <Alert severity="error">{error}</Alert>}
            {/* Tells password managers which account the new password is for. */}
            <input type="email" name="username" autoComplete="username" value={owner.email} readOnly hidden />
            <PasswordField label={t.auth.newPassword} autoFocus autoComplete="new-password" value={password}
              helperText={t.auth.passwordHelp(MIN_PASSWORD_LENGTH)} onChange={(e) => setPassword(e.target.value)} />
            <PasswordField label={t.auth.repeatPassword} autoComplete="new-password" value={repeated}
              error={differ} helperText={differ ? t.auth.passwordsDiffer : undefined}
              onChange={(e) => setRepeated(e.target.value)} />
            <Button type="submit" variant="contained" size="large" loading={saving}
              disabled={password.length < MIN_PASSWORD_LENGTH || password !== repeated}>
              {t.common.save}
            </Button>
          </>
        )}
      </Stack>
    </Paper>
  );
}

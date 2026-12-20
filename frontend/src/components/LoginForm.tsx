"use client";
import { useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { ApiError, User, api } from "@/lib/api";
import { useI18n } from "@/components/I18n";
import PasswordField from "@/components/PasswordField";

export default function LoginForm({ onLogin }: { onLogin: (u: User) => void }) {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      onLogin(await api.auth.login(email, password));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t.errors.server);
      setSaving(false);
    }
  };

  return (
    <Paper variant="outlined" component="form" onSubmit={login} sx={{ maxWidth: 400, mx: "auto", mt: { xs: 2, sm: 8 }, p: 3 }}>
      <Stack spacing={2}>
        <Typography variant="h5" component="h1" sx={{ fontWeight: 600 }}>{t.auth.title}</Typography>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField label={t.common.email} type="email" required autoFocus autoComplete="username" value={email}
          onChange={(e) => setEmail(e.target.value)} />
        <PasswordField label={t.auth.password} autoComplete="current-password" value={password}
          onChange={(e) => setPassword(e.target.value)} />
        <Button type="submit" variant="contained" size="large" loading={saving}>{t.auth.login}</Button>
        <Typography variant="body2" color="text.secondary">{t.auth.forgot}</Typography>
      </Stack>
    </Paper>
  );
}

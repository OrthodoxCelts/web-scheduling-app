"use client";
import { useEffect, useState } from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";
import Alert from "@mui/material/Alert";
import { ApiError, User, UserInput, UserRole, api } from "@/lib/api";
import { useI18n } from "@/components/I18n";
import { usePhone } from "@/components/usePhone";

const empty: UserInput = { name: "", email: "", role: "STAFF", active: true };

interface Props {
  open: boolean;
  user?: User | null;
  /** Nobody can change their own role or deactivate themselves. */
  self: boolean;
  onClose: () => void;
  /** token: only for a new user. */
  onSaved: (u: User, token?: string) => void;
}

export default function UserDialog({ open, user, self, onClose, onSaved }: Props) {
  const { t } = useI18n();
  const phone = usePhone();
  const [form, setForm] = useState<UserInput>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setError(null);
    setForm(user ? { name: user.name, email: user.email, role: user.role, active: user.active } : empty);
  }, [open, user]);

  const save = async () => {
    setSaving(true);
    setError(null);
    setErrors({});
    try {
      if (user) onSaved(await api.users.update(user.id, form));
      else {
        const created = await api.users.create(form);
        onSaved(created.user, created.token);
      }
    } catch (e) {
      if (e instanceof ApiError) {
        setErrors(e.fieldErrors);
        setError(e.message);
      } else setError(t.errors.server);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" fullScreen={phone}>
      <DialogTitle>{user ? t.users.editTitle : t.users.newTitle}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label={t.common.name} required autoFocus value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            error={!!errors.name} helperText={errors.name} slotProps={{ htmlInput: { maxLength: 200 } }} />
          <TextField label={t.common.email} type="email" required value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            error={!!errors.email} helperText={errors.email} slotProps={{ htmlInput: { maxLength: 254 } }} />
          <TextField select label={t.users.role} value={form.role} disabled={self} helperText={t.users.roleHelp}
            onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as UserRole }))}>
            {(["STAFF", "ADMIN"] as const).map((r) => <MenuItem key={r} value={r}>{t.users.roles[r]}</MenuItem>)}
          </TextField>
          {user && (
            <FormControlLabel
              control={<Switch checked={form.active} disabled={self}
                onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} />}
              label={t.users.active} />
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t.common.cancel}</Button>
        <Button variant="contained" onClick={save} loading={saving} disabled={!form.name.trim() || !form.email.trim()}>
          {t.common.save}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

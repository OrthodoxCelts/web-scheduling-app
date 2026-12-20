"use client";
import { useEffect, useState } from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Stack from "@mui/material/Stack";
import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";
import Alert from "@mui/material/Alert";
import { ApiError, Client, ClientInput, api } from "@/lib/api";
import { useI18n } from "@/components/I18n";
import { usePhone } from "@/components/usePhone";
import ColorPicker, { CALENDAR_COLORS, leastUsedColor } from "@/components/ColorPicker";

const empty: ClientInput = {
  firstName: "", lastName: "", email: "", phone: "", notes: "", color: CALENDAR_COLORS[0], active: true,
};

interface Props {
  open: boolean;
  client?: Client | null;
  /** Colors other clients have, so a new client gets a different one. */
  usedColors: string[];
  onClose: () => void;
  onSaved: (c: Client) => void;
}

export default function ClientDialog({ open, client, usedColors, onClose, onSaved }: Props) {
  const { t } = useI18n();
  const phone = usePhone();
  const [form, setForm] = useState<ClientInput>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setError(null);
    setForm(
      client
        ? {
            firstName: client.firstName,
            lastName: client.lastName,
            email: client.email ?? "",
            phone: client.phone ?? "",
            notes: client.notes ?? "",
            color: client.color,
            active: client.active,
          }
        : { ...empty, color: leastUsedColor(usedColors) },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, client]);

  const set = (k: keyof ClientInput) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async () => {
    setSaving(true);
    setError(null);
    setErrors({});
    try {
      const saved = client ? await api.clients.update(client.id, form) : await api.clients.create(form);
      onSaved(saved);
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
      <DialogTitle>{client ? t.clients.editTitle : t.clients.newTitle}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField label={t.common.firstName} required fullWidth autoFocus value={form.firstName}
              onChange={set("firstName")} error={!!errors.firstName} helperText={errors.firstName} />
            <TextField label={t.common.lastName} required fullWidth value={form.lastName}
              onChange={set("lastName")} error={!!errors.lastName} helperText={errors.lastName} />
          </Stack>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField label={t.common.email} type="email" fullWidth value={form.email}
              onChange={set("email")} error={!!errors.email} helperText={errors.email} />
            <TextField label={t.common.phone} fullWidth value={form.phone}
              onChange={set("phone")} error={!!errors.phone} helperText={errors.phone} />
          </Stack>
          <TextField label={t.clients.notes} multiline minRows={3}
            value={form.notes} onChange={set("notes")} />
          <ColorPicker value={form.color} onChange={(color) => setForm((f) => ({ ...f, color }))} />
          <FormControlLabel
            control={<Switch checked={form.active}
              onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} />}
            label={t.clients.active} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t.common.cancel}</Button>
        <Button variant="contained" onClick={save} loading={saving}>
          {t.common.save}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

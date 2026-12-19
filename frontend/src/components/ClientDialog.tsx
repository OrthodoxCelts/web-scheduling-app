"use client";
import { useEffect, useState } from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Stack from "@mui/material/Stack";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";
import Alert from "@mui/material/Alert";
import { ApiError, Client, ClientInput, api } from "@/lib/api";

export const CLIENT_COLORS = [
  "#1976d2", "#e91e63", "#4caf50", "#ff9800", "#9c27b0",
  "#00acc1", "#f44336", "#795548", "#3f51b5", "#607d8b",
];

const empty: ClientInput = {
  firstName: "", lastName: "", email: "", phone: "", notes: "", color: CLIENT_COLORS[0], active: true,
};

interface Props {
  open: boolean;
  client?: Client | null;
  onClose: () => void;
  onSaved: (c: Client) => void;
}

export default function ClientDialog({ open, client, onClose, onSaved }: Props) {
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
        : { ...empty, color: CLIENT_COLORS[Math.floor(Math.random() * CLIENT_COLORS.length)] },
    );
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
      } else setError("Could not reach the server");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{client ? "Edit client" : "New client"}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField label="First name" required fullWidth autoFocus value={form.firstName}
              onChange={set("firstName")} error={!!errors.firstName} helperText={errors.firstName} />
            <TextField label="Last name" required fullWidth value={form.lastName}
              onChange={set("lastName")} error={!!errors.lastName} helperText={errors.lastName} />
          </Stack>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField label="Email" type="email" fullWidth value={form.email}
              onChange={set("email")} error={!!errors.email} helperText={errors.email} />
            <TextField label="Phone" fullWidth value={form.phone}
              onChange={set("phone")} error={!!errors.phone} helperText={errors.phone} />
          </Stack>
          <TextField label="Notes (goals, injuries, preferences…)" multiline minRows={3}
            value={form.notes} onChange={set("notes")} />
          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Calendar color
            </Typography>
            <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
              {CLIENT_COLORS.map((c) => (
                <Box key={c} role="button" aria-label={`color ${c}`}
                  onClick={() => setForm((f) => ({ ...f, color: c }))}
                  sx={{
                    width: 28, height: 28, borderRadius: "50%", bgcolor: c, cursor: "pointer",
                    outline: form.color === c ? "3px solid" : "none",
                    outlineColor: "text.primary", outlineOffset: 2,
                  }} />
              ))}
            </Stack>
          </Box>
          <FormControlLabel
            control={<Switch checked={form.active}
              onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} />}
            label="Active (shown in the scheduling sidebar)" />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={save} loading={saving}>
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}

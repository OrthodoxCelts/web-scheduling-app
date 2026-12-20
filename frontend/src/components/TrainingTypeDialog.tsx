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
import { ApiError, TrainingType, TrainingTypeInput, api } from "@/lib/api";
import { useI18n } from "@/components/I18n";
import { usePhone } from "@/components/usePhone";

const empty: TrainingTypeInput = { name: "", description: "", active: true };

interface Props {
  open: boolean;
  trainingType?: TrainingType | null;
  onClose: () => void;
  onSaved: (t: TrainingType) => void;
}

export default function TrainingTypeDialog({ open, trainingType, onClose, onSaved }: Props) {
  const { t } = useI18n();
  const phone = usePhone();
  const [form, setForm] = useState<TrainingTypeInput>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setError(null);
    setForm(
      trainingType
        ? { name: trainingType.name, description: trainingType.description ?? "", active: trainingType.active }
        : empty,
    );
  }, [open, trainingType]);

  const save = async () => {
    setSaving(true);
    setError(null);
    setErrors({});
    try {
      const saved = trainingType
        ? await api.trainingTypes.update(trainingType.id, form)
        : await api.trainingTypes.create(form);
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
      <DialogTitle>{trainingType ? t.trainingTypes.editTitle : t.trainingTypes.newTitle}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label={t.trainingTypes.name} required autoFocus value={form.name} placeholder={t.trainingTypes.nameExample}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            error={!!errors.name} helperText={errors.name} slotProps={{ htmlInput: { maxLength: 100 } }} />
          <TextField label={t.common.description} multiline minRows={3} value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            error={!!errors.description} helperText={errors.description} />
          <FormControlLabel
            control={<Switch checked={form.active}
              onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} />}
            label={t.trainingTypes.active} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t.common.cancel}</Button>
        <Button variant="contained" onClick={save} loading={saving} disabled={!form.name.trim()}>
          {t.common.save}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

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
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { ApiError, Doctor, DoctorInput, ROLE_LABEL, StaffRole, api } from "@/lib/api";
import { usePhone } from "@/components/usePhone";
import ColorPicker, { CALENDAR_COLORS, leastUsedColor } from "@/components/ColorPicker";

const empty: DoctorInput = {
  firstName: "", lastName: "", role: "DOCTOR", color: CALENDAR_COLORS[0], specialty: "", email: "", phone: "", external: false, active: true,
};

interface Props {
  open: boolean;
  doctor?: Doctor | null;
  /** Colors other doctors and trainers have, so a new one gets a different color. */
  usedColors: string[];
  onClose: () => void;
  onSaved: (d: Doctor) => void;
}

export default function DoctorDialog({ open, doctor, usedColors, onClose, onSaved }: Props) {
  const phone = usePhone();
  const [form, setForm] = useState<DoctorInput>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setError(null);
    setForm(
      doctor
        ? {
            firstName: doctor.firstName,
            lastName: doctor.lastName,
            role: doctor.role,
            color: doctor.color,
            email: doctor.email ?? "",
            phone: doctor.phone ?? "",
            specialty: doctor.specialty ?? "",
            external: doctor.external,
            active: doctor.active,
          }
        : { ...empty, color: leastUsedColor(usedColors) },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, doctor]);

  const set = (k: keyof DoctorInput) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async () => {
    setSaving(true);
    setError(null);
    setErrors({});
    try {
      const saved = doctor ? await api.doctors.update(doctor.id, form) : await api.doctors.create(form);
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
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" fullScreen={phone}>
      <DialogTitle>{`${doctor ? "Edit" : "New"} ${ROLE_LABEL[form.role].toLowerCase()}`}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <ToggleButtonGroup exclusive fullWidth size="small" color="primary" value={form.role} aria-label="Role"
            onChange={(_, role: StaffRole | null) => role && setForm((f) => ({ ...f, role }))}>
            <ToggleButton value="DOCTOR" sx={{ textTransform: "none" }}>Doctor</ToggleButton>
            <ToggleButton value="TRAINER" sx={{ textTransform: "none" }}>Trainer</ToggleButton>
          </ToggleButtonGroup>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField label="First name" required fullWidth autoFocus value={form.firstName}
              onChange={set("firstName")} error={!!errors.firstName} helperText={errors.firstName} />
            <TextField label="Last name" required fullWidth value={form.lastName}
              onChange={set("lastName")} error={!!errors.lastName} helperText={errors.lastName} />
          </Stack>
          <TextField label="Specialty" value={form.specialty} placeholder={form.role === "TRAINER" ? "Strength, yoga…" : "Orthopedics, physiotherapy…"}
            onChange={set("specialty")} error={!!errors.specialty} helperText={errors.specialty} />
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField label="Email" type="email" fullWidth value={form.email}
              onChange={set("email")} error={!!errors.email} helperText={errors.email} />
            <TextField label="Phone" fullWidth value={form.phone}
              onChange={set("phone")} error={!!errors.phone} helperText={errors.phone} />
          </Stack>
          <ColorPicker value={form.color} onChange={(color) => setForm((f) => ({ ...f, color }))} />
          <FormControlLabel
            control={<Switch checked={form.external}
              onChange={(e) => setForm((f) => ({ ...f, external: e.target.checked }))} />}
            label="External (not part of our practice)" />
          <FormControlLabel
            control={<Switch checked={form.active}
              onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} />}
            label="Active (can be chosen for new appointments)" />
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

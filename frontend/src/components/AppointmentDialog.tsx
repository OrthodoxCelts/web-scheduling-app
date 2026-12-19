"use client";
import { useEffect, useMemo, useState } from "react";
import dayjs, { Dayjs } from "dayjs";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Box from "@mui/material/Box";
import Alert from "@mui/material/Alert";
import Autocomplete from "@mui/material/Autocomplete";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Avatar from "@mui/material/Avatar";
import DeleteIcon from "@mui/icons-material/Delete";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { TimePicker } from "@mui/x-date-pickers/TimePicker";
import {
  APPOINTMENT_KINDS, APPOINTMENT_STATUSES, ApiError, Appointment, AppointmentKind, AppointmentStatus, Client, Doctor,
  KIND_INFO, TRAINING_TYPES, TrainingFormat, TrainingType, USUAL_THERAPY_PEOPLE, api, defaultTitle, label, partyLimits,
} from "@/lib/api";
import type { DropSettings } from "@/components/ClientSidebar";

export interface AppointmentDraft {
  appointment?: Appointment;      // editing an existing appointment
  clientId?: number;      // pre-selected client (e.g. after a drop)
  start?: Dayjs;
  end?: Dayjs;
}

interface Props {
  open: boolean;
  draft: AppointmentDraft;
  clients: Client[];
  doctors: Doctor[];
  defaults: DropSettings;
  onClose: () => void;
  onSaved: (a: Appointment) => void;
  onDeleted: (id: number) => void;
}

const DURATIONS = [30, 45, 60, 75, 90, 120];

const roundToNextHalfHour = (d: Dayjs) => {
  const m = d.minute();
  return d.second(0).millisecond(0).minute(m < 30 ? 30 : 0).add(m < 30 ? 0 : 1, "hour");
};

export default function AppointmentDialog(p: Props) {
  const { open, draft, clients, doctors, defaults } = p;
  const editing = draft.appointment;

  const [kind, setKind] = useState<AppointmentKind>(defaults.kind);
  const [format, setFormat] = useState<TrainingFormat>(defaults.trainingFormat);
  const [type, setType] = useState<TrainingType>(defaults.trainingType);
  const [people, setPeople] = useState<Client[]>([]);
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState<Dayjs | null>(null);
  const [time, setTime] = useState<Dayjs | null>(null);
  const [duration, setDuration] = useState(defaults.duration);
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<AppointmentStatus>("SCHEDULED");
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Reset the form every time the dialog opens with a new draft.
  useEffect(() => {
    if (!open) return;
    const w = draft.appointment;
    const start = w ? dayjs(w.start) : draft.start ?? roundToNextHalfHour(dayjs());
    const end = w ? dayjs(w.end) : draft.end;
    const ids = w ? w.clients.map((c) => c.id) : [draft.clientId];
    setKind(w?.kind ?? defaults.kind);
    setFormat(w?.trainingFormat ?? defaults.trainingFormat);
    setType(w?.trainingType ?? defaults.trainingType);
    setPeople(clients.filter((c) => ids.includes(c.id)));
    setDoctor(doctors.find((d) => d.id === w?.doctor?.id) ?? null);
    // A generated title is left blank so it follows the kind and type.
    setTitle(w && w.title !== defaultTitle(w.kind, w.trainingFormat, w.trainingType) ? w.title : "");
    setDate(start);
    setTime(start);
    setDuration(end ? end.diff(start, "minute") : defaults.duration);
    setLocation(w?.location ?? "");
    setNotes(w?.notes ?? "");
    setStatus(w?.status ?? "SCHEDULED");
    setError(null);
    setConflict(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, draft]);

  // Inactive clients and doctors are hidden unless they're already on this appointment.
  const options = useMemo(
    () => clients.filter((c) => c.active || people.some((x) => x.id === c.id)),
    [clients, people],
  );
  const doctorOptions = useMemo(
    () => doctors.filter((d) => d.active || d.id === doctor?.id),
    [doctors, doctor],
  );
  const durations = useMemo(
    () => (DURATIONS.includes(duration) ? DURATIONS : [...DURATIONS, duration].sort((a, b) => a - b)),
    [duration],
  );

  const start = date && time
    ? date.hour(time.hour()).minute(time.minute()).second(0).millisecond(0)
    : null;
  const end = start?.add(duration, "minute");
  const { min, max } = partyLimits(kind, format);
  const doctorRequired = kind === "DOCTOR_VISIT";
  const partyOk = people.length >= min && people.length <= max;
  const partyHelp =
    people.length > max ? `At most ${max} ${max === 1 ? "client" : "people"}. Remove ${people.length - max}.`
    : min > 1 ? `${people.length} selected, at least ${min} needed`
    : kind === "THERAPY" && people.length > USUAL_THERAPY_PEOPLE
      ? `${people.length} of ${max} places. More than the usual ${USUAL_THERAPY_PEOPLE} at the same time.`
    : max > 1 ? `${people.length} of ${max} places` : " ";
  const valid = partyOk && (!doctorRequired || !!doctor) && !!start && start.isValid() && duration > 0;

  const save = async (allowOverlap = false) => {
    if (!valid || !start || !end) return;
    setSaving(true);
    setError(null);
    setConflict(null);
    const body = {
      kind,
      clientIds: people.map((c) => c.id),
      doctorId: doctor?.id,
      ...(kind === "TRAINING" && { trainingFormat: format, trainingType: type }),
      title: title.trim() || undefined,
      start: start.format(),
      end: end.format(),
      location: location.trim() || undefined,
      notes: notes.trim() || undefined,
      status,
      allowOverlap,
    };
    try {
      const saved = editing ? await api.appointments.update(editing.id, body) : await api.appointments.create(body);
      p.onSaved(saved);
    } catch (e) {
      if (e instanceof ApiError && e.isConflict) setConflict(e.message);
      else setError(e instanceof ApiError ? e.message : "Could not reach the server");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!editing) return;
    try {
      await api.appointments.remove(editing.id);
      p.onDeleted(editing.id);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Delete failed");
    }
  };

  return (
    <Dialog open={open} onClose={p.onClose} fullWidth maxWidth="sm">
      <DialogTitle>{editing ? "Edit appointment" : "Schedule appointment"}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          {conflict && (
            <Alert severity="warning"
              action={<Button color="inherit" size="small" onClick={() => save(true)}>Save anyway</Button>}>
              {conflict}
            </Alert>
          )}

          <ToggleButtonGroup exclusive fullWidth size="small" value={kind} aria-label="Kind of appointment"
            onChange={(_, v: AppointmentKind | null) => v && setKind(v)}>
            {APPOINTMENT_KINDS.map((k) => (
              <ToggleButton key={k} value={k} sx={{
                textTransform: "none",
                "&.Mui-selected, &.Mui-selected:hover": { bgcolor: KIND_INFO[k].color, color: "#fff" },
              }}>
                {KIND_INFO[k].label}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>

          {kind === "TRAINING" && (
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField select label="Format" fullWidth value={format}
                onChange={(e) => setFormat(e.target.value as TrainingFormat)}>
                <MenuItem value="INDIVIDUAL">Individual (1–4 people)</MenuItem>
                <MenuItem value="GROUP">Group (3 or more)</MenuItem>
              </TextField>
              <TextField select label="Training type" fullWidth value={type}
                onChange={(e) => setType(e.target.value as TrainingType)}>
                {TRAINING_TYPES.map((t) => <MenuItem key={t} value={t}>{label(t)}</MenuItem>)}
              </TextField>
            </Stack>
          )}

          <Autocomplete
            multiple
            disableCloseOnSelect={max > 1}
            options={options}
            value={people}
            // With a single place, picking another client replaces the current one.
            onChange={(_, v) => setPeople(max === 1 ? v.slice(-1) : v)}
            getOptionLabel={(c) => c.fullName}
            getOptionKey={(c) => c.id}
            getOptionDisabled={(c) => max > 1 && people.length >= max && !people.some((x) => x.id === c.id)}
            isOptionEqualToValue={(a, b) => a.id === b.id}
            renderOption={({ key, ...props }, c) => (
              <Box component="li" key={key} {...props} sx={{ display: "flex", gap: 1.5 }}>
                <Avatar sx={{ bgcolor: c.color, width: 24, height: 24, fontSize: 12 }}>
                  {c.firstName[0]}{c.lastName[0]}
                </Avatar>
                {c.fullName}
              </Box>
            )}
            renderInput={(params) => (
              <TextField {...params} label={max === 1 ? "Client *" : "Clients *"} autoFocus={!draft.clientId && !editing}
                error={people.length > max} helperText={partyHelp} />
            )}
          />

          <Autocomplete
            options={doctorOptions}
            value={doctor}
            onChange={(_, v) => setDoctor(v)}
            groupBy={(d) => (d.external ? "External" : "In-house")}
            getOptionLabel={(d) => `${d.fullName}${d.specialty ? `, ${d.specialty}` : ""}`}
            getOptionKey={(d) => d.id}
            isOptionEqualToValue={(a, b) => a.id === b.id}
            noOptionsText="No doctors yet. Add them on the Doctors page."
            renderInput={(params) => (
              <TextField {...params} required={doctorRequired} label={doctorRequired ? "Doctor" : "Led by (optional)"}
                helperText={doctor?.external ? "External doctor" : doctorRequired ? "In-house or external" : "Used to catch double bookings"} />
            )}
          />

          <TextField label="Title (optional)" value={title}
            placeholder={defaultTitle(kind, format, type)} onChange={(e) => setTitle(e.target.value)} />

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <DatePicker label="Day" value={date} onChange={setDate}
              slotProps={{ textField: { fullWidth: true, required: true } }} />
            <TimePicker label="Start time" value={time} onChange={setTime} ampm={false}
              minutesStep={5} slotProps={{ textField: { fullWidth: true, required: true } }} />
            <TextField select label="Duration" fullWidth value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              helperText={end ? `Ends at ${end.format("HH:mm")}` : " "}>
              {durations.map((d) => <MenuItem key={d} value={d}>{d} min</MenuItem>)}
            </TextField>
          </Stack>

          <TextField label="Location" value={location} onChange={(e) => setLocation(e.target.value)}
            placeholder="Therapy room, gym, online…" />
          <TextField label="Notes / plan" multiline minRows={3} value={notes}
            onChange={(e) => setNotes(e.target.value)} />

          {editing && (
            <TextField select label="Status" value={status}
              onChange={(e) => setStatus(e.target.value as AppointmentStatus)}>
              {APPOINTMENT_STATUSES.map((s) => <MenuItem key={s} value={s}>{label(s)}</MenuItem>)}
            </TextField>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        {editing && (
          <Button color="error" startIcon={<DeleteIcon />} onClick={remove} sx={{ mr: "auto" }}>
            Delete
          </Button>
        )}
        <Button onClick={p.onClose}>Cancel</Button>
        <Button variant="contained" disabled={!valid} loading={saving} onClick={() => save(false)}>
          {editing ? "Save" : "Schedule"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

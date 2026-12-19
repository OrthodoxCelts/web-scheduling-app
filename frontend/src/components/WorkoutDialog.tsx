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
import Avatar from "@mui/material/Avatar";
import DeleteIcon from "@mui/icons-material/Delete";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { TimePicker } from "@mui/x-date-pickers/TimePicker";
import {
  ApiError, Client, Workout, WorkoutStatus, WorkoutType,
  WORKOUT_STATUSES, WORKOUT_TYPES, api, label,
} from "@/lib/api";

export interface WorkoutDraft {
  workout?: Workout;      // editing an existing workout
  clientId?: number;      // pre-selected client (e.g. after a drop)
  start?: Dayjs;
  end?: Dayjs;
}

interface Props {
  open: boolean;
  draft: WorkoutDraft;
  clients: Client[];
  defaultDuration: number;
  defaultType: WorkoutType;
  onClose: () => void;
  onSaved: (w: Workout) => void;
  onDeleted: (id: number) => void;
}

const DURATIONS = [30, 45, 60, 75, 90, 120];

const roundToNextHalfHour = (d: Dayjs) => {
  const m = d.minute();
  return d.second(0).millisecond(0).minute(m < 30 ? 30 : 0).add(m < 30 ? 0 : 1, "hour");
};

export default function WorkoutDialog(p: Props) {
  const { open, draft, clients } = p;
  const editing = draft.workout;

  const [client, setClient] = useState<Client | null>(null);
  const [type, setType] = useState<WorkoutType>(p.defaultType);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState<Dayjs | null>(null);
  const [time, setTime] = useState<Dayjs | null>(null);
  const [duration, setDuration] = useState(p.defaultDuration);
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<WorkoutStatus>("SCHEDULED");
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Reset the form every time the dialog opens with a new draft.
  useEffect(() => {
    if (!open) return;
    const w = draft.workout;
    const start = w ? dayjs(w.start) : draft.start ?? roundToNextHalfHour(dayjs());
    const end = w ? dayjs(w.end) : draft.end;
    setClient(clients.find((c) => c.id === (w?.clientId ?? draft.clientId)) ?? null);
    setType(w?.type ?? p.defaultType);
    setTitle(w?.title ?? "");
    setDate(start);
    setTime(start);
    setDuration(end ? end.diff(start, "minute") : p.defaultDuration);
    setLocation(w?.location ?? "");
    setNotes(w?.notes ?? "");
    setStatus(w?.status ?? "SCHEDULED");
    setError(null);
    setConflict(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, draft]);

  // Inactive clients are hidden unless they're already on this workout.
  const options = useMemo(
    () => clients.filter((c) => c.active || c.id === client?.id),
    [clients, client],
  );
  const durations = useMemo(
    () => (DURATIONS.includes(duration) ? DURATIONS : [...DURATIONS, duration].sort((a, b) => a - b)),
    [duration],
  );

  const start = date && time
    ? date.hour(time.hour()).minute(time.minute()).second(0).millisecond(0)
    : null;
  const end = start?.add(duration, "minute");
  const valid = !!client && !!start && start.isValid() && duration > 0;

  const save = async (allowOverlap = false) => {
    if (!valid || !start || !end || !client) return;
    setSaving(true);
    setError(null);
    const body = {
      clientId: client.id,
      type,
      title: title.trim() || undefined,
      start: start.format(),
      end: end.format(),
      location: location.trim() || undefined,
      notes: notes.trim() || undefined,
      status,
      allowOverlap,
    };
    try {
      const saved = editing ? await api.workouts.update(editing.id, body) : await api.workouts.create(body);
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
      await api.workouts.remove(editing.id);
      p.onDeleted(editing.id);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Delete failed");
    }
  };

  return (
    <Dialog open={open} onClose={p.onClose} fullWidth maxWidth="sm">
      <DialogTitle>{editing ? "Edit workout" : "Schedule workout"}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          {conflict && (
            <Alert severity="warning"
              action={<Button color="inherit" size="small" onClick={() => save(true)}>Save anyway</Button>}>
              {conflict}
            </Alert>
          )}

          <Autocomplete
            options={options}
            value={client}
            onChange={(_, v) => setClient(v)}
            getOptionLabel={(c) => c.fullName}
            isOptionEqualToValue={(a, b) => a.id === b.id}
            renderOption={({ key, ...props }, c) => (
              <Box component="li" key={key} {...props} sx={{ display: "flex", gap: 1.5 }}>
                <Avatar sx={{ bgcolor: c.color, width: 24, height: 24, fontSize: 12 }}>
                  {c.firstName[0]}{c.lastName[0]}
                </Avatar>
                {c.fullName}
              </Box>
            )}
            renderInput={(params) => <TextField {...params} label="Client" required autoFocus={!client} />}
          />

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField select label="Workout type" fullWidth value={type}
              onChange={(e) => setType(e.target.value as WorkoutType)}>
              {WORKOUT_TYPES.map((t) => <MenuItem key={t} value={t}>{label(t)}</MenuItem>)}
            </TextField>
            <TextField label="Title (optional)" fullWidth value={title}
              placeholder={`${label(type)} session`} onChange={(e) => setTitle(e.target.value)} />
          </Stack>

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
            placeholder="Gym, park, online…" />
          <TextField label="Notes / plan" multiline minRows={3} value={notes}
            onChange={(e) => setNotes(e.target.value)} />

          {editing && (
            <TextField select label="Status" value={status}
              onChange={(e) => setStatus(e.target.value as WorkoutStatus)}>
              {WORKOUT_STATUSES.map((s) => <MenuItem key={s} value={s}>{label(s)}</MenuItem>)}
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

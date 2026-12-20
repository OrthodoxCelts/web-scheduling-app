"use client";
import { useEffect, useRef, useState } from "react";
import { Draggable } from "@fullcalendar/interaction";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import InputAdornment from "@mui/material/InputAdornment";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Button from "@mui/material/Button";
import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";
import Tooltip from "@mui/material/Tooltip";
import SearchIcon from "@mui/icons-material/Search";
import DragIndicatorIcon from "@mui/icons-material/DragIndicator";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import {
  APPOINTMENT_KINDS, AppointmentKind, Client, KIND_INFO, TrainingFormat, TrainingType,
} from "@/lib/api";

export interface DropSettings {
  duration: number;
  kind: AppointmentKind;
  trainingFormat: TrainingFormat;
  trainingTypeId: number | null;
  quickDrop: boolean; // true: create immediately on drop; false: open the dialog pre-filled
}

interface Props {
  clients: Client[];
  trainingTypes: TrainingType[];
  settings: DropSettings;
  onSettingsChange: (s: DropSettings) => void;
  onAddClient: () => void;
}

/**
 * Lists active clients as draggable cards. Dropping one on the calendar
 * picks the client; the drop position picks the day and time.
 */
export default function ClientSidebar({ clients, trainingTypes, settings, onSettingsChange, onAddClient }: Props) {
  const listRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!listRef.current) return;
    const draggable = new Draggable(listRef.current, {
      itemSelector: ".client-draggable",
      eventData: (el) => ({
        title: el.dataset.name,
        backgroundColor: el.dataset.color,
        borderColor: el.dataset.color,
        duration: { minutes: settingsRef.current.duration },
        create: false, // we persist via the API, then refetch
      }),
    });
    return () => draggable.destroy();
  }, []);

  const q = query.trim().toLowerCase();
  const visible = clients.filter((c) => c.active && (!q || c.fullName.toLowerCase().includes(q)));

  return (
    <Paper variant="outlined" sx={{ p: 2, display: "flex", flexDirection: "column", gap: 2, height: "100%" }}>
      <Box>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>Clients</Typography>
        <Typography variant="body2" color="text.secondary">
          Drag a client onto the calendar to schedule an appointment at that day and time.
        </Typography>
      </Box>

      <TextField size="small" placeholder="Find client" value={query} onChange={(e) => setQuery(e.target.value)}
        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> } }} />

      <Box ref={listRef} sx={{ flex: 1, overflowY: "auto", minHeight: 120 }}>
        <Stack spacing={1}>
          {visible.map((c) => (
            <Box key={c.id} className="client-draggable"
              data-client-id={c.id} data-name={c.fullName} data-color={c.color}
              sx={{
                display: "flex", alignItems: "center", gap: 1.5, p: 1, borderRadius: 2,
                border: "1px solid", borderColor: "divider", borderLeft: `4px solid ${c.color}`,
                bgcolor: "background.paper", cursor: "grab", userSelect: "none",
                "&:hover": { boxShadow: 2 }, "&:active": { cursor: "grabbing" },
              }}>
              <Avatar sx={{ bgcolor: c.color, width: 28, height: 28, fontSize: 12 }}>
                {c.firstName[0]}{c.lastName[0]}
              </Avatar>
              <Typography variant="body2" sx={{ flex: 1 }} noWrap>{c.fullName}</Typography>
              <DragIndicatorIcon fontSize="small" color="action" />
            </Box>
          ))}
          {visible.length === 0 && (
            <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", py: 2 }}>
              {clients.length === 0 ? "No clients yet." : "No matching clients."}
            </Typography>
          )}
        </Stack>
      </Box>

      <Button variant="outlined" startIcon={<PersonAddIcon />} onClick={onAddClient}>New client</Button>

      <Divider />
      <Typography variant="subtitle2">When dropping a client</Typography>
      <TextField select size="small" label="Appointment" fullWidth value={settings.kind}
        onChange={(e) => onSettingsChange({ ...settings, kind: e.target.value as AppointmentKind })}>
        {APPOINTMENT_KINDS.map((k) => <MenuItem key={k} value={k}>{KIND_INFO[k].label}</MenuItem>)}
      </TextField>
      {settings.kind === "TRAINING" && (
        <Stack direction="row" spacing={1}>
          <TextField select size="small" label="Format" fullWidth value={settings.trainingFormat}
            onChange={(e) => onSettingsChange({ ...settings, trainingFormat: e.target.value as TrainingFormat })}>
            <MenuItem value="INDIVIDUAL">Individual</MenuItem>
            <MenuItem value="GROUP">Group</MenuItem>
          </TextField>
          <TextField select size="small" label="Type" fullWidth value={settings.trainingTypeId ?? ""}
            onChange={(e) => onSettingsChange({ ...settings, trainingTypeId: Number(e.target.value) })}>
            {trainingTypes.filter((t) => t.active).map((t) => <MenuItem key={t.id} value={t.id}>{t.name}</MenuItem>)}
          </TextField>
        </Stack>
      )}
      <TextField select size="small" label="Duration" fullWidth value={settings.duration}
        onChange={(e) => onSettingsChange({ ...settings, duration: Number(e.target.value) })}>
        {[30, 45, 60, 75, 90, 120].map((d) => <MenuItem key={d} value={d}>{d} min</MenuItem>)}
      </TextField>
      <Tooltip title="Off: a pre-filled form opens so you can review details before saving. Doctor's appointments always open the form, because they need a doctor.">
        <FormControlLabel
          control={<Switch checked={settings.quickDrop}
            onChange={(e) => onSettingsChange({ ...settings, quickDrop: e.target.checked })} />}
          label="Save instantly on drop" />
      </Tooltip>
    </Paper>
  );
}

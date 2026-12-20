"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import dayjs from "dayjs";
import type FullCalendar from "@fullcalendar/react";
import type { EventDropArg } from "@fullcalendar/core";
import type { EventResizeDoneArg } from "@fullcalendar/interaction";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Paper from "@mui/material/Paper";
import Fab from "@mui/material/Fab";
import Tooltip from "@mui/material/Tooltip";
import Chip from "@mui/material/Chip";
import Typography from "@mui/material/Typography";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import AddIcon from "@mui/icons-material/Add";
import {
  APPOINTMENT_KINDS, ApiError, Appointment, AppointmentKind, Client, ColorBy, Doctor, KIND_COLOR, TrainingType, api,
} from "@/lib/api";
import { clientNames } from "@/lib/i18n";
import SchedulerCalendar from "@/components/SchedulerCalendar";
import ClientSidebar, { DropSettings } from "@/components/ClientSidebar";
import AppointmentDialog, { AppointmentDraft } from "@/components/AppointmentDialog";
import KindIcon from "@/components/KindIcon";
import ClientDialog from "@/components/ClientDialog";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useI18n } from "@/components/I18n";
import { useNotify } from "@/components/Notifier";

/** Hour used when a client is dropped on a whole day (month view). */
const DEFAULT_HOUR = 9;

/** One calendar row. A selection this short counts as a click, not a chosen length. */
const SLOT_MINUTES = 30;

/** Appointments turn to Done as time passes, so an open calendar is refreshed this often. */
const REFRESH_MS = 60_000;

const COLOR_BY_KEY = "calendar-color-by";

interface PendingConflict {
  message: string;
  proceed: () => Promise<void>;
  cancel?: () => void;
}

export default function CalendarPage() {
  const { t } = useI18n();
  const notify = useNotify();
  const calendarRef = useRef<FullCalendar>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [settings, setSettings] = useState<DropSettings>({
    duration: 60, kind: "THERAPY", trainingFormat: "INDIVIDUAL", trainingTypeId: null, quickDrop: true,
  });
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [trainingTypes, setTrainingTypes] = useState<TrainingType[]>([]);
  const [kinds, setKinds] = useState<AppointmentKind[]>(APPOINTMENT_KINDS);
  const [colorBy, setColorBy] = useState<ColorBy>("leader");
  const [draft, setDraft] = useState<AppointmentDraft>({});
  const [appointmentOpen, setAppointmentOpen] = useState(false);
  const [clientOpen, setClientOpen] = useState(false);
  const [conflict, setConflict] = useState<PendingConflict | null>(null);

  const refetch = () => calendarRef.current?.getApi().refetchEvents();

  const loadClients = useCallback(() => {
    api.clients.list().then(setClients).catch(() => notify(t.errors.loadClients, "error"));
  }, [notify, t]);

  useEffect(loadClients, [loadClients]);

  useEffect(() => {
    api.doctors.list().then(setDoctors).catch(() => notify(t.errors.loadDoctors, "error"));
  }, [notify, t]);

  useEffect(() => {
    api.trainingTypes.list().then((types) => {
      setTrainingTypes(types);
      // Start with the active type that was created first.
      const ids = types.filter((type) => type.active).map((type) => type.id);
      if (ids.length > 0) setSettings((s) => ({ ...s, trainingTypeId: s.trainingTypeId ?? Math.min(...ids) }));
    }).catch(() => notify(t.errors.loadTrainingTypes, "error"));
  }, [notify, t]);

  useEffect(() => {
    calendarRef.current?.getApi().refetchEvents();
  }, [kinds, colorBy]);

  useEffect(() => {
    const timer = setInterval(() => calendarRef.current?.getApi().refetchEvents(), REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  // Read after mounting: the server can't know this browser's choice.
  useEffect(() => {
    if (localStorage.getItem(COLOR_BY_KEY) === "client") setColorBy("client");
  }, []);

  const changeColorBy = (v: ColorBy) => {
    setColorBy(v);
    localStorage.setItem(COLOR_BY_KEY, v);
  };

  const toggleKind = (k: AppointmentKind) =>
    setKinds((ks) => (ks.includes(k) ? ks.filter((x) => x !== k) : [...ks, k]));

  const openDialog = (d: AppointmentDraft) => {
    setDraft(d);
    setAppointmentOpen(true);
  };

  /** Runs an API call; on a double-booking (409) asks whether to proceed anyway. */
  const withConflictCheck = async (
    call: (allowOverlap: boolean) => Promise<unknown>,
    successMsg: string,
    onCancel?: () => void,
  ) => {
    try {
      await call(false);
      notify(successMsg);
      refetch();
    } catch (e) {
      if (e instanceof ApiError && e.isConflict) {
        setConflict({
          message: e.message,
          proceed: async () => {
            await call(true);
            notify(successMsg);
            refetch();
          },
          cancel: onCancel,
        });
      } else {
        onCancel?.();
        notify(e instanceof ApiError ? e.message : t.errors.server, "error");
      }
    }
  };

  // Client dragged from the sidebar onto a day/time slot.
  const handleDropClient = (clientId: number, date: Date, allDay: boolean) => {
    const start = allDay ? dayjs(date).hour(DEFAULT_HOUR).minute(0) : dayjs(date);
    const end = start.add(settings.duration, "minute");
    const { kind, trainingFormat, trainingTypeId } = settings;
    // A doctor's appointment needs a doctor, who is chosen in the form. So is a missing training type.
    if (!settings.quickDrop || kind === "DOCTOR_VISIT" || (kind === "TRAINING" && !trainingTypeId)) {
      openDialog({ clientId, start, end });
      return;
    }
    const client = clients.find((c) => c.id === clientId);
    withConflictCheck(
      (allowOverlap) =>
        api.appointments.create({
          kind, clientIds: [clientId], start: start.format(), end: end.format(), allowOverlap,
          ...(kind === "TRAINING" && { trainingFormat, trainingTypeId: trainingTypeId ?? undefined }),
        }),
      t.calendar.scheduled(client?.fullName, t.dateTime(start)),
    );
  };

  // Click on an empty slot: open the form with the default duration. Drag over a longer range: use that range.
  const handleSelectRange = (s: Date, e: Date, allDay: boolean) => {
    const start = allDay ? dayjs(s).hour(DEFAULT_HOUR).minute(0) : dayjs(s);
    const isClick = dayjs(e).diff(s, "minute") <= SLOT_MINUTES;
    const end = allDay || isClick ? start.add(settings.duration, "minute") : dayjs(e);
    openDialog({ start, end });
  };

  // Existing appointment dragged to another slot or resized.
  const handleAppointmentMoved = (info: EventDropArg | EventResizeDoneArg) => {
    const w = info.event.extendedProps.appointment as Appointment;
    const start = dayjs(info.event.start!);
    const end = info.event.end ? dayjs(info.event.end) : start.add(dayjs(w.end).diff(w.start, "minute"), "minute");
    withConflictCheck(
      (allowOverlap) => api.appointments.reschedule(w.id, start.format(), end.format(), allowOverlap),
      t.calendar.moved(clientNames(t, w), t.dateTime(start)),
      info.revert,
    );
  };

  return (
    <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{
      height: { xs: "calc(100dvh - 72px)", sm: "calc(100dvh - 96px)" }, minHeight: 560,
    }}>
      {/* Dragging clients needs the list and the calendar side by side; smaller screens tap the calendar or +. */}
      <Box sx={{ width: 280, flexShrink: 0, display: { xs: "none", md: "block" } }}>
        <ClientSidebar clients={clients} trainingTypes={trainingTypes} settings={settings} onSettingsChange={setSettings}
          onAddClient={() => setClientOpen(true)} />
      </Box>

      <Paper variant="outlined" sx={{
        flex: 1, minWidth: 0, p: { xs: 1, sm: 2 }, display: "flex", flexDirection: "column", gap: 1.5,
      }}>
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap", alignItems: "center" }}>
          <Stack direction="row" spacing={1} useFlexGap sx={{
            alignItems: "center", maxWidth: "100%", flexWrap: { sm: "wrap" }, overflowX: "auto",
            "& > *": { flexShrink: 0 },
          }}>
            <Typography variant="body2" color="text.secondary">{t.calendar.showAppointments}</Typography>
            {APPOINTMENT_KINDS.map((k) => {
              const on = kinds.includes(k);
              return (
                <Chip key={k} size="small" label={t.kind[k]} onClick={() => toggleKind(k)}
                  icon={<KindIcon kind={k} />} aria-pressed={on} variant={on ? "filled" : "outlined"}
                  sx={{
                    color: on ? "#fff" : KIND_COLOR[k], borderColor: KIND_COLOR[k],
                    "& .MuiChip-icon": { color: "inherit" },
                    "&, &:hover, &.Mui-focusVisible": { bgcolor: on ? KIND_COLOR[k] : "transparent" },
                  }} />
              );
            })}
          </Stack>
          <Box sx={{ flexGrow: 1, display: { xs: "none", sm: "block" } }} />
          <Typography variant="body2" color="text.secondary">{t.calendar.colorBy}</Typography>
          <ToggleButtonGroup exclusive size="small" color="primary" value={colorBy} aria-label={t.calendar.colorByLabel}
            onChange={(_, v: ColorBy | null) => v && changeColorBy(v)}>
            <ToggleButton value="leader" sx={{ textTransform: "none", py: 0.25 }}>{t.calendar.leader}</ToggleButton>
            <ToggleButton value="client" sx={{ textTransform: "none", py: 0.25 }}>{t.calendar.client}</ToggleButton>
          </ToggleButtonGroup>
        </Stack>
        {colorBy === "leader" && (
          <Stack direction="row" useFlexGap sx={{
            flexWrap: { sm: "wrap" }, columnGap: 2, rowGap: 0.5, overflowX: "auto", flexShrink: 0, whiteSpace: "nowrap",
          }}>
            {doctors.filter((d) => d.active).map((d) => (
              <Stack key={d.id} direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: d.color }} />
                <Typography variant="caption">{d.fullName}</Typography>
              </Stack>
            ))}
          </Stack>
        )}
        <Box sx={{ flex: 1, minHeight: 0 }}>
          <SchedulerCalendar
            kinds={kinds}
            colorBy={colorBy}
            ref={calendarRef}
            onDropClient={handleDropClient}
            onSelectRange={handleSelectRange}
            onAppointmentClick={(appointment) => openDialog({ appointment })}
            onAppointmentMoved={handleAppointmentMoved}
            onLoadError={() => notify(t.errors.loadAppointments, "error")}
          />
        </Box>
      </Paper>

      <Tooltip title={t.calendar.scheduleAppointment}>
        <Fab color="secondary" aria-label={t.calendar.scheduleAppointment} onClick={() => openDialog({})}
          sx={{ position: "fixed", right: { xs: 16, sm: 24 }, bottom: { xs: 16, sm: 24 }, zIndex: 10 }}>
          <AddIcon />
        </Fab>
      </Tooltip>

      <AppointmentDialog
        open={appointmentOpen}
        draft={draft}
        clients={clients}
        doctors={doctors}
        trainingTypes={trainingTypes}
        defaults={settings}
        onClose={() => setAppointmentOpen(false)}
        onSaved={(w, another) => {
          if (!another) setAppointmentOpen(false);
          const message = draft.appointment ? t.calendar.updated : t.calendar.scheduled;
          notify(message(clientNames(t, w), t.dateTime(dayjs(w.start))));
          refetch();
        }}
        onDeleted={() => {
          setAppointmentOpen(false);
          notify(t.calendar.appointmentDeleted);
          refetch();
        }}
      />

      <ClientDialog open={clientOpen} usedColors={clients.map((c) => c.color)} onClose={() => setClientOpen(false)}
        onSaved={(c) => {
          setClientOpen(false);
          notify(t.calendar.clientAdded(c.fullName));
          loadClients();
        }} />

      <ConfirmDialog
        open={!!conflict}
        title={t.calendar.doubleBooking}
        message={t.calendar.scheduleAnywayQuestion(conflict?.message ?? "")}
        confirmLabel={t.calendar.scheduleAnyway}
        onConfirm={async () => {
          const c = conflict;
          setConflict(null);
          try {
            await c?.proceed();
          } catch (e) {
            c?.cancel?.();
            notify(e instanceof ApiError ? e.message : t.errors.save, "error");
          }
        }}
        onCancel={() => {
          conflict?.cancel?.();
          setConflict(null);
        }}
      />
    </Stack>
  );
}

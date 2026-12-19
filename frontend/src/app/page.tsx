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
import AddIcon from "@mui/icons-material/Add";
import { ApiError, Client, Workout, api } from "@/lib/api";
import SchedulerCalendar from "@/components/SchedulerCalendar";
import ClientSidebar, { DropSettings } from "@/components/ClientSidebar";
import WorkoutDialog, { WorkoutDraft } from "@/components/WorkoutDialog";
import ClientDialog from "@/components/ClientDialog";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useNotify } from "@/components/Notifier";

/** Hour used when a client is dropped on a whole day (month view). */
const DEFAULT_HOUR = 9;

interface PendingConflict {
  message: string;
  proceed: () => Promise<void>;
  cancel?: () => void;
}

export default function CalendarPage() {
  const notify = useNotify();
  const calendarRef = useRef<FullCalendar>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [settings, setSettings] = useState<DropSettings>({ duration: 60, type: "STRENGTH", quickDrop: false });
  const [draft, setDraft] = useState<WorkoutDraft>({});
  const [workoutOpen, setWorkoutOpen] = useState(false);
  const [clientOpen, setClientOpen] = useState(false);
  const [conflict, setConflict] = useState<PendingConflict | null>(null);

  const refetch = () => calendarRef.current?.getApi().refetchEvents();

  const loadClients = useCallback(() => {
    api.clients.list().then(setClients).catch(() => notify("Could not load clients", "error"));
  }, [notify]);

  useEffect(loadClients, [loadClients]);

  const openDialog = (d: WorkoutDraft) => {
    setDraft(d);
    setWorkoutOpen(true);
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
        notify(e instanceof ApiError ? e.message : "Could not reach the server", "error");
      }
    }
  };

  // Client dragged from the sidebar onto a day/time slot.
  const handleDropClient = (clientId: number, date: Date, allDay: boolean) => {
    const start = allDay ? dayjs(date).hour(DEFAULT_HOUR).minute(0) : dayjs(date);
    const end = start.add(settings.duration, "minute");
    if (!settings.quickDrop) {
      openDialog({ clientId, start, end });
      return;
    }
    const client = clients.find((c) => c.id === clientId);
    withConflictCheck(
      (allowOverlap) =>
        api.workouts.create({
          clientId, type: settings.type, start: start.format(), end: end.format(), allowOverlap,
        }),
      `Scheduled ${client?.fullName ?? "workout"} on ${start.format("ddd D MMM, HH:mm")}`,
    );
  };

  // Click or drag over empty slots: open the form with that time range.
  const handleSelectRange = (s: Date, e: Date, allDay: boolean) => {
    const start = allDay ? dayjs(s).hour(DEFAULT_HOUR).minute(0) : dayjs(s);
    const end = allDay ? start.add(settings.duration, "minute") : dayjs(e);
    openDialog({ start, end });
  };

  // Existing workout dragged to another slot or resized.
  const handleWorkoutMoved = (info: EventDropArg | EventResizeDoneArg) => {
    const w = info.event.extendedProps.workout as Workout;
    const start = dayjs(info.event.start!);
    const end = info.event.end ? dayjs(info.event.end) : start.add(dayjs(w.end).diff(w.start, "minute"), "minute");
    withConflictCheck(
      (allowOverlap) => api.workouts.reschedule(w.id, start.format(), end.format(), allowOverlap),
      `${w.clientName} moved to ${start.format("ddd D MMM, HH:mm")}`,
      info.revert,
    );
  };

  return (
    <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ height: { md: "calc(100vh - 96px)" } }}>
      <Box sx={{ width: { md: 280 }, flexShrink: 0 }}>
        <ClientSidebar clients={clients} settings={settings} onSettingsChange={setSettings}
          onAddClient={() => setClientOpen(true)} />
      </Box>

      <Paper variant="outlined" sx={{ flex: 1, p: 2, minHeight: 600, position: "relative" }}>
        <SchedulerCalendar
          ref={calendarRef}
          onDropClient={handleDropClient}
          onSelectRange={handleSelectRange}
          onWorkoutClick={(workout) => openDialog({ workout })}
          onWorkoutMoved={handleWorkoutMoved}
          onLoadError={() => notify("Could not load workouts", "error")}
        />
      </Paper>

      <Tooltip title="Schedule a workout">
        <Fab color="secondary" aria-label="schedule workout" onClick={() => openDialog({})}
          sx={{ position: "fixed", right: 24, bottom: 24, zIndex: 10 }}>
          <AddIcon />
        </Fab>
      </Tooltip>

      <WorkoutDialog
        open={workoutOpen}
        draft={draft}
        clients={clients}
        defaultDuration={settings.duration}
        defaultType={settings.type}
        onClose={() => setWorkoutOpen(false)}
        onSaved={(w) => {
          setWorkoutOpen(false);
          notify(`${draft.workout ? "Updated" : "Scheduled"} ${w.clientName} on ${dayjs(w.start).format("ddd D MMM, HH:mm")}`);
          refetch();
        }}
        onDeleted={() => {
          setWorkoutOpen(false);
          notify("Workout deleted");
          refetch();
        }}
      />

      <ClientDialog open={clientOpen} onClose={() => setClientOpen(false)}
        onSaved={(c) => {
          setClientOpen(false);
          notify(`${c.fullName} added`);
          loadClients();
        }} />

      <ConfirmDialog
        open={!!conflict}
        title="Double booking"
        message={`${conflict?.message ?? ""}. Schedule anyway?`}
        confirmLabel="Schedule anyway"
        onConfirm={async () => {
          const c = conflict;
          setConflict(null);
          try {
            await c?.proceed();
          } catch (e) {
            c?.cancel?.();
            notify(e instanceof ApiError ? e.message : "Save failed", "error");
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

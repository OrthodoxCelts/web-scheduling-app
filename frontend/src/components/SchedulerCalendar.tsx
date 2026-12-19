"use client";
import { forwardRef, useRef } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin, { DropArg } from "@fullcalendar/interaction";
import type {
  DateSelectArg, EventClickArg, EventContentArg, EventDropArg, EventSourceFuncArg,
} from "@fullcalendar/core";
import type { EventResizeDoneArg } from "@fullcalendar/interaction";
import Box from "@mui/material/Box";
import { Workout, api, label } from "@/lib/api";

interface Props {
  onDropClient: (clientId: number, date: Date, allDay: boolean) => void;
  onSelectRange: (start: Date, end: Date, allDay: boolean) => void;
  onWorkoutClick: (w: Workout) => void;
  onWorkoutMoved: (info: EventDropArg | EventResizeDoneArg) => void;
  onLoadError: () => void;
}

function renderEvent(arg: EventContentArg) {
  const w = arg.event.extendedProps.workout as Workout | undefined;
  if (!w) {
    // Drag preview of a client coming from the sidebar.
    return <Box sx={{ px: 0.5, fontSize: 12 }}><b>{arg.timeText}</b> {arg.event.title}</Box>;
  }
  return (
    <Box sx={{ overflow: "hidden", px: 0.5, lineHeight: 1.25, fontSize: 12 }}>
      <b>{arg.timeText}</b> {w.clientName}
      {arg.view.type !== "dayGridMonth" && (
        <Box sx={{ opacity: 0.9 }}>{w.title !== `${label(w.type)} session` ? w.title : label(w.type)}</Box>
      )}
    </Box>
  );
}

const SchedulerCalendar = forwardRef<FullCalendar, Props>(function SchedulerCalendar(props, ref) {
  // FullCalendar can keep the callbacks it was first given; read the latest props through a ref
  // so handlers always see current state (e.g. the sidebar's drop settings).
  const latest = useRef(props);
  latest.current = props;
  const p = {
    onDropClient: (...a: Parameters<Props["onDropClient"]>) => latest.current.onDropClient(...a),
    onSelectRange: (...a: Parameters<Props["onSelectRange"]>) => latest.current.onSelectRange(...a),
    onWorkoutClick: (...a: Parameters<Props["onWorkoutClick"]>) => latest.current.onWorkoutClick(...a),
    onWorkoutMoved: (...a: Parameters<Props["onWorkoutMoved"]>) => latest.current.onWorkoutMoved(...a),
    onLoadError: () => latest.current.onLoadError(),
  };
  const loadEvents = (info: EventSourceFuncArg) =>
    api.workouts.list(info.start, info.end).then(
      (ws) =>
        ws.map((w) => ({
          id: String(w.id),
          title: w.clientName,
          start: w.start,
          end: w.end,
          backgroundColor: w.clientColor,
          borderColor: w.clientColor,
          classNames: [`status-${w.status.toLowerCase()}`],
          extendedProps: { workout: w },
        })),
      (e) => {
        p.onLoadError();
        throw e;
      },
    );

  return (
    <Box sx={{
      height: "100%",
      "& .fc": { fontFamily: "inherit" },
      "& .fc .fc-button-primary": { bgcolor: "primary.main", borderColor: "primary.main", textTransform: "capitalize" },
      "& .fc .fc-button-primary:not(:disabled).fc-button-active": { bgcolor: "primary.dark" },
      "& .fc .fc-toolbar-title": { fontSize: "1.25rem", fontWeight: 600 },
      "& .fc-event": { cursor: "pointer" },
      "& .status-cancelled": { opacity: 0.45, textDecoration: "line-through" },
      "& .status-completed": { opacity: 0.75 },
      "& .status-no_show": { opacity: 0.6, backgroundImage: "repeating-linear-gradient(45deg, transparent 0 6px, rgba(255,255,255,.35) 6px 12px)" },
    }}>
      <FullCalendar
        ref={ref}
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView="timeGridWeek"
        headerToolbar={{ left: "prev,next today", center: "title", right: "dayGridMonth,timeGridWeek,timeGridDay" }}
        buttonText={{ today: "Today", month: "Month", week: "Week", day: "Day" }}
        height="100%"
        firstDay={1}
        allDaySlot={false}
        slotMinTime="06:00:00"
        slotMaxTime="22:00:00"
        scrollTime="08:00:00"
        slotDuration="00:30:00"
        snapDuration="00:15:00"
        eventTimeFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
        slotLabelFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
        nowIndicator
        editable
        droppable
        selectable
        selectMirror
        dayMaxEvents
        events={loadEvents}
        eventContent={renderEvent}
        drop={(info: DropArg) =>
          p.onDropClient(Number(info.draggedEl.dataset.clientId), info.date, info.allDay)}
        select={(info: DateSelectArg) => {
          info.view.calendar.unselect();
          p.onSelectRange(info.start, info.end, info.allDay);
        }}
        eventClick={(info: EventClickArg) => p.onWorkoutClick(info.event.extendedProps.workout as Workout)}
        eventDrop={p.onWorkoutMoved}
        eventResize={p.onWorkoutMoved}
      />
    </Box>
  );
});

export default SchedulerCalendar;

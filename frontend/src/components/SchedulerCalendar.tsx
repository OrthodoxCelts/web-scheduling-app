"use client";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin, { DateClickArg, DropArg } from "@fullcalendar/interaction";
import type {
  DateSelectArg, EventClickArg, EventContentArg, EventDropArg, EventSourceFuncArg, LocaleInput,
} from "@fullcalendar/core";
import type { EventResizeDoneArg } from "@fullcalendar/interaction";
import Box from "@mui/material/Box";
import { Appointment, AppointmentKind, ColorBy, KIND_COLOR, api, appointmentColor, textOn } from "@/lib/api";
import { LOCALE, Messages, clientNames, displayTitle } from "@/lib/i18n";
import { useI18n } from "@/components/I18n";
import KindIcon from "@/components/KindIcon";
import { usePhone } from "@/components/usePhone";

interface Props {
  /** Only these kinds are shown. */
  kinds: AppointmentKind[];
  colorBy: ColorBy;
  onDropClient: (clientId: number, date: Date, allDay: boolean) => void;
  onSelectRange: (start: Date, end: Date, allDay: boolean) => void;
  onAppointmentClick: (w: Appointment) => void;
  onAppointmentMoved: (info: EventDropArg | EventResizeDoneArg) => void;
  onLoadError: () => void;
}

function renderEvent(t: Messages, arg: EventContentArg) {
  const a = arg.event.extendedProps.appointment as Appointment | undefined;
  if (!a) {
    // Drag preview of a client coming from the sidebar.
    return <Box sx={{ px: 0.5, fontSize: 12 }}><b>{arg.timeText}</b> {arg.event.title}</Box>;
  }
  const doctor = a.doctor && `${a.doctor.fullName}${a.doctor.external ? ` (${t.calendar.external})` : ""}`;
  const led = doctor && `${t.role[a.doctor!.role]}: ${doctor}`;
  const tooltip = [
    `${arg.timeText} ${displayTitle(t, a)}`, clientNames(t, a, Infinity), led, a.location,
    t.calendar.statusLine(t.status[a.status]),
  ].filter(Boolean).join("\n");
  return (
    <Box title={tooltip} sx={{ overflow: "hidden", px: 0.5, lineHeight: 1.25, fontSize: 12, width: "100%", height: "100%" }}>
      {/* White badge, so the icon is readable on every calendar color. */}
      <Box component="span" sx={{
        display: "inline-flex", p: "2px", mr: 0.5, borderRadius: "50%", bgcolor: "#fff", verticalAlign: "middle",
      }}>
        <KindIcon kind={a.kind} titleAccess={t.kind[a.kind]}
          sx={{ fontSize: 12, color: KIND_COLOR[a.kind] }} />
      </Box>
      <Box component="span" sx={{ display: "inline-flex", gap: "2px", mr: 0.5 }}>
        {a.clients.slice(0, 4).map((c) => (
          <Box key={c.id} component="span"
            sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: c.color, border: "1px solid #fff" }} />
        ))}
      </Box>
      <b>{a.status === "COMPLETED" && "✓ "}{arg.timeText}</b> {clientNames(t, a)}
      {arg.view.type !== "dayGridMonth" && (
        <>
          <Box sx={{ opacity: 0.9 }}>{displayTitle(t, a)}</Box>
          {doctor && <Box sx={{ opacity: 0.9 }}>{doctor}</Box>}
        </>
      )}
    </Box>
  );
}

/** Our own rather than FullCalendar's "sr", which formats dates in Cyrillic. */
const calendarLocale = (code: string, { calendar: c }: Messages): LocaleInput => {
  const units: Record<string, string> = { day: c.day, week: c.week, month: c.month };
  // FullCalendar passes the English name of the view's unit as the second argument.
  const unit = (_: string, name: string) => units[name] ?? c.day;
  return {
    code,
    buttonText: { today: c.today, month: c.month, week: c.week, day: c.day },
    buttonHints: {
      prev: (text: string, name: string) => c.previous(unit(text, name)),
      next: (text: string, name: string) => c.next(unit(text, name)),
      today: c.today,
    },
    viewHint: (text: string) => c.view(text),
    navLinkHint: (date: string) => c.goTo(date),
    moreLinkText: (n: number) => c.more(n),
    moreLinkHint: (n: number) => c.moreHint(n),
    closeHint: c.close,
  };
};

const SchedulerCalendar = forwardRef<FullCalendar, Props>(function SchedulerCalendar(props, ref) {
  // FullCalendar can keep the callbacks it was first given; read the latest props through a ref
  // so handlers always see current state (e.g. the sidebar's drop settings).
  const { language, t } = useI18n();
  const phone = usePhone();
  const locale = useMemo(() => calendarLocale(LOCALE[language], t), [language, t]);
  const eventContent = useCallback((arg: EventContentArg) => renderEvent(t, arg), [t]);
  const calendar = useRef<FullCalendar>(null);
  useImperativeHandle(ref, () => calendar.current!);

  // Seven days don't fit on a phone. Also runs when a phone is rotated.
  useEffect(() => {
    // FullCalendar can't change view while React is still applying effects.
    queueMicrotask(() => {
      const api = calendar.current?.getApi();
      if (phone && api?.view.type === "timeGridWeek") api.changeView("timeGridDay", new Date());
      else if (!phone && api?.view.type === "timeGridThreeDay") api.changeView("timeGridWeek");
    });
  }, [phone]);

  const latest = useRef({ ...props, t });
  latest.current = { ...props, t };
  const p = {
    onDropClient: (...a: Parameters<Props["onDropClient"]>) => latest.current.onDropClient(...a),
    onSelectRange: (...a: Parameters<Props["onSelectRange"]>) => latest.current.onSelectRange(...a),
    onAppointmentClick: (...a: Parameters<Props["onAppointmentClick"]>) => latest.current.onAppointmentClick(...a),
    onAppointmentMoved: (...a: Parameters<Props["onAppointmentMoved"]>) => latest.current.onAppointmentMoved(...a),
  };
  // Stable identity: a new function would make FullCalendar drop and reload all events on every render.
  const loadEvents = useCallback((info: EventSourceFuncArg) =>
    api.appointments.list(info.start, info.end).then(
      (list) =>
        list.filter((a) => latest.current.kinds.includes(a.kind)).map((a) => {
          const color = appointmentColor(a, latest.current.colorBy);
          return {
            id: String(a.id),
            title: clientNames(latest.current.t, a),
            start: a.start,
            end: a.end,
            backgroundColor: color,
            borderColor: color,
            textColor: textOn(color),
            classNames: [`status-${a.status.toLowerCase()}`],
            extendedProps: { appointment: a },
          };
        }),
      (e) => {
        latest.current.onLoadError();
        throw e;
      },
    ), []);

  return (
    <Box sx={{
      height: "100%",
      "& .fc": { fontFamily: "inherit" },
      "& .fc .fc-button-primary": { bgcolor: "primary.main", borderColor: "primary.main", textTransform: "capitalize" },
      "& .fc .fc-button-primary:not(:disabled).fc-button-active": { bgcolor: "primary.dark" },
      "& .fc .fc-toolbar-title": { fontSize: "1.25rem", fontWeight: 600 },
      "& .fc .fc-header-toolbar": {
        "@media (max-width: 599.95px)": {
          flexWrap: "wrap", rowGap: 1, mb: 1,
          "& .fc-toolbar-chunk:nth-of-type(2)": { order: -1, width: "100%", textAlign: "center" },
          "& .fc-toolbar-title": { fontSize: "1.05rem" },
          "& .fc-button": { fontSize: "0.85rem", px: 1.25 },
        },
      },
      "& .fc-event": { cursor: "pointer" },
      // Month view: filled blocks like the other views, so the color is visible.
      "& .fc-daygrid-event": { overflow: "hidden" },
      "& .status-cancelled": { opacity: 0.45, textDecoration: "line-through" },
      "& .status-completed": { opacity: 0.75 },
      "& .status-no_show": { opacity: 0.6, backgroundImage: "repeating-linear-gradient(45deg, transparent 0 6px, rgba(255,255,255,.35) 6px 12px)" },
    }}>
      <FullCalendar
        ref={calendar}
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView="timeGridWeek"
        headerToolbar={{
          left: "prev,next today", center: "title",
          right: phone ? "dayGridMonth,timeGridThreeDay,timeGridDay" : "dayGridMonth,timeGridWeek,timeGridDay",
        }}
        views={{ timeGridThreeDay: { type: "timeGrid", duration: { days: 3 }, buttonText: t.calendar.threeDays } }}
        navLinks // tapping a day's number opens that day
        longPressDelay={400} // touch: hold an appointment to drag it, or empty time to select a range
        locale={locale}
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
        eventDisplay="block"
        slotEventOverlap={false} // parallel appointments sit side by side
        events={loadEvents}
        eventContent={eventContent}
        drop={(info: DropArg) =>
          p.onDropClient(Number(info.draggedEl.dataset.clientId), info.date, info.allDay)}
        select={(info: DateSelectArg) => {
          info.view.calendar.unselect();
          p.onSelectRange(info.start, info.end, info.allDay);
        }}
        dateClick={(info: DateClickArg) => {
          // A mouse click already arrives through select; a tap doesn't.
          if (info.jsEvent.type.startsWith("touch")) p.onSelectRange(info.date, info.date, info.allDay);
        }}
        eventClick={(info: EventClickArg) => p.onAppointmentClick(info.event.extendedProps.appointment as Appointment)}
        eventDrop={p.onAppointmentMoved}
        eventResize={p.onAppointmentMoved}
      />
    </Box>
  );
});

export default SchedulerCalendar;

"use client";
import "temporal-polyfill/global";
import FullCalendar from "@fullcalendar/react";
import classicThemePlugin from "@fullcalendar/react/themes/classic";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import listPlugin from "@fullcalendar/react/list";
import esLocale from "@fullcalendar/react/locales/es";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/classic/theme.css";
import "@fullcalendar/react/themes/classic/palette.css";

export function CalendarView({ events, initialDate }: { events: { id: string; title: string; start: string; url: string; color: string }[]; initialDate: string }) {
  return (
    <div className="text-sm">
      <FullCalendar
        plugins={[classicThemePlugin, dayGridPlugin, listPlugin]}
        initialView="dayGridMonth"
        initialDate={initialDate}
        locale={esLocale}
        timeZone="America/La_Paz"
        headerToolbar={{ start: "prev,next today", center: "title", end: "dayGridMonth,listYear" }}
        buttons={{ listYear: { text: "Lista" } }}
        events={events}
        eventTimeFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
        height="auto"
      />
    </div>
  );
}

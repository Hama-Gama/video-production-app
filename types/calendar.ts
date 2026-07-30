// types/calendar.ts

export type CalendarEventType = 'shooting_day' | 'milestone' | 'task_deadline';

export interface CalendarEvent {
  id: string;
  title: string;
  event_date: string; // YYYY-MM-DD
  event_type: CalendarEventType;
  language: string | null;
  partner_id: string | null;
  lat: number | null;
  lon: number | null;
  location_name: string | null;
}

export interface CalendarEventWithPartner extends CalendarEvent {
  partner: { id: string; full_name: string } | null;
}

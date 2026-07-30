// app/(admin)/calendar/page.tsx
import { ShootingCalendar } from '@/components/calendar/ShootingCalendar';

export default function CalendarPage() {
  return (
    <div className="mx-auto max-w-5xl p-6">
      <ShootingCalendar />
    </div>
  );
}

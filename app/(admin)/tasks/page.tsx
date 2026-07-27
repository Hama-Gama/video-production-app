// app/(admin)/tasks/page.tsx
import { SmartSortList } from '@/components/tasks/SmartSortList';

export default function TasksPage() {
  return (
    <div className="mx-auto max-w-3xl p-6">
      <SmartSortList />
    </div>
  );
}

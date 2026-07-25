// app/(admin)/scenes/page.tsx
import { SceneMatrixTable } from '@/components/scenes/SceneMatrixTable';

export default function ScenesPage() {
  return (
    <div className="mx-auto max-w-6xl p-6">
      <SceneMatrixTable />
    </div>
  );
}

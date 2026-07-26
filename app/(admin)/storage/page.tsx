// app/(admin)/storage/page.tsx
import { CameraProfileManager } from '@/components/storage/CameraProfileManager';
import { AudioProfileManager } from '@/components/storage/AudioProfileManager';
import { StorageCalculatorWidget } from '@/components/storage/StorageCalculatorWidget';
import { ShootingDayStorageForm } from '@/components/storage/ShootingDayStorageForm';
import { ProjectStorageSummary } from '@/components/storage/ProjectStorageSummary';

export default function StoragePage() {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 p-6">
      <h1 className="text-xl font-semibold">Расчёт объёма хранения</h1>
      <CameraProfileManager />
      <AudioProfileManager />
      <StorageCalculatorWidget />
      <ShootingDayStorageForm />
      <ProjectStorageSummary />
    </div>
  );
}

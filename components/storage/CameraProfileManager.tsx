// components/storage/CameraProfileManager.tsx
'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Trash2, Plus } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useCameraProfiles } from '@/lib/hooks/useCameraProfiles';
import { createCameraProfile, deleteCameraProfile } from '@/app/(admin)/storage/actions';

export function CameraProfileManager() {
  const { data: profiles, isLoading } = useCameraProfiles();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['camera-profiles'] });
  }

  async function handleDelete(id: string) {
    const result = await deleteCameraProfile(id);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success('Профиль удалён');
    invalidate();
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Профили камеры/кодека</CardTitle>
        <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
          <Plus className="mr-1.5 h-4 w-4" /> Добавить
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {isLoading && <p className="text-sm text-muted-foreground">Загрузка…</p>}
        {!isLoading && (!profiles || profiles.length === 0) && (
          <p className="text-sm text-muted-foreground">
            Профилей пока нет. Добавьте камеру, разрешение, fps, кодек и битрейт (Мбит/с, не МБ/с!) —
            эти цифры лучше сверить с документацией камеры для конкретных настроек сжатия.
          </p>
        )}
        {profiles?.map((p) => (
          <div key={p.id} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
            <div>
              <span className="font-medium">{p.camera_model}</span>{' '}
              <span className="text-muted-foreground">
                · {p.resolution} {p.fps}fps · {p.codec} · {p.bitrate_mbps} Мбит/с
              </span>
            </div>
            <Button size="icon" variant="ghost" onClick={() => handleDelete(p.id)}>
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        ))}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Новый профиль камеры</DialogTitle>
          </DialogHeader>
          <CameraProfileForm
            onDone={() => {
              setOpen(false);
              invalidate();
            }}
          />
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function CameraProfileForm({ onDone }: { onDone: () => void }) {
  const [cameraModel, setCameraModel] = useState('');
  const [resolution, setResolution] = useState('');
  const [fps, setFps] = useState('');
  const [codec, setCodec] = useState('');
  const [bitrate, setBitrate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!cameraModel.trim() || !resolution.trim() || !codec.trim() || !fps || !bitrate) {
      toast.error('Заполните все поля');
      return;
    }
    setSubmitting(true);
    const result = await createCameraProfile({
      camera_model: cameraModel.trim(),
      resolution: resolution.trim(),
      fps: Number(fps),
      codec: codec.trim(),
      bitrate_mbps: Number(bitrate),
      notes: null,
    });
    setSubmitting(false);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success('Профиль добавлен');
    onDone();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label>Модель камеры</Label>
          <Input value={cameraModel} onChange={(e) => setCameraModel(e.target.value)} placeholder="Sony FX3" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Разрешение</Label>
          <Input value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder="4K" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>FPS</Label>
          <Input type="number" value={fps} onChange={(e) => setFps(e.target.value)} placeholder="120" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Кодек</Label>
          <Input value={codec} onChange={(e) => setCodec(e.target.value)} placeholder="H.265" />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Битрейт, Мбит/с</Label>
        <Input type="number" value={bitrate} onChange={(e) => setBitrate(e.target.value)} placeholder="200" />
        <p className="text-xs text-muted-foreground">
          Приблизительно — сверьте с документацией камеры для точного значения при этом разрешении/fps/кодеке.
        </p>
      </div>
      <DialogFooter>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Сохраняем…' : 'Добавить профиль'}
        </Button>
      </DialogFooter>
    </form>
  );
}

// components/storage/AudioProfileManager.tsx
'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Trash2, Plus, ChevronDown, ChevronUp } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useAudioProfiles } from '@/lib/hooks/useAudioProfiles';
import { createAudioProfile, deleteAudioProfile } from '@/app/(admin)/storage/actions';

// Схлопнуто по умолчанию — по словам пользователя, аудио-расчёт нужен
// "очень редко", не стоит занимать место на экране наравне с видео-профилями.
export function AudioProfileManager() {
  const [expanded, setExpanded] = useState(false);
  const { data: profiles, isLoading } = useAudioProfiles();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['audio-profiles'] });
  }

  async function handleDelete(id: string) {
    const result = await deleteAudioProfile(id);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success('Профиль удалён');
    invalidate();
  }

  return (
    <Card>
      <CardHeader
        className="flex flex-row items-center justify-between cursor-pointer"
        onClick={() => setExpanded((v) => !v)}
      >
        <CardTitle className="flex items-center gap-2 text-base">
          Профили аудио (опционально)
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </CardTitle>
        {expanded && (
          <Button
            size="sm"
            variant="outline"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(true);
            }}
          >
            <Plus className="mr-1.5 h-4 w-4" /> Добавить
          </Button>
        )}
      </CardHeader>
      {expanded && (
        <CardContent className="flex flex-col gap-2">
          {isLoading && <p className="text-sm text-muted-foreground">Загрузка…</p>}
          {!isLoading && (!profiles || profiles.length === 0) && (
            <p className="text-sm text-muted-foreground">
              Нужно, только если хотите отдельно считать объём под аудио-рекордер
              (например, при мультитрековой записи звука отдельно от камеры).
            </p>
          )}
          {profiles?.map((p) => (
            <div key={p.id} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
              <div>
                <span className="font-medium">{p.recorder_model}</span>
                {p.mic_model && <span className="text-muted-foreground"> · {p.mic_model}</span>}
                <span className="text-muted-foreground"> · {p.bitrate_mbps} Мбит/с</span>
              </div>
              <Button size="icon" variant="ghost" onClick={() => handleDelete(p.id)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))}
        </CardContent>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Новый аудио-профиль</DialogTitle>
          </DialogHeader>
          <AudioProfileForm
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

function AudioProfileForm({ onDone }: { onDone: () => void }) {
  const [recorderModel, setRecorderModel] = useState('');
  const [micModel, setMicModel] = useState('');
  const [bitrate, setBitrate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!recorderModel.trim() || !bitrate) {
      toast.error('Укажите модель рекордера и битрейт');
      return;
    }
    setSubmitting(true);
    const result = await createAudioProfile({
      recorder_model: recorderModel.trim(),
      mic_model: micModel.trim() || null,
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
      <div className="flex flex-col gap-1.5">
        <Label>Модель рекордера</Label>
        <Input value={recorderModel} onChange={(e) => setRecorderModel(e.target.value)} placeholder="Zoom F6" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Модель микрофона (необязательно)</Label>
        <Input value={micModel} onChange={(e) => setMicModel(e.target.value)} placeholder="Sennheiser MKH416" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Битрейт, Мбит/с</Label>
        <Input type="number" value={bitrate} onChange={(e) => setBitrate(e.target.value)} placeholder="4.6" />
      </div>
      <DialogFooter>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Сохраняем…' : 'Добавить профиль'}
        </Button>
      </DialogFooter>
    </form>
  );
}

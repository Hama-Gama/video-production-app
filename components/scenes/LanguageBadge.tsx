// components/scenes/SceneMatrixTable.tsx
'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { LanguageBadge } from './LanguageBadge';
import { useSceneMatrix, useInvalidateSceneMatrix } from '@/lib/hooks/useSceneMatrix';
import { useTeamMembersLite } from '@/lib/hooks/useTeamMembersLite';
import { useLanguages } from '@/lib/hooks/useLanguages';
import { createScene, upsertSceneVersion } from '@/app/(admin)/scenes/actions';
import type { SceneWithVersions } from '@/types/scene';

const NO_PARTNER_VALUE = '__none__';

export function SceneMatrixTable() {
  const { data: scenes, isLoading, isError } = useSceneMatrix();
  const { data: languages, isLoading: languagesLoading } = useLanguages();
  const { data: teamMembers } = useTeamMembersLite();
  const invalidate = useInvalidateSceneMatrix();

  const [newSceneOpen, setNewSceneOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<{
    scene: SceneWithVersions;
    language: string;
  } | null>(null);

  if (isLoading || languagesLoading) {
    return (
      <div className="flex flex-col gap-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  if (isError) {
    return <p className="text-sm text-destructive">Не удалось загрузить сцены. Обновите страницу.</p>;
  }

  if (!languages || languages.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
        В проекте не настроено ни одного языка — добавьте хотя бы один в таблицу{' '}
        <code className="font-mono">languages</code>, прежде чем работать со сценами.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Сценарная матрица</h2>
        <Button size="sm" onClick={() => setNewSceneOpen(true)}>
          <Plus className="mr-1.5 h-4 w-4" />
          Добавить сцену
        </Button>
      </div>

      {!scenes || scenes.length === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          Сцен пока нет — добавьте первую, чтобы начать собирать матрицу.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[140px]">Сцена</TableHead>
                {languages.map((lang) => (
                  <TableHead key={lang.code} className="min-w-[220px]">
                    <div className="flex items-center gap-1.5">
                      <LanguageBadge code={lang.code} />
                      <span className="text-xs font-normal text-muted-foreground">{lang.label}</span>
                    </div>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {scenes.map((scene) => (
                <TableRow key={scene.id}>
                  <TableCell className="align-top">
                    <div className="font-medium">{scene.code}</div>
                    {scene.location_note && (
                      <div className="text-xs text-muted-foreground">{scene.location_note}</div>
                    )}
                  </TableCell>

                  {languages.map((lang) => {
                    const version = scene.versions.find((v) => v.language === lang.code);
                    return (
                      <TableCell key={lang.code} className="align-top">
                        <button
                          type="button"
                          onClick={() => setEditTarget({ scene, language: lang.code })}
                          className="group flex w-full flex-col items-start gap-1 rounded-md p-1.5 text-left transition-colors hover:bg-muted"
                        >
                          <span className="flex items-center gap-1.5 text-sm">
                            {version?.partner ? (
                              version.partner.full_name_confirmed || version.partner.full_name
                            ) : (
                              <span className="text-muted-foreground">Партнёр не назначен</span>
                            )}
                            <Pencil className="h-3 w-3 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                          </span>
                          {version?.text_content && (
                            <span className="line-clamp-2 text-xs text-muted-foreground">
                              {version.text_content}
                            </span>
                          )}
                        </button>
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Диалог: новая сцена */}
      <Dialog open={newSceneOpen} onOpenChange={setNewSceneOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Новая сцена</DialogTitle>
          </DialogHeader>
          <NewSceneForm
            nextOrderIndex={(scenes?.length ?? 0) + 1}
            onDone={() => {
              setNewSceneOpen(false);
              invalidate();
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Диалог: языковая версия сцены (текст + партнёр) */}
      <Dialog open={editTarget !== null} onOpenChange={(open) => !open && setEditTarget(null)}>
        <DialogContent>
          {editTarget && (
            <SceneVersionForm
              scene={editTarget.scene}
              language={editTarget.language}
              teamMembers={teamMembers ?? []}
              onDone={() => {
                setEditTarget(null);
                invalidate();
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function NewSceneForm({
  nextOrderIndex,
  onDone,
}: {
  nextOrderIndex: number;
  onDone: () => void;
}) {
  const [code, setCode] = useState('');
  const [locationNote, setLocationNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) {
      toast.error('Укажите номер/код сцены');
      return;
    }

    setSubmitting(true);
    const result = await createScene({
      code: code.trim(),
      location_note: locationNote.trim() || null,
      order_index: nextOrderIndex,
    });
    setSubmitting(false);

    if (result.error) {
      toast.error(result.error);
      return;
    }

    toast.success(`Сцена ${code} добавлена`);
    onDone();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="scene-code">Номер/код сцены</Label>
        <Input
          id="scene-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="12A"
          autoFocus
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="scene-location">Локация (необязательно)</Label>
        <Input
          id="scene-location"
          value={locationNote}
          onChange={(e) => setLocationNote(e.target.value)}
          placeholder="Кок-Жайлау, склон"
        />
      </div>
      <DialogFooter>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Сохраняем…' : 'Добавить сцену'}
        </Button>
      </DialogFooter>
    </form>
  );
}

function SceneVersionForm({
  scene,
  language,
  teamMembers,
  onDone,
}: {
  scene: SceneWithVersions;
  language: string;
  teamMembers: { id: string; full_name: string }[];
  onDone: () => void;
}) {
  const existing = scene.versions.find((v) => v.language === language);

  const [textContent, setTextContent] = useState(existing?.text_content ?? '');
  const [partnerId, setPartnerId] = useState(existing?.partner_id ?? NO_PARTNER_VALUE);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);

    const result = await upsertSceneVersion({
      scene_id: scene.id,
      language,
      text_content: textContent.trim() || null,
      partner_id: partnerId === NO_PARTNER_VALUE ? null : partnerId,
    });

    setSubmitting(false);

    if (result.error) {
      toast.error(result.error);
      return;
    }

    toast.success(`${scene.code} · ${language} сохранено`);
    onDone();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          {scene.code} · <LanguageBadge code={language} />
        </DialogTitle>
      </DialogHeader>

      <div className="flex flex-col gap-1.5">
        <Label>Партнёр по сцене</Label>
        <Select value={partnerId} onValueChange={setPartnerId}>
          <SelectTrigger>
            <SelectValue placeholder="Без партнёра" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_PARTNER_VALUE}>Без партнёра</SelectItem>
            {teamMembers.map((member) => (
              <SelectItem key={member.id} value={member.id}>
                {member.full_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="scene-text">Текст/реплики ({language})</Label>
        <Textarea
          id="scene-text"
          value={textContent}
          onChange={(e) => setTextContent(e.target.value)}
          rows={8}
          placeholder={`Локализованный текст сцены на ${language}...`}
        />
      </div>

      <DialogFooter>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Сохраняем…' : 'Сохранить'}
        </Button>
      </DialogFooter>
    </form>
  );
}

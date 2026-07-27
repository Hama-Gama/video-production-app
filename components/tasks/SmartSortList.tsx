// components/tasks/SmartSortList.tsx
'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useSmartSortTasks } from '@/lib/hooks/useSmartSortTasks';
import { createTask, updateTaskStatus, deleteTask } from '@/app/(admin)/tasks/actions';

const STATUS_LABELS: Record<string, string> = {
  open: 'Открыта',
  in_progress: 'В работе',
  done: 'Готово',
};

export function SmartSortList() {
  const { data: tasks, isLoading } = useSmartSortTasks();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['smart-sort-tasks'] });
  }

  async function handleStatusChange(id: string, status: string) {
    const result = await updateTaskStatus(id, status as 'open' | 'in_progress' | 'done');
    if (result.error) {
      toast.error(result.error);
      return;
    }
    invalidate();
  }

  async function handleDelete(id: string) {
    const result = await deleteTask(id);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success('Задача удалена');
    invalidate();
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    );
  }

  // v_tasks_smart_sort уже отфильтровал status <> 'done' на уровне view,
  // поэтому bottleneck-алерт всегда только про реально открытые задачи.
  const bottlenecks = tasks?.filter((t) => t.is_critical_bottleneck) ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Smart To-Do</h2>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="mr-1.5 h-4 w-4" /> Добавить задачу
        </Button>
      </div>

      {bottlenecks.length > 0 && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardHeader className="flex-row items-center gap-2 space-y-0 pb-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" />
            <CardTitle className="text-sm font-medium text-destructive">
              {bottlenecks.length} {bottlenecks.length === 1 ? 'критическая задача' : 'критических задачи'}
              {' '}— высокий импакт и дедлайн в ближайшие 3 дня
            </CardTitle>
          </CardHeader>
        </Card>
      )}

      {!tasks || tasks.length === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          Задач пока нет — добавьте первую.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {tasks.map((task) => (
            <Card key={task.id} className={task.is_critical_bottleneck ? 'border-destructive/50' : undefined}>
              <CardContent className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-medium">{task.title}</p>
                    {task.is_critical_bottleneck && (
                      <Badge variant="destructive" className="shrink-0 text-[10px]">
                        <AlertTriangle className="mr-1 h-3 w-3" /> Bottleneck
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Импакт {task.impact}/5 · {task.effort_hours} ч
                    {task.deadline && ` · дедлайн ${task.deadline}`} · score {task.priority_score.toFixed(1)}
                  </p>
                </div>

                <Select value={task.status} onValueChange={(v) => handleStatusChange(task.id, v)}>
                  <SelectTrigger className="w-36 shrink-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(STATUS_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Button size="icon" variant="ghost" onClick={() => handleDelete(task.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Новая задача</DialogTitle>
          </DialogHeader>
          <NewTaskForm
            onDone={() => {
              setOpen(false);
              invalidate();
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function NewTaskForm({ onDone }: { onDone: () => void }) {
  const [title, setTitle] = useState('');
  const [impact, setImpact] = useState('3');
  const [effortHours, setEffortHours] = useState('2');
  const [deadline, setDeadline] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Укажите название');
      return;
    }

    setSubmitting(true);
    const result = await createTask({
      title: title.trim(),
      impact: Number(impact),
      effort_hours: Number(effortHours),
      deadline: deadline || null,
    });
    setSubmitting(false);

    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success('Задача добавлена');
    onDone();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label>Название</Label>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Забронировать локацию" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label>Импакт (1-5)</Label>
          <Select value={impact} onValueChange={setImpact}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[1, 2, 3, 4, 5].map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Трудозатраты, часы</Label>
          <Input type="number" value={effortHours} onChange={(e) => setEffortHours(e.target.value)} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Дедлайн (необязательно)</Label>
        <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
      </div>
      <DialogFooter>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Сохраняем…' : 'Добавить'}
        </Button>
      </DialogFooter>
    </form>
  );
}

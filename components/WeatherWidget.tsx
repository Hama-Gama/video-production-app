// components/WeatherWidget.tsx
'use client';

import { Sun, Cloud, CloudRain, CloudSnow, CloudFog, CloudLightning, Wind, Sunrise, Sunset } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useWeather } from '@/lib/hooks/useWeather';
import type { WeatherCondition } from '@/lib/weather';
import { cn } from '@/lib/utils';

interface WeatherWidgetProps {
  lat: number | null | undefined;
  lon: number | null | undefined;
  date: string | null | undefined; // YYYY-MM-DD
  locationName?: string | null;
  eventId?: string | null;
  /** compact — узкая плашка для шапки Call Sheet / карточки в календаре.
   *  full — расширенная карточка (например, отдельная страница дня). */
  variant?: 'compact' | 'full';
  className?: string;
}

const CONDITION_ICON: Record<WeatherCondition, typeof Sun> = {
  clear: Sun,
  cloudy: Cloud,
  fog: CloudFog,
  rain: CloudRain,
  snow: CloudSnow,
  storm: CloudLightning,
};

const CONDITION_LABEL: Record<WeatherCondition, string> = {
  clear: 'Ясно',
  cloudy: 'Облачно',
  fog: 'Туман',
  rain: 'Дождь',
  snow: 'Снег',
  storm: 'Гроза',
};

function formatTime(iso: string | null): string | null {
  if (!iso) return null;
  // sunrise/sunset приходят уже в локальной TZ локации (timezone=auto на бэкенде),
  // поэтому просто берём часы:минуты как есть, без доп. конвертации.
  const match = iso.match(/T(\d{2}:\d{2})/);
  return match ? match[1] : null;
}

export function WeatherWidget({
  lat,
  lon,
  date,
  locationName,
  eventId,
  variant = 'compact',
  className,
}: WeatherWidgetProps) {
  const { data, isLoading, isError } = useWeather({ lat, lon, date, locationName, eventId });

  if (lat == null || lon == null || !date) {
    return (
      <div className={cn('text-xs text-muted-foreground', className)}>
        Координаты локации не указаны
      </div>
    );
  }

  if (isLoading) {
    return <Skeleton className={cn('h-10 w-40 rounded-lg', className)} />;
  }

  if (isError || !data) {
    return (
      <div className={cn('text-xs text-muted-foreground', className)}>
        Погода временно недоступна
      </div>
    );
  }

  if (!data.forecastAvailable) {
    return (
      <div className={cn('text-xs text-muted-foreground', className)}>
        {data.message}
      </div>
    );
  }

  const Icon = CONDITION_ICON[data.condition];
  const worstWarningLevel = data.warnings.reduce<'info' | 'warning' | 'danger' | null>(
    (worst, w) => {
      const rank = { info: 0, warning: 1, danger: 2 } as const;
      if (!worst || rank[w.level] > rank[worst]) return w.level;
      return worst;
    },
    null
  );

  const sunriseTime = formatTime(data.sunrise);
  const sunsetTime = formatTime(data.sunset);

  if (variant === 'compact') {
    return (
      <div className={cn('flex items-center gap-2 rounded-lg border bg-card px-3 py-1.5', className)}>
        <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
        <span className="text-sm font-medium tabular-nums">
          {Math.round(data.tempMinC)}° / {Math.round(data.tempMaxC)}°C
        </span>
        <span className="hidden text-xs text-muted-foreground sm:inline">
          {CONDITION_LABEL[data.condition]}
        </span>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <Wind className="h-3 w-3" /> {Math.round(data.windSpeedMaxKmh)} км/ч
        </span>
        {worstWarningLevel && (
          <Badge
            variant={worstWarningLevel === 'danger' ? 'destructive' : 'secondary'}
            className="text-[10px]"
          >
            {data.warnings.length} предупр.
          </Badge>
        )}
      </div>
    );
  }

  return (
    <Card className={className}>
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">
              {data.locationName ?? 'Точка съёмки'} · {data.date}
            </p>
            <p className="text-2xl font-semibold tabular-nums">
              {Math.round(data.tempMinC)}° / {Math.round(data.tempMaxC)}°C
            </p>
            <p className="text-sm text-muted-foreground">{CONDITION_LABEL[data.condition]}</p>
          </div>
          <Icon className="h-10 w-10 text-muted-foreground" />
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Wind className="h-3.5 w-3.5" /> ветер до {Math.round(data.windSpeedMaxKmh)} км/ч
          </span>
          <span>осадки: {data.precipitationSumMm.toFixed(1)} мм</span>
          {sunriseTime && (
            <span className="flex items-center gap-1">
              <Sunrise className="h-3.5 w-3.5" /> {sunriseTime}
            </span>
          )}
          {sunsetTime && (
            <span className="flex items-center gap-1">
              <Sunset className="h-3.5 w-3.5" /> {sunsetTime}
            </span>
          )}
          {data.source === 'cache' && <span>· данные из офлайн-кэша</span>}
        </div>

        {data.warnings.length > 0 && (
          <div className="flex flex-col gap-1.5">
            {data.warnings.map((w, i) => (
              <Badge
                key={i}
                variant={w.level === 'danger' ? 'destructive' : 'secondary'}
                className="w-fit font-normal"
              >
                {w.message}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

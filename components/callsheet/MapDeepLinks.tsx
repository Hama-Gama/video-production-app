// components/callsheet/MapDeepLinks.tsx
import { MapPin } from 'lucide-react';
import { generateMapDeepLinks } from '@/lib/maps/generateDeepLinks';

interface MapDeepLinksProps {
  lat: number;
  lon: number;
  locationName?: string | null;
}

export function MapDeepLinks({ lat, lon, locationName }: MapDeepLinksProps) {
  const { twoGisUrl, yandexUrl } = generateMapDeepLinks(lat, lon);

  return (
    <div className="flex flex-col gap-2 rounded-lg border p-3">
      <div className="flex items-center gap-1.5 text-sm font-medium">
        <MapPin className="h-4 w-4 text-muted-foreground" />
        {locationName || 'Локация съёмки'}
      </div>
      <div className="flex gap-2">
        <a
          href={twoGisUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 rounded-md border px-3 py-2 text-center text-sm font-medium hover:bg-accent"
        >
          Открыть в 2GIS
        </a>
        <a
          href={yandexUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 rounded-md border px-3 py-2 text-center text-sm font-medium hover:bg-accent"
        >
          Открыть в Yandex Maps
        </a>
      </div>
    </div>
  );
}
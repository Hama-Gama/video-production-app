// lib/maps/generateDeepLinks.ts

export interface MapDeepLinks {
  twoGisUrl: string;
  yandexUrl: string;
}

// Форматы deep-линков не зафиксированы официальным стабильным контрактом —
// оба сервиса меняли схему ссылок в прошлом. Рабочие на данный момент;
// если что-то перестанет открываться — свериться с актуальной
// документацией 2GIS/Yandex Maps, а не считать эти строки высеченными в камне.
export function generateMapDeepLinks(lat: number, lon: number): MapDeepLinks {
  return {
    twoGisUrl: `https://2gis.kz/geo/${lon},${lat}`,
    yandexUrl: `https://yandex.ru/maps/?pt=${lon},${lat}&z=16&l=map`,
  };
}

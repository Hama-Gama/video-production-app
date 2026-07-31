// lib/offline/db.ts
// Прикладной офлайн-слой поверх IndexedDB (через idb). Отдельно от Workbox/service
// worker'а (см. next.config.ts) — здесь версионируемые данные с бизнес-логикой
// (сцены, календарь, погода), а не "слепой" HTTP-кэш.
//
// ⚠️ Требует установки пакета: npm install idb (см. раздел 2 PROJECT_SPEC —
// упомянут в командах установки, но в текущем package.json физически отсутствует).
'use client';

import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { CalendarEventWithPartner } from '@/types/calendar';
import type { SceneWithVersions } from '@/types/scene';
import type { WeatherResponse } from '@/lib/weather';

interface CachedEntry<T> {
  data: T;
  cachedAt: string; // ISO — для UI ("синхронизировано в 14:32") и будущей инвалидации
}

interface OfflineDBSchema extends DBSchema {
  calendarEvents: {
    key: string; // всегда 'all' — кэшируем весь список одним блоком, см. useCalendarEvents.ts
    value: CachedEntry<CalendarEventWithPartner[]>;
  };
  scenes: {
    key: string; // 'all'
    value: CachedEntry<SceneWithVersions[]>;
  };
  weatherSnapshots: {
    key: string; // eventId
    value: CachedEntry<WeatherResponse>;
  };
  callSheets: {
    key: string; // eventId — тип совпадает с /api/callsheets/[eventId]/route.ts
    value: CachedEntry<CalendarEventWithPartner>;
  };
}

const DB_NAME = 'showreel-offline';
const DB_VERSION = 1;
const ALL_KEY = 'all';

let dbPromise: Promise<IDBPDatabase<OfflineDBSchema>> | null = null;

function getDB() {
  if (typeof window === 'undefined') {
    // Хуки, которые дёргают эти функции, всегда 'use client' — но на всякий
    // случай явная ошибка лучше тихого падения при SSR/RSC-вызове.
    throw new Error('lib/offline/db.ts можно использовать только на клиенте');
  }
  if (!dbPromise) {
    dbPromise = openDB<OfflineDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('calendarEvents')) {
          db.createObjectStore('calendarEvents');
        }
        if (!db.objectStoreNames.contains('scenes')) {
          db.createObjectStore('scenes');
        }
        if (!db.objectStoreNames.contains('weatherSnapshots')) {
          db.createObjectStore('weatherSnapshots');
        }
        if (!db.objectStoreNames.contains('callSheets')) {
          db.createObjectStore('callSheets');
        }
      },
    });
  }
  return dbPromise;
}

function now(): string {
  return new Date().toISOString();
}

// ---------- calendarEvents ----------

export async function cacheCalendarEvents(
  data: CalendarEventWithPartner[]
): Promise<void> {
  const db = await getDB();
  await db.put('calendarEvents', { data, cachedAt: now() }, ALL_KEY);
}

export async function getCachedCalendarEvents(): Promise<
  CachedEntry<CalendarEventWithPartner[]> | undefined
> {
  const db = await getDB();
  return db.get('calendarEvents', ALL_KEY);
}

// ---------- scenes ----------

export async function cacheScenes(data: SceneWithVersions[]): Promise<void> {
  const db = await getDB();
  await db.put('scenes', { data, cachedAt: now() }, ALL_KEY);
}

export async function getCachedScenes(): Promise<
  CachedEntry<SceneWithVersions[]> | undefined
> {
  const db = await getDB();
  return db.get('scenes', ALL_KEY);
}

// ---------- weatherSnapshots ----------
// Ключ — eventId. Дополняет серверный кэш weather_snapshots (раздел 4.6 спеки):
// тот работает, пока жив хоть какой-то интернет до /api/weather; этот — когда
// сети нет вообще и сам fetch до бэкенда не проходит.

export async function cacheWeather(
  eventId: string,
  data: WeatherResponse
): Promise<void> {
  const db = await getDB();
  await db.put('weatherSnapshots', { data, cachedAt: now() }, eventId);
}

export async function getCachedWeather(
  eventId: string
): Promise<CachedEntry<WeatherResponse> | undefined> {
  const db = await getDB();
  return db.get('weatherSnapshots', eventId);
}

// ---------- callSheets ----------
// Проактивная синхронизация: в отличие от scenes/calendarEvents (кэшируются
// автоматически при каждом успешном запросе), колл-шиты пишутся явно —
// см. CallSheetOfflineSync.tsx, который дёргает cacheCallSheet() при монтировании
// CallSheetMobileView. Это позволяет участнику "положить в кэш" конкретные дни
// съёмок заранее, ещё на wifi, а не полагаться только на то, что страница уже
// была открыта (HTML и так переживёт офлайн через NetworkFirst в next.config.ts —
// этот стор даёт управляемый список и явную метку времени синхронизации).

export async function cacheCallSheet(
  eventId: string,
  data: CalendarEventWithPartner
): Promise<void> {
  const db = await getDB();
  await db.put('callSheets', { data, cachedAt: now() }, eventId);
}

export async function getCachedCallSheet(
  eventId: string
): Promise<CachedEntry<CalendarEventWithPartner> | undefined> {
  const db = await getDB();
  return db.get('callSheets', eventId);
}

// Для будущего экрана "Доступно офлайн" (не входит в скоуп Дня 14, задел на будущее).
export async function listCachedCallSheets(): Promise<
  CachedEntry<CalendarEventWithPartner>[]
> {
  const db = await getDB();
  return db.getAll('callSheets');
}

// ---------- служебное ----------

export async function clearOfflineCache(): Promise<void> {
  const db = await getDB();
  await Promise.all([
    db.clear('calendarEvents'),
    db.clear('scenes'),
    db.clear('weatherSnapshots'),
    db.clear('callSheets'),
  ]);
}

// components/providers.tsx
'use client';

import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';

export function Providers({ children }: { children: React.ReactNode }) {
  // useState гарантирует, что QueryClient создаётся один раз на клиенте,
  // а не при каждом ререндере — иначе кэш будет сбрасываться постоянно.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    // attribute="class" — потому что globals.css переключает тему через
    // @custom-variant dark (&:is(.dark *)), т.е. класс .dark на <html>,
    // а не data-атрибут. defaultTheme="dark" — ночные смены (раздел 1 спеки:
    // тёмный режим "критично для ночных смен"), но enableSystem оставлен,
    // чтобы днём на препродакшене можно было переключиться на светлую.
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      disableTransitionOnChange
    >
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ThemeProvider>
  );
}

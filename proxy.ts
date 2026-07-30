// proxy.ts
// В Next.js 16 Middleware переименован в Proxy — функциональность та же,
// файл лежит в корне проекта (у нас нет src/), рядом с папкой app/.
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// Задачи:
// 1. Продлевать (refresh) сессию Supabase Auth на каждый запрос — без этого
//    токен админа тихо протухнет и Server Actions начнут падать по RLS.
// 2. Закрывать доступ в (admin)-сегмент для незалогиненных — редирект на /login.
//    /invite/[token] (member-flow) сюда не относится, он публичный по дизайну.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAdminRoute =
    request.nextUrl.pathname.startsWith('/scenes') ||
    request.nextUrl.pathname.startsWith('/team') ||
    request.nextUrl.pathname.startsWith('/budget') ||
    request.nextUrl.pathname.startsWith('/tasks') ||
    request.nextUrl.pathname.startsWith('/callsheets') ||
    request.nextUrl.pathname.startsWith('/storage') ||
    request.nextUrl.pathname.startsWith('/calendar');

  if (isAdminRoute && !user) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirectTo', request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  // Не трогаем статику и публичный member-flow (/invite/[token]) — там своя,
  // токен-based логика доступа, Supabase Auth там не участвует вообще.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|invite|api/weather|api/telegram).*)'],
};

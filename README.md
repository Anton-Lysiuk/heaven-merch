# HEAVEN MERCH

Адаптивний каталог мерчу з панеллю керування та візуальним редагуванням. React, TypeScript, Vite, Tailwind CSS і Supabase.

## Локальний запуск

Потрібен Node.js 20.19+ або 22.12+.

```bash
npm install
npm run dev
```

Відкрийте адресу, яку покаже Vite. Локальний режим перегляду доступний без Supabase під `/admin`. Зміни зберігаються у браузері. Для роботи з хмарною базою налаштуйте Supabase.

## Supabase

1. Створіть проєкт у Supabase.
2. Виконайте SQL із `supabase/migrations` у порядку назв у SQL Editor. Для прикладів виконайте `supabase/seed.sql`.
3. Міграція створює публічний bucket `merch-images` і політики RLS. Запис доступний лише адміністраторам.
4. В Authentication вимкніть публічну реєстрацію. Створіть користувача вручну в Users і додайте його UUID до `public.admin_users` через SQL Editor.

```sql
insert into public.admin_users (user_id) values ('UUID-КОРИСТУВАЧА');
```

5. Скопіюйте `.env.example` у `.env.local` та заповніть URL проєкту й publishable/anon key. Не використовуйте service role key у фронтенді.

```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
```

Перезапустіть Vite. Вхід адміністратора доступний за адресою `/admin`.

## Структура

- `src/pages` — вітрина та сторінки товарів.
- `src/admin` — панель керування й візуальний редактор.
- `src/services` — операції з каталогом і зображеннями.
- `supabase/migrations` — таблиці, RLS, Storage та транзакційне збереження товарів.
- `supabase/seed.sql` — демонстраційний контент.

## Збірка та Vercel

```bash
npm run typecheck
npm run build
npm run preview
```

Імпортуйте репозиторій у Vercel як Vite-проєкт. Додайте обидві змінні середовища з Supabase у налаштуваннях Vercel. Команда збірки — `npm run build`, каталог — `dist`. Перенаправлення маршрутів налаштовано у `vercel.json`.

Перед запуском замініть демонстраційні ціни, контакти, соціальні посилання та фотографії на матеріали бренду. Демо-фотографії походять з Unsplash. Перевірте права на використання матеріалів для вашої кампанії.

## Безпека

Публічні запити читають опубліковані товари й контент. Запис у таблиці та Storage захищений політиками Supabase. Секретні ключі й файли `.env.local` не слід додавати до Git.

## GitHub Pages

Демонстраційна вітрина доступна на GitHub Pages. Без Supabase зміни в CMS зберігаються лише у браузері відвідувача.

Для оновлення публікації зберіть сайт командою `npm run build -- --base=/heaven-merch/` і опублікуйте вміст `dist` у гілці `gh-pages`. Для GitHub Pages оберіть джерело Deploy from a branch, гілку `gh-pages`, каталог `/(root)`. Для прямих посилань на сторінки скопіюйте `dist/index.html` у `dist/404.html` перед публікацією.

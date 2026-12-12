# BookLeagued

A cozy, responsive book community built with the Next.js App Router. Email/password identity and sessions use Neon's managed Better Auth; app profiles, the book collection, contributed books, and saved-book relationships use PostgreSQL through Prisma.

## Database and environment setup

1. Link the project to its Neon branch with `neon init`, then enable the declared services with `neon deploy`. This pulls `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, and `NEON_AUTH_BASE_URL` into `.env.local`.
2. Generate a cookie secret and add it as `NEON_AUTH_COOKIE_SECRET` in `.env.local`:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

   Copy the generated value into `NEON_AUTH_COOKIE_SECRET` in `.env.local`.

3. Generate/apply the Prisma schema:

   ```powershell
   npm run db:generate
   npm run db:migrate
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000). The first request to `/api/books` seeds the bundled starter titles into the database if they are not already present. Do not commit `.env`; credentials and secrets belong only in the environment.

For production, apply the checked-in migrations with `npm run db:deploy` after setting the production environment variables.

## Authentication and profile

- `/signup` creates an email/password account with Neon's Managed Better Auth. `/login` uses the same provider, and sign-out clears the Managed Auth session.
- The auth proxy is served from `/api/auth/[...path]`; the browser SDK uses the same-origin route and secure HTTP-only session cookies.
- Protected routes and API mutations check the server-verified Managed Auth session. The app links the verified Neon Auth user ID to its Prisma profile; browser-supplied user IDs are not used to determine ownership.
- Profile name changes update both the Managed Auth identity and the app's Prisma profile record.
- Managed Auth owns login credentials and sessions; the Prisma `User` row is an application profile linked by `neonAuthUserId`. Existing legacy NextAuth password hashes are unused; users need a Managed Auth account with their email.

## Books and saved books

- `GET /api/books` returns the database collection and idempotently adds the starter catalogue.
- Authenticated users can add, edit, and delete their own books. The server verifies ownership from the session on every mutation.
- Book cards include Save/Remove controls. `/saved` displays only the current account's saved books.
- `SavedBook` uses foreign keys to both `User` and `Book`, a unique `(userId, bookId)` constraint to prevent duplicates, and cascading deletes. The API derives `userId` from the authenticated session for every operation.
- Posts, comments, reading status, and ratings also persist in PostgreSQL. Only each authenticated author's own posts/comments can be changed or deleted; deleting a post cascades to its comments.

## Routes

- `/` — home, genre recommendations, featured books, and recent discussions
- `/login`, `/signup` — Neon Managed Better Auth email/password account flow
- `/books` — database book search and genre filter
- `/books/[id]` — book details, reader ratings, and related conversations
- `/books/new` — add a book (or edit one with `?edit=<id>`)
- `/saved` — current user's saved-book collection
- `/groups` — discussion feed
- `/posts/new` — create or edit a discussion
- `/posts/[id]` — post detail, comments, and own-comment controls
- `/profile` — database profile, contributed books, posts, comments, and account deletion

## Persistence notes

The app's books, profiles, saved books, discussions, comments, reading status, and ratings use Neon PostgreSQL. Community reads are loaded from the database, and mutations are authorized from the Managed Auth session on the server.

## Main structure

```text
app/
  api/auth/[...path]/route.ts
  api/book-reads/route.ts
  api/books/route.ts
  api/comments/[id]/route.ts
  api/comments/route.ts
  api/posts/[id]/route.ts
  api/posts/route.ts
  api/profile/route.ts
  api/ratings/route.ts
  api/saved-books/route.ts
  books/
  groups/page.tsx
  login/page.tsx
  posts/
  profile/page.tsx
  saved/page.tsx
  signup/page.tsx
  globals.css
  layout.tsx
  providers.tsx
proxy.ts
components/
  auth-form.tsx
  book-card.tsx
  book-form.tsx
  books-catalog.tsx
  saved-books.tsx
  save-book-button.tsx
  site-header.tsx
lib/
  auth/client.ts
  auth/server.ts
  auth.ts
  book-seed.ts
  comment-data.ts
  demo-store.tsx
  post-data.ts
  prisma.ts
prisma/
  migrations/
  schema.prisma
```

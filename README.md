# BookLeagued

A cozy, responsive book community built with the Next.js App Router. Email/password accounts, profiles, the book collection, contributed books, and saved-book relationships use PostgreSQL through Prisma. Authentication uses NextAuth Credentials with bcrypt password hashes and signed, HTTP-only JWT session cookies.

## Database and environment setup

1. Create a PostgreSQL database and copy `.env.example` to `.env`.
2. Set `DATABASE_URL` to the app connection URL and `DATABASE_URL_UNPOOLED` to a direct, non-pooled database URL for Prisma migrations. Neon provides both; for a regular PostgreSQL server, both can use the same URL. Set `NEXTAUTH_URL` to the app URL (for local work, `http://localhost:3000`).
3. Generate a secret and place it in `NEXTAUTH_SECRET`. For example:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

4. Install packages and generate/apply the Prisma schema:

   ```powershell
   npm install
   npm run db:generate
   npm run db:migrate
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000). The first request to `/api/books` seeds the bundled starter titles into the database if they are not already present. Do not commit `.env`; credentials and secrets belong only in the environment.

For production, apply the checked-in migrations with `npm run db:deploy` after setting the production environment variables.

## Authentication and profile

- `/signup` creates a database account with a unique, normalized email and a bcrypt password hash. Name, email, password, and confirmation are validated server-side.
- `/login` verifies credentials against the database and starts a signed NextAuth JWT session. `/api/auth/signout` clears the session cookie through the NextAuth logout flow.
- `/profile` reads the authenticated user's name, email, avatar, and bio from the session backed by the database. Profile updates and account deletion are server-authorized from that session; no user ID is trusted from the browser.
- The header and post UI use the signed-in user's database identity/name. Profile name updates refresh the session so the new name is reflected throughout the UI.
- Accounts, credentials, profile data, books, and saved-book IDs are not stored in localStorage. Legacy browser data is migrated to a reduced display-only cache; old local password hashes are discarded.

## Books and saved books

- `GET /api/books` returns the database collection and idempotently adds the starter catalogue.
- Authenticated users can add, edit, and delete their own books. The server verifies ownership from the session on every mutation.
- Book cards include Save/Remove controls. `/saved` displays only the current account's saved books.
- `SavedBook` uses foreign keys to both `User` and `Book`, a unique `(userId, bookId)` constraint to prevent duplicates, and cascading deletes. The API derives `userId` from the authenticated session for every operation.

## Routes

- `/` — home, genre recommendations, featured books, and recent discussions
- `/login`, `/signup` — database-backed email/password account flow
- `/books` — database book search and genre filter
- `/books/[id]` — book details, reader ratings, and related conversations
- `/books/new` — add a book (or edit one with `?edit=<id>`)
- `/saved` — current user's saved-book collection
- `/groups` — discussion feed
- `/posts/new` — create or edit a discussion
- `/posts/[id]` — post detail, comments, and own-comment controls
- `/profile` — database profile, contributed books, posts, comments, and account deletion

## Persistence notes

The existing discussion, comment, reading-status, and rating demo features are still backed by the browser's local community cache (`bookleagued-community-v2`). They are separate from authentication, profile, catalogue, and saved books, which are database-backed. They will need corresponding database APIs before those community features can sync across browsers or devices.

## Main structure

```text
app/
  api/auth/[...nextauth]/route.ts
  api/auth/register/route.ts
  api/books/route.ts
  api/profile/route.ts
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
components/
  auth-form.tsx
  book-card.tsx
  book-form.tsx
  books-catalog.tsx
  saved-books.tsx
  save-book-button.tsx
  site-header.tsx
lib/
  auth.ts
  book-seed.ts
  demo-store.tsx
  prisma.ts
prisma/
  migrations/
  schema.prisma
types/
  next-auth.d.ts
```

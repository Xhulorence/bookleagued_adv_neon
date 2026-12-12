"use client";

import Link from "next/link";
import BookCard from "@/components/book-card";
import { useDemoStore } from "@/lib/demo-store";

export default function SavedBooks() {
  const { books, currentUser, dataError, ready, savedBookIds } = useDemoStore();
  const savedBooks = books.filter((book) => savedBookIds.includes(book.id));

  if (!ready) return <main className="content-page"><div className="empty-state glass-panel">Loading your saved books…</div></main>;
  if (!currentUser) return <main className="content-page"><div className="empty-state glass-panel"><h2>Sign in to see your saved books.</h2><Link className="button button-green" href="/login">Log in</Link></div></main>;

  return (
    <main className="content-page saved-page">
      <section className="page-intro">
        <span className="eyebrow light-eyebrow">Your reading list</span>
        <h1>Books you’ve <span>saved.</span></h1>
        <p>Your personal shelf, synced to your BookLeagued account.</p>
      </section>
      {dataError && <p className="form-error" role="alert">{dataError}</p>}
      {dataError ? null : savedBooks.length ? (
        <div className="catalog-grid">{savedBooks.map((book) => <BookCard book={book} key={book.id} />)}</div>
      ) : (
        <div className="empty-state glass-panel">
          <span aria-hidden="true">✿</span>
          <h2>Your saved shelf is waiting.</h2>
          <p>Save a book from the collection and it will be kept here for you.</p>
          <Link className="button button-green" href="/books">Browse books</Link>
        </div>
      )}
    </main>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { use, useState } from "react";
import PostCard from "@/components/post-card";
import StarRating from "@/components/star-rating";
import { useDemoStore } from "@/lib/demo-store";

export default function BookDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [actionError, setActionError] = useState("");
  const { bookReads, books, currentUser, dataError, markBookAsRead, posts, ratings, ready, saveRating } = useDemoStore();
  const book = books.find((item) => item.id === id);
  if (!ready) return <main className="content-page"><div className="empty-state glass-panel">Loading book details…</div></main>;
  if (dataError) return <main className="content-page"><div className="empty-state glass-panel" role="alert">{dataError}</div></main>;
  if (!book) return <main className="content-page"><div className="empty-state glass-panel"><span>✿</span><h1>We can’t find that book.</h1><Link href="/books">Back to the books</Link></div></main>;
  const bookId = book.id;
  const relatedPosts = posts.filter((post) => post.bookId === book.id);
  const bookRatings = ratings.filter((rating) =>
    rating.bookId === book.id && Number.isInteger(rating.value) && rating.value >= 1 && rating.value <= 5,
  );
  const ratingCount = bookRatings.length;
  const averageRating = ratingCount
    ? bookRatings.reduce((total, rating) => total + rating.value, 0) / ratingCount
    : 0;
  const hasRead = currentUser
    ? bookReads.some((read) => read.userId === currentUser.id && read.bookId === book.id)
    : false;
  const currentRating = currentUser
    ? bookRatings.find((rating) => rating.userId === currentUser.id)?.value ?? 0
    : 0;

  async function markAsRead() {
    setActionError("");
    try {
      await markBookAsRead(bookId);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not update your reading list.");
    }
  }

  async function rateBook(value: number) {
    setActionError("");
    try {
      await saveRating(bookId, value);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not save your rating.");
    }
  }

  return (
    <main className="content-page detail-page">
      <Link className="back-link" href="/books"><span aria-hidden="true">←</span> Back to the collection</Link>
      <section className="book-detail-card glass-panel">
        <div className="detail-cover-wrap"><Image alt={`Cover of ${book.title}`} className="detail-cover" height={600} priority src={book.coverImageUrl || "/images/books/holy-bible.jpg"} unoptimized width={400} /></div>
        <div className="book-detail-copy">
          <span className="eyebrow">{book.genre}</span>
          <h1>{book.title}</h1>
          <p className="detail-author">by {book.author}</p>
          <p className="detail-description">{book.description}</p>
          <section className="book-rating-panel" aria-label="Book ratings">
            <div className="book-average-rating">
              <span className="eyebrow">Reader rating</span>
              <div className="rating-summary">
                <StarRating value={averageRating} label="Average reader rating" />
                <span>{ratingCount ? `${averageRating.toFixed(1)} ★ · ${ratingCount} ${ratingCount === 1 ? "rating" : "ratings"}` : "No ratings yet"}</span>
              </div>
            </div>
            {currentUser ? (
              <div className="book-reader-rating">
                <button
                  className={`button ${hasRead ? "button-read" : "button-quiet"}`}
                  type="button"
                  aria-pressed={hasRead}
                  disabled={!ready || hasRead}
                  onClick={() => void markAsRead()}
                >
                  {hasRead ? "✓ Marked as read" : "Mark as read"}
                </button>
                <div className="your-rating">
                  <span className="eyebrow">Your rating</span>
                  {hasRead && ready
                    ? <StarRating value={currentRating} onChange={(value) => void rateBook(value)} label={`Rate ${book.title}`} />
                    : <p>{hasRead ? "Loading your reading details…" : "Mark it as read to leave a rating."}</p>}
                </div>
              </div>
            ) : (
              <p className="rating-sign-in"><Link href="/login">Log in</Link> to mark this book as read and rate it.</p>
            )}
            {actionError && <p className="form-error" role="alert">{actionError}</p>}
          </section>
          <div className="detail-actions"><Link className="button button-green" href={`/posts/new?book=${book.id}`}>Discuss this book <span>↗</span></Link></div>
        </div>
      </section>
      <section className="detail-discussions">
        <div className="shelf-heading">
          <div><span className="eyebrow light-eyebrow">From the reading room</span><h2>Reader discussions</h2></div>
          <Link className="small-link" href={`/posts/new?book=${book.id}`}>Start a discussion <span>↗</span></Link>
        </div>
        {relatedPosts.length ? <div className="post-list">{relatedPosts.map((post) => <PostCard key={post.id} post={post} />)}</div> : <div className="empty-state glass-panel"><h2>Be the first to share a thought</h2><p>No one has started a conversation about this book yet.</p></div>}
      </section>
    </main>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useDemoStore } from "@/lib/demo-store";

export default function SaveBookButton({ bookId }: { bookId: string }) {
  const router = useRouter();
  const { currentUser, ready, savedBookIds, toggleSavedBook } = useDemoStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isSaved = savedBookIds.includes(bookId);

  async function toggle() {
    if (!currentUser) {
      router.push("/login");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await toggleSavedBook(bookId);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update your saved books.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="save-book-control">
      <button
        aria-pressed={isSaved}
        className={`save-book-button${isSaved ? " is-saved" : ""}`}
        disabled={!ready || busy}
        onClick={toggle}
        type="button"
      >
        {busy ? "Saving…" : isSaved ? "♥ Saved" : "♡ Save book"}
      </button>
      {error && <span className="save-book-error" role="status">{error}</span>}
    </div>
  );
}

"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { authClient } from "@/lib/auth/client";

export type Reader = {
  id: string;
  name: string;
  email: string;
  avatar: string;
  avatarImageUrl?: string;
  bio: string;
  createdAt: string;
};

export type Book = {
  id: string;
  title: string;
  author: string;
  genre: string;
  coverImageUrl: string | null;
  description: string;
  addedByUserId: string | null;
  createdAt: string;
};

export type Post = {
  id: string;
  title: string;
  description: string;
  bookId?: string;
  coverImageUrl?: string;
  readingUrl?: string;
  authorUserId: string;
  author?: Reader;
  createdAt: string;
  updatedAt: string;
};

export type Comment = {
  id: string;
  content: string;
  postId: string;
  authorUserId: string;
  author?: Reader;
  createdAt: string;
};

export type Rating = {
  id: string;
  value: number;
  userId: string;
  bookId: string;
  createdAt: string;
  updatedAt: string;
};

export type BookRead = {
  id: string;
  userId: string;
  bookId: string;
  readAt: string;
};

type StoreData = {
  users: Reader[];
  books: Book[];
  posts: Post[];
  comments: Comment[];
  ratings: Rating[];
  bookReads: BookRead[];
  savedBookIds: string[];
};

type AppStore = StoreData & {
  ready: boolean;
  dataError: string | null;
  currentUser: Reader | null;
  logout: () => Promise<void>;
  updateProfile: (name: string, bio: string, avatar: string, avatarImageUrl?: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
  saveBook: (book: Omit<Book, "id" | "createdAt" | "addedByUserId">, id?: string) => Promise<void>;
  deleteBook: (id: string) => Promise<void>;
  toggleSavedBook: (bookId: string) => Promise<void>;
  savePost: (post: Omit<Post, "id" | "createdAt" | "updatedAt" | "authorUserId" | "author">, id?: string) => Promise<string>;
  deletePost: (id: string) => Promise<void>;
  saveComment: (content: string, postId: string, id?: string) => Promise<void>;
  deleteComment: (id: string) => Promise<void>;
  markBookAsRead: (bookId: string) => Promise<void>;
  saveRating: (bookId: string, value: number) => Promise<void>;
  getUser: (id: string) => Reader | undefined;
};

function makeInitialStore(): StoreData {
  return {
    users: [],
    books: [],
    posts: [],
    comments: [],
    ratings: [],
    bookReads: [],
    savedBookIds: [],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

async function responseError(response: Response, fallback: string) {
  try {
    const body: unknown = await response.json();
    if (isRecord(body) && typeof body.error === "string") return body.error;
  } catch {
    return `${fallback} (HTTP ${response.status}).`;
  }
  return `${fallback} (HTTP ${response.status}).`;
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  if (!response.ok) throw new Error(await responseError(response, "The request could not be completed"));
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

const StoreContext = createContext<AppStore | null>(null);

export function DemoStoreProvider({ children }: { children: ReactNode }) {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [store, setStore] = useState<StoreData>(makeInitialStore);
  const [currentUser, setCurrentUser] = useState<Reader | null>(null);
  const [loadResult, setLoadResult] = useState<{ sessionKey: string; error: string | null } | null>(null);
  const sessionUser = session?.user;
  const hasSession = Boolean(sessionUser?.id);
  const sessionKey = sessionPending ? "loading" : sessionUser?.id ?? "guest";
  const ready = loadResult?.sessionKey === sessionKey;
  const dataError = ready ? loadResult.error : null;

  useEffect(() => {
    if (sessionPending) return;
    let active = true;
    const controller = new AbortController();

    async function loadDatabaseData() {
      let loadError: string | null = null;
      let profile: Reader | null = null;

      try {
        if (hasSession) {
          profile = await apiRequest<Reader>("/api/profile", { cache: "no-store", signal: controller.signal });
        }
        if (!active) return;
        setCurrentUser(profile);
      } catch (error) {
        if (!active || (error instanceof DOMException && error.name === "AbortError")) return;
        console.error("Could not load the authenticated reader profile.", error);
        setCurrentUser(null);
        setStore(makeInitialStore());
        setLoadResult({
          sessionKey,
          error: error instanceof Error ? error.message : "Your profile could not be loaded.",
        });
        return;
      }

      if (window.location.pathname === "/login" || window.location.pathname === "/signup") {
        if (!active) return;
        setStore(makeInitialStore());
        setLoadResult({ sessionKey, error: null });
        return;
      }

      try {
        const [books, posts, comments, ratings, bookReads, savedBookIds] = await Promise.all([
          apiRequest<Book[]>("/api/books", { cache: "no-store", signal: controller.signal }),
          apiRequest<Post[]>("/api/posts", { cache: "no-store", signal: controller.signal }),
          apiRequest<Comment[]>("/api/comments", { cache: "no-store", signal: controller.signal }),
          apiRequest<Rating[]>("/api/ratings", { cache: "no-store", signal: controller.signal }),
          hasSession
            ? apiRequest<BookRead[]>("/api/book-reads", { cache: "no-store", signal: controller.signal })
            : Promise.resolve([] as BookRead[]),
          hasSession
            ? apiRequest<string[]>("/api/saved-books", { cache: "no-store", signal: controller.signal })
            : Promise.resolve([] as string[]),
        ]);
        if (!active) return;
        const people = [profile, ...posts.map((post) => post.author), ...comments.map((comment) => comment.author)]
          .filter((person): person is Reader => Boolean(person))
          .filter((person, index, list) => list.findIndex((entry) => entry.id === person.id) === index);
        setStore({ users: people, books, posts, comments, ratings, bookReads, savedBookIds });
      } catch (error) {
        if (!active || (error instanceof DOMException && error.name === "AbortError")) return;
        console.error("Could not load BookLeagued database data.", error);
        setStore(makeInitialStore());
        loadError = error instanceof Error ? error.message : "Community data could not be loaded.";
      } finally {
        if (active) setLoadResult({ sessionKey, error: loadError });
      }
    }

    void loadDatabaseData();
    return () => {
      active = false;
      controller.abort();
    };
  }, [sessionPending, sessionKey, hasSession]);

  const logout = useCallback(async () => {
    await authClient.signOut();
  }, []);

  const updateProfile = useCallback(async (name: string, bio: string, avatar: string, avatarImageUrl?: string) => {
    if (!currentUser) throw new Error("Please sign in to update your profile.");
    await authClient.updateUser({ name: name.trim() });
    const updatedUser = await apiRequest<Reader>("/api/profile", {
      method: "PUT",
      body: JSON.stringify({ name, bio, avatar, avatarImageUrl }),
    });
    setCurrentUser(updatedUser);
    setStore((current) => ({
      ...current,
      users: [updatedUser, ...current.users.filter((user) => user.id !== updatedUser.id)],
    }));
  }, [currentUser]);

  const deleteAccount = useCallback(async () => {
    if (!currentUser) throw new Error("Please sign in to delete your account.");
    const userId = currentUser.id;
    await apiRequest<void>("/api/profile", { method: "DELETE" });
    setCurrentUser(null);
    setStore((current) => {
      const postIds = new Set(current.posts.filter((post) => post.authorUserId === userId).map((post) => post.id));
      const deletedBookIds = new Set(current.books.filter((book) => book.addedByUserId === userId).map((book) => book.id));
      return {
        ...current,
        users: current.users.filter((user) => user.id !== userId),
        books: current.books.filter((book) => !deletedBookIds.has(book.id)),
        posts: current.posts.filter((post) => post.authorUserId !== userId),
        comments: current.comments.filter((comment) => comment.authorUserId !== userId && !postIds.has(comment.postId)),
        ratings: current.ratings.filter((rating) => rating.userId !== userId && !deletedBookIds.has(rating.bookId)),
        bookReads: current.bookReads.filter((read) => read.userId !== userId && !deletedBookIds.has(read.bookId)),
        savedBookIds: [],
      };
    });
    await authClient.signOut();
  }, [currentUser]);

  const saveBook = useCallback(async (input: Omit<Book, "id" | "createdAt" | "addedByUserId">, id?: string) => {
    if (!currentUser) throw new Error("Please sign in to save a book.");
    if (!input.title.trim() || !input.author.trim() || !input.description.trim()) {
      throw new Error("Title, author, and description are required.");
    }
    const book = await apiRequest<Book>("/api/books", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify({ ...input, id }),
    });
    setStore((current) => ({
      ...current,
      books: [book, ...current.books.filter((item) => item.id !== book.id)],
    }));
  }, [currentUser]);

  const deleteBook = useCallback(async (id: string) => {
    if (!currentUser) throw new Error("Please sign in to remove a book.");
    await apiRequest<void>("/api/books", { method: "DELETE", body: JSON.stringify({ id }) });
    setStore((current) => ({
      ...current,
      books: current.books.filter((book) => book.id !== id),
      savedBookIds: current.savedBookIds.filter((bookId) => bookId !== id),
      posts: current.posts.map((post) => post.bookId === id ? { ...post, bookId: undefined } : post),
      ratings: current.ratings.filter((rating) => rating.bookId !== id),
      bookReads: current.bookReads.filter((read) => read.bookId !== id),
    }));
  }, [currentUser]);

  const toggleSavedBook = useCallback(async (bookId: string) => {
    if (!currentUser) throw new Error("Please sign in to save books.");
    const isSaved = store.savedBookIds.includes(bookId);
    await apiRequest<{ saved: boolean }>("/api/saved-books", {
      method: isSaved ? "DELETE" : "POST",
      body: JSON.stringify({ bookId }),
    });
    setStore((current) => ({
      ...current,
      savedBookIds: isSaved
        ? current.savedBookIds.filter((id) => id !== bookId)
        : current.savedBookIds.includes(bookId) ? current.savedBookIds : [...current.savedBookIds, bookId],
    }));
  }, [currentUser, store.savedBookIds]);

  const currentUserId = currentUser?.id ?? null;

  const savePost = useCallback(async (input: Omit<Post, "id" | "createdAt" | "updatedAt" | "authorUserId" | "author">, id?: string) => {
    if (!currentUserId) throw new Error("Please sign in to publish a post.");
    if (!input.title.trim() || !input.description.trim()) throw new Error("A title and description are required.");
    const post = await apiRequest<Post>(id ? `/api/posts/${encodeURIComponent(id)}` : "/api/posts", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(input),
    });
    setStore((current) => ({
      ...current,
      users: post.author
        ? [post.author, ...current.users.filter((person) => person.id !== post.authorUserId)]
        : current.users,
      posts: [post, ...current.posts.filter((item) => item.id !== post.id)],
    }));
    return post.id;
  }, [currentUserId]);

  const deletePost = useCallback(async (id: string) => {
    if (!currentUserId) throw new Error("Please sign in to delete a discussion.");
    await apiRequest<void>(`/api/posts/${encodeURIComponent(id)}`, { method: "DELETE" });
    setStore((current) => {
      return {
        ...current,
        posts: current.posts.filter((item) => item.id !== id),
        comments: current.comments.filter((comment) => comment.postId !== id),
      };
    });
  }, [currentUserId]);

  const saveComment = useCallback(async (content: string, postId: string, id?: string) => {
    if (!content.trim()) throw new Error("A comment cannot be empty.");
    if (!currentUserId) throw new Error("Please sign in to comment.");
    const comment = await apiRequest<Comment>(id ? `/api/comments/${encodeURIComponent(id)}` : "/api/comments", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(id ? { content } : { content, postId }),
    });
    setStore((current) => ({
      ...current,
      users: comment.author
        ? [comment.author, ...current.users.filter((person) => person.id !== comment.authorUserId)]
        : current.users,
      comments: id
        ? current.comments.map((item) => item.id === id ? comment : item)
        : [...current.comments, comment],
    }));
  }, [currentUserId]);

  const deleteComment = useCallback(async (id: string) => {
    if (!currentUserId) throw new Error("Please sign in to remove a comment.");
    await apiRequest<void>(`/api/comments/${encodeURIComponent(id)}`, { method: "DELETE" });
    setStore((current) => ({
      ...current,
      comments: current.comments.filter((comment) => comment.id !== id),
    }));
  }, [currentUserId]);

  const markBookAsRead = useCallback(async (bookId: string) => {
    if (!currentUserId) throw new Error("Please sign in to mark a book as read.");
    const read = await apiRequest<BookRead>("/api/book-reads", {
      method: "POST",
      body: JSON.stringify({ bookId }),
    });
    setStore((current) => {
      if (current.bookReads.some((item) => item.id === read.id)) return current;
      return {
        ...current,
        bookReads: [...current.bookReads, read],
      };
    });
  }, [currentUserId]);

  const saveRating = useCallback(async (bookId: string, value: number) => {
    if (!Number.isInteger(value) || value < 1 || value > 5) throw new Error("A book rating must be a whole number from 1 to 5.");
    if (!currentUserId) throw new Error("Please sign in to rate a book.");
    const rating = await apiRequest<Rating>("/api/ratings", {
      method: "POST",
      body: JSON.stringify({ bookId, value }),
    });
    setStore((current) => {
      return {
        ...current,
        ratings: [rating, ...current.ratings.filter((item) => item.id !== rating.id)],
      };
    });
  }, [currentUserId]);

  const getUser = useCallback((id: string) => id === currentUser?.id ? currentUser : store.users.find((user) => user.id === id), [currentUser, store.users]);

  const value = useMemo<AppStore>(() => ({
    ...store,
    ready,
    dataError,
    currentUser,
    logout,
    updateProfile,
    deleteAccount,
    saveBook,
    deleteBook,
    toggleSavedBook,
    savePost,
    deletePost,
    saveComment,
    deleteComment,
    markBookAsRead,
    saveRating,
    getUser,
  }), [store, ready, dataError, currentUser, logout, updateProfile, deleteAccount, saveBook, deleteBook, toggleSavedBook, savePost, deletePost, saveComment, deleteComment, markBookAsRead, saveRating, getUser]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useDemoStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useDemoStore must be used inside DemoStoreProvider.");
  return context;
}

export const bookGenres = ["Romance", "Mystery", "Science Fiction", "Fantasy", "Historical Fiction", "Thriller", "Horror", "Literary Fiction", "Classics", "Other"];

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
import { signOut, useSession } from "next-auth/react";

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
  createdAt: string;
  updatedAt: string;
};

export type Comment = {
  id: string;
  content: string;
  postId: string;
  authorUserId: string;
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
  savePost: (post: Omit<Post, "id" | "createdAt" | "updatedAt" | "authorUserId">, id?: string) => string;
  deletePost: (id: string) => void;
  saveComment: (content: string, postId: string, id?: string) => void;
  deleteComment: (id: string) => void;
  markBookAsRead: (bookId: string) => void;
  saveRating: (bookId: string, value: number) => void;
  getUser: (id: string) => Reader | undefined;
};

const STORAGE_KEY = "bookleagued-community-v2";
const LEGACY_STORAGE_KEY = "bookleagued-demo-v1";
const seededAt = "2026-01-15T12:00:00.000Z";
const seedAuthorId = "reader-demo";

const initialPosts: Post[] = [
  {
    id: "post-cozy-romance",
    title: "A romance that feels like coming home",
    description: "Broken Rival was such a warm surprise. I loved the playful dialogue and how the characters slowly learned to trust each other. What is your favorite feel-good romance?",
    bookId: "broken-rival",
    coverImageUrl: "/images/books/broken-rival.jpg",
    readingUrl: "https://www.google.com/search?q=Broken+Rival+Tessa+Bailey",
    authorUserId: seedAuthorId,
    createdAt: seededAt,
    updatedAt: seededAt,
  },
  {
    id: "post-holmes",
    title: "Sherlock Holmes still has the best reveal",
    description: "I revisited these stories on a rainy weekend and got completely swept up in the clues again. Share your favorite mystery that kept you guessing.",
    bookId: "sherlock-holmes",
    coverImageUrl: "/images/books/sherlock-holmes.jpg",
    readingUrl: "https://www.google.com/search?q=The+Complete+Sherlock+Holmes",
    authorUserId: seedAuthorId,
    createdAt: seededAt,
    updatedAt: seededAt,
  },
];

const initialComments: Comment[] = [
  {
    id: "comment-willow",
    content: "This sounds lovely. Adding it to my weekend reading stack!",
    postId: "post-cozy-romance",
    authorUserId: seedAuthorId,
    createdAt: seededAt,
  },
  {
    id: "comment-mystery",
    content: "The clues are so satisfying on a reread, too.",
    postId: "post-holmes",
    authorUserId: seedAuthorId,
    createdAt: seededAt,
  },
];

function makeInitialStore(): StoreData {
  return {
    users: [],
    books: [],
    posts: initialPosts,
    comments: initialComments,
    ratings: [],
    bookReads: [],
    savedBookIds: [],
  };
}

function makeId(prefix: string) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function cachedReader(value: unknown): Reader | null {
  if (!isRecord(value) || typeof value.id !== "string" || value.id === seedAuthorId || typeof value.name !== "string") return null;
  const name = value.name.slice(0, 80);
  return {
    id: value.id,
    name,
    email: "",
    avatar: typeof value.avatar === "string" ? value.avatar.slice(0, 2) : name.slice(0, 1).toUpperCase(),
    avatarImageUrl: typeof value.avatarImageUrl === "string" ? value.avatarImageUrl : undefined,
    bio: typeof value.bio === "string" ? value.bio.slice(0, 240) : "",
    createdAt: typeof value.createdAt === "string" ? value.createdAt : seededAt,
  };
}

function loadCommunityData(saved: string | null): StoreData {
  if (!saved) return makeInitialStore();
  const parsed: unknown = JSON.parse(saved);
  if (!isRecord(parsed)) return makeInitialStore();

  const users = Array.isArray(parsed.users)
    ? parsed.users.map(cachedReader).filter((reader): reader is Reader => reader !== null)
    : [];
  const posts = Array.isArray(parsed.posts) ? parsed.posts as Post[] : initialPosts;
  const comments = Array.isArray(parsed.comments) ? parsed.comments as Comment[] : initialComments;

  return {
    users,
    books: [],
    posts: posts.map((post) => ({
      ...post,
      coverImageUrl: post.coverImageUrl ?? (post.id === "post-cozy-romance" ? "/images/books/broken-rival.jpg" : post.id === "post-holmes" ? "/images/books/sherlock-holmes.jpg" : undefined),
      readingUrl: post.readingUrl ?? (post.id === "post-cozy-romance" ? "https://www.google.com/search?q=Broken+Rival+Tessa+Bailey" : post.id === "post-holmes" ? "https://www.google.com/search?q=The+Complete+Sherlock+Holmes" : undefined),
    })),
    comments,
    ratings: Array.isArray(parsed.ratings) ? parsed.ratings as Rating[] : [],
    bookReads: Array.isArray(parsed.bookReads) ? parsed.bookReads as BookRead[] : [],
    savedBookIds: [],
  };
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
  const { data: session, status, update: updateSession } = useSession();
  const [store, setStore] = useState<StoreData>(makeInitialStore);
  const [loadResult, setLoadResult] = useState<{ sessionKey: string; error: string | null } | null>(null);
  const sessionUser = session?.user;
  const sessionKey = status === "loading" ? "loading" : sessionUser?.id ?? "guest";
  const ready = loadResult?.sessionKey === sessionKey;
  const dataError = ready ? loadResult.error : null;
  const currentUser = useMemo<Reader | null>(() => sessionUser?.id
    ? {
        id: sessionUser.id,
        name: sessionUser.name ?? "",
        email: sessionUser.email ?? "",
        avatar: sessionUser.avatar ?? sessionUser.name?.slice(0, 1).toUpperCase() ?? "R",
        avatarImageUrl: sessionUser.avatarImageUrl ?? undefined,
        bio: sessionUser.bio ?? "",
        createdAt: sessionUser.createdAt ?? new Date().toISOString(),
      }
    : null, [sessionUser]);

  useEffect(() => {
    if (status === "loading") return;
    let active = true;
    const controller = new AbortController();

    async function loadDatabaseData() {
      let cached = makeInitialStore();
      let loadError: string | null = null;
      try {
        const saved = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
        cached = loadCommunityData(saved);
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      } catch (error) {
        console.error("Could not load local discussion data.", error);
      }

      if (window.location.pathname === "/login" || window.location.pathname === "/signup") {
        if (!active) return;
        setStore({ ...cached, books: [], savedBookIds: [] });
        setLoadResult({ sessionKey, error: null });
        return;
      }

      try {
        const booksResponse = await fetch("/api/books", { cache: "no-store", signal: controller.signal });
        if (!booksResponse.ok) throw new Error(await responseError(booksResponse, "The book collection is unavailable"));
        const books = await booksResponse.json() as Book[];
        let savedBookIds: string[] = [];
        if (status === "authenticated") {
          savedBookIds = await apiRequest<string[]>("/api/saved-books", { cache: "no-store", signal: controller.signal });
        }
        if (!active) return;
        setStore({ ...cached, books, savedBookIds });
      } catch (error) {
        if (!active || (error instanceof DOMException && error.name === "AbortError")) return;
        console.error("Could not load BookLeagued database data.", error);
        setStore({ ...cached, books: [], savedBookIds: [] });
        loadError = error instanceof Error ? error.message : "The book collection could not be loaded.";
      } finally {
        if (active) setLoadResult({ sessionKey, error: loadError });
      }
    }

    void loadDatabaseData();
    return () => {
      active = false;
      controller.abort();
    };
  }, [children, status, sessionKey, sessionUser?.id]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        users: [
          ...(currentUser ? [currentUser] : []),
          ...store.users.filter((user) => user.id !== currentUser?.id),
        ].map(({ id, name, avatar, avatarImageUrl, bio, createdAt }) => ({ id, name, avatar, avatarImageUrl, bio, createdAt })),
        posts: store.posts,
        comments: store.comments,
        ratings: store.ratings,
        bookReads: store.bookReads,
      }));
    } catch (error) {
      console.error("Could not save local discussion data.", error);
    }
  }, [ready, currentUser, store.users, store.posts, store.comments, store.ratings, store.bookReads]);

  const logout = useCallback(async () => {
    await signOut({ redirect: false });
  }, []);

  const updateProfile = useCallback(async (name: string, bio: string, avatar: string, avatarImageUrl?: string) => {
    if (!currentUser) throw new Error("Please sign in to update your profile.");
    const updatedUser = await apiRequest<Reader>("/api/profile", {
      method: "PUT",
      body: JSON.stringify({ name, bio, avatar, avatarImageUrl }),
    });
    await updateSession();
    setStore((current) => ({
      ...current,
      users: [updatedUser, ...current.users.filter((user) => user.id !== updatedUser.id)],
    }));
  }, [currentUser, updateSession]);

  const deleteAccount = useCallback(async () => {
    if (!currentUser) throw new Error("Please sign in to delete your account.");
    const userId = currentUser.id;
    await apiRequest<void>("/api/profile", { method: "DELETE" });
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
    await signOut({ redirect: false });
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

  const savePost = useCallback((input: Omit<Post, "id" | "createdAt" | "updatedAt" | "authorUserId">, id?: string) => {
    if (!currentUserId) throw new Error("Please sign in to publish a post.");
    if (!input.title.trim() || !input.description.trim()) throw new Error("A title and description are required.");
    const newId = id ?? makeId("post");
    setStore((current) => {
      const existing = current.posts.find((post) => post.id === id);
      if (existing) {
        if (existing.authorUserId !== currentUserId) return current;
        return {
          ...current,
          posts: current.posts.map((post) => post.id === id ? { ...post, ...input, updatedAt: new Date().toISOString() } : post),
        };
      }
      return {
        ...current,
        posts: [{
          ...input,
          id: newId,
          authorUserId: currentUserId,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }, ...current.posts],
      };
    });
    return newId;
  }, [currentUserId]);

  const deletePost = useCallback((id: string) => {
    if (!currentUserId) return;
    setStore((current) => {
      const post = current.posts.find((item) => item.id === id);
      if (!post || post.authorUserId !== currentUserId) return current;
      return {
        ...current,
        posts: current.posts.filter((item) => item.id !== id),
        comments: current.comments.filter((comment) => comment.postId !== id),
      };
    });
  }, [currentUserId]);

  const saveComment = useCallback((content: string, postId: string, id?: string) => {
    if (!content.trim()) throw new Error("A comment cannot be empty.");
    if (!currentUserId) throw new Error("Please sign in to comment.");
    setStore((current) => {
      if (id) {
        return {
          ...current,
          comments: current.comments.map((comment) =>
            comment.id === id && comment.authorUserId === currentUserId
              ? { ...comment, content: content.trim() }
              : comment,
          ),
        };
      }
      return {
        ...current,
        comments: [
          ...current.comments,
          { id: makeId("comment"), content: content.trim(), postId, authorUserId: currentUserId, createdAt: new Date().toISOString() },
        ],
      };
    });
  }, [currentUserId]);

  const deleteComment = useCallback((id: string) => {
    if (!currentUserId) return;
    setStore((current) => ({
      ...current,
      comments: current.comments.filter((comment) => !(comment.id === id && comment.authorUserId === currentUserId)),
    }));
  }, [currentUserId]);

  const markBookAsRead = useCallback((bookId: string) => {
    if (!currentUserId) return;
    setStore((current) => {
      if (!current.books.some((book) => book.id === bookId)) return current;
      if (current.bookReads.some((read) => read.userId === currentUserId && read.bookId === bookId)) return current;
      return {
        ...current,
        bookReads: [...current.bookReads, { id: makeId("book-read"), userId: currentUserId, bookId, readAt: new Date().toISOString() }],
      };
    });
  }, [currentUserId]);

  const saveRating = useCallback((bookId: string, value: number) => {
    if (!Number.isInteger(value) || value < 1 || value > 5) throw new Error("A book rating must be a whole number from 1 to 5.");
    if (!currentUserId) return;
    setStore((current) => {
      if (!current.books.some((book) => book.id === bookId)) return current;
      if (!current.bookReads.some((read) => read.userId === currentUserId && read.bookId === bookId)) return current;
      const existing = current.ratings.find((rating) => rating.userId === currentUserId && rating.bookId === bookId);
      const now = new Date().toISOString();
      if (existing) {
        return { ...current, ratings: current.ratings.map((rating) => rating.id === existing.id ? { ...rating, value, updatedAt: now } : rating) };
      }
      return {
        ...current,
        ratings: [...current.ratings, { id: makeId("rating"), value, userId: currentUserId, bookId, createdAt: now, updatedAt: now }],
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

export const postAuthorSelect = {
  id: true,
  name: true,
  avatar: true,
  avatarImageUrl: true,
  bio: true,
  createdAt: true,
} as const;

export function toPostDto(post: {
  id: string;
  title: string;
  content: string;
  userId: string;
  bookId: string | null;
  coverImageUrl: string | null;
  readingUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
  author: {
    id: string;
    name: string;
    avatar: string | null;
    avatarImageUrl: string | null;
    bio: string | null;
    createdAt: Date;
  };
}) {
  return {
    id: post.id,
    title: post.title,
    description: post.content,
    authorUserId: post.userId,
    bookId: post.bookId ?? undefined,
    coverImageUrl: post.coverImageUrl ?? undefined,
    readingUrl: post.readingUrl ?? undefined,
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
    author: {
      ...post.author,
      email: "",
      avatar: post.author.avatar ?? "",
      avatarImageUrl: post.author.avatarImageUrl ?? undefined,
      bio: post.author.bio ?? "",
      createdAt: post.author.createdAt.toISOString(),
    },
  };
}

export function readPostInput(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const body = value as Record<string, unknown>;
  const { title, description, bookId, coverImageUrl, readingUrl } = body;
  if (
    typeof title !== "string" || !title.trim() || title.trim().length > 100 ||
    typeof description !== "string" || !description.trim() || description.trim().length > 4000 ||
    (bookId !== undefined && bookId !== null && typeof bookId !== "string") ||
    (coverImageUrl !== undefined && typeof coverImageUrl !== "string") ||
    (typeof coverImageUrl === "string" && coverImageUrl.length > 2048) ||
    (readingUrl !== undefined && readingUrl !== null && typeof readingUrl !== "string") ||
    (typeof readingUrl === "string" && readingUrl.length > 2048) ||
    (typeof readingUrl === "string" && readingUrl.trim() && !/^https?:\/\/\S+$/i.test(readingUrl.trim()))
  ) return null;

  return {
    title: title.trim(),
    content: description.trim(),
    bookId: typeof bookId === "string" && bookId ? bookId : null,
    coverImageUrl: typeof coverImageUrl === "string" && coverImageUrl.trim() ? coverImageUrl.trim() : null,
    readingUrl: typeof readingUrl === "string" && readingUrl.trim() ? readingUrl.trim() : null,
  };
}

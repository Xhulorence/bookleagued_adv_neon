export const commentAuthorSelect = {
  id: true,
  name: true,
  avatar: true,
  avatarImageUrl: true,
  bio: true,
  createdAt: true,
} as const;

export function toCommentDto(comment: {
  id: string;
  content: string;
  userId: string;
  postId: string;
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
    id: comment.id,
    content: comment.content,
    authorUserId: comment.userId,
    postId: comment.postId,
    createdAt: comment.createdAt.toISOString(),
    author: {
      ...comment.author,
      email: "",
      avatar: comment.author.avatar ?? "",
      avatarImageUrl: comment.author.avatarImageUrl ?? undefined,
      bio: comment.author.bio ?? "",
      createdAt: comment.author.createdAt.toISOString(),
    },
  };
}

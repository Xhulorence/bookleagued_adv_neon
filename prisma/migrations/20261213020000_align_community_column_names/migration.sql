ALTER TABLE "Book" RENAME COLUMN "coverImageUrl" TO "coverImage";
ALTER TABLE "Post" RENAME COLUMN "description" TO "content";
ALTER TABLE "Post" RENAME COLUMN "authorUserId" TO "userId";
ALTER TABLE "Comment" RENAME COLUMN "authorUserId" TO "userId";

ALTER INDEX "Post_authorUserId_createdAt_idx" RENAME TO "Post_userId_createdAt_idx";

ALTER TABLE "Post"
  RENAME CONSTRAINT "Post_authorUserId_fkey" TO "Post_userId_fkey";
ALTER TABLE "Comment"
  RENAME CONSTRAINT "Comment_authorUserId_fkey" TO "Comment_userId_fkey";

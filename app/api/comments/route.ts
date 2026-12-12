import { getAuthenticatedUser } from "@/lib/auth";
import { commentAuthorSelect, toCommentDto } from "@/lib/comment-data";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const comments = await prisma.comment.findMany({
      include: { author: { select: commentAuthorSelect } },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
    return Response.json(comments.map(toCommentDto), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load discussion comments.", error);
    return Response.json({ error: "The comments are temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return Response.json({ error: "Please sign in to comment." }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Please submit a valid comment." }, { status: 400 });
  }
  if (!payload || typeof payload !== "object") return Response.json({ error: "Please submit a valid comment." }, { status: 400 });
  const body = payload as Record<string, unknown>;
  if (typeof body.content !== "string" || !body.content.trim() || body.content.trim().length > 2000 ||
      typeof body.postId !== "string" || !body.postId) {
    return Response.json({ error: "Comments must contain 1 to 2,000 characters and belong to a discussion." }, { status: 400 });
  }

  try {
    const post = await prisma.post.findUnique({ where: { id: body.postId }, select: { id: true } });
    if (!post) return Response.json({ error: "The discussion could not be found." }, { status: 404 });
    const comment = await prisma.comment.create({
      data: { content: body.content.trim(), postId: body.postId, userId: user.id },
      include: { author: { select: commentAuthorSelect } },
    });
    return Response.json(toCommentDto(comment), { status: 201 });
  } catch (error) {
    console.error("Could not create comment.", error);
    return Response.json({ error: "Could not publish this comment. Please try again." }, { status: 500 });
  }
}

import { getAuthenticatedUser } from "@/lib/auth";
import { commentAuthorSelect, toCommentDto } from "@/lib/comment-data";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
  const user = await getAuthenticatedUser();
  if (!user) return Response.json({ error: "Please sign in to edit a comment." }, { status: 401 });
  const { id } = await params;

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Please submit a valid comment." }, { status: 400 });
  }
  const content = payload && typeof payload === "object" ? (payload as Record<string, unknown>).content : null;
  if (!id || typeof content !== "string" || !content.trim() || content.trim().length > 2000) {
    return Response.json({ error: "Comments must contain 1 to 2,000 characters." }, { status: 400 });
  }

  try {
    const result = await prisma.comment.updateMany({
      where: { id, userId: user.id },
      data: { content: content.trim() },
    });
    if (!result.count) return Response.json({ error: "Comment not found or you do not have permission to edit it." }, { status: 404 });
    const comment = await prisma.comment.findUnique({
      where: { id },
      include: { author: { select: commentAuthorSelect } },
    });
    if (!comment) return Response.json({ error: "Comment not found." }, { status: 404 });
    return Response.json(toCommentDto(comment));
  } catch (error) {
    console.error("Could not update comment.", error);
    return Response.json({ error: "Could not save this comment. Please try again." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const user = await getAuthenticatedUser();
  if (!user) return Response.json({ error: "Please sign in to remove a comment." }, { status: 401 });
  const { id } = await params;
  if (!id) return Response.json({ error: "Please select a valid comment." }, { status: 400 });

  try {
    const result = await prisma.comment.deleteMany({ where: { id, userId: user.id } });
    if (!result.count) return Response.json({ error: "Comment not found or you do not have permission to delete it." }, { status: 404 });
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Could not delete comment.", error);
    return Response.json({ error: "Could not remove this comment. Please try again." }, { status: 500 });
  }
}

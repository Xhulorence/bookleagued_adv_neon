import { getAuthenticatedUser } from "@/lib/auth";
import { postAuthorSelect, readPostInput, toPostDto } from "@/lib/post-data";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
  const user = await getAuthenticatedUser();
  if (!user) return Response.json({ error: "Please sign in to edit a discussion." }, { status: 401 });
  const { id } = await params;

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Please submit valid discussion details." }, { status: 400 });
  }
  const input = readPostInput(payload);
  if (!id || !input) return Response.json({ error: "Please provide a valid title and discussion." }, { status: 400 });

  try {
    if (input.bookId && !(await prisma.book.findUnique({ where: { id: input.bookId }, select: { id: true } }))) {
      return Response.json({ error: "The selected book could not be found." }, { status: 400 });
    }
    const result = await prisma.post.updateMany({ where: { id, userId: user.id }, data: input });
    if (!result.count) return Response.json({ error: "Discussion not found or you do not have permission to edit it." }, { status: 404 });
    const post = await prisma.post.findUnique({
      where: { id },
      include: { author: { select: postAuthorSelect } },
    });
    if (!post) return Response.json({ error: "Discussion not found." }, { status: 404 });
    return Response.json(toPostDto(post));
  } catch (error) {
    console.error("Could not update discussion.", error);
    return Response.json({ error: "Could not save this discussion. Please try again." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const user = await getAuthenticatedUser();
  if (!user) return Response.json({ error: "Please sign in to delete a discussion." }, { status: 401 });
  const { id } = await params;
  if (!id) return Response.json({ error: "Please select a valid discussion." }, { status: 400 });

  try {
    const result = await prisma.post.deleteMany({ where: { id, userId: user.id } });
    if (!result.count) return Response.json({ error: "Discussion not found or you do not have permission to delete it." }, { status: 404 });
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Could not delete discussion.", error);
    return Response.json({ error: "Could not delete this discussion. Please try again." }, { status: 500 });
  }
}

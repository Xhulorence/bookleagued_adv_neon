import { getAuthenticatedUser } from "@/lib/auth";
import { postAuthorSelect, readPostInput, toPostDto } from "@/lib/post-data";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const posts = await prisma.post.findMany({
      include: { author: { select: postAuthorSelect } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
    return Response.json(posts.map(toPostDto), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load discussions from the database.", error);
    return Response.json({ error: "The discussions are temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return Response.json({ error: "Please sign in to publish a discussion." }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Please submit valid discussion details." }, { status: 400 });
  }
  const input = readPostInput(payload);
  if (!input) return Response.json({ error: "Please provide a valid title and discussion." }, { status: 400 });

  try {
    if (input.bookId && !(await prisma.book.findUnique({ where: { id: input.bookId }, select: { id: true } }))) {
      return Response.json({ error: "The selected book could not be found." }, { status: 400 });
    }
    const post = await prisma.post.create({
      data: { ...input, userId: user.id },
      include: { author: { select: postAuthorSelect } },
    });
    return Response.json(toPostDto(post), { status: 201 });
  } catch (error) {
    console.error("Could not create discussion.", error);
    return Response.json({ error: "Could not publish this discussion. Please try again." }, { status: 500 });
  }
}

import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return Response.json({ error: "Please sign in to view your reading list." }, { status: 401 });

  try {
    const reads = await prisma.bookRead.findMany({
      where: { userId: user.id },
      orderBy: { readAt: "desc" },
    });
    return Response.json(reads.map((read) => ({
      id: read.id,
      userId: read.userId,
      bookId: read.bookId,
      readAt: read.readAt.toISOString(),
    })), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load reading status.", error);
    return Response.json({ error: "Could not load your reading list." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return Response.json({ error: "Please sign in to mark a book as read." }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Please select a valid book." }, { status: 400 });
  }
  const bookId = payload && typeof payload === "object" ? (payload as Record<string, unknown>).bookId : null;
  if (typeof bookId !== "string" || !bookId) return Response.json({ error: "Please select a valid book." }, { status: 400 });

  try {
    const book = await prisma.book.findUnique({ where: { id: bookId }, select: { id: true } });
    if (!book) return Response.json({ error: "The selected book could not be found." }, { status: 404 });
    const read = await prisma.bookRead.upsert({
      where: { userId_bookId: { userId: user.id, bookId } },
      create: { userId: user.id, bookId },
      update: {},
    });
    return Response.json({ id: read.id, userId: read.userId, bookId: read.bookId, readAt: read.readAt.toISOString() });
  } catch (error) {
    console.error("Could not update reading status.", error);
    return Response.json({ error: "Could not mark this book as read." }, { status: 500 });
  }
}

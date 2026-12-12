import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return Response.json({ error: "Please sign in to view saved books." }, { status: 401 });

  try {
    const savedBooks = await prisma.savedBook.findMany({
      where: { userId: user.id },
      select: { bookId: true },
      orderBy: { createdAt: "desc" },
    });
    return Response.json(savedBooks.map((savedBook) => savedBook.bookId), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load saved books.", error);
    return Response.json({ error: "Could not load your saved books." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return Response.json({ error: "Please sign in to save books." }, { status: 401 });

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
    await prisma.savedBook.upsert({
      where: { userId_bookId: { userId: user.id, bookId } },
      create: { userId: user.id, bookId },
      update: {},
    });
    return Response.json({ saved: true });
  } catch (error) {
    console.error("Could not save book.", error);
    return Response.json({ error: "Could not save this book. Please try again." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return Response.json({ error: "Please sign in to remove saved books." }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Please select a valid book." }, { status: 400 });
  }
  const bookId = payload && typeof payload === "object" ? (payload as Record<string, unknown>).bookId : null;
  if (typeof bookId !== "string" || !bookId) return Response.json({ error: "Please select a valid book." }, { status: 400 });

  try {
    await prisma.savedBook.deleteMany({ where: { userId: user.id, bookId } });
    return Response.json({ saved: false });
  } catch (error) {
    console.error("Could not remove saved book.", error);
    return Response.json({ error: "Could not remove this saved book. Please try again." }, { status: 500 });
  }
}

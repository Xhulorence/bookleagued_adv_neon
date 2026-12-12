import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const ratings = await prisma.rating.findMany({ orderBy: { createdAt: "asc" } });
    return Response.json(ratings.map((rating) => ({
      id: rating.id,
      value: rating.value,
      userId: rating.userId,
      bookId: rating.bookId,
      createdAt: rating.createdAt.toISOString(),
      updatedAt: rating.updatedAt.toISOString(),
    })), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load book ratings.", error);
    return Response.json({ error: "Book ratings are temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return Response.json({ error: "Please sign in to rate a book." }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Please submit a valid rating." }, { status: 400 });
  }
  if (!payload || typeof payload !== "object") return Response.json({ error: "Please submit a valid rating." }, { status: 400 });
  const body = payload as Record<string, unknown>;
  if (typeof body.bookId !== "string" || !body.bookId || !Number.isInteger(body.value) ||
      typeof body.value !== "number" || body.value < 1 || body.value > 5) {
    return Response.json({ error: "Choose a whole-number rating from 1 to 5." }, { status: 400 });
  }

  try {
    const hasRead = await prisma.bookRead.findUnique({
      where: { userId_bookId: { userId: user.id, bookId: body.bookId } },
      select: { id: true },
    });
    if (!hasRead) return Response.json({ error: "Mark this book as read before rating it." }, { status: 409 });
    const rating = await prisma.rating.upsert({
      where: { userId_bookId: { userId: user.id, bookId: body.bookId } },
      create: { userId: user.id, bookId: body.bookId, value: body.value },
      update: { value: body.value },
    });
    return Response.json({
      id: rating.id,
      value: rating.value,
      userId: rating.userId,
      bookId: rating.bookId,
      createdAt: rating.createdAt.toISOString(),
      updatedAt: rating.updatedAt.toISOString(),
    });
  } catch (error) {
    console.error("Could not save book rating.", error);
    return Response.json({ error: "Could not save this rating." }, { status: 400 });
  }
}

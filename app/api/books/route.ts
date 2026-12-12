import { Prisma } from "@prisma/client";
import { initialBooks } from "@/lib/book-seed";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await prisma.book.createMany({
      data: initialBooks.map(({ coverImageUrl, ...book }) => ({ ...book, coverImage: coverImageUrl, addedByUserId: null })),
      skipDuplicates: true,
    });
    const books = await prisma.book.findMany({ orderBy: [{ createdAt: "desc" }, { title: "asc" }] });
    return Response.json(books.map(({ coverImage, ...book }) => ({ ...book, coverImageUrl: coverImage })), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load books from the database.", error);
    return Response.json({ error: "The book collection is temporarily unavailable." }, { status: 503 });
  }
}

function readBookInput(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const body = value as Record<string, unknown>;
  const { title, author, genre, description, coverImageUrl } = body;
  if (
    typeof title !== "string" || !title.trim() || title.trim().length > 180 ||
    typeof author !== "string" || !author.trim() || author.trim().length > 120 ||
    typeof genre !== "string" || !genre.trim() || genre.trim().length > 60 ||
    typeof description !== "string" || !description.trim() || description.trim().length > 5000 ||
    (coverImageUrl !== undefined && typeof coverImageUrl !== "string") ||
    (typeof coverImageUrl === "string" && coverImageUrl.length > 2048)
  ) return null;

  return {
    title: title.trim(),
    author: author.trim(),
    genre: genre.trim(),
    description: description.trim(),
    coverImageUrl: typeof coverImageUrl === "string" && coverImageUrl.trim() ? coverImageUrl.trim() : null,
  };
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return Response.json({ error: "Please sign in to add a book." }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Please submit valid book details." }, { status: 400 });
  }
  const input = readBookInput(payload);
  if (!input) return Response.json({ error: "Please provide valid title, author, genre, description, and cover details." }, { status: 400 });

  try {
    const book = await prisma.book.create({
      data: {
        title: input.title,
        author: input.author,
        genre: input.genre,
        description: input.description,
        coverImage: input.coverImageUrl,
        addedByUserId: user.id,
      },
    });
    return Response.json({ ...book, coverImageUrl: book.coverImage }, { status: 201 });
  } catch (error) {
    console.error("Could not create book.", error);
    return Response.json({ error: "Could not add this book. Please try again." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return Response.json({ error: "Please sign in to edit a book." }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Please submit valid book details." }, { status: 400 });
  }
  const body = payload && typeof payload === "object" ? payload as Record<string, unknown> : {};
  const input = readBookInput(body);
  if (typeof body.id !== "string" || !body.id || !input) {
    return Response.json({ error: "Please provide a valid book and its details." }, { status: 400 });
  }

  try {
    const updated = await prisma.book.updateMany({
      where: { id: body.id, addedByUserId: user.id },
      data: {
        title: input.title,
        author: input.author,
        genre: input.genre,
        description: input.description,
        coverImage: input.coverImageUrl,
      },
    });
    if (!updated.count) return Response.json({ error: "Book not found or you do not have permission to edit it." }, { status: 404 });
    const book = await prisma.book.findUnique({ where: { id: body.id } });
    return Response.json(book ? { ...book, coverImageUrl: book.coverImage } : null);
  } catch (error) {
    console.error("Could not update book.", error);
    return Response.json({ error: "Could not save this book. Please try again." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return Response.json({ error: "Please sign in to remove a book." }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Please select a valid book." }, { status: 400 });
  }
  const id = payload && typeof payload === "object" ? (payload as Record<string, unknown>).id : null;
  if (typeof id !== "string" || !id) return Response.json({ error: "Please select a valid book." }, { status: 400 });

  try {
    const result = await prisma.book.deleteMany({ where: { id, addedByUserId: user.id } });
    if (!result.count) return Response.json({ error: "Book not found or you do not have permission to remove it." }, { status: 404 });
    return new Response(null, { status: 204 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      console.error("Database rejected book deletion.", error);
    } else {
      console.error("Could not delete book.", error);
    }
    return Response.json({ error: "Could not remove this book. Please try again." }, { status: 500 });
  }
}

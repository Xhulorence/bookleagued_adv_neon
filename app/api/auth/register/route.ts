import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  if (!process.env.DATABASE_URL) {
    return Response.json(
      { error: "Database is not configured. Set DATABASE_URL in .env.local and run npm run db:migrate." },
      { status: 503 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Please submit valid registration details." }, { status: 400 });
  }

  if (!payload || typeof payload !== "object") {
    return Response.json({ error: "Please submit valid registration details." }, { status: 400 });
  }

  const { name, email, password, confirmPassword } = payload as Record<string, unknown>;
  if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string" || typeof confirmPassword !== "string") {
    return Response.json({ error: "Name, email, password, and password confirmation are required." }, { status: 400 });
  }

  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedName || normalizedName.length > 80) {
    return Response.json({ error: "Name must be between 1 and 80 characters." }, { status: 400 });
  }
  if (normalizedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return Response.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  if (password.length < 8 || new TextEncoder().encode(password).length > 72) {
    return Response.json({ error: "Password must be at least 8 characters and no more than 72 bytes." }, { status: 400 });
  }
  if (password !== confirmPassword) {
    return Response.json({ error: "Passwords do not match." }, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const user = await prisma.user.create({
      data: {
        name: normalizedName,
        email: normalizedEmail,
        passwordHash,
        avatar: normalizedName.slice(0, 2).toUpperCase(),
        avatarImageUrl: "/images/profile-dog.jpg",
      },
      select: { id: true },
    });
    return Response.json({ id: user.id }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return Response.json({ error: "An account with that email already exists." }, { status: 409 });
    }
    console.error("Could not register the BookLeagued user.", error);
    return Response.json({ error: "Could not create your account. Please try again later." }, { status: 500 });
  }
}

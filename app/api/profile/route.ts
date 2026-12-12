import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function toProfileDto(user: NonNullable<Awaited<ReturnType<typeof getAuthenticatedUser>>>) {
  return {
    id: user.id,
    name: user.name ?? "",
    email: user.email ?? "",
    avatar: user.avatar ?? "",
    avatarImageUrl: user.avatarImageUrl,
    bio: user.bio ?? "",
    createdAt: user.createdAt.toISOString(),
  };
}

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return Response.json({ error: "Please sign in to view your profile." }, { status: 401 });
  return Response.json(toProfileDto(user), { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return Response.json({ error: "Please sign in to update your profile." }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Please submit valid profile details." }, { status: 400 });
  }
  if (!payload || typeof payload !== "object") return Response.json({ error: "Please submit valid profile details." }, { status: 400 });

  const body = payload as Record<string, unknown>;
  const { name, bio, avatar, avatarImageUrl } = body;
  if (typeof name !== "string" || !name.trim() || name.trim().length > 80) {
    return Response.json({ error: "Display name must be between 1 and 80 characters." }, { status: 400 });
  }
  if (typeof bio !== "string" || bio.length > 240) {
    return Response.json({ error: "Your bio must be 240 characters or fewer." }, { status: 400 });
  }
  if (typeof avatar !== "string" || avatar.trim().length > 2) {
    return Response.json({ error: "Avatar initials must be no more than 2 characters." }, { status: 400 });
  }
  if (avatarImageUrl !== undefined && avatarImageUrl !== null && typeof avatarImageUrl !== "string") {
    return Response.json({ error: "Please choose a valid profile image." }, { status: 400 });
  }
  if (typeof avatarImageUrl === "string" && avatarImageUrl.length > 2_800_000) {
    return Response.json({ error: "Please choose an image smaller than 2 MB." }, { status: 413 });
  }
  if (
    typeof avatarImageUrl === "string" &&
    avatarImageUrl.startsWith("data:") &&
    !/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(avatarImageUrl)
  ) {
    return Response.json({ error: "Profile images must be PNG, JPEG, WebP, or GIF." }, { status: 400 });
  }
  if (
    typeof avatarImageUrl === "string" &&
    !avatarImageUrl.startsWith("data:image/") &&
    !avatarImageUrl.startsWith("/images/") &&
    !/^https?:\/\/\S+$/i.test(avatarImageUrl)
  ) {
    return Response.json({ error: "Please choose a valid profile image." }, { status: 400 });
  }

  try {
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        name: name.trim(),
        bio: bio.trim(),
        avatar: avatar.trim(),
        avatarImageUrl: avatarImageUrl === undefined ? user.avatarImageUrl : avatarImageUrl,
      },
    });
    return Response.json(toProfileDto(updated), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not update user profile.", error);
    return Response.json({ error: "Could not save your profile. Please try again." }, { status: 500 });
  }
}

export async function DELETE() {
  const user = await getAuthenticatedUser();
  if (!user) return Response.json({ error: "Please sign in to delete your account." }, { status: 401 });

  try {
    await prisma.user.delete({ where: { id: user.id } });
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Could not delete user account.", error);
    return Response.json({ error: "Could not delete your account. Please try again." }, { status: 500 });
  }
}

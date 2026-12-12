import { auth } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";

export { auth };

export async function getAuthenticatedUser() {
  const { data: session, error } = await auth.getSession();
  if (error) throw error;

  const identity = session?.user;
  const email = identity?.email?.trim().toLowerCase();
  if (!identity?.id || !email) return null;

  const name = identity.name?.trim().slice(0, 80) || "Reader";
  const linkedUser = await prisma.user.findUnique({
    where: { neonAuthUserId: identity.id },
  });
  if (linkedUser) {
    return prisma.user.update({
      where: { id: linkedUser.id },
      data: { email, name },
    });
  }

  const emailUser = await prisma.user.findUnique({ where: { email } });
  if (emailUser?.neonAuthUserId && emailUser.neonAuthUserId !== identity.id) {
    console.error("Neon Auth email is already linked to a different application profile.");
    return null;
  }
  if (emailUser) {
    return prisma.user.update({
      where: { id: emailUser.id },
      data: { neonAuthUserId: identity.id, name },
    });
  }

  try {
    return await prisma.user.create({
      data: {
        neonAuthUserId: identity.id,
        email,
        name,
        avatar: name.slice(0, 2).toUpperCase(),
        avatarImageUrl: identity.image || "/images/profile-dog.jpg",
      },
    });
  } catch (createError) {
    const userCreatedConcurrently = await prisma.user.findUnique({
      where: { neonAuthUserId: identity.id },
    });
    if (userCreatedConcurrently) return userCreatedConcurrently;
    throw createError;
  }
}

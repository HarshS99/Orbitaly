import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models";
import { hasRole, type UserRole } from "@/lib/security";

export interface AuthenticatedActor {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  image?: string;
  emailVerified: boolean;
}

export async function getAuthenticatedActor(): Promise<AuthenticatedActor | null> {
  const session = await auth();
  if (!session?.user?.id) return null;

  const db = await connectDB();
  if (!db) return null;

  const user = await User.findById(session.user.id).lean();
  if (!user || user.status === "suspended") return null;

  return {
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    role: user.role as UserRole,
    image: user.image,
    emailVerified: Boolean(user.emailVerified),
  };
}

export async function requireRole(allowedRoles: UserRole[]): Promise<AuthenticatedActor | null> {
  const actor = await getAuthenticatedActor();
  if (!actor) return null;
  if (!hasRole(actor.role, allowedRoles)) return null;
  return actor;
}

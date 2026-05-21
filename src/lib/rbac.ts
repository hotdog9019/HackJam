import type { UserRole } from "@/lib/domain";

export type SessionLike = {
  user?: {
    id?: string | null;
    role?: string | null;
  } | null;
} | null;

const rolePower: Record<UserRole, number> = {
  GUEST: 0,
  PARTICIPANT: 10,
  SPONSOR: 20,
  JURY: 30,
  ORGANIZER: 40,
  ADMIN: 50,
};

export function normalizeRole(role: string | null | undefined): UserRole {
  if (
    role === "PARTICIPANT" ||
    role === "SPONSOR" ||
    role === "JURY" ||
    role === "ORGANIZER" ||
    role === "ADMIN"
  ) {
    return role;
  }

  return "GUEST";
}

export function getSessionRole(session: SessionLike): UserRole {
  return normalizeRole(session?.user?.role);
}

export function hasRole(session: SessionLike, allowedRoles: UserRole[]): boolean {
  const role = getSessionRole(session);
  return allowedRoles.includes(role);
}

export function hasAtLeastRole(session: SessionLike, minimumRole: UserRole): boolean {
  return rolePower[getSessionRole(session)] >= rolePower[minimumRole];
}

export function assertRouteRole(session: SessionLike, allowedRoles: UserRole[]) {
  if (!session?.user?.id) {
    return Response.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  if (!hasRole(session, allowedRoles)) {
    return Response.json({ error: "Недостаточно прав" }, { status: 403 });
  }

  return null;
}

export function assertActionRole(session: SessionLike, allowedRoles: UserRole[]) {
  if (!session?.user?.id) {
    throw new Error("Требуется авторизация");
  }

  if (!hasRole(session, allowedRoles)) {
    throw new Error("Недостаточно прав");
  }
}

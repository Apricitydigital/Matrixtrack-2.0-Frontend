/** Login roles. The single source for the role list, used by the API, the scripts and the frontend. */
export const ROLES = ['admin', 'commissioner', 'ulb', 'viewer'] as const;
export type Role = (typeof ROLES)[number];
export type User = { id: string; hash: string; role: Role };

export const isRole = (r: unknown): r is Role => (ROLES as readonly unknown[]).includes(r);

/** Looks a user up in the USERS env var (a JSON list). Missing or invalid USERS means nobody can log in.
 * shortcut: users live in one env var; replace this function with a Postgres lookup when users need managing. */
export async function findUser(id: string): Promise<User | undefined> {
  let list: unknown;
  try {
    list = JSON.parse(process.env.USERS ?? '');
  } catch {
    return undefined;
  }
  if (!Array.isArray(list)) return undefined;
  const u = list.find((x) => typeof x?.id === 'string' && x.id.toLowerCase() === id.toLowerCase());
  return u && typeof u.hash === 'string' && isRole(u.role) ? { id: u.id, hash: u.hash, role: u.role } : undefined;
}

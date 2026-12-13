import { UserRole } from '../users/user.entity';

export interface Scope {
  isAdmin: boolean;
  deccent: number | null;
  decagenc: number | null;
}

/**
 * Build the data scope of an authenticated request. Admins are unrestricted;
 * regular users are limited to their approved center/agency.
 */
export function scopeFromUser(
  user?:
    | {
        role?: string | null;
        deccent?: number | null;
        decagenc?: number | null;
      }
    | null,
): Scope {
  return {
    isAdmin: user?.role === UserRole.ADMIN,
    deccent: user?.deccent ?? null,
    decagenc: user?.decagenc ?? null,
  };
}

/** Returns the center/agency to filter on, or null when unrestricted. */
export function scopedCenter(
  scope?: Scope,
): { deccent: number; decagenc: number } | null {
  if (!scope || scope.isAdmin) return null;
  if (scope.deccent == null || scope.decagenc == null) return null;
  return { deccent: scope.deccent, decagenc: scope.decagenc };
}

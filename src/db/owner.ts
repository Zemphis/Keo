import { useUserId } from '../auth/auth';
import { GUEST, type Owner } from './types';

/**
 * Whose rows local reads and writes should use: the signed-in user's id, or 'guest'. Lessons,
 * reviews and the workspace (Phases 4–6) write through this, so the same code serves both.
 */
export function useDataOwner(): Owner {
  return useUserId() ?? GUEST;
}

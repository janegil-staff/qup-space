// apps/api/src/services/blockService.js

import { Block } from '../models/Block.js';

/** Ids of the people `userId` has blocked. */
export function blockedIdsFor(userId) {
  return Block.distinct('blocked', { blocker: userId });
}

/** Ids of the people who have blocked `userId`. */
export function blockersOf(userId) {
  return Block.distinct('blocker', { blocked: userId });
}

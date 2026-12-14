// apps/api/src/services/search.js
// Pure helpers for workspace search: building the match pattern and ranking results.
// Kept free of database code so they can be unit-tested.

export function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Case-insensitive "contains" pattern for MongoDB queries and in-memory checks. */
export function containsPattern(query) {
  return new RegExp(escapeRegex(query.trim()), 'i');
}

/**
 * How well `text` matches `query`: 100 exact, 80 starts with, 60 a word starts with,
 * 30 contains, 0 no match. Case-insensitive.
 */
export function textScore(text, query) {
  if (!text) return 0;
  const t = text.toLowerCase();
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  if (t === q) return 100;
  if (t.startsWith(q)) return 80;
  if (new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegex(q)}`, 'u').test(t)) return 60;
  if (t.includes(q)) return 30;
  return 0;
}

/**
 * Rank tasks for a query. Title matches beat key matches beat description matches; an exact
 * key ("WEB-24") always comes first. Open tasks rank above finished ones, and within the same
 * score the most recently updated wins.
 *
 * `tasks` are plain objects with key, title, description, completedAt and updatedAt.
 */
export function rankTasks(tasks, query, { exactKey = null, limit = 8 } = {}) {
  const scored = [];
  for (const task of tasks) {
    let score;
    if (exactKey && task.key === exactKey) score = 1000;
    else {
      score = Math.max(
        textScore(task.title, query),
        textScore(task.key, query) * 0.9,
        task.description && containsPattern(query).test(task.description) ? 10 : 0,
      );
    }
    if (score <= 0) continue;
    if (!task.completedAt) score += 5;
    scored.push({ task, score });
  }
  scored.sort(
    (a, b) => b.score - a.score || new Date(b.task.updatedAt) - new Date(a.task.updatedAt),
  );
  return scored.slice(0, limit).map((s) => s.task);
}

/** Rank projects by name, then key; active projects first. */
export function rankProjects(projects, query, limit = 5) {
  return projects
    .map((p) => ({
      p,
      score:
        Math.max(textScore(p.name, query), textScore(p.key, query) * 0.95) - (p.archivedAt ? 1 : 0),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.p.name.localeCompare(b.p.name))
    .slice(0, limit)
    .map((x) => x.p);
}

/** Rank people by name, then email. */
export function rankPeople(people, query, limit = 5) {
  return people
    .map((u) => ({
      u,
      score: Math.max(textScore(u.name, query), textScore(u.email, query) * 0.9),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.u.name.localeCompare(b.u.name))
    .slice(0, limit)
    .map((x) => x.u);
}

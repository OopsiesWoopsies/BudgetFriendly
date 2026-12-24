// Removes any changes (categories, rows) added in the editing session that wanted to be removed and edits the remainder to reduce DOM manipulation
export function stagedChangesCleanup(changes) {
  // eslint-disable-next-line
  for (const [id, value] of changes.removing) {
    if (changes.adding.get(id) === undefined) continue;

    changes.adding.delete(id);
    changes.removing.delete(id);
    changes.editing.delete(id);
  }

  for (const [id, value] of changes.editing) {
    if (changes.adding.get(id) === undefined) continue;

    changes.adding.set(id, value);
    changes.editing.delete(id);
  }
}

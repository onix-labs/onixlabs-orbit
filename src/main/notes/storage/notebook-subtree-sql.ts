/**
 * SQL that selects a notebook's id and the ids of all its sections, at any depth. Takes one
 * parameter: the notebook's id.
 */
export const notebookSubtreeSql: string =
  'WITH RECURSIVE tree(id) AS (SELECT ? UNION SELECT b.id FROM notes_notebooks b JOIN tree ON b.parent_id = tree.id) SELECT id FROM tree';

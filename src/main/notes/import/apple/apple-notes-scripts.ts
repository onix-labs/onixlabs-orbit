/**
 * The JavaScript for Automation scripts the Apple Notes import runs, each reading its input from
 * one JSON argument and printing JSON. They only read: nothing in Notes is changed.
 *
 * - `list` answers every note's id, name, account, folder path (top folder first), whether it is
 *   locked, and its dates. It reads each folder's notes' properties in bulk, which Notes answers far
 *   faster than note by note.
 * - `bodies` answers the HTML of the notes named by `ids`; a locked note answers no body.
 */
export const appleNotesScripts: Readonly<Record<'list' | 'bodies', string>> = {
  list: `function run(argv) {
  var Notes = Application('Notes');
  var out = [];
  Notes.accounts().forEach(function (account) {
    var accountName = account.name();
    account.folders().forEach(function (folder) {
      var path = [];
      var current = folder;
      try {
        while (current && current.class() === 'folder') {
          path.unshift(current.name());
          current = current.container();
        }
      } catch (error) {}
      var notes = folder.notes;
      var ids = notes.id();
      var names = notes.name();
      var locked = notes.passwordProtected();
      var created = notes.creationDate();
      var modified = notes.modificationDate();
      for (var i = 0; i < ids.length; i++) {
        out.push({
          id: ids[i],
          name: names[i],
          account: accountName,
          folder: path,
          isLocked: locked[i] === true,
          createdAt: created[i].toISOString(),
          updatedAt: modified[i].toISOString()
        });
      }
    });
  });
  return JSON.stringify(out);
}`,
  bodies: `function run(argv) {
  var input = JSON.parse(argv[0]);
  var Notes = Application('Notes');
  return JSON.stringify(input.ids.map(function (id) {
    var note = Notes.notes.byId(id);
    return { id: id, body: note.passwordProtected() ? '' : note.body() };
  }));
}`,
};

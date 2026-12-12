/**
 * The JavaScript for Automation scripts that talk to Apple Reminders. Each reads its input from
 * `argv[0]` as JSON and prints JSON. Writing sets only the properties its input names, so a change
 * to one leaves the rest of a reminder as Reminders has it. Reading uses Reminders' bulk property getters (one Apple Event
 * per property, not per reminder), which keeps long lists quick.
 */
export const remindersScripts: Readonly<
  Record<'lists' | 'createList' | 'pull' | 'write' | 'remove' | 'removeList', string>
> = {
  lists: `function run(argv) {
  const app = Application('Reminders');
  const ids = app.lists.id();
  const names = app.lists.name();
  return JSON.stringify(ids.map(function (id, index) { return { id: id, name: names[index] }; }));
}`,
  createList: `function run(argv) {
  const input = JSON.parse(argv[0]);
  const app = Application('Reminders');
  const list = app.List({ name: input.name });
  app.lists.push(list);
  return JSON.stringify({ id: list.id(), name: list.name() });
}`,
  pull: `function run(argv) {
  const input = JSON.parse(argv[0]);
  const app = Application('Reminders');
  const list = app.lists.byId(input.listId);
  if (!list.exists()) { return JSON.stringify({ missing: true, reminders: [] }); }
  const all = list.reminders;
  const iso = function (date) { return date ? date.toISOString() : null; };
  const pad = function (n) { return (n < 10 ? '0' : '') + n; };
  const day = function (date) {
    return date ? date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) : null;
  };
  const ids = all.id();
  const names = all.name();
  const bodies = all.body();
  const completed = all.completed();
  const completedAt = all.completionDate();
  const due = all.dueDate();
  const allDay = all.allDayDueDate();
  const remind = all.remindMeDate();
  const priorities = all.priority();
  const modified = all.modificationDate();
  let flagged = null;
  try { flagged = all.flagged(); } catch (error) { flagged = null; }
  return JSON.stringify({
    missing: false,
    reminders: ids.map(function (id, i) {
      return {
        id: id,
        name: names[i] || '',
        body: bodies[i] || null,
        completed: completed[i] === true,
        completionDate: iso(completedAt[i]),
        dueDate: iso(due[i]),
        allDayDueDate: day(allDay[i]),
        remindMeDate: iso(remind[i]),
        priority: priorities[i] || 0,
        flagged: flagged ? flagged[i] === true : null,
        modificationDate: iso(modified[i])
      };
    })
  });
}`,
  write: `function run(argv) {
  const input = JSON.parse(argv[0]);
  const app = Application('Reminders');
  const list = app.lists.byId(input.listId);
  if (!list.exists()) { throw new Error('The Reminders list is missing.'); }
  const fields = input.fields;
  const has = function (name) { return Object.prototype.hasOwnProperty.call(fields, name); };
  let reminder;
  if (input.reminderId) {
    reminder = list.reminders.byId(input.reminderId);
    if (!reminder.exists()) { return JSON.stringify({ missing: true, id: input.reminderId }); }
  } else {
    reminder = app.Reminder({ name: fields.name });
    list.reminders.push(reminder);
  }
  if (has('name')) { reminder.name = fields.name; }
  if (has('body')) { reminder.body = fields.body; }
  if (has('priority')) { reminder.priority = fields.priority; }
  if (has('dueDate')) {
    try {
      if (fields.allDayDueDate) {
        const parts = fields.allDayDueDate.split('-').map(Number);
        reminder.allDayDueDate = new Date(parts[0], parts[1] - 1, parts[2]);
      } else if (fields.dueDate) {
        reminder.dueDate = new Date(fields.dueDate);
      } else {
        reminder.dueDate = null;
      }
    } catch (error) {}
  }
  if (has('remindMeDate')) {
    try { reminder.remindMeDate = fields.remindMeDate ? new Date(fields.remindMeDate) : null; } catch (error) {}
  }
  if (has('completed')) { reminder.completed = fields.completed; }
  if (has('flagged')) { try { reminder.flagged = fields.flagged; } catch (error) {} }
  return JSON.stringify({ missing: false, id: reminder.id() });
}`,
  remove: `function run(argv) {
  const input = JSON.parse(argv[0]);
  const app = Application('Reminders');
  const list = app.lists.byId(input.listId);
  if (list.exists()) {
    const reminder = list.reminders.byId(input.reminderId);
    if (reminder.exists()) { app.delete(reminder); }
  }
  return JSON.stringify({ missing: false, id: input.reminderId });
}`,
  removeList: `function run(argv) {
  const input = JSON.parse(argv[0]);
  const app = Application('Reminders');
  const list = app.lists.byId(input.listId);
  const missing = !list.exists();
  if (!missing) { app.delete(list); }
  return JSON.stringify({ missing: missing, id: input.listId });
}`,
};

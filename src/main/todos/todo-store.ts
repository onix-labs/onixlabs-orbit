import type { RepeatRule } from '@shared/todos/repeat-rule';
import { repeatRuleSchema } from '@shared/todos/repeat-rule-schema';
import type { Todo } from '@shared/todos/todo';
import { isTodoId } from '@shared/todos/is-todo-id';
import { isTodoListId } from '@shared/todos/is-todo-list-id';
import { isTodoSectionId } from '@shared/todos/is-todo-section-id';
import type { TodoId } from '@shared/todos/todo-id';
import type { TodoList } from '@shared/todos/todo-list';
import { TodoListColour } from '@shared/todos/todo-list-colour';
import type { TodoListId } from '@shared/todos/todo-list-id';
import { TodoPriority } from '@shared/todos/todo-priority';
import type { TodoSection } from '@shared/todos/todo-section';
import type { TodoSectionId } from '@shared/todos/todo-section-id';
import type { TodoStep } from '@shared/todos/todo-step';
import { todoStepSchema } from '@shared/todos/todo-step-schema';
import type { TodoSource } from '@shared/todos/todo-source';
import { todoSourceSchema } from '@shared/todos/todo-source-schema';
import { TodoSyncService } from '@shared/todos/todo-sync-service';
import { isAccountId } from '@shared/accounts/is-account-id';
import * as z from 'zod';
import type { ZodSafeParseResult, ZodType } from 'zod';

import type { Database } from '../storage/database';
import type { SqliteRow } from '../storage/sqlite-row';
import type { SqliteStatement } from '../storage/sqlite-statement';
import type { SqliteValue } from '../storage/sqlite-value';
import type { FieldTimes } from './field-times';
import type { SyncBase } from './sync/sync-base';
import type { LinkState } from './link-state';
import type { PendingTodoChange } from './pending-todo-change';
import type { StoredLink } from './stored-link';
import { TodoField } from './todo-field';

const stepsSchema: ZodType<ReadonlyArray<TodoStep>> = z.array(todoStepSchema);
const tagsSchema: ZodType<ReadonlyArray<string>> = z.array(z.string());
const fieldTimesSchema: ZodType<FieldTimes> = z.partialRecord(z.enum(TodoField), z.string());

const todoColumns: string = `id, list_id, title, notes, due_date, due_time, due_time_zone, reminder_at, repeat_rule,
  priority, is_flagged, completed_at, is_archived, sort_order, tags, steps, field_times, created_at, updated_at,
  source, start_date, section_id`;

// Records a change for a linked list's push; a list that is not linked keeps no change log.
const recordChangeSql: string = `INSERT INTO todo_changes (list_id, todo_id, remote_id, is_deleted, changed_at)
  SELECT ?, ?, (SELECT remote_id FROM todo_remote_items WHERE list_id = ? AND todo_id = ?), ?, ?
  WHERE EXISTS (SELECT 1 FROM todo_list_links WHERE list_id = ?)`;

/**
 * Orbit's own copy of every list and to-do, in SQLite, plus what linked lists need to sync: the
 * change log, the mapping to the service's ids, and each link's bookmark. Values a later version
 * no longer understands fall back to safe defaults rather than breaking the list.
 */
export class TodoStore {
  /**
   * @param database Orbit's database.
   * @param filesReleased Told after a deletion took files off to-dos, so the attachment store can
   * delete those nothing else refers to.
   */
  public constructor(
    private readonly database: Database,
    private readonly filesReleased: () => void = (): void => undefined,
  ) {}

  public async listLists(): Promise<ReadonlyArray<TodoList>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT l.*, k.service, k.account_id, k.remote_list_id, k.remote_list_name, k.linked_at, k.last_synced_at,
        k.last_error, (SELECT COUNT(DISTINCT c.todo_id) FROM todo_changes c WHERE c.list_id = l.id) AS waiting
        FROM todo_lists l LEFT JOIN todo_list_links k ON k.list_id = l.id ORDER BY l.sort_order, l.created_at`,
      [],
    );
    return rows.flatMap((row: SqliteRow): ReadonlyArray<TodoList> => {
      const list: TodoList | undefined = this.readList(row);
      return list === undefined ? [] : [list];
    });
  }

  public async getList(listId: TodoListId): Promise<TodoList | undefined> {
    const lists: ReadonlyArray<TodoList> = await this.listLists();
    return lists.find((list: TodoList): boolean => list.id === listId);
  }

  public async saveList(list: TodoList): Promise<void> {
    await this.database.transaction([
      {
        sql: `INSERT INTO todo_lists (id, name, colour, icon, sort_order, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT (id) DO UPDATE SET name = excluded.name, colour = excluded.colour, icon = excluded.icon,
            sort_order = excluded.sort_order, updated_at = excluded.updated_at`,
        parameters: [list.id, list.name, list.colour, list.icon, list.order, list.createdAt, list.updatedAt],
      },
    ]);
  }

  public async deleteList(listId: TodoListId): Promise<void> {
    const hadFiles: boolean = await this.hasFiles(
      'SELECT 1 FROM todo_attachments WHERE todo_id IN (SELECT id FROM todos WHERE list_id = ?) LIMIT 1',
      listId,
    );
    await this.database.transaction([
      {
        sql: 'DELETE FROM todo_attachments WHERE todo_id IN (SELECT id FROM todos WHERE list_id = ?)',
        parameters: [listId],
      },
      ...['todo_changes', 'todo_remote_items', 'todo_list_links', 'todos', 'todo_sections'].map(
        (table: string): SqliteStatement => ({
          sql: `DELETE FROM ${table} WHERE list_id = ?`,
          parameters: [listId],
        }),
      ),
      { sql: 'DELETE FROM todo_lists WHERE id = ?', parameters: [listId] },
    ]);
    if (hadFiles) {
      this.filesReleased();
    }
  }

  public async reorderLists(listIds: ReadonlyArray<TodoListId>, now: string): Promise<void> {
    await this.database.transaction(
      listIds.map((listId: TodoListId, index: number): SqliteStatement => ({
        sql: 'UPDATE todo_lists SET sort_order = ?, updated_at = ? WHERE id = ?',
        parameters: [index, now, listId],
      })),
    );
  }

  /**
   * @param listId One list's sections, or every list's when missing.
   * @returns Returns the sections, in their lists' order.
   */
  public async listSections(listId?: TodoListId): Promise<ReadonlyArray<TodoSection>> {
    const rows: ReadonlyArray<SqliteRow> =
      listId === undefined
        ? await this.database.query('SELECT * FROM todo_sections ORDER BY sort_order, created_at', [])
        : await this.database.query('SELECT * FROM todo_sections WHERE list_id = ? ORDER BY sort_order, created_at', [
            listId,
          ]);
    return rows.flatMap((row: SqliteRow): ReadonlyArray<TodoSection> => {
      const section: TodoSection | undefined = this.readSection(row);
      return section === undefined ? [] : [section];
    });
  }

  public async getSection(sectionId: TodoSectionId): Promise<TodoSection | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT * FROM todo_sections WHERE id = ?', [
      sectionId,
    ]);
    return rows[0] === undefined ? undefined : this.readSection(rows[0]);
  }

  public async saveSection(section: TodoSection): Promise<void> {
    await this.database.transaction([
      {
        sql: `INSERT INTO todo_sections (id, list_id, name, sort_order, is_folded, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT (id) DO UPDATE SET name = excluded.name, sort_order = excluded.sort_order,
            is_folded = excluded.is_folded, updated_at = excluded.updated_at`,
        parameters: [
          section.id,
          section.listId,
          section.name,
          section.order,
          section.isFolded ? 1 : 0,
          section.createdAt,
          section.updatedAt,
        ],
      },
    ]);
  }

  /** Deletes a section; its to-dos stay in the list, outside any section. */
  public async deleteSection(sectionId: TodoSectionId): Promise<void> {
    await this.database.transaction([
      { sql: 'UPDATE todos SET section_id = NULL WHERE section_id = ?', parameters: [sectionId] },
      { sql: 'DELETE FROM todo_sections WHERE id = ?', parameters: [sectionId] },
    ]);
  }

  public async reorderSections(sectionIds: ReadonlyArray<TodoSectionId>, now: string): Promise<void> {
    await this.database.transaction(
      sectionIds.map((sectionId: TodoSectionId, index: number): SqliteStatement => ({
        sql: 'UPDATE todo_sections SET sort_order = ?, updated_at = ? WHERE id = ?',
        parameters: [index, now, sectionId],
      })),
    );
  }

  /**
   * @param listId One list's to-dos, or every list's when missing.
   * @returns Returns the to-dos, archived ones included, in their lists' order.
   */
  public async listTodos(listId?: TodoListId): Promise<ReadonlyArray<Todo>> {
    const rows: ReadonlyArray<SqliteRow> =
      listId === undefined
        ? await this.database.query(`SELECT ${todoColumns} FROM todos ORDER BY sort_order`, [])
        : await this.database.query(`SELECT ${todoColumns} FROM todos WHERE list_id = ? ORDER BY sort_order`, [listId]);
    return rows.flatMap((row: SqliteRow): ReadonlyArray<Todo> => {
      const todo: Todo | undefined = this.readTodo(row);
      return todo === undefined ? [] : [todo];
    });
  }

  public async getTodo(todoId: TodoId): Promise<Todo | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(`SELECT ${todoColumns} FROM todos WHERE id = ?`, [
      todoId,
    ]);
    return rows[0] === undefined ? undefined : this.readTodo(rows[0]);
  }

  public async getFieldTimes(todoId: TodoId): Promise<FieldTimes> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT field_times FROM todos WHERE id = ?', [
      todoId,
    ]);
    return this.readJson(rows[0]?.['field_times'], fieldTimesSchema, {});
  }

  public async nextOrder(listId: TodoListId): Promise<number> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT MAX(sort_order) AS top FROM todos WHERE list_id = ?',
      [listId],
    );
    const top: SqliteValue | undefined = rows[0]?.['top'];
    return typeof top === 'number' ? top + 1 : 0;
  }

  /**
   * Writes a to-do, and records the change for its list's next push when asked to.
   * @param todo The to-do as it now is.
   * @param fieldTimes When each field last changed.
   * @param recordChange Whether a linked list should push this; a sync writing what it pulled does not.
   * @param previousListId The list it was in, when it moved: the old list's service deletes its copy.
   */
  public async saveTodo(
    todo: Todo,
    fieldTimes: FieldTimes,
    recordChange: boolean,
    previousListId?: TodoListId,
  ): Promise<void> {
    const statements: Array<SqliteStatement> = [];
    if (previousListId !== undefined && previousListId !== todo.listId) {
      statements.push(...this.removalStatements(previousListId, todo.id, todo.updatedAt));
    }
    statements.push({
      sql: `INSERT INTO todos (${todoColumns}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (id) DO UPDATE SET list_id = excluded.list_id, title = excluded.title, notes = excluded.notes,
          due_date = excluded.due_date, due_time = excluded.due_time, due_time_zone = excluded.due_time_zone,
          reminder_at = excluded.reminder_at, repeat_rule = excluded.repeat_rule, priority = excluded.priority,
          is_flagged = excluded.is_flagged, completed_at = excluded.completed_at, is_archived = excluded.is_archived,
          sort_order = excluded.sort_order, tags = excluded.tags, steps = excluded.steps,
          field_times = excluded.field_times, updated_at = excluded.updated_at, source = excluded.source,
          start_date = excluded.start_date, section_id = excluded.section_id,
          reminder_fired_at = CASE WHEN todos.reminder_at IS excluded.reminder_at THEN todos.reminder_fired_at END,
          due_posted_at = CASE WHEN todos.due_date IS excluded.due_date AND todos.due_time IS excluded.due_time
            AND todos.due_time_zone IS excluded.due_time_zone THEN todos.due_posted_at END`,
      parameters: [
        todo.id,
        todo.listId,
        todo.title,
        todo.notes,
        todo.due?.date ?? null,
        todo.due?.time ?? null,
        todo.due?.timeZone ?? null,
        todo.reminderAt ?? null,
        todo.repeat === undefined ? null : JSON.stringify(todo.repeat),
        todo.priority,
        todo.isFlagged ? 1 : 0,
        todo.completedAt ?? null,
        todo.isArchived ? 1 : 0,
        todo.order,
        JSON.stringify(todo.tags),
        JSON.stringify(todo.steps),
        JSON.stringify(fieldTimes),
        todo.createdAt,
        todo.updatedAt,
        todo.source === undefined ? null : JSON.stringify(todo.source),
        todo.startDate ?? null,
        todo.sectionId ?? null,
      ],
    });
    if (recordChange) {
      statements.push(this.changeStatement(todo.listId, todo.id, false, todo.updatedAt));
    }
    await this.database.transaction(statements);
  }

  public async reorderTodos(todoIds: ReadonlyArray<TodoId>, now: string): Promise<void> {
    await this.database.transaction(
      todoIds.map((todoId: TodoId, index: number): SqliteStatement => ({
        sql: 'UPDATE todos SET sort_order = ?, updated_at = ? WHERE id = ?',
        parameters: [index, now, todoId],
      })),
    );
  }

  /**
   * Deletes a to-do from Orbit.
   * @param todo The to-do.
   * @param now When.
   * @param recordChange Whether a linked list should delete the service's copy too.
   */
  public async deleteTodo(todo: Todo, now: string, recordChange: boolean): Promise<void> {
    const hadFiles: boolean = await this.hasFiles('SELECT 1 FROM todo_attachments WHERE todo_id = ? LIMIT 1', todo.id);
    await this.database.transaction([
      ...(recordChange
        ? this.removalStatements(todo.listId, todo.id, now)
        : [this.unmapStatement(todo.listId, todo.id)]),
      { sql: 'DELETE FROM todo_attachments WHERE todo_id = ?', parameters: [todo.id] },
      { sql: 'DELETE FROM todos WHERE id = ?', parameters: [todo.id] },
    ]);
    if (hadFiles) {
      this.filesReleased();
    }
  }

  /**
   * Gives a to-do the files another has, such as the next occurrence of a repeating one.
   * @param fromId The to-do whose files to share.
   * @param toId The to-do that gets them.
   * @param now When.
   */
  public async copyAttachments(fromId: TodoId, toId: TodoId, now: string): Promise<void> {
    await this.database.transaction([
      {
        sql: `INSERT OR IGNORE INTO todo_attachments (todo_id, attachment_id, file_name, media_type, size, added_at)
          SELECT ?, attachment_id, file_name, media_type, size, ? FROM todo_attachments WHERE todo_id = ?`,
        parameters: [toId, now, fromId],
      },
    ]);
  }

  public async getLink(listId: TodoListId): Promise<StoredLink | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT * FROM todo_list_links WHERE list_id = ?',
      [listId],
    );
    const row: SqliteRow | undefined = rows[0];
    const link: StoredLink | undefined = row === undefined ? undefined : this.readLink(row);
    return link === undefined || row === undefined
      ? undefined
      : { ...link, syncToken: this.optionalText(row['sync_token']) };
  }

  public async findLinkedList(service: TodoSyncService, remoteListId: string): Promise<TodoListId | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT list_id FROM todo_list_links WHERE service = ? AND remote_list_id = ?',
      [service, remoteListId],
    );
    const listId: SqliteValue | undefined = rows[0]?.['list_id'];
    return isTodoListId(listId) ? listId : undefined;
  }

  /**
   * Links a list and queues every to-do it holds for the first push. The table's key refuses a
   * second link, so a list can never be linked to two services.
   */
  public async saveLink(listId: TodoListId, link: StoredLink): Promise<void> {
    await this.database.transaction([
      {
        sql: `INSERT INTO todo_list_links (list_id, service, account_id, remote_list_id, remote_list_name, sync_token,
          linked_at, last_synced_at, last_error) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        parameters: [
          listId,
          link.service,
          link.accountId ?? null,
          link.remoteListId,
          link.remoteListName,
          link.syncToken ?? null,
          link.linkedAt,
          link.lastSyncedAt ?? null,
          link.lastError ?? null,
        ],
      },
      {
        sql: `INSERT INTO todo_changes (list_id, todo_id, remote_id, is_deleted, changed_at)
          SELECT list_id, id, NULL, 0, ? FROM todos WHERE list_id = ? AND is_archived = 0 ORDER BY sort_order`,
        parameters: [link.linkedAt, listId],
      },
    ]);
  }

  public async updateLinkState(listId: TodoListId, state: LinkState): Promise<void> {
    const sets: Array<string> = [];
    const parameters: Array<SqliteValue> = [];
    if (state.syncToken !== undefined) {
      sets.push('sync_token = ?');
      parameters.push(state.syncToken);
    }
    if (state.lastSyncedAt !== undefined) {
      sets.push('last_synced_at = ?');
      parameters.push(state.lastSyncedAt);
    }
    if (state.lastError !== undefined) {
      sets.push('last_error = ?');
      parameters.push(state.lastError);
    }
    if (sets.length > 0) {
      await this.database.transaction([
        { sql: `UPDATE todo_list_links SET ${sets.join(', ')} WHERE list_id = ?`, parameters: [...parameters, listId] },
      ]);
    }
  }

  /** Unlinks a list. Orbit's copy of every to-do stays. */
  public async deleteLink(listId: TodoListId): Promise<void> {
    await this.database.transaction(
      ['todo_changes', 'todo_remote_items', 'todo_list_links'].map((table: string): SqliteStatement => ({
        sql: `DELETE FROM ${table} WHERE list_id = ?`,
        parameters: [listId],
      })),
    );
  }

  public async remoteIdFor(listId: TodoListId, todoId: TodoId): Promise<string | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT remote_id FROM todo_remote_items WHERE list_id = ? AND todo_id = ?',
      [listId, todoId],
    );
    return this.optionalText(rows[0]?.['remote_id']);
  }

  /** The service's ids of every to-do of the list Orbit knows there. */
  public async remoteIdsOf(listId: TodoListId): Promise<ReadonlyArray<string>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT remote_id FROM todo_remote_items WHERE list_id = ?',
      [listId],
    );
    return rows.flatMap((row: SqliteRow): ReadonlyArray<string> => {
      const remoteId: string | undefined = this.optionalText(row['remote_id']);
      return remoteId === undefined ? [] : [remoteId];
    });
  }

  public async todoIdForRemote(listId: TodoListId, remoteId: string): Promise<TodoId | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT todo_id FROM todo_remote_items WHERE list_id = ? AND remote_id = ?',
      [listId, remoteId],
    );
    const todoId: SqliteValue | undefined = rows[0]?.['todo_id'];
    return isTodoId(todoId) ? todoId : undefined;
  }

  public async mapRemote(listId: TodoListId, todoId: TodoId, remoteId: string): Promise<void> {
    await this.database.transaction([
      {
        sql: 'INSERT OR REPLACE INTO todo_remote_items (list_id, todo_id, remote_id) VALUES (?, ?, ?)',
        parameters: [listId, todoId, remoteId],
      },
    ]);
  }

  /** What a linked to-do's fields were when Orbit and the service last agreed, if known. */
  public async remoteBase(listId: TodoListId, todoId: TodoId): Promise<SyncBase | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT base FROM todo_remote_items WHERE list_id = ? AND todo_id = ?',
      [listId, todoId],
    );
    const text: SqliteValue | undefined = rows[0]?.['base'];
    if (typeof text !== 'string') {
      return undefined;
    }
    try {
      const parsed: unknown = JSON.parse(text);
      return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
        ? Object.fromEntries(Object.entries(parsed))
        : undefined;
    } catch {
      return undefined;
    }
  }

  public async setRemoteBase(listId: TodoListId, todoId: TodoId, base: SyncBase): Promise<void> {
    await this.database.transaction([
      {
        sql: 'UPDATE todo_remote_items SET base = ? WHERE list_id = ? AND todo_id = ?',
        parameters: [JSON.stringify(base), listId, todoId],
      },
    ]);
  }

  /**
   * Forgets which of the service's to-dos a to-do is, keeping its unsent changes, so the next push
   * sends it as a new one.
   */
  public async forgetRemote(listId: TodoListId, todoId: TodoId): Promise<void> {
    await this.database.transaction([this.unmapStatement(listId, todoId)]);
  }

  public async pendingChanges(listId: TodoListId): Promise<ReadonlyArray<PendingTodoChange>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT seq, todo_id, remote_id, is_deleted FROM todo_changes WHERE list_id = ? ORDER BY seq',
      [listId],
    );
    return rows.flatMap((row: SqliteRow): ReadonlyArray<PendingTodoChange> => {
      const todoId: SqliteValue | undefined = row['todo_id'];
      const seq: SqliteValue | undefined = row['seq'];
      if (!isTodoId(todoId) || typeof seq !== 'number') {
        return [];
      }
      return [{ seq, todoId, remoteId: this.optionalText(row['remote_id']), isDeleted: row['is_deleted'] === 1 }];
    });
  }

  /** Forgets the changes a push has sent, up to and including `seq`. */
  public async clearChanges(listId: TodoListId, seq: number): Promise<void> {
    await this.database.transaction([
      { sql: 'DELETE FROM todo_changes WHERE list_id = ? AND seq <= ?', parameters: [listId, seq] },
    ]);
  }

  /** Open to-dos whose reminder time has come and that have not been shown. */
  public async remindersDue(now: string): Promise<ReadonlyArray<Todo>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${todoColumns} FROM todos WHERE reminder_at IS NOT NULL AND reminder_at <= ?
        AND reminder_fired_at IS NULL AND completed_at IS NULL AND is_archived = 0`,
      [now],
    );
    return rows.flatMap((row: SqliteRow): ReadonlyArray<Todo> => {
      const todo: Todo | undefined = this.readTodo(row);
      return todo === undefined ? [] : [todo];
    });
  }

  /** Open to-dos with a due day whose "it is due" event has not been posted. */
  public async dueNotPosted(): Promise<ReadonlyArray<Todo>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${todoColumns} FROM todos WHERE due_date IS NOT NULL AND due_posted_at IS NULL
        AND completed_at IS NULL AND is_archived = 0`,
      [],
    );
    return rows.flatMap((row: SqliteRow): ReadonlyArray<Todo> => {
      const todo: Todo | undefined = this.readTodo(row);
      return todo === undefined ? [] : [todo];
    });
  }

  public async markReminderFired(todoId: TodoId, at: string): Promise<void> {
    await this.database.transaction([
      { sql: 'UPDATE todos SET reminder_fired_at = ? WHERE id = ?', parameters: [at, todoId] },
    ]);
  }

  public async markDuePosted(todoId: TodoId, at: string): Promise<void> {
    await this.database.transaction([
      { sql: 'UPDATE todos SET due_posted_at = ? WHERE id = ?', parameters: [at, todoId] },
    ]);
  }

  private async hasFiles(sql: string, id: string): Promise<boolean> {
    return (await this.database.query(sql, [id])).length > 0;
  }

  private removalStatements(listId: TodoListId, todoId: TodoId, now: string): ReadonlyArray<SqliteStatement> {
    return [
      {
        sql: `INSERT INTO todo_changes (list_id, todo_id, remote_id, is_deleted, changed_at)
          SELECT list_id, todo_id, remote_id, 1, ? FROM todo_remote_items WHERE list_id = ? AND todo_id = ?`,
        parameters: [now, listId, todoId],
      },
      {
        sql: 'DELETE FROM todo_changes WHERE list_id = ? AND todo_id = ? AND is_deleted = 0',
        parameters: [listId, todoId],
      },
      this.unmapStatement(listId, todoId),
    ];
  }

  private unmapStatement(listId: TodoListId, todoId: TodoId): SqliteStatement {
    return { sql: 'DELETE FROM todo_remote_items WHERE list_id = ? AND todo_id = ?', parameters: [listId, todoId] };
  }

  private changeStatement(listId: TodoListId, todoId: TodoId, isDeleted: boolean, now: string): SqliteStatement {
    return { sql: recordChangeSql, parameters: [listId, todoId, listId, todoId, isDeleted ? 1 : 0, now, listId] };
  }

  private readList(row: SqliteRow): TodoList | undefined {
    const id: SqliteValue | undefined = row['id'];
    if (!isTodoListId(id)) {
      return undefined;
    }
    const colour: ZodSafeParseResult<TodoListColour> = z.enum(TodoListColour).safeParse(row['colour']);
    return {
      id,
      name: this.text(row['name']),
      colour: colour.success ? colour.data : TodoListColour.Blue,
      icon: this.text(row['icon']) || 'list',
      order: this.number(row['sort_order']),
      link: this.readLink(row),
      createdAt: this.text(row['created_at']),
      updatedAt: this.text(row['updated_at']),
    };
  }

  private readSection(row: SqliteRow): TodoSection | undefined {
    const id: SqliteValue | undefined = row['id'];
    const listId: SqliteValue | undefined = row['list_id'];
    if (!isTodoSectionId(id) || !isTodoListId(listId)) {
      return undefined;
    }
    return {
      id,
      listId,
      name: this.text(row['name']),
      order: this.number(row['sort_order']),
      isFolded: row['is_folded'] === 1,
      createdAt: this.text(row['created_at']),
      updatedAt: this.text(row['updated_at']),
    };
  }

  private readLink(row: SqliteRow): StoredLink | undefined {
    const service: ZodSafeParseResult<TodoSyncService> = z.enum(TodoSyncService).safeParse(row['service']);
    const remoteListId: string | undefined = this.optionalText(row['remote_list_id']);
    if (!service.success || remoteListId === undefined) {
      return undefined;
    }
    const accountId: SqliteValue | undefined = row['account_id'];
    return {
      service: service.data,
      accountId: isAccountId(accountId) ? accountId : undefined,
      remoteListId,
      remoteListName: this.text(row['remote_list_name']),
      linkedAt: this.text(row['linked_at']),
      lastSyncedAt: this.optionalText(row['last_synced_at']),
      lastError: this.optionalText(row['last_error']),
      waiting: typeof row['waiting'] === 'number' ? row['waiting'] : 0,
    };
  }

  private readTodo(row: SqliteRow): Todo | undefined {
    const id: SqliteValue | undefined = row['id'];
    const listId: SqliteValue | undefined = row['list_id'];
    if (!isTodoId(id) || !isTodoListId(listId)) {
      return undefined;
    }
    const date: string | undefined = this.optionalText(row['due_date']);
    const priority: ZodSafeParseResult<TodoPriority> = z.enum(TodoPriority).safeParse(row['priority']);
    const repeat: RepeatRule | undefined = this.readJson<RepeatRule | undefined>(
      row['repeat_rule'],
      repeatRuleSchema,
      undefined,
    );
    return {
      id,
      listId,
      title: this.text(row['title']),
      notes: this.text(row['notes']),
      due:
        date === undefined
          ? undefined
          : { date, time: this.optionalText(row['due_time']), timeZone: this.optionalText(row['due_time_zone']) },
      startDate: this.optionalText(row['start_date']),
      sectionId: isTodoSectionId(row['section_id']) ? row['section_id'] : undefined,
      reminderAt: this.optionalText(row['reminder_at']),
      repeat,
      priority: priority.success ? priority.data : TodoPriority.None,
      isFlagged: row['is_flagged'] === 1,
      completedAt: this.optionalText(row['completed_at']),
      isArchived: row['is_archived'] === 1,
      order: this.number(row['sort_order']),
      steps: this.readJson(row['steps'], stepsSchema, []),
      tags: this.readJson(row['tags'], tagsSchema, []),
      // A source that no longer checks out (changed outside Orbit) is dropped, never opened.
      source: this.readJson<TodoSource | undefined>(row['source'], todoSourceSchema, undefined),
      createdAt: this.text(row['created_at']),
      updatedAt: this.text(row['updated_at']),
    };
  }

  private readJson<TValue>(value: SqliteValue | undefined, schema: ZodType<TValue>, fallback: TValue): TValue {
    if (typeof value !== 'string') {
      return fallback;
    }
    try {
      const parsed: ZodSafeParseResult<TValue> = schema.safeParse(JSON.parse(value));
      return parsed.success ? parsed.data : fallback;
    } catch {
      return fallback;
    }
  }

  private text(value: SqliteValue | undefined): string {
    return typeof value === 'string' ? value : '';
  }

  private optionalText(value: SqliteValue | undefined): string | undefined {
    return typeof value === 'string' ? value : undefined;
  }

  private number(value: SqliteValue | undefined): number {
    return typeof value === 'number' ? value : 0;
  }
}

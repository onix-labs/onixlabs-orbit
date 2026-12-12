import type { Migration } from '../../storage/migration';

/**
 * The AI engine's and the agents' tables, in their range of versions (600–699). Keys are never
 * here: they live in `secrets`, under `ai:connection:<id>`.
 */
export const aiMigrations: ReadonlyArray<Migration> = [
  {
    version: 600,
    description: 'AI connections, agents, rules, conversations, suggestions, activity and usage',
    statements: [
      `CREATE TABLE ai_connections (
        id TEXT PRIMARY KEY,
        preset TEXT NOT NULL,
        kind TEXT NOT NULL,
        label TEXT NOT NULL,
        base_url TEXT NOT NULL,
        models TEXT NOT NULL,
        default_model TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
      `CREATE TABLE ai_agents (
        part TEXT PRIMARY KEY,
        enabled INTEGER NOT NULL,
        connection_id TEXT,
        model TEXT
      )`,
      'CREATE TABLE ai_action_policies (name TEXT PRIMARY KEY, policy TEXT NOT NULL)',
      `CREATE TABLE ai_conversations (
        id TEXT PRIMARY KEY,
        agent TEXT NOT NULL,
        title TEXT NOT NULL,
        origin TEXT NOT NULL,
        has_untrusted INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE ai_messages (
        conversation_id TEXT NOT NULL,
        position INTEGER NOT NULL,
        body TEXT NOT NULL,
        PRIMARY KEY (conversation_id, position)
      )`,
      `CREATE TABLE ai_suggestions (
        id TEXT PRIMARY KEY,
        subject_key TEXT NOT NULL UNIQUE,
        agent TEXT NOT NULL,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        action_name TEXT,
        action_input TEXT,
        status TEXT NOT NULL,
        outcome TEXT NOT NULL,
        conversation_id TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE ai_activity (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        at TEXT NOT NULL,
        agent TEXT NOT NULL,
        conversation_id TEXT,
        action_name TEXT NOT NULL,
        input_summary TEXT NOT NULL,
        decision TEXT NOT NULL,
        outcome TEXT NOT NULL,
        detail TEXT NOT NULL
      )`,
      'CREATE INDEX ai_activity_at ON ai_activity (at)',
      `CREATE TABLE ai_usage (
        day TEXT NOT NULL,
        provider TEXT NOT NULL,
        model TEXT NOT NULL,
        agent TEXT NOT NULL,
        input_tokens INTEGER NOT NULL,
        output_tokens INTEGER NOT NULL,
        cost REAL,
        cost_is_estimate INTEGER NOT NULL,
        PRIMARY KEY (day, provider, model, agent)
      )`,
    ],
  },
  {
    version: 601,
    description: 'Mark conversations shortened to fit a model',
    statements: ['ALTER TABLE ai_conversations ADD COLUMN is_shortened INTEGER NOT NULL DEFAULT 0'],
  },
  {
    version: 602,
    description: 'A model per agent for background work',
    statements: ['ALTER TABLE ai_agents ADD COLUMN background_model TEXT'],
  },
  {
    version: 603,
    description: 'The background budget, and what agents spend by themselves each day',
    statements: [
      'CREATE TABLE ai_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
      `CREATE TABLE ai_background_usage (
        day TEXT PRIMARY KEY,
        tokens INTEGER NOT NULL,
        cost REAL NOT NULL,
        cost_is_estimate INTEGER NOT NULL
      )`,
    ],
  },
  {
    version: 604,
    description: 'Prices the user enters, model limits the services report, and a model per conversation',
    statements: [
      `CREATE TABLE ai_model_prices (
        model TEXT PRIMARY KEY,
        input_per_million REAL NOT NULL,
        output_per_million REAL NOT NULL
      )`,
      "ALTER TABLE ai_connections ADD COLUMN model_limits TEXT NOT NULL DEFAULT '[]'",
      'ALTER TABLE ai_conversations ADD COLUMN model TEXT',
    ],
  },
];

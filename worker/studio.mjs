// ROOT editable lesson drafts. Existing imported source tables are retained untouched.
export async function ensureStudioTables(db){await db.prepare('CREATE TABLE IF NOT EXISTS studio_lesson_drafts (lesson_id INTEGER PRIMARY KEY, payload TEXT NOT NULL)').run();}

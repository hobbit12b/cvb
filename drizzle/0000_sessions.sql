CREATE TABLE sessions (
 id TEXT PRIMARY KEY NOT NULL,
 owner TEXT NOT NULL UNIQUE,
 state TEXT NOT NULL,
 revision INTEGER NOT NULL DEFAULT 0,
 mutation TEXT NOT NULL DEFAULT '',
 expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE answers (
 session TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
 round INTEGER NOT NULL,
 student TEXT NOT NULL,
 value TEXT NOT NULL,
 grade TEXT NOT NULL DEFAULT 'pending',
 PRIMARY KEY(session, round, student)
);
--> statement-breakpoint
CREATE INDEX sessions_expiry ON sessions(expires);

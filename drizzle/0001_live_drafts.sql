CREATE TABLE drafts (
 session TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
 round INTEGER NOT NULL,
 student TEXT NOT NULL,
 value TEXT NOT NULL,
 seq INTEGER NOT NULL,
 PRIMARY KEY(session, round, student)
);

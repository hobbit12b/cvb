CREATE TABLE accounts (
 id TEXT PRIMARY KEY NOT NULL,
 email TEXT NOT NULL UNIQUE,
 password_hash TEXT NOT NULL,
 salt TEXT NOT NULL,
 recovery_hash TEXT NOT NULL,
 version INTEGER NOT NULL DEFAULT 1,
 roster TEXT NOT NULL DEFAULT '[]',
 created INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE account_sessions (
 token_hash TEXT PRIMARY KEY NOT NULL,
 account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 version INTEGER NOT NULL,
 expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX account_sessions_expiry ON account_sessions(expires);
--> statement-breakpoint
CREATE TABLE auth_limits (
 key TEXT PRIMARY KEY NOT NULL,
 count INTEGER NOT NULL,
 expires INTEGER NOT NULL
);

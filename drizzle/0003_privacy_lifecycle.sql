ALTER TABLE sessions ADD COLUMN lifecycle_epoch TEXT;
--> statement-breakpoint
CREATE TABLE privacy_maintenance (epoch TEXT PRIMARY KEY NOT NULL, completed INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX sessions_lifecycle_expiry ON sessions(lifecycle_epoch,expires);

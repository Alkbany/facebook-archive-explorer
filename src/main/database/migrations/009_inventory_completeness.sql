ALTER TABLE archive_snapshots
  ADD COLUMN inventory_truncated INTEGER NOT NULL DEFAULT 0
  CHECK (inventory_truncated IN (0, 1));

ALTER TABLE archive_snapshots
  ADD COLUMN skipped_symlinks INTEGER NOT NULL DEFAULT 0
  CHECK (skipped_symlinks >= 0);

ALTER TABLE archive_snapshots
  ADD COLUMN unreadable_directories INTEGER NOT NULL DEFAULT 0
  CHECK (unreadable_directories >= 0);

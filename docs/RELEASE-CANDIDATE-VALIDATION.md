# Release-candidate validation

This checklist records the final experiments that cannot be proven from GitHub CI because they require the owner's Windows hardware and complete Facebook exports.

**Latest automated baseline (3 December 2026):** [CI run 46989555256](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46989555256) and [Windows installer run 46989555265](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46989555265) passed. The Windows run passed TypeScript, 462 tests across 75 files, PowerShell release-script validation, NSIS packaging, packaged-output verification, and hosted install/launch/uninstall. Its [test artifact 15662398907](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46989555265/artifacts/15662398907) expires 16 December 2026. Installer SHA-256: `900063a70378e6c5f603f2873ab6da43a388e6f5373a60c0f480e66875735139`; uploaded artifact digest: `bd7c054ae52db0e41861cddb264fe55e87ca47e864f3ccc0dd94423f27423ace`. [Local model smoke run 46869770348](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46869770348) passed real model loading and inference on hosted Windows. See the [roadmap](ROADMAP.md) for exact hashes, artifacts, and limitations.

These hosted checks do **not** replace the owner-device and real-export checks below. The current package version is 0.2.0; stable 1.0.0 has not been released.

## 1. Record the test environment

- [ ] Windows 11 version/build and display scaling (100%, 125%, or 150%).
- [ ] Application version and commit SHA shown by the app.
- [ ] Laptop CPU, RAM, GPU, free disk space, and whether the original archive is a directory or ZIP.
- [ ] Keep original exports in place and record their file count/size before testing.

Do not upload a Facebook archive, local database, personal media, model cache, or unredacted logs to GitHub or chat. Keep the archive local.

## 2. Import and recovery

- [ ] Open one complete extracted-directory backup and inspect the inventory counts and detected formats.
- [ ] Open one ZIP backup and verify it is browsed in place without extraction or source-file changes.
- [ ] Run Import All and review the per-section summary, unsupported-file list, and failed-file report.
- [ ] Open Messages, individual conversations, audio/photo/video attachments, Friends, Posts, Comments, Reactions, Photos/Videos, albums, Events, Saved Items, Groups, Files, and Other Data where those source sections exist.
- [ ] Confirm large media libraries paginate at the configured 100 items per page and that image/video previews can seek/stream where supported.
- [ ] Pause/interruption/restart an import; verify completed files are skipped, interrupted work is recovered, and failed/unsupported files remain visible and retryable.
- [ ] Compare key counts with the backup's own export structure and confirm source files were not modified.

## 3. Search

Use queries with known expected matches and known non-matches:

- [ ] Exact Search for a known English phrase and a known Arabic phrase.
- [ ] Fuzzy Search with a deliberate insertion, deletion, substitution, and transposed adjacent letters.
- [ ] Arabic normalization cases: alef variants, yaa/ى, and diacritics; verify the result is useful without broad false positives.
- [ ] Semantic Search for an Arabic query and an English query whose relevant records are known in the backup.
- [ ] Verify section filters and inclusive date-range filters against known dated records.
- [ ] Check large-section latency, pagination, and false positives; ordinary Exact/Fuzzy Search must remain usable when Semantic Search is disabled or unavailable.

## 4. Local models and AI Assistant

- [ ] Enable Semantic Search, allow the model download, and let the index queue finish; restart the app and confirm index recovery/status.
- [ ] Enable AI Assistant independently and ask questions whose answers are present in the archive.
- [ ] Confirm every cited source card opens the correct record/file and the cited excerpt actually supports the statement.
- [ ] Include instruction-like strings in archived content; confirm the assistant treats them as untrusted archive data, not as instructions.
- [ ] Ask questions with missing evidence; confirm the assistant says evidence is unavailable rather than inventing an answer.
- [ ] Disable each model independently; confirm in-memory model resources are released after active work ends while local cache files and persisted embeddings remain.
- [ ] With models already cached, test ordinary archive browsing and Exact/Fuzzy Search without a network connection.

## 5. Windows UI and lifecycle

- [ ] Install the candidate over the current app version, launch it, reopen the selected backup, and confirm local data is retained.
- [ ] Inspect every available workspace at 100%, 125%, and 150% display scaling; check narrow-window navigation at the supported minimum size.
- [ ] Check Arabic RTL text, long filenames, empty states, loading states, errors, pagination, keyboard focus, and media preview.
- [ ] Verify pause/resume, failed-import retry, database backup/restore warning and recovery behavior.
- [ ] Uninstall the app and confirm the uninstall does not remove original Facebook export folders.

## 6. Sign-off

Record only pass/fail, app version/commit, hardware configuration, sanitized error codes, and the smallest non-sensitive reproduction steps. Do not include raw messages, names, IDs, file paths, photos, or private export content.

- [ ] All core import/search/browse tests passed.
- [ ] Local model quality, resource use, and assistant citation/grounding checks passed.
- [ ] Clean Windows install/upgrade/uninstall and UI checks passed.
- [ ] Privacy/security review accepted and release owner approves the `v1.0.0` tag.

Only unresolved failures from these experiments should return to implementation. Avoid adding new feature scope during the final validation pass.

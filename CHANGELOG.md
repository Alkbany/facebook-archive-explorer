# Changelog

Notable user-facing changes for Facebook Archive Explorer. The implementation plan and completion checklist live in [docs/ROADMAP.md](docs/ROADMAP.md). Earlier beta release notes are available in the [GitHub Releases](https://github.com/Alkbany/facebook-archive-explorer/releases) page.

## Unreleased — 0.2.0

### Additional reviewed HTML importers
- Added Search History HTML card import for the sampled 741 title/date entries. Records remain sensitive and excluded from global FTS5.
- Added Events HTML card import from the sampled nested `div._2let > div._3-95` structure, preserving visible event text and raw dates alongside the existing Events JSON importer.
- Added a Groups HTML card importer for the sampled group-title/date cards, alongside the existing Groups TNG JSON importer.
- Added About You table-row import from the sampled two-cell HTML table. Values remain sensitive and excluded from global FTS5.
- Added Ads card import using the sampled repeated card and action-label/date fields.
- Added Apps & Websites card import using the sampled title/date fields.
- Added Marketplace HTML card import using the sampled title/details/date fields alongside the existing Marketplace JSON importer.
- Expanded Ads parsing to support both sampled card variants (`_2lek` action label and `_3-96._2pio` title).
- Integrated all three into Import All with bounded reads, per-file savepoints, fallback for unrecognized layouts, and synthetic parser/privacy integration tests.
- Updated the section evidence catalogue and all import/data/architecture/decision/roadmap documentation.

### Archive import coverage
- Added a Following & Followers HTML importer for the sampled relationship-card structure.
- Added conservative Following & Followers JSON import support for recognized relationship-list filenames and entry shapes.
- Added a Pages HTML importer that stores one searchable record per sampled page card.
- Added an Other Activity HTML importer that stores one searchable record per observed activity card.
- Added a Calls and Messages HTML importer that stores local call details as sensitive records excluded from global FTS5.
- Integrated the new importers into Import All with bounded file reads, per-file savepoints, source provenance, retry behavior, diagnostics, and generic fallback for unrecognized layouts.

### Privacy and search
- Calls and Messages records retain their source details for local section browsing but remain excluded from global full-text indexing.
- Relationship and Pages HTML parsers do not import or fetch external profile/page hrefs.
- Raw dates remain separate from normalized UTC timestamps; no timezone is inferred when the export does not provide enough evidence.

### Quality and documentation
- Added synthetic parser fixtures, section-registry coverage, and Import All integration tests for the new importers.
- Updated the README, architecture, data model, import-pipeline guide, project decisions, and roadmap alongside the implementation.
- CI and the Windows installer workflow are required to pass before this unreleased batch is considered merged and verified.

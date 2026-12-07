# UI/UX Redesign — Owner-led visual acceptance

Status: **Visual overhaul in progress. The 7 December 2026 renderer passed technical automation, but the owner rejected its visual quality. No visual acceptance or stable release is claimed.**

## What the owner rejected

The first replacement separated the screens and preserved the application behavior, but the delivered interface still felt flat and dated. Its shell was too pale, most panels looked like nearly identical white cards, shadows and surface separation were weak, text was frequently too small, and the reference products' visual hierarchy had not been translated into the application.

That is a design-quality failure even though TypeScript, tests, builds and screenshot capture passed. Synthetic CI screenshots prove that screens mounted; they do not prove that the interface is good.

## Revised visual direction

Use a cohesive, premium desktop visual system rather than a collection of unrelated mockups:

- **Graphite / deep navy shell:** clear separation between navigation, working canvas, raised panels and transient overlays.
- **Meaningful depth:** layered surface values, subtle edge lighting, restrained gradients, directional shadows, selected-state elevation and controlled blur only where it helps hierarchy.
- **Readable density:** stronger heading scale, comfortable body text, consistent row heights, clear metadata, and fewer tiny labels.
- **Useful motion:** restrained hover, selection, focus and panel transitions; honor reduced-motion settings.
- **Functional color:** blue for primary actions and selected navigation, restrained semantic colors for import state and warnings. Avoid decorative rainbow gradients.
- **Distinct screen composition:** do not force every workspace into the same card grid.

The visual language should be checked against real product interfaces, not treated as a one-to-one copy:

1. **Messages:** Messenger Desktop's inbox / conversation / details pattern, adapted for a read-only archive and source provenance.
2. **Media Library:** Photomator's dark, image-forward workspace and persistent contextual inspector, adapted for mixed image, video, audio and sticker assets.
3. **Archive Files:** OneCommander's dense file-manager hierarchy, location context, status visibility and inspector patterns, adapted for original read-only backup files.
4. **Overview:** a purpose-built library dashboard. The previously cited "Equa" reference was a Dribbble dashboard concept, not a released desktop application; it is only a loose moodboard, not a product-behavior reference.

These are design inputs. All components, layouts and styles remain original to this app and must serve its actual archive workflows.

## Renderer architecture

- `src/renderer/src/App.tsx` remains the application controller: React state, IPC calls, imports, archive selection, search, local AI, pagination and media loading.
- `src/renderer/src/workspace/ArchiveWorkspace.tsx` is the presentation root.
- `src/renderer/src/workspace.css` is the sole renderer stylesheet.
- `src/renderer/src/main.tsx` mounts the controller and imports the workspace stylesheet.
- The former `desktop/ArchiveDesktop.tsx` and `desktop.css` are deleted.

The design pass must not weaken the preload boundary, read-only archive contract, local-first processing, pagination, source provenance, or local model controls.

## Visual acceptance checklist

- [ ] Review all workspaces at native 100%, 125% and 150% Windows scaling.
- [ ] Review Arabic RTL and mixed Arabic/English message bodies.
- [ ] Review real imported archive content; synthetic samples are clearly identified and never presented as the owner's data.
- [ ] Confirm the selected navigation, file states, import progress, search modes and disabled states remain visually distinct.
- [ ] Confirm empty, loading, error and large-library states are designed, not just the populated screenshots.
- [ ] Inspect actual post-build screenshots at full resolution and correct layout defects before calling the pass complete.
- [ ] Obtain owner visual acceptance on the target Windows device.

## Previous technical verification (historical)

The 6 December renderer code commit `d84e80d5b73026f5856aab8d42732c4480bc9dee` passed TypeScript, 489 tests across 78 files (3 skipped), Electron build and five 1664×967 synthetic screenshot captures in CI run `47728061861`. Windows installer run `47728061898` passed packaging and hosted install / launch / uninstall smoke checks. Those checks validated that build only; the owner subsequently rejected the visual result. The 0.2.4 installer is a personal-use test build, unsigned, and not a stable release.

MISSION
You are a senior product designer + Electron/React/TypeScript engineer with write access to https://github.com/Alkbany/facebook-archive-explorer (branch main, v0.2.4). Rebuild the ENTIRE user interface from scratch in a new visual language called "Aurora Glass": delete every existing presentation file, then build the new interface exactly as specified in the DESIGN SPEC below. This is a full redesign of experience, navigation, layouts, interface and appearance, not a recolor. Follow the PHASES in order, push as you go, and don't ask for approval between phases. Ask me only if you are truly blocked. Where the spec gives a value, use that exact value. Where it is silent, choose the closest consistent value and record it in docs/UI-UX-SPEC.md.

THE APP
Local-first Windows desktop app (Electron 45, React 19, TypeScript, SQLite/FTS5, electron-vite) that explores a person's own Facebook export (folder or ZIP, read-only), imports it into local SQLite, and offers browsing, search, media playback, snapshot comparison and optional local AI. Windows 10/11 only. Read first: README.md, docs/*.md (ARCHITECTURE, UI-UX-REDESIGN, LOCAL-AI, PRIVACY-AND-SECURITY), src/renderer/src/App.tsx (about 2,050 lines, the state + IPC controller), src/renderer/src/workspace/ArchiveWorkspace.tsx (about 900 lines, takes `model: any`), src/renderer/src/workspace.css (about 1,550 lines), main.tsx, index.html, src/preload/index.ts, src/shared/desktop-api.ts, src/main/index.ts, tests/workspace-navigation.test.ts, tests/ui-screenshot.test.ts, .github/workflows.

HARD CONSTRAINTS
- Do NOT change importers, parsers, SQLite schema/migrations, IPC handlers, the preload contract or local-model code, unless you find a real bug; explain it in the commit message.
- Originals stay read-only. No telemetry, no network calls, no CDN fonts/scripts/icons, no auto-fetching URLs found in an export. Fonts and icons are bundled locally. Keep the CSP in index.html valid. External links open only after an explicit user action and URL validation (src/shared/text/safe-external-url.ts).
- Keep search behavior (all record text including messages is searchable). Don't alter privacy decisions.
- `npm run typecheck`, `npm test` (CI baseline 489 passed, 3 skipped, 78 files) and `npm run build` must pass before every push. The two UI tests assert on source strings: rewrite those assertions deliberately for the new files, keep their intent (backup selection, importers, navigation, media streaming, ZIP reading still wired), and list every changed assertion in the PR.
- Only synthetic sample data in screenshots/tests. Never commit personal data, models, caches, node_modules, out, release.
- Work on branch `redesign/aurora-glass`. Never push to main, never force-push. Small commits, push after every phase, read the GitHub Actions run after each push (tests, 1664x967 Electron screenshots, installer) and fix failures. Compare CI screenshots with the spec and keep fixing until they match. End with a PR into main.

PHASES
PHASE 0 BASELINE: install, typecheck, test, build; record results. Map every controller function/state in App.tsx to the screen that uses it. Find where today's UI exposes: choose folder/ZIP, saved backups/snapshots, import all/per section/pause/resume, coverage, import issues, diagnostics/integrity, snapshot comparison + CSV/JSON export, database export/restore, local AI enable/disable, global search modes, conversations, media gallery/albums, friends, activity tabs, archive files, groups/events/marketplace/saved items/fallback records. Every one must be reachable in the new UI. Write this "Feature map" into docs/UI-UX-SPEC.md.
PHASE 1 ERASE: delete src/renderer/src/workspace/ArchiveWorkspace.tsx, src/renderer/src/workspace.css and every other renderer component, stylesheet, inline-style block, icon helper or asset used only for the old presentation. Remove all old class names. Keep IPC, preload, main, shared, database, import code and the controller logic. Commit "chore(ui): remove previous renderer presentation". Add only these dependencies: lucide-react, @fontsource-variable/plus-jakarta-sans, @fontsource-variable/noto-sans-arabic (bundled by Vite, no network; licenses ISC, OFL, OFL go in the PR).
PHASE 2 TOKENS: create src/renderer/src/ui/styles/{tokens.css, themes.css, glass.css, base.css}; implement spec sections B to H as CSS variables with [data-theme="dark"] ("Night") and [data-theme="light"] ("Day"), plus [data-glass="off"] solid fallback. Theme setting values system|light|dark (default system, saved in localStorage `fae.theme`), applied before first paint by an inline script in index.html. In src/main/index.ts set BrowserWindow backgroundColor #0A0620 (dark) or #F4F1FF (light) from nativeTheme, minWidth 1024, minHeight 640. Add a dev-only route `#/kit` showing every component in every state in both themes and with glass on/off.
PHASE 3 CONTROLLER REFACTOR (no behavior change): define typed `ArchiveModel`, remove every `any` in the renderer, split App.tsx into hooks under src/renderer/src/state/ (useBackups, useImport, useMessages, useMedia, useSearch, usePeople, useActivity, useFiles, useSections, useSettings, useCompare), App.tsx becomes a thin provider with `useArchive()`. Folder layout: ui/styles/*, ui/components/*, ui/shell/*, ui/strings.en.ts (ALL user-facing text), screens/{Home,Messages,Media,People,Activity,Search,Files,Sections,Imports,Compare,Backups,Settings}/*. Typecheck/tests/build green again; push.
PHASE 4 COMPONENTS (spec section I): build all with every state, keyboard support, ARIA, logical CSS properties. Push.
PHASE 5 SHELL (section J): app shell, floating sidebar, top bar, command palette, toast/modal/drawer hosts, routing (keep old nav keys: overview, conversations, photos, friends, activity, search, files, groups, events, marketplace, saved-items, other; add imports, compare, backups, settings). Push.
PHASE 6 SCREENS (section K), one commit per screen, in order: Home (incl. first run), Messages, Media (library, albums, lightbox), Search (4 tabs), People, Activity, Files, Sections, Imports, Compare, Backups, Settings. All loading/empty/error states mandatory. Check CI screenshots after each push.
PHASE 7 VERIFY: add tests (theme switching + persistence, glass on/off, command palette, shortcuts, RTL toggle, nav visibility rules, import chip, first-run). Add an audit script that fails on: hex/rgb/px values outside tokens.css/themes.css/glass.css; physical CSS properties (margin-left, padding-right, left:, right:, text-align:left/right, border-left/right) except documented ones; font sizes under 12px; backdrop-filter on any element not listed in G5; http(s):// in renderer source except safe-external-url. Extend the screenshot test: every main screen at 1664x967 in Night and Day, and Messages + Media at 1024x700.
PHASE 8 PR + DOCS: write docs/UI-UX-SPEC.md = the DESIGN SPEC below verbatim (plus values you had to choose); update README.md and docs/UI-UX-REDESIGN.md; open the PR with summary, bugs fixed, before/after screenshots (both themes), changed test assertions, dependencies+licenses, risks, manual Windows checklist, and "Spec items skipped" (anything the spec shows that the controller can't do, such as account rename).

=====================================================================
DESIGN SPEC "AURORA GLASS" (authoritative; implement literally)
=====================================================================

A. CONCEPT AND PRINCIPLES
Frosted-glass panels float over a deep, softly glowing color field. Depth comes from layers: background glow orbs, then glass panels, then brighter inner glass, then glowing accents. Everything is rounded, soft and luminous, but text stays crisp and high-contrast.
1. Glass is for structure, solid color for meaning: panels are glass; actions, selection and status use opaque or gradient fills.
2. Legibility beats effect: every text pair passes WCAG on the worst-case background; a solid fallback exists for every glass surface.
3. One vivid accent system (violet to magenta), plus cyan, amber and green used sparingly as category colors.
Tie-breaker: if an effect hurts text contrast or scrolling performance, drop the effect.

B. BACKGROUND FIELD (the "aurora")
Fixed layer behind the whole app (position: fixed; inset: 0; z-index: 0; pointer-events: none), over --bg-base. Four orbs, each a div with border-radius 50%, opacity .85, background radial-gradient(circle, COLOR 0%, rgba(0,0,0,0) 68%):
Night: base #0A0620.
 violet #7C5CFF, 640px, left -160px, top -200px
 cyan #22D3EE, 560px, right -120px, top -140px
 magenta #FF4D8D, 720px, right 60px, bottom -260px
 amber #FFB547, 460px, left 340px, bottom -240px
Day: base #F4F1FF; orbs at opacity .9, same positions and sizes: violet #B9A8FF, cyan #8BE9F5, pink #FFB3D1, amber #FFD58A.
Motion: each orb drifts with a 40s ease-in-out infinite alternate keyframe (translate up to 40px on x and y, different offsets per orb). Paused when prefers-reduced-motion, when the window is hidden/minimized, and when Settings > Appearance > Animated background is off.
All content sits above in a relative z-index 1 layer.

C. COLOR TOKENS
C1. Accent palette (raw): --violet-500 #7C5CFF (glow/decor only), --violet-600 #6D4DFF, --violet-700 #4B2FD6, --magenta-600 #C9248E, --pink-500 #FF4D8D (decor/glow only, never behind text), --cyan-400 #22D3EE, --amber-400 #FFB547, --green-400 #5CF0B5.
C2. Gradients: --grad-primary: linear-gradient(90deg, #6D4DFF, #C9248E) (white text on both ends passes: 5.05 and 5.09). --grad-nav-active: linear-gradient(90deg, rgba(109,77,255,.8), rgba(201,36,142,.55)). --grad-hero-text: linear-gradient(90deg, #FFFFFF, #C9B8FF 45%, #FF9BC4) used only for 54px display text (background-clip: text). --grad-ring: conic-gradient(#7C5CFF, #FF4D8D 43%, #FFB547 86%, rgba(255,255,255,.14) 86%) for the 86% example; compute the stops from the real percentage. Icon tile gradients (white glyph, all stops pass 3:1): violet #6D4DFF to #4B2FD6; cyan #0E7490 to #2563EB; magenta #C9248E to #7C3AED; amber #D97706 to #B45309; green #0F766E to #0B6B4A.
C3. NIGHT theme tokens:
--bg-base #0A0620
--glass-2-fill: linear-gradient(135deg, rgba(255,255,255,.14), rgba(255,255,255,.04)), rgba(20,12,52,.74)
--glass-1-fill: rgba(255,255,255,.07)
--glass-3-fill: linear-gradient(135deg, rgba(255,255,255,.14), rgba(255,255,255,.04)), rgba(20,12,52,.86)
--glass-pill-fill: rgba(255,255,255,.10) with border rgba(255,255,255,.20)
--glass-border: rgba(255,255,255,.16) | --glass-border-inner: rgba(255,255,255,.12)
--glass-highlight: inset 0 1px 0 rgba(255,255,255,.30)
--glass-shadow-2: 0 24px 60px rgba(4,2,20,.50) | --glass-shadow-3: 0 32px 80px rgba(4,2,20,.60) | --glass-shadow-1: 0 8px 24px rgba(4,2,20,.30)
--hover-fill rgba(255,255,255,.08) | --selected-fill rgba(255,255,255,.14) with border rgba(255,255,255,.26)
--text-1 #F4F1FF | --text-2 rgba(236,232,255,.86) | --text-disabled rgba(236,232,255,.45) | --text-link #C9B8FF | --text-on-action #FFFFFF
--divider rgba(255,255,255,.12)
Semantic: success fg #5CF0B5, warning #FFD27A, danger #FF9AA2, info #7DD3FC; each bg rgba(fg,.14), border rgba(fg,.34); solid for buttons: danger #D92D20 (white text 4.83). Search highlight: rgba(255,210,122,.40).
Bubbles: sent = --grad-primary + shadow 0 10px 28px rgba(124,92,255,.45) + inset 0 1px 0 rgba(255,255,255,.4); received = rgba(255,255,255,.13) with 1px rgba(255,255,255,.20).
C4. DAY theme tokens:
--bg-base #F4F1FF
--glass-2-fill: rgba(255,255,255,.62) | --glass-1-fill rgba(255,255,255,.45) | --glass-3-fill rgba(255,255,255,.82) | --glass-pill-fill rgba(255,255,255,.70) with border rgba(26,18,64,.14)
--glass-border rgba(255,255,255,.85) | --glass-highlight inset 0 1px 0 #FFFFFF | --glass-shadow-2 0 20px 50px rgba(74,52,160,.18) | --glass-shadow-3 0 28px 70px rgba(74,52,160,.24) | --glass-shadow-1 0 6px 20px rgba(74,52,160,.12)
--hover-fill rgba(75,47,214,.06) | --selected-fill rgba(109,77,255,.14) with border rgba(75,47,214,.30)
--text-1 #1A1240 | --text-2 #4A4478 | --text-disabled #9A94BF | --text-link #4B2FD6 | --text-on-action #FFFFFF | --divider rgba(26,18,64,.10)
Semantic fg: success #0B6B4A, warning #8A5A00, danger #B42318, info #1D4ED8; bg rgba(fg,.10), border rgba(fg,.24); danger solid #D92D20. Gradients, nav-active (text #FFFFFF), bubbles identical to Night except received = rgba(255,255,255,.80) with text --text-1.
C5. Verified WCAG contrast on worst-case backgrounds (do not go lower): Night over magenta orb with glass tint .74: text-1 9.4, text-2 6.9, success 7.3, warning 7.4, danger 5.2, info 6.3; over amber orb: text-1 7.9, text-2 5.9; over cyan orb: 8.0 / 6.0. Day over pink orb: text-1 14.6, text-2 7.4, link 6.6; semantic fg 4.97 to 5.62. White on #6D4DFF 5.05, on #C9248E 5.09. Body text >= 4.5:1, large text and control boundaries >= 3:1. Color is never the only signal.
C6. SOLID FALLBACK (applies when [data-glass="off"], when @media (prefers-reduced-transparency: reduce) matches, and in forced-colors): all blur and translucent fills are replaced:
Night: --solid-panel #1A1340, --solid-raised #241B52, --solid-overlay #2E2366, border #3A2F78, orbs hidden, base #0A0620.
Day: --solid-panel #FFFFFF, --solid-raised #F8F6FF, --solid-overlay #FFFFFF, border #DAD4F5, orbs hidden, base #F4F1FF.
Text, gradients, accents unchanged. Setting: Settings > Appearance > Transparency: On (default) | Reduce.

D. GLASS RECIPES (reference CSS; use these exact declarations)
.glass-2 { position: relative; background: var(--glass-2-fill); backdrop-filter: blur(28px) saturate(170%); -webkit-backdrop-filter: blur(28px) saturate(170%); border: 1px solid var(--glass-border); box-shadow: var(--glass-highlight), var(--glass-shadow-2); border-radius: 28px; }
.glass-3 { same with --glass-3-fill, blur(40px) saturate(170%), --glass-shadow-3, border-radius 28px (modals 32px) }
.glass-1 { background: var(--glass-1-fill); border: 1px solid var(--glass-border-inner); box-shadow: var(--glass-highlight); border-radius: 20px; } (NO backdrop-filter; inner cards/rows)
.glass-pill { background: var(--glass-pill-fill); border: 1px solid (pill border); border-radius: 9999px; }
[data-glass="off"] .glass-2/.glass-3 { background: var(--solid-panel/overlay); backdrop-filter: none; border-color: var(--solid-border); box-shadow: 0 1px 2px rgba(0,0,0,.2); }
Primary button: background var(--grad-primary); color #FFFFFF; box-shadow 0 10px 28px rgba(201,36,142,.42), inset 0 1px 0 rgba(255,255,255,.4).
Icon tile (.ic): 52x52, radius 18, gradient from C2, white 22px glyph, box-shadow 0 10px 24px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.45).
Avatar: circle with initials, weight 700 14px (40px size 14px), white text, background linear-gradient(135deg, A, B) from these pairs (all pass 4.5:1 with white): #6D4DFF/#C9248E, #0F766E/#0B6B4A, #B45309/#B91C1C, #1D4ED8/#6D28D9, #0E7490/#1D4ED8, #A21CAF/#6D28D9; chosen by hash of the name; box-shadow inset 0 1px 0 rgba(255,255,255,.45), 0 6px 16px rgba(0,0,0,.3).

E. TYPOGRAPHY
--font-sans: "Plus Jakarta Sans Variable", "Noto Sans Arabic Variable", "Segoe UI", system-ui, sans-serif (bundled). --font-mono: "Cascadia Mono", Consolas, monospace. Root 16px; text-size setting 100/110/125% scales the root. tabular-nums on counts, dates, sizes. No ALL CAPS. Sentence case.
Scale (size/line-height, weight, letter-spacing):
display 54/58, 800, -0.035em (Home hero only, gradient text)
h1 32/40, 800, -0.03em
h2 22/28, 800, -0.02em (screen titles, panel titles)
h3 16/24, 700
body-lg 15/24, 400 (message and record text)
body 14/22, 500
body-strong 14/22, 700
label 13/20, 600
caption 12/16, 500
mono 12/18, 500
Minimum 12px anywhere. Arabic (:lang(ar) or dir=rtl): line-height +0.1, letter-spacing 0. Message bubble max width min(62%, 560px).

F. SHAPE, SPACING, LAYOUT, MOTION, ICONS
Radius: pill 9999 (buttons, inputs, chips, badges); 12 (small thumbs); 16 (nav items, inner rows); 18 (media tiles, icon tiles); 20 (conversation items, glass-1); 24 (cards); 28 (sidebar, panes, top bar 26); 32 (modals); bubbles 22 with a 6px corner on the sender side.
Spacing (4px base): 4, 8, 12, 16, 20, 24, 32, 40, 48. Floating panels sit 20px apart and 20px from the window edge. Card padding 20 to 24; panel padding 20 to 24.
Window: min 1024x640. Breakpoints: compact 1024-1279, regular 1280-1663, wide 1664-1919, xwide 1920+. Sidebar 272px (compact: 84px icon rail with tooltips; Ctrl+B toggles). Top bar 68px tall, radius 26. Messages panes: list 340 (min 280, max 480, resizable), thread flex (min 480), inspector 300 (below 1280 window width it is a 360px right drawer). Files: tree 280, list flex, inspector 300. Sections: list 380, detail flex. Content max-width 1560 on xwide.
Sizes: nav item 44 tall (rail items 52x52), buttons 44 tall pill (small 36), inputs and search pills 44 tall, icon buttons 44 circle (small 36 in dense toolbars), list rows 56, conversation items 72, people rows 64, table rows 52, minimum click target 36 with 8px gap.
Icons: lucide-react, stroke 1.8, sizes 16/20/22/24; empty-state illustrations 48 stroke 1.5. Directional icons mirror in RTL.
Focus: 2px solid var(--text-1) ring with 2px offset plus a 6px outer glow rgba(124,92,255,.55) (Night) / 2px #4B2FD6 ring with the same glow (Day). Never removed.
Motion: --dur-instant 80ms, --dur-fast 120ms, --dur-base 200ms, --dur-slow 320ms; --ease-standard cubic-bezier(.2,0,0,1), --ease-out cubic-bezier(.16,1,.3,1). Hover: glass-1 and rows brighten (hover-fill) 120ms, buttons translateY(-1px) 120ms; press scale .98 80ms; menus, tooltips, toasts, modals enter 200ms ease-out (opacity + 6px translate; modals scale .98 to 1); drawers 320ms; page change 160ms fade; progress width 200ms; skeleton shimmer 1.4s (opacity only). prefers-reduced-motion: all durations 0.01ms, no translate/scale/drift, shimmer becomes static.

G. PERFORMANCE RULES FOR GLASS (Electron/Chromium on Windows)
G1. Do not animate anything that sits behind a backdrop-filter except the orbs (transform only, GPU composited).
G2. At most 6 backdrop-filter surfaces visible at once.
G3. No backdrop-filter on list rows, message bubbles, media tiles, table rows, badges or chips. Use .glass-1 or solid translucent fills there.
G4. Scrollable content inside a glass pane gets `contain: paint` on the pane and the scroller is a child element, not the glass element itself.
G5. Allowed backdrop-filter elements: sidebar/rail, top bar, main panes (list, thread, inspector, content cards at top level), menus, modals, command palette, drawers, toasts, lightbox chrome.
G6. If the 1664x967 CI screenshot run or a dev profile shows scroll jank on a 20k-row list, switch that pane to its solid fallback and document it.

H. THE FIVE LAYERS (what "depth" means)
1. Base color + orbs; 2. glass-2 panels (blurred, tinted, bright top edge); 3. glass-1 inner cards and pills; 4. opaque gradient accents (buttons, active nav, sent bubbles, icon tiles) with colored glows; 5. glass-3 overlays (menus, modals, palette, toasts, lightbox chrome) with the strongest blur and shadow. Higher layers always have a stronger shadow than lower ones.

I. COMPONENT SPECS (states: default, hover, active, focus-visible, disabled, loading, error)
Button: height 44, pill, padding 0 22, body-strong 14. Primary = gradient (hover: brightness 1.08 + translateY(-1px); pressed: scale .98). Glass = glass-pill fill, text --text-1 (hover: --hover-fill added). Ghost = transparent, text --text-2, hover --hover-fill. Danger = #D92D20 solid, white text. Disabled = rgba(255,255,255,.08) fill, --text-disabled, no shadow, aria-disabled + tooltip explaining why. Loading = 16px spinner replaces the icon, width stays fixed, aria-busy. At most one primary per view region. Small variant 36 tall, padding 0 16.
Input/search pill: 44 tall, pill, glass-pill fill, icon 20 at 16px inset, text body, placeholder --text-2. Focus: focus ring. Error: border danger fg, message below (caption, danger fg, icon circle-alert 16). Textarea radius 20, min-height 88.
Select/menu: trigger like input; menu = glass-3, padding 6, radius 20, item 44 tall radius 14, hover --hover-fill, selected --selected-fill, separators --divider, arrow keys + type-ahead, Esc returns focus.
Checkbox/radio 20x20 (border rgba(255,255,255,.5) Night / #7078A8 Day, checked = gradient fill, white check). Switch 44x26 pill: off glass-pill, on --grad-primary, thumb 20 white.
Tabs and segmented control: container glass-pill height 44 padding 4; segment pill height 36; active segment = --grad-primary with white text (or --selected-fill for secondary tab bars). Counts are caption badges. Arrow keys, Home/End.
Sidebar item: 44 tall, padding 0 14, radius 16, icon 22, gap 12, label body-strong 14/600, count caption --text-2 right-aligned. Hover --hover-fill. Active = --grad-nav-active, white text, box-shadow 0 8px 24px rgba(124,92,255,.45), inset 0 1px 0 rgba(255,255,255,.35). Group labels caption 600 --text-2, padding 14 14 6.
Account chip (sidebar): glass-pill-like card radius 20, padding 10 12, avatar 40, name body-strong, caption "Backup 12 Mar 2024", status dot 10px with glow (green #5CF0B5 with 0 0 12px glow = fully imported; amber = needs attention; neutral = not imported).
Card: glass-1 (inside a pane) or glass-2 (top level), radius 24, padding 20 to 24, title h3.
Stat card: glass-2 radius 24, padding 20, icon tile 52 + number 28/800 letter-spacing -0.02em + label 13/500 --text-2.
Progress ring: 132px, ring track rgba(255,255,255,.14), fill --grad-ring, inner circle 106px solid (#150E3A Night / #FFFFFF Day) with 28/800 percent, outer glow 0 0 40px rgba(255,77,141,.35). Linear progress: 10px tall, pill, track rgba(255,255,255,.14), fill --grad-primary, role=progressbar with text label.
Badge/chip: height 28, pill, padding 0 12, caption 600, glass-pill; semantic variants use fg text + bg + border from C3/C4 with a 12px leading icon.
Conversation item: 72 tall, radius 20, padding 0 12, avatar 44, name body-strong, preview 13px --text-2 (1 line ellipsis), time caption. Selected = --selected-fill + 1px border + highlight.
Message bubble: see C3/C4; padding 12 18; text body-lg; received aligned start, sent aligned end; 4px between same-sender, 12px between groups; time caption under the last bubble of a group; per-message dir="auto"; matches wrapped in <mark> with highlight color, radius 4. Photo bubble: padding 6, image radius 18. Day divider: centered glass-pill caption (e.g., "Tuesday, 12 March 2024").
Media tile: aspect 1:1, radius 18, thumbnail cover, inset highlight; hover = 2px focus-colored outline + lift 2px; video duration badge bottom-end (caption, rgba(10,6,32,.6) fill, 1px rgba(255,255,255,.25) border, radius 10); audio tile = glass-1 with music icon 32.
Lightbox: scrim rgba(5,3,20,.88) (Night) / rgba(26,18,64,.6) (Day); top bar glass-3 pill row; prev/next 44 circle glass buttons; media centered max 90%; Esc closes, arrows navigate, I toggles info drawer.
Inspector/drawer: glass-2, radius 28, padding 24, section labels caption 600 --text-2, values body.
Pagination pill: centered row: 44 circle icon buttons (chevrons) + glass-pill "Messages 1 to 50 of 1,284" (height 36, padding 0 18).
Modal: glass-3, radius 32, width 480 (wide 720), padding 28, title h2, footer buttons end-aligned (glass then primary), focus trap, Esc closes. Drawer: glass-3, width 360, from inline-end. Tooltip: glass-3 pill-ish radius 14, padding 8 12, caption, delay 400ms. Toast: glass-3, 360 wide, radius 22, bottom-end margin 24, icon 20 colored, max 3 stacked, errors persist. Banner: glass-1 with semantic bg/border/fg, radius 20, padding 14 18, icon 20. Skeleton: radius of the replaced element, fill --glass-1-fill with shimmer. Empty/error state: centered column max 400, icon tile 52 or icon 48, h3, body --text-2, optional primary + glass buttons.
Kbd chip: caption, border 1px rgba(255,255,255,.3), radius 8, padding 2 8.

J. SHELL AND NAVIGATION
Window layout (regular): [floating sidebar 272] [20px gap] [column: top bar 68, then screen content]. All panels float with 20px margins over the aurora.
Sidebar (glass-2, radius 28, padding 20 14): header (40px gradient mark tile with archive icon + "Archive Explorer" 16/800); account chip; nav groups: Browse (Home, Messages, Media, People, Activity), Find (Search), Archive (Files, then only when data exists: Groups, Events, Marketplace, Saved items, Other records); spacer; Manage (Imports, Compare, Backups, Settings); footer (lock icon 16 + caption "Stays on this PC", divider above). Keys: Home=overview, Messages=conversations, Media=photos, People=friends, Activity=activity, Search=search, Files=files, Groups=groups, Events=events, Marketplace=marketplace, Saved items=saved-items, Other records=other, Imports=imports, Compare=compare, Backups=backups, Settings=settings. Before a backup is open only Home, Backups, Settings are enabled; the rest are disabled with tooltip "Open a backup first". Compact: 84px rail (glass-2) with 52x52 icon items, active one glows, mark tile on top, settings at the bottom.
Top bar (glass-2, 68 tall, radius 26, padding 0 20): left = caption --text-2 context ("Good evening, Ahmed" on Home, otherwise the count line) above h2 title; right = search pill 380 wide (min 240; search icon, placeholder "Search your archive", Ctrl K kbd) opening the command palette; import chip (only when importing, paused or files need attention: glass pill with ring 16 + "Importing 42%" / "Paused" / "3 files need review", click goes to Imports); theme button (sun/moon, cycles System/Light/Dark); account avatar 44.
Command palette (Ctrl+K): glass-3 modal 640 wide, top offset 15vh, input 52 tall pill, scope chips (All, Messages, People, Media, Files; Tab switches), results max-height 420 grouped: Go to, Messages, People, Media, Files (top 5 each via the existing search IPC, debounced 200ms), Actions (Import everything, Open a backup, Toggle theme, Open settings). Row 52: icon tile 36, title body-strong, snippet caption --text-2, section caption at the end. Enter opens, Ctrl+Enter opens full Search, Esc closes. Empty query shows Go to and Actions. No results: "No matches for "{query}". Try fewer words or open Search." Recent queries in memory only.
Shortcuts: Ctrl+K palette, Ctrl+B sidebar, Ctrl+I inspector, Ctrl+F find in current list or conversation, Ctrl+Shift+L cycle theme, Ctrl+1..5 Home/Messages/Media/People/Activity, Ctrl+, settings, Esc closes top overlay, ? opens a Keyboard shortcuts modal.

K. SCREENS
K1 Home. State A (no backup, first run): centered glass-2 card 560 wide, padding 40, with a 190px translucent glass sphere (radial-gradient(circle at 30% 25%, rgba(255,255,255,.55), rgba(255,255,255,.06) 45%, rgba(124,92,255,.35)), 1px rgba(255,255,255,.35) border) partly behind it; h1 "Explore your Facebook archive"; body "Choose the folder or ZIP file you downloaded from Facebook. Everything stays on this PC, and your original files are never changed."; buttons primary "Choose folder", glass "Choose ZIP file"; caption "Your archive is read in place. Nothing is uploaded."; "Recent backups" list below if any. State B (backup open, not imported): hero + banner "Your backup is open but not imported yet. Import it to browse and search." + primary "Import everything". State C (imported dashboard), grid with 20px gaps:
 Row 1 (grid 1fr + 340px): Hero glass-2 card (padding 32, min-height 236, overflow hidden): glass pill "Backup from 12 Mar 2024", display title "{Account}'s archive" with --grad-hero-text, body-lg --text-2 "48,210 records imported and searchable, all on this PC." (use real counts), buttons primary "Continue import" (or "Import everything") + glass "Search archive"; decor: a 190px glass sphere at right 56px/top 26px and an 84px amber sphere (radial-gradient(circle at 30% 25%, rgba(255,255,255,.6), rgba(255,181,71,.35) 60%)) at right 30px/bottom 24px. Import status glass-2 card (padding 24): h3, progress ring 132px, caption "8,412 of 9,780 files processed", two badges (success "8,390 done", warning "22 to review").
 Row 2: four stat cards (Messages violet tile, Media cyan tile, People magenta tile, Posts amber tile), each a button to its screen.
 Row 3 (grid 2fr + 1fr): "Recent media" glass-2 card (h3, "See all" link in --text-link, five 1:1 tiles radius 18, gap 12) and "Ask your archive" glass-2 card (icon tile violet-cyan with sparkle, h3, body --text-2 "Get answers from your own messages and photos. The model runs on this PC.", primary "Turn on"; when on: input pill "Ask anything about your archive" + Open button).
 Row 4 (below, if height allows): "Your backups" glass-2 card, table Account | Backup date | Records | Status | action.
K2 Messages (four floating panels, 20px gaps; compact rail 84 | list 340 | thread flex | inspector 300):
 List pane glass-2 padding 20: h2 "Messages", caption "212 conversations", search pill "Search conversations", conversation items (72), pagination pill at the bottom.
 Thread pane glass-2: header (padding 18 24, divider below): avatar 44, name h3, caption "1,284 messages, 2016 to 2024", end: 44 circle glass buttons Find (Ctrl+F opens a 280 pill with Previous/Next and "3 of 14") and Toggle details. Body padding 24, gap 10: day divider pills, bubbles, attachments (images 280x176 radius 18, click opens lightbox; video with play badge; audio with native control 260 wide; other files as chips). Footer: pagination pill row (Older, "Messages 1 to 50 of 1,284", Newer). Empty: "Select a conversation".
 Inspector glass-2 padding 24: "Details" h3; People (avatar 36 rows); Shared media (3-column grid, tiles radius 16, "See all" link); Source (glass-pill with mono path 12/18 + 36px copy button; toast "Path copied").
 Loading: skeleton rows/bubbles. Error: "Couldn't load this conversation" + "Try again".
K3 Media: toolbar glass-2 pill row (Library/Albums tabs, segmented All/Photos/Videos/Audio/Stickers, search pill 280, size slider with 3 stops 120/160/200); grid repeat(auto-fill, minmax(var(--tile), 1fr)) gap 12, tiles per spec, 100 per page, pagination pill; Albums grid minmax(220px,1fr) gap 16, album card glass-1 (cover 4:3 radius 20, name, caption "{n} items"); empty "No media yet" / "Import Photos and videos to see them here." + primary "Import photos and videos". Lightbox per I.
K4 Search: big search pill 56 tall (body-lg) + scope chips; tabs "Everything", "Similar meaning", "Pictures", "Ask". Everything: grouped results in glass-1 rows (72 tall: icon tile 36, title with highlights, 2-line snippet --text-2, caption "{Section} - {date}", ghost "Open"). Opt-in cards for AI tabs (glass-2, max 520, sparkle tile, h3 "Turn on {Similar-meaning search | Picture search | Ask your archive}", body "This downloads a model of about {size from docs/LOCAL-AI.md or code} to this PC the first time. Nothing is sent anywhere.", primary "Turn on", ghost "What this does" modal). Pictures: tile grid with 2-line captions. Ask: chat layout; user bubble sent style; assistant answer in a glass-1 card with numbered citation chips opening sources; caption "Answers use only your archive on this PC."; composer pill at the bottom (Enter sends, Shift+Enter newline), "Stop" glass button while generating.
K5 People: segmented control (Everyone, Friends, Received, Sent, Rejected, Removed with counts) + search pill; rows 64 in glass-1 (avatar 40, name body-strong, status badge, added date); inspector 300 on select (avatar 64, name h3, badge, "Messages with {name}" button when available); pagination pill.
K6 Activity: tabs (Posts, Comments, Reactions, Other activity with counts) + search pill; each entry a glass-1 card (caption date + type badge, body-lg clamped to 4 lines with "Show more", optional 120px thumbnail strip, source caption); pagination pill.
K7 Files: toolbar (breadcrumbs, filter select, kind select, search pill 240, inspector toggle); tree 280 | list | inspector 300; rows 44 with name, type, size (end-aligned tabular), status badge (Imported success, Needs review warning, Not supported neutral, Failed danger); inspector shows preview, metadata, plain-language import status, expandable "Original data" (mono, max-height 320, copy button).
K8 Sections (Groups, Events, Marketplace, Saved items, Other records): list 380 (search pill, rows 64) | detail glass-2 card (h2, metadata rows, body, thumbs, "Original data" expandable). Other records has vertical key tabs with counts. Empty: "No {groups|events|listings|saved items} found" / "This backup doesn't include any, or they haven't been imported yet." + button "Go to Imports".
K9 Imports: header with h2 and the action (primary "Import everything" -> glass "Pause" while running -> primary "Resume" when paused). Overall glass-2 card with ring or linear progress and current file (mono, truncated). Sections table (Friends, Messages, Posts, Comments, Likes and reactions, Photos and videos, Events, Marketplace, Saved items) with status badge, files, records, ghost "Import" (disabled during a run with tooltip "Wait for the current import"). "Needs attention" card with tabs Needs review / Not supported. Not supported: "Saved, but the app can't read this format yet. Find it in Files." Failed: "Couldn't read this file. Try again, or check diagnostics." with ghost "Retry". Collapsible "Diagnostics" (integrity lines with icons, "Copy report").
K10 Compare: two selects "Older backup" / "Newer backup" (same account), primary "Compare"; results: three stat cards (Added, Removed, Changed), tabs, table, glass buttons "Export CSV" / "Export JSON" (toast "Saved to {path}"). Empty: "Compare two backups" / "Pick two backups from the same account to see what changed."
K11 Backups: per-account glass-2 cards with a snapshot table (Backup date, Source folder or ZIP, Records, Status, "Open"), primary "Add a backup" menu (Choose folder, Choose ZIP file), account-name modal "Whose archive is this?" exactly where today's flow asks for it.
K12 Settings: left list 220 (Appearance, Search and AI, Local database, Privacy, About) + content max-width 720 in glass-2 cards. Appearance: Theme (segmented System/Light/Dark), Transparency (On/Reduce), Animated background (switch), Text size (100/110/125%), Direction (Auto/Left to right/Right to left), Sidebar (switch "Always collapse"). Search and AI: row per feature (switch, status badge Off/Downloading/Ready/Needs attention, caption). Local database: "Export database"; "Restore database" (danger glass; modal "Replace your local database?" body "A recovery copy is saved first. The app will restart." buttons Cancel/Restore). Privacy: static card ("Your original files are never changed.", "Nothing is sent over the internet.", "Search can show sensitive text from your archive. Protect your Windows account."). About: version (from package.json), licenses for lucide, Plus Jakarta Sans, Noto Sans Arabic.

L. MICROCOPY
Sentence case; verb-first buttons of 1 to 3 words; no "please", "successfully", "!" or "Error:" in system copy; errors say what happened, then what to do; contractions; locale-formatted counts; dates "12 Mar 2024" in lists, "Tuesday, 12 March 2024" in dividers; 24h times unless the OS locale uses 12h. All strings live in ui/strings.en.ts.

M. ACCESSIBILITY AND RTL
Landmarks nav/main/aside, one h1 per screen (the top bar title), skip link, roving tabindex in lists/trees/tabs/menus, aria-live polite announcements of import progress at 10% steps, assertive for errors, aria-rowcount/rowindex on big lists, works at 200% zoom and 125% text size at 1024px without clipping, forced-colors support (borders CanvasText, focus Highlight, solid fallback). Use CSS logical properties only; Direction setting applies dir on <html>; Auto keeps chrome LTR and dir="auto" on every user-content block; mirror chevrons, pane order, progress direction and bubbles; do not mirror media icons, numbers or mono paths (wrap in <bdi dir="ltr">); Intl formatting per active locale.

RULES FOR YOU
- Use only tokens defined above; no raw hex/px/rgba outside tokens.css, themes.css and glass.css.
- Don't invent features or IPC. Anything the spec shows that the controller can't do goes in the PR under "Spec items skipped".
- If you must choose a value the spec doesn't give, choose from the scales above and record it.
- Keep chat updates short: after each phase say what you pushed and the CI result.

MY STYLE NOTES: [anything to add, e.g. warmer colors]
MUST NOT CHANGE: [app name, icon, anything else]
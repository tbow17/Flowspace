# Flowspace implementation plan

1. Foundation. React, strict TypeScript and Vite with Tailwind utilities. Test placement and connecting in a real browser.
2. Editor. Zustand holds a controlled React Flow graph. Use custom SVG shapes and edge paths shared with image output. Check editing, styles, resizing, loose endpoints and reconnect.
3. Organisation. Keep immutable graph snapshots at command boundaries, remap copied IDs, test grouping, history and reload. Save the active project to IndexedDB after edits settle. Report failures and keep JSON recovery available.
4. Portability. Round-trip JSON, inspect Markdown and render SVG and PNG. Generate a versioned static cache and exercise offline reload.
5. Quality. Run section 17 workflows in Playwright, unit-test transformations with Vitest, inspect rendered themes and keyboard use. Measure import to visible graph for 300 linked nodes in local Chromium. Aim under 3 seconds to keep opening a medium board interactive.
6. Release preparation. Check production assets, local serving, recovery and contributor instructions. Independent review before claiming completion. No publishing.

## Schema 1 and trust boundaries

A project has an ID, name, description, creation/modification/open times, nodes, edges, grid and viewport. Nodes have stable IDs, position, dimensions, optional parent, lock and order, text and appearance. Edges reference two IDs and sides, label, path style and direction. Invisible endpoint nodes represent free lines. Selection, measurements, clipboard, menus and history are transient. Theme and minimap are local preferences.

Treat imported content as untrusted. Parse an allowlist with Zod, check references and geometry, render strings as text, and create a separate project. Reject incompatible versions before changing current work. No cloud or execution. Origin storage may be cleared, shared by tabs or read by other users of this browser profile. Export a backup before clearing data or migrating. Avoid concurrent tabs.

## Follow a change through the code

- **Startup.** src/main.tsx waits for local fonts and src/storage.ts to restore the last project. Accurate font measurements matter because layout.ts wraps text before Art.tsx draws it. Long edits grow the node. DOM text measurement alone would have made the downloaded vector harder to reproduce.
- **Canvas.** Board.tsx maps React Flow events to updates. Elements.tsx renders nodes, handles, resize controls and paths. connect.ts uses stable endpoints for free lines so attached and unattached wires share the same editing code. Groups use parent-relative positions. actions.ts converts them back to world coordinates when ungrouping.
- **Commands.** Tools.tsx, Inspector.tsx, Menus.tsx and shortcuts.ts use the same actions. store.ts holds up to 80 graph snapshots, sharing unchanged objects. Selection changes bypass history. Group deletion preserves children and removes wires that would otherwise have missing endpoints.
- **Persistence.** The active graph in Zustand is the editing source. A 280 ms debounce coalesces storage writes. storage.ts checks the last known modification timestamp and writes the project and preferences in a single IndexedDB transaction. This catches stale edits but cannot merge concurrent changes. Use one editor tab per project.
- **Files.** Files.tsx passes imported JSON through model.ts before switching. export.ts clones diagram SVG content, embeds fonts and expands bounds to include edge paths. PNG uses this vector and caps raster dimensions for memory. Large boards are better served by SVG. The Markdown outline uses visible names, so give nodes distinct titles.
- **Offline.** offline.mjs hashes the build assets. A service worker caches only those static URLs under the current scope. It ignores variation in Origin headers for that list. Old caches retire on activation. No diagrams enter that cache.

## Drawing and transfer

Drawing.tsx captures pointer movement in diagram coordinates. ink.ts stores samples relative to a padded bounding box so resizing works without changing the points. A single history entry records each finished path. The eraser targets an entire unlocked stroke. Optional schema 1 fields for paper and normalised points keep previous diagrams readable. Use 1.1 or later for any file containing drawings.

Share.tsx generates a single local snapshot. handoff.ts combines the SVG preview as an image with a percent-encoded JSON download. The file has no JavaScript or remote assets. Files.tsx reads only the encoded payload before the existing schema check. It never mounts an imported web page. Sharing creates independent copies and uses no server. Larger boards produce larger files.

The Markdown brief references stable identifiers so even repeated titles remain distinct. Groups, world coordinates, captions and directions are included. Raw point lists and editor styles add noise and are omitted. A separate PNG can convey visual details. Instructions are separate from escaped diagram data, though any external AI tool may misinterpret untrusted content.

## Direct manipulation and agent tasks

wireDrag.ts previews pointer displacement in diagram units and commits once at release. Two Point endpoints translate together. Attached edges instead store an optional offset from the auto-routed centre. A reset drops that offset. Elements.tsx draws the preview, while export.ts strips the editor grip. One manual bend per connection is supported. Routes do not detect nearby obstacles.

agentGraph.ts assigns short references within each snapshot while retaining stable IDs in handoff.ts. It flags free ends, unclear forward branches, standalone notes, unnamed steps and sketches without captions. These are questions, not inferred requirements. AgentPanel.tsx links checks to the editor. Task selection lives in temporary session state so following a check does not silently change a review into a build. agentKit.ts uses fflate to package a raster and a fenced graph with instructions, without a remote service.

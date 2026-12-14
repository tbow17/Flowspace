# Flowspace V2 architecture

## Browser and storage

[main.tsx](src/main.tsx) routes home, the editor and read-only snapshot views by URL fragment. [Dashboard.tsx](src/Dashboard.tsx) uses the same SVG artwork as the editor with lightweight connecting lines. Project organisation lives on each project. A folder is a name, so empty folders disappear. This avoids a second folder store and currently provides one folder level.

[model.ts](src/model.ts) validates version 2 project envelopes. The active diagram occupies the top level and others holds the remaining diagrams. This lets the established editor keep its controlled nodes and edges. [versions.ts](src/versions.ts) swaps the active fields with a complete sibling, including viewport and paper, without cloning the whole project into each diagram. Diagram identity survives navigation. Parent groups must precede children, which prevents containment cycles. Node and wire spec fields hold optional semantic facts separately from visual style. Selection, measurements and menus are transient. Global fields are stored once at the project level.

[storage.ts](src/storage.ts) copies the previous IndexedDB rows on first use into flowspace-v2 and never writes upgraded data to the old database. Commit compares the stored modification counter, then writes in the same transaction. The millisecond-based revision advances strictly for persistent changes within an editor session. Viewport and selection updates avoid semantic edits. Navigation can change revision even if the semantic diff is empty. A local timestamp is unsuitable as a distributed merge clock.

[store.ts](src/store.ts) provides short-term graph undo. The first persisted change and the first after a five-minute checkpoint interval capture the preceding state. Named versions persist until deleted, with up to ten automatic checkpoints retained. Each checkpoint holds a complete validated state without recursive history. This trades disk space and validation cost for straightforward restores. Switching diagrams clears transient undo. Restoring saves a recovery checkpoint. Use backups for long-term retention.

## Boundaries

The [graph engine](GRAPH_ENGINE.md) and [context compiler](AI_CONTEXT.md) take plain data. Diagram references are explicit. Only the optional layout worker imports Dagre. [ProposalPanel.tsx](src/ProposalPanel.tsx) previews a validated candidate without applying it. Accepting the selected operations creates one undo step. The [MCP process](MCP_INTEGRATION.md) cannot write projects.

[Publish.tsx](src/Publish.tsx) handles opted-in snapshots, separate from offline HTML file transfer. [serve.ts](serve.ts) stores immutable copies in a separate SQLite file. [Security](SECURITY.md) describes bearer access and local limits.

## Retained editor foundations

## Follow a change through the code

- **Startup.** src/main.tsx waits for local fonts and src/storage.ts to restore the last project. Accurate font measurements matter because layout.ts wraps text before Art.tsx draws it. Long edits grow the node. DOM text measurement alone would have made the downloaded vector harder to reproduce.
- **Canvas.** Board.tsx maps React Flow events to updates. Elements.tsx renders nodes, handles, resize controls and paths. connect.ts uses stable endpoints for free lines so attached and unattached wires share the same editing code. Groups use parent-relative positions. actions.ts converts them back to world coordinates when ungrouping.
- **Commands.** Tools.tsx, Inspector.tsx, Menus.tsx and shortcuts.ts use the same actions. store.ts holds up to 80 graph snapshots, sharing unchanged objects. Selection changes bypass history. Group deletion preserves children and removes wires that would otherwise have missing endpoints.
- **Persistence.** The active graph in Zustand is the editing source. A 280 ms debounce coalesces storage writes. storage.ts checks the last known modification timestamp and writes the project and preferences in a single IndexedDB transaction. This catches stale edits but cannot merge concurrent changes. Use one editor tab per project.
- **Files.** Files.tsx passes imported JSON through model.ts before switching. export.ts clones diagram SVG content, embeds fonts and expands bounds to include edge paths. PNG uses this vector and caps raster dimensions for memory. Large boards are better served by SVG. The Markdown outline uses visible names, so give nodes distinct titles.
- **Offline.** offline.mjs hashes the build assets. A service worker caches only those static URLs under the current scope. It ignores variation in Origin headers for that list. Old caches retire on activation. No diagrams enter that cache.

## Drawing and transfer

Drawing.tsx captures pointer movement in diagram coordinates. ink.ts stores samples relative to a padded bounding box so resizing works without changing the points. A single history entry records each finished path. The eraser targets an entire unlocked stroke. Optional schema 1 fields for paper and normalised points keep previous diagrams readable. Use 1.1 or later for any file containing drawings.

Share.tsx generates a single local snapshot. handoff.ts combines the SVG preview as an image with a percent-encoded JSON download. The file has no JavaScript or remote assets. Files.tsx reads only the encoded payload before the existing schema check. It never mounts an imported web page. This file transfer creates independent copies and uses no server. Larger boards produce larger files.

The Markdown brief references stable identifiers so even repeated titles remain distinct. Groups, world coordinates, captions and directions are included. Raw point lists and editor styles add noise and are omitted. A separate PNG can convey visual details. Instructions are separate from escaped diagram data, though any external AI tool may misinterpret untrusted content.

## Direct manipulation and agent tasks

wireDrag.ts previews pointer displacement in diagram units and commits once at release. Two Point endpoints translate together. Attached edges instead store an optional offset from the auto-routed centre. A reset drops that offset. Elements.tsx draws the preview, while export.ts strips the editor grip. One manual bend per connection is supported. Routes do not detect nearby obstacles.

agentGraph.ts assigns short references within each snapshot while retaining stable IDs in handoff.ts. It flags free ends, unclear forward branches, standalone notes, unnamed steps and sketches without captions. These are questions, not inferred requirements. AgentPanel.tsx links checks to the editor. Task selection lives in temporary session state so following a check does not silently change a review into a build. agentKit.ts uses fflate to package a raster and a fenced graph with instructions, without a remote service.

# Flowspace V2 · local beta

[<img src="public/mark.svg" alt="Flowspace logo" width="64">](brand/)

[Download the logo in SVG or PNG](brand/)

Build diagrams, describe how components relate and share a specification with people or AI tools. The dashboard opens projects stored in this browser. The [V2 brief](V2.md) describes the product goals. See [the changelog](CHANGELOG.md) for shipped scope.

## Run locally

With Node 24 and npm installed, run these commands from this directory.

```sh
npm ci
npm run build
npm run serve
```

Open [Flowspace](http://127.0.0.1:4191/). Keep this address consistent. Each browser profile, host and port has separate storage. In a browser that offers installation, use its Install or Add to Dock command. Load the production build once online to cache the static assets. No account, remote diagram service or API key is needed.

## Start with a project

- Select a thumbnail to resume. Search by project, diagram, tag or folder. The sliders on a project open its organisation panel. Use the Flowspace mark to return home.
- In **Diagrams**, name the active diagram, add another one and assign a folder. Expand **Objectives & requirements** for project-wide rules. The clock opens version history. Name a checkpoint before a major change.
- Select a node or connection and expand **System details**. Choose or type a role. A related diagram opens from the node inspector. A shape carries no automatic semantic role.
- Try **Templates → Dependency map**. In **System analysis**, inspect prerequisites or trace a path. Both automatic arrangements support undo.
- **AI context** previews scoped exports, downloads a local MCP snapshot and reviews proposed changes. Read [AI context](AI_CONTEXT.md), [graph engine](GRAPH_ENGINE.md) and [MCP setup](MCP_INTEGRATION.md).
- **Share → People** publishes an unlisted, read-only snapshot only after confirmation. Links work on this computer while the local server runs. The link can be forwarded. Use the workspace download for another computer. Review [security and expiry](SECURITY.md) before sharing.

## Try a diagram

1. Choose **New project** and edit the name in the header. Press N and click on the canvas. Repeat to place a second node.
2. Double-click a node to edit its title. Enter commits, Shift+Enter adds a line. Drag a corner to resize. Select a node for its description, colour, icon and layer controls.
3. Drag between two side handles. Press A and drag on empty space for an independent arrow. Select a connection to change its route, label or direction. Drag near an endpoint to reconnect.
4. Drag a selection box, then use ⌘G or Ctrl+G to group. Add Shift to ungroup. Hold Space to pan. Use the keyboard button for the full reference.
5. Export JSON to keep an editable backup. Import opens a separate copy. Markdown describes relationships. SVG and PNG capture the entire diagram.

## Data and recovery

V2 copies V1 data on first use in the same origin and keeps a separate database. Export JSON includes checkpoints. IndexedDB stores projects in this browser until deletion or eviction. Anyone with access to this profile may be able to read them. Clearing browsing data may remove every local project. Make regular JSON backups. Wait for Saved before closing. If saving fails or another tab changed the project, export your current edits to JSON before reloading. Reopen the latest copy, then import the backup separately to compare.

See [architecture](ARCHITECTURE.md), [development and testing](DEVELOPMENT.md), [contributing](CONTRIBUTING.md) and [changes](CHANGELOG.md). MIT licence for original code. Dependency notices accompany the static build.

## Drawing and sharing in 1.1

- Press **P** or choose the pencil. Pick a colour and thickness. Drag to draw, use the eraser to remove individual strokes, then click the tick. Select a stroke to move, resize, group or describe it. Undo works per stroke.
- Open **Grid settings** at the bottom to choose a paper colour alongside dots, lines or plain paper. Use the theme option to return to automatic colours.
- Choose **Share → People → Download workspace**. Send the resulting HTML snapshot to your recipient. They can open it offline or import it into Flowspace 1.1 for a separate editable project. Only share with trusted recipients. All project data, including notes, travels with the file. Use JSON if your mail service blocks HTML attachments.
- Choose **Share → AI agents**. Preview, copy or download the Markdown brief, then attach it to a chat with your task. Give important drawings a title and description. Attach a PNG too if the agent needs the sketch itself. Review private content first. No automatic upload occurs. Device sharing appears where supported.

## Moving lines and handing off a build

Drag the middle of a free arrow to move both ends together. On a connected line the same gesture adjusts the route and keeps the boxes fixed. Drag the label or the middle grip for another adjustment. Drag an endpoint to reconnect it, or choose **Reset route** in the inspector. Undo treats a complete drag as one change.

Open **Share → AI agents**, choose **Build**, **Plan** or **Review**, and check the flagged items. Selecting a flag takes you to the corresponding element. The task selection lasts for this editor session. Plan and Review explicitly request no file changes. Check the preview before sharing.

**Open in Claude** uses [Claude Desktop links](https://support.claude.com/en/articles/14729294-open-claude-desktop-with-a-link). Choose Chat, Code or Cowork. The link contains the full text brief, including project notes, so treat it as private. Review the draft in Claude before sending. Attach the PNG yourself for visual detail. No API key or background sync is involved. For briefs over 12,000 characters, the link opens a blank session to avoid truncation. Use **Copy AI brief** and paste there. If Desktop is unavailable, paste into [Claude on the web](https://claude.ai/new) or attach the files.

**Download brief + diagram** creates a ZIP locally. Extract it and give your agent both `brief.md` and `diagram.png`. The first gives the task and explicit connections. The second preserves spatial context and drawings. You can also download the two files separately or copy the brief. For example, label branches Yes and No, connect a retry arrow to its destination and attach any limit to that step. A nearby note alone cannot define a loop.

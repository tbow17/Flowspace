# Read-only local MCP

Use Node 24 and run `npm ci` in the checkout. In AI context select Complete project and JSON. Review the preview, choose Save MCP file and place the file in a private directory. Only authorise dedicated absolute paths ending in .flowspace.json. Avoid sync folders and shared writable directories. Replace the file manually after changes. The server has no connection to IndexedDB.

[The official TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) handles protocol negotiation and stdio. [mcp.ts](mcp.ts) reads only the filenames given when it starts, up to 8,000,000 bytes each. Provide additional filenames as separate arguments to enable earlier versions. Files in the same folder receive no automatic access. A file is revalidated at read time. A missing or invalid file disappears from the index. Removing it revokes future reads. Stop the client or remove its server configuration to disconnect. Already delivered data cannot be recalled.

## Clients

Replace the example absolute paths, including the path returned by `which node`. Choose one client. Review the configuration before enabling it.

```sh
claude mcp add --transport stdio --scope local flowspace -- /absolute/node /absolute/Flowspace/mcp.ts /private/project.flowspace.json
codex mcp add flowspace -- /absolute/node /absolute/Flowspace/mcp.ts /private/project.flowspace.json
```

For Claude Desktop add a server entry in its local configuration and restart. Preserve other servers.

```json
{"mcpServers":{"flowspace":{"command":"/absolute/node","args":["/absolute/Flowspace/mcp.ts","/private/project.flowspace.json"]}}}
```

Consult the [Claude Code guide](https://code.claude.com/docs/en/mcp), [Codex MCP guide](https://developers.openai.com/codex/mcp/) and [desktop client guide](https://modelcontextprotocol.io/docs/develop/connect-local-servers). These are configuration examples. The tested client is the SDK client in mcp-test.mjs. No user-specific agent configuration has been changed.

## Check access

Use `npm run test:mcp` for a temporary fixture. In your chosen client inspect the MCP server list, read `flowspace://projects` or call `flowspace_read` with action list. Match project, diagram and numeric version to your preview. Specify version to pin a snapshot. Without it, queries take the latest authorised version for that project. The browser cannot see this handshake. Standard error records action names and times.

| Action | Arguments beyond project and optional version |
|---|---|
| list | No project required |
| summary | Includes diagram index |
| nodes, edges | diagram, optional role and record ID in node |
| connected, dependencies, workflow | diagram, node, optional depth and role |
| path | diagram, node, target, optional depth |
| analysis | diagram |
| changes | previous version of the same project |

Page lists with offset and limit, up to 100 per page. Inspect totals and omissions. The server rejects oversized tool results. Earlier snapshots retain their own permissions, including values later removed. Remove older files when narrowing access.

## Proposing changes

Ask the agent to return a JSON file using the IDs and version in its authorised snapshot. This separate channel keeps the server read-only. The following values are illustrative.

```json
{"project":"project-id","diagram":"overview","base":123456789,"operations":[
  {"op":"addNode","id":"audit","title":"Audit","x":800,"y":260},
  {"op":"updateNode","id":"order","requirements":"Log every attempt"},
  {"op":"addEdge","id":"log","source":"order","target":"audit","role":"Triggers"}
]}
```

Node operations accept title, description, role, requirements, x and y. Edge operations accept source, target, label, role and condition. Use updateEdge, removeNode or removeEdge with an existing ID. Explicitly remove dependent edges. One operation per ID, at most 200 per proposal. Combine changes into a single operation for each component. Use AI context → Review AI proposal, inspect the visual preview and changed fields, select or reject operations, then apply and undo as needed. [proposals.ts](src/proposals.ts) checks the base, schema and resulting graph again on application. This restricted operation vocabulary avoids arbitrary document paths from [general JSON Patch](https://www.rfc-editor.org/info/rfc6902/).

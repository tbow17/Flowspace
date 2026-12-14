# Communicating a specification

Select a node or wire and expand System details. Add meaning independently of the shape. Use Requirements for obligations, Implementation notes for suggestions and Open questions for unresolved decisions. Put requirements that must apply everywhere under Diagrams → Objectives & requirements.

## Choosing a scope

[SystemPanels.tsx](src/SystemPanels.tsx) previews the exact text for download. Choose Complete project, Selected diagram, Selected nodes, Connected subsystem, Dependency chain, Specific workflow or Changes. With a partial scope, select nodes before opening the panel or match a term in node content. Search replaces selection. It is literal matching, so synonyms and implicit requirements need explicit links. Follow only can override the default traversal role filter. Connected subsystem traverses either way. Workflows follow explicit branch, trigger and lead edges. Diagram links are references. Expand to Complete project to fetch the other diagrams.

[compiler.ts](src/compiler.ts) removes hidden vertices and their incident relations before building neighbourhoods. A hidden group hides its descendants. Browser scopes add explicit prerequisite closure and parent groups after the bounded search. This may exceed the selected search depth. The MCP tool honours a strict depth for incremental retrieval. Keep shared constraints in project fields. Disconnected notes are not automatically interpreted as global requirements. Counts report omissions. IDs in change reports can reveal that something existed. Previous values stay out of browser change files.

A design prompt can combine a plain-language objective, scoped JSON and an image. [Graph-based retrieval](https://www.microsoft.com/en-us/research/blog/graphrag-improving-global-search-via-dynamic-community-selection/) motivated selecting neighbourhoods. Hand-authored edges make this possible without extracting entities or operating a vector database. Stable JSON is the intermediate representation. Compact JSON removes indentation. Markdown wraps JSON as untrusted data, Mermaid is a visual subset, and Dependencies is a projection. For large JSON use Download index + sections. Each file holds at most 50 records. The token estimate uses characters divided by four. Check the receiving model’s actual limit. Do not execute strings in a diagram. A schema checks structure, never truth or intent.

## Local experiment

With the built site running, run `npm run experiment`. [experiment.mjs](experiment.mjs) generates independent three-step chains with a shared logging rule and retry limits, renders the actual PNG, exports JSON and queries the official MCP client for step 2. The comparison includes the same underlying facts with the scope limited to the first chain in the last two columns. Numbers are bytes. MCP counts the structured payload only, excluding transport, duplicate text and tool definitions.

| Steps | Whole prose | PNG | Whole compact JSON | Selected JSON | One MCP result |
|---:|---:|---:|---:|---:|---:|
| 6 | 251 | 111234 | 1409 | 812 | 766 |
| 30 | 1234 | 430181 | 5778 | 814 | 768 |
| 120 | 5001 | 1709508 | 22299 | 815 | 769 |

Two local runs produced the same sizes. Assertions check the target facts and both selected edges in structured results. For six steps the prose was smallest. At 120 steps the partial result used much less space than the entire project. A PNG byte count cannot estimate visual token usage. The image retains layout at the cost of possible text downsampling.

No model was called. These are transport and retention checks only. A controlled model trial still needs a specified model, version, sampling settings and approved access. Randomise independent fresh sessions across the five representations, ask for the same step 2 implementation, and independently score retained requirements, edge directions, missing and invented obligations, clarification turns and tests for logging and retry boundaries. Record context consumption separately. Repeat each condition before attributing differences to the representation.

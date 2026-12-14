# Graph engine

The editor stores project facts. A graph query gives an interpretation with specific rules. In the Dependency map template, Release requires Approval and Approval requires Test suite. Start from Release and follow Requires to discover both prerequisites. Reverse the order of those components to plan work. Changing an arrow’s colour cannot change that answer.

## Representation and traversal

[compiler.ts](src/compiler.ts) projects a drawing to vertices and relations with IDs, parent containment, related diagram IDs and free-form fields. Diagram IDs scope local element IDs. Multiple edges can share endpoints. Shapes never assign roles. A typed relation is oriented from its recorded source to target except symmetric Related to. Unspecified lines with Both or None are traversable both ways. Flowspace makes no execution claim from their appearance. A Receives data from relation describes the source receiving data from the target. It does not automatically schedule either endpoint.

[graph.ts](src/graph.ts) works on plain objects. An adjacency list stores neighbouring vertex IDs with their edge IDs. Breadth-first search uses a queue with a moving head, so removing a vertex never shifts the entire array. Depth-first uses a stack. A visited map prevents unbounded repetition. An optional role set and direction restrict walks. Bounded DFS can revisit a vertex reached later by a shorter route. Path tracing follows BFS parents back to the start and includes edge IDs, making parallel conditional branches distinguishable. The panel requests a single path within 100 steps. It cannot evaluate prose conditions.

## Why loops differ

Iterative Kosaraju records finishing order, then walks the transpose in reverse finish order. Each resulting component contains mutually reachable vertices. Contracting these sets yields a DAG, as illustrated by [NetworkX condensation](https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.components.condensation.html). The engine keeps ordered component membership rather than copying each contracted edge. For Requires and Depends on, reverse component order puts prerequisites first. A self-dependency or component of size greater than one suppresses a linear order. Independent vertices with no declared dependencies are excluded. A loop on Leads to, Triggers or Conditional branch is informational.

A weak component search ignores direction. General sketches receive no disconnection warning. Workflow reachability requires explicit Input or Event roots. Missing references are structural errors. Other checks are prompts to inspect facts. Dismissals are diagram settings. The engine cannot detect contradictions in arbitrary natural language.

## Cost and layout

Each ordinary traversal, SCC pass and reachability calculation is O(V+E) in time and auxiliary space for fixed role sets. Bounded DFS can take O(depth × (V+E)). Stable ID sorting before export and diff costs O((V+E) log(V+E)) plus field serialisation. The panel and graph queries run synchronously. Large text, many checkpoints and rendering all items can still stall the browser.

[ELK offers more routing controls](https://reactflow.dev/learn/layouting/layouting). Dagre is a smaller fit for the two requested directions. [arrange.worker.ts](src/arrange.worker.ts) collapses nested groups to their top-level owner for ranking and retains the internal positions. Locked roots stay fixed and may overlap a new rank. The worker returns positions only after explicit action. Applying the result resets bends and handle sides as one undoable command. No layout automatically modifies your drawing.

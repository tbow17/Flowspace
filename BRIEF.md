# Flowspace — Visual System Planning Application

## 1. Project objective

Build a completely free, intuitive visual planning application that allows users to design, organise and communicate how systems, processes and ideas work through an interactive canvas.

The application should allow users to translate ideas into visual structures using nodes, arrows, connections, shapes, text and groups.

It must be flexible enough to support:

- Software architecture
- Application planning
- Business processes
- Automation workflows
- Decision trees
- Database structures
- AI agent architectures
- Mind maps
- General brainstorming
- Personal planning
- Any other system the user wishes to visualise

Do not design the application exclusively around any particular industry or use case.

The application is a visual planning tool, not a workflow execution engine.

## 2. Development principles

Throughout development, follow these principles:

- Simplicity over unnecessary complexity.
- Functionality over decorative design.
- Freedom over rigid structures.
- Performance over unnecessary dependencies.
- Privacy by design.
- Maintainable, modular architecture.
- No unnecessary subscriptions, external services or paid APIs.
- Every implemented feature must genuinely work.
- Avoid placeholder buttons, simulated functionality and unfinished interactions.

If an existing engineering framework, development standard or repository instruction file is provided, read and understand it before beginning. Apply its principles throughout the entire project.

## 3. User interface and design

Create a professional, minimalistic interface inspired by modern design and engineering applications.

The interface should feel like a dedicated workspace rather than a conventional website.

### Visual direction

- Clean, neutral colour palette.
- Light and dark modes.
- Subtle borders.
- Minimal shadows.
- Modern, readable typography.
- Small, consistent icons.
- Smooth but restrained animations.
- Minimal unnecessary whitespace.
- No excessive gradients or decorative elements.
- No generic AI-generated website aesthetic.

The canvas should occupy the majority of the screen.

### Application layout

**Top navigation bar**

- Application logo and name.
- Current project name, editable directly.
- Project browser.
- Undo and redo.
- Save status.
- Import and export.
- Settings.

**Floating left toolbar**

- Selection tool.
- Hand/pan tool.
- Node creation.
- Shape creation.
- Connection tool.
- Text tool.
- Sticky notes.
- Grouping tool.

**Contextual properties panel**

Only display this panel when an element is selected or when explicitly requested.

Allow users to modify the selected element without cluttering the main workspace.

**Bottom controls**

- Zoom in.
- Zoom out.
- Current zoom percentage.
- Fit all elements into view.
- Minimap toggle.
- Grid controls.

All menus and panels should be collapsible where appropriate.

## 4. Infinite canvas

The canvas is the application's most important component.

Implement:

- An effectively infinite workspace.
- Dotted grid background by default.
- Optional lined grid.
- Optional plain background.
- Smooth panning.
- Mouse-wheel and trackpad zooming.
- Zooming towards the cursor.
- Adjustable zoom levels.
- Snap-to-grid functionality.
- Adjustable grid spacing.
- Fit-to-view functionality.
- Minimap navigation.
- Rectangle-based multiple selection.

Users must be able to build extremely small or large diagrams without encountering arbitrary canvas boundaries.

Canvas interactions should feel responsive and natural.

Support both mouse and trackpad navigation, particularly on laptops and macOS.

## 5. Nodes and visual elements

Users must be able to create visual elements anywhere on the canvas.

### Available elements

- Rectangle.
- Rounded rectangle.
- Circle.
- Ellipse.
- Diamond.
- Database cylinder.
- Input/output parallelogram.
- Start/end node.
- Sticky note.
- Independent text.
- Group/container.

These are visual primitives, not restrictive functional categories.

A user should be able to use any shape for any purpose.

### Node customisation

Each node should support:

- Editable title.
- Optional description.
- Adjustable width and height.
- Background colour.
- Border colour.
- Border thickness.
- Text colour.
- Text size.
- Text alignment.
- Border radius where applicable.
- Optional icons.
- Duplicate.
- Delete.
- Lock position.
- Layer ordering.

Nodes should support direct text editing through double-clicking.

Long text must remain readable and must not overflow incorrectly.

Users should be able to select multiple nodes and apply shared styling changes where appropriate.

## 6. Connections, arrows and lines

Connections are fundamental to the application.

Users should be able to create connections by dragging from one node to another.

Support:

- Straight lines.
- Curved connections.
- Right-angled connections.
- Unattached lines and arrows.
- Single-direction arrows.
- Bidirectional arrows.
- Connections without arrowheads.
- Solid lines.
- Dashed lines.
- Dotted lines.
- Custom connection colours.
- Adjustable line thickness.
- Editable connection labels.

Connections must automatically remain attached when connected nodes are moved or resized.

Allow users to:

- Connect from different sides of a node.
- Reconnect existing connections.
- Delete connections independently.
- Edit connection labels.
- Select and customise individual connections.
- Create multiple connections from the same node.
- Connect a node back to itself where useful.

Connection handles should remain visually subtle and appear when relevant.

Do not impose unnecessary limits on how nodes can connect.

The application should also support independent lines and arrows that are not attached to nodes.

## 7. Grouping and organisation

Allow users to organise larger systems without losing visual clarity.

Implement:

- Multiple node selection.
- Group selected elements.
- Ungroup elements.
- Resizable containers.
- Editable group titles.
- Custom group colours.
- Moving an entire group together.
- Layer ordering.
- Element locking.
- Alignment tools.
- Horizontal and vertical distribution tools.

For example, a user could create separate containers for frontend, backend, database and external services, then connect elements across those containers.

Groups must remain visual organisational tools rather than impose system-specific behaviour.

## 8. Productivity and editing

Implement standard editing behaviour that users expect from professional visual applications.

### Essential functionality

- Undo and redo.
- Copy and paste.
- Duplicate elements.
- Delete elements.
- Multi-selection.
- Context menus.
- Select all.
- Search for nodes by title.
- Navigate to search results.
- Alignment guides.
- Keyboard shortcuts.

### Suggested keyboard shortcuts

| Action | Shortcut |
|---|---|
| Selection | V |
| Pan tool | H |
| Rectangle | R |
| Text | T |
| Connection | A |
| Delete | Delete / Backspace |
| Undo | Ctrl / Cmd + Z |
| Redo | Ctrl / Cmd + Shift + Z |
| Copy | Ctrl / Cmd + C |
| Paste | Ctrl / Cmd + V |
| Duplicate | Ctrl / Cmd + D |
| Select all | Ctrl / Cmd + A |
| Group | Ctrl / Cmd + G |
| Save | Ctrl / Cmd + S |
| Cancel selection | Escape |
| Temporary pan | Hold Space |

Prevent shortcuts from interfering with normal text editing or browser behaviour unnecessarily.

Provide a keyboard shortcut reference inside the application.

## 9. Project management

Users must be able to maintain multiple independent diagrams.

Create a simple project management interface supporting:

- Create a new project.
- Rename projects.
- Duplicate projects.
- Delete projects with confirmation.
- Open existing projects.
- Search projects.
- Recently opened projects.
- Last modified timestamps.
- Project thumbnails where practical.

A new project should open directly into the canvas.

Do not introduce unnecessary account creation or onboarding requirements.

Projects should be automatically saved while the user works.

Users must be able to close the application and return to their previous work.

## 10. Local storage and privacy

The application must initially operate using a local-first architecture.

Requirements:

- No mandatory user accounts.
- No backend server required.
- No external database required.
- No paid APIs.
- No unnecessary analytics or tracking.
- Store project data locally using IndexedDB.
- Persist application preferences.
- Preserve canvas viewport and zoom settings.
- Automatically save meaningful changes.
- Handle storage failures gracefully.
- Support manual project backups.
- Clearly explain that clearing browser data may remove locally stored projects.

Use a versioned project data structure so future application updates can migrate existing projects safely.

Do not imply that locally stored data is encrypted unless actual encryption has been implemented and verified.

## 11. Importing and exporting

Users must retain ownership and portability of their work.

### Export formats

**JSON**

Export the complete editable project, including:

- Project metadata.
- Nodes.
- Connections.
- Groups.
- Positions.
- Dimensions.
- Styling.
- Descriptions.
- Relevant canvas settings.
- Schema version.

**PNG**

Export the complete diagram as a high-quality image.

**SVG**

Export the diagram as a scalable vector graphic wherever technically feasible.

Allow users to choose whether the background grid is included in image exports.

Exports should not contain unrelated application interface elements.

### Importing

Allow users to import previously exported project files.

Validate imported files before processing them.

Handle invalid, corrupted or incompatible files gracefully.

Do not execute code or untrusted HTML contained within imported project data.

## 12. Structured and AI-readable diagrams

Although the application must not depend on AI, its architecture should support future AI-assisted workflows.

Each node and connection must have a stable identifier and a clearly defined data structure.

In addition to standard JSON exports, provide a human-readable Markdown export containing:

- Project title.
- Project description where available.
- Node names.
- Node descriptions.
- Groups.
- Relationships between nodes.
- Connection directions.
- Connection labels.

This should allow a user to visually design a system and then provide the exported document to an external AI coding assistant.

The application itself should not require any AI integration or API.

Do not introduce automatic assumptions about what a user's diagram means.

## 13. Technical architecture

Use the following suggested technology stack:

- React.
- TypeScript with strict type checking.
- Vite.
- React Flow (`@xyflow/react`) as the primary canvas engine.
- Zustand for application state where appropriate.
- Tailwind CSS for styling.
- IndexedDB for persistent project storage.
- Lucide icons.
- Vitest for unit testing.
- Playwright for end-to-end testing.

Assess these technologies before implementing them. If a different approach is technically superior, explain the reasoning before making substantial architectural changes.

Use the canvas library's existing capabilities wherever appropriate rather than rebuilding established functionality unnecessarily.

Keep dependencies to a reasonable minimum.

### Architecture requirements

Separate the application into clear modules covering:

- Canvas engine.
- Node components.
- Connection components.
- Editing tools.
- Selection management.
- Project management.
- Persistence.
- Undo/redo history.
- Import/export.
- Keyboard shortcuts.
- User interface components.
- Settings.
- Shared types.
- Utilities.
- Tests.

Avoid placing the majority of application logic inside a single component or file.

Maintain clear separation between persistent project data, temporary interaction state and application preferences.

## 14. Performance and accessibility

The application should remain responsive as diagrams grow.

Implement:

- Efficient rendering.
- Minimal unnecessary React re-renders.
- Appropriate state subscriptions.
- Debounced persistence.
- Efficient history management.
- Sensible rendering optimisations for large diagrams.

Test performance using diagrams containing hundreds of nodes and connections. Document the tested conditions and any observed limitations rather than making unsupported performance claims.

Accessibility requirements:

- Appropriate colour contrast.
- Visible keyboard focus.
- Accessible button labels.
- Tooltips for unfamiliar controls.
- Keyboard-accessible menus.
- Reduced-motion support.
- Clear error messages.
- Do not rely exclusively on colour to convey meaning.

Prioritise desktop and laptop usability.

Smaller screens should remain usable where practical, but do not compromise the desktop editing experience to achieve full mobile editing in the initial release.

## 15. Offline functionality

Where practical, make the application installable as a Progressive Web App.

Users should be able to:

- Install the application.
- Open previously loaded application assets offline.
- Create and edit local projects offline.
- Export projects offline.

Ensure service worker caching does not unnecessarily prevent users from receiving application updates.

## 16. Development roadmap

Build the application incrementally.

### Phase 1 — Foundation

- Initialise the repository.
- Establish project architecture.
- Configure TypeScript, formatting and linting.
- Build the application shell.
- Implement the canvas.
- Implement basic node creation and movement.
- Implement basic connections.
- Implement zooming and panning.

### Phase 2 — Core editor

- Additional node shapes.
- Node editing and resizing.
- Connection customisation.
- Independent text and arrows.
- Selection management.
- Contextual properties panel.
- Undo and redo.
- Keyboard shortcuts.

### Phase 3 — Organisation

- Grouping.
- Containers.
- Alignment tools.
- Project management.
- Autosave.
- Local persistence.

### Phase 4 — Portability

- JSON import/export.
- PNG export.
- SVG export.
- Markdown export.
- Offline functionality.

### Phase 5 — Quality and refinement

- Performance testing.
- Accessibility testing.
- Error handling.
- Edge-case testing.
- Interface refinement.
- Cross-browser testing.
- Documentation.

### Phase 6 — Release

- Prepare a production build.
- Configure static deployment.
- Document installation and local development.
- Provide example projects.
- Prepare the repository for public use.

Do not prioritise advanced features over ensuring the fundamental editing experience works properly.

## 17. Testing and acceptance criteria

The project must not be considered complete until the following workflows have been tested:

- Creating a project.
- Creating and editing nodes.
- Moving and resizing nodes.
- Connecting two nodes.
- Moving connected nodes without breaking connections.
- Creating independent arrows and lines.
- Changing colours and styling.
- Grouping and ungrouping elements.
- Selecting and moving multiple elements.
- Undoing and redoing changes.
- Copying and pasting connected nodes.
- Deleting nodes and correctly handling their connections.
- Refreshing the application without losing saved work.
- Switching between projects.
- Exporting and reimporting an editable project without data loss.
- Exporting visual diagrams.
- Exporting a readable Markdown representation.
- Handling invalid imported files.
- Working offline where supported.
- Operating in both dark and light modes.

Use automated testing for important data operations and editing workflows.

Never report that a feature or test works unless it has actually been verified.

## 18. Documentation and learning

Throughout development, explain important technical decisions in understandable language.

I want to learn from this project rather than simply receive a completed codebase.

When introducing significant functionality, explain:

- What is being implemented.
- Why it is needed.
- How it works.
- Which files are responsible.
- How the components interact.
- What alternative approaches were considered.
- Any limitations or trade-offs.

Maintain:

- README.md
- ARCHITECTURE.md
- DEVELOPMENT.md
- CHANGELOG.md
- CONTRIBUTING.md
- An appropriate open-source licence.

Keep documentation accurate and update it as the project evolves.

## 19. Scope restrictions

Do not introduce the following into the initial version:

- Paid subscriptions.
- Advertisements.
- Mandatory registration.
- AI chatbots.
- Real-time collaboration.
- Cloud synchronisation.
- Complex permission systems.
- Workflow execution.
- External automation integrations.
- Unnecessary backend infrastructure.

Design the codebase so future extensions are possible, but do not implement speculative infrastructure before it is required.

## 20. Final instructions

Before writing substantial implementation code:

1. Inspect the repository and existing engineering instructions.
2. Identify existing functionality and constraints.
3. Produce a clear architectural plan.
4. Define the project's data model.
5. Identify technical risks and dependency choices.
6. Establish a phased implementation checklist.

Then begin implementation.

Make reasonable technical decisions independently. Ask for input only when a decision would substantially change the product's direction or require information that cannot otherwise be obtained.

After each development phase, run relevant tests, inspect the implementation and resolve identified issues before progressing.

The final product should feel like a genuinely useful, lightweight visual engineering workspace that people would voluntarily use to plan their own systems.

The ultimate objective is not to build the application with the most features. It is to build an application that makes visual thinking effortless.
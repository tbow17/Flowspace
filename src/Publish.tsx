import { useState, useEffect } from "react";
import {
  ReactFlow,
  Background,
  ConnectionMode,
  Controls,
  Position,
  Handle,
  type NodeProps,
  type Node,
} from "@xyflow/react";
import { WireView } from "./Elements";
import { Art } from "./Art";
import { clean, uid, type Project, type Data } from "./model";
import { useBoard } from "./store";
import { notify } from "./storage";
import { enter } from "./workspace";
import { diagrams } from "./versions";
type LinkInfo = {
  id: string;
  owner: string;
  expires: number;
  published: number;
  version: number;
  title: string;
  pending?: boolean;
};
const endpoint = "/api/snapshots";
function links(key: string): LinkInfo[] {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "[]");
  } catch {
    return [];
  }
}
export function Publish() {
  const p = useBoard((s) => s.p),
    key = "links-" + p.id;
  const [items, refresh] = useState(() => links(key)),
    [duplicate, allow] = useState(false),
    [days, limit] = useState(7),
    [all, scope] = useState(false),
    [busy, setBusy] = useState(false);
  function store(next: LinkInfo[]) {
    if (next.length) localStorage.setItem(key, JSON.stringify(next));
    else localStorage.removeItem(key);
    refresh(next);
  }
  async function publish() {
    if (
      !confirm(
        "Publish an unlisted copy including all notes and system details in this scope? Anyone with the link can read and forward it.",
      )
    )
      return;
    setBusy(true);
    try {
      const project = clean({
        ...p,
        others: all ? p.others : [],
        history: [],
        folder: undefined,
        tags: undefined,
        pinned: undefined,
        favourite: undefined,
        globals: all ? p.globals : undefined,
        description: all ? p.description : "",
      });
      // Commit revocation capability locally before uploading anything.
      const hex = (bytes: Uint8Array) =>
        Array.from(bytes, (v) => v.toString(16).padStart(2, "0")).join("");
      const owner = hex(crypto.getRandomValues(new Uint8Array(32)));
      const id = hex(
        new Uint8Array(
          await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(owner),
          ),
        ),
      );
      const item = {
        owner,
        id,
        version: p.modified,
        title: all ? p.name : p.diagramName,
        published: Date.now(),
        expires: 0,
        pending: true,
      };
      store([item, ...links(key)]);
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ owner, project, days, duplicate }),
      });
      if (!r.ok) {
        store(links(key).filter((i) => i.id !== id));
        throw Error();
      }
      const { published, expires } = await r.json();
      store(
        links(key).map((i) =>
          i.id === id ? { ...i, published, expires, pending: false } : i,
        ),
      );
    } catch {
      notify(
        "Could not publish. Check the snapshot server, rate limit and 4 MiB limit.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function revoke(item: LinkInfo) {
    try {
      const res = await fetch(endpoint + "/" + item.id, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + item.owner },
      });
      if (
        !res.ok &&
        !(
          res.status === 404 &&
          (await fetch(endpoint + "/" + item.id)).status === 404
        )
      )
        throw Error();
      store(links(key).filter((i) => i.id !== item.id));
      notify("Snapshot revoked.");
    } catch {
      notify("Could not verify revocation. Check the snapshot server.");
    }
  }
  return (
    <details className="metadata">
      <summary>Share link · read-only snapshot</summary>
      <p>
        Anyone with the link can read, copy and forward this snapshot, including
        notes and AI-excluded fields. Revoke before clearing browser data or
        deleting this project.
      </p>
      {["127.0.0.1", "localhost"].includes(location.hostname) && (
        <p>
          Local server. These links only work on this computer while it is
          running.
        </p>
      )}
      <label className="field">
        Publish
        <select
          value={Number(all)}
          onChange={(e) => scope(e.target.value === "1")}
        >
          <option value="0">This diagram</option>
          <option value="1">Entire project</option>
        </select>
      </label>
      <label className="field">
        Expires
        <select value={days} onChange={(e) => limit(Number(e.target.value))}>
          {[1, 7, 30, 0].map((n) => (
            <option value={n} key={n}>
              {n ? n + " days" : "Never"}
            </option>
          ))}
        </select>
      </label>
      <label>
        <input
          type="checkbox"
          checked={duplicate}
          onChange={(e) => allow(e.target.checked)}
        />{" "}
        Allow duplication in Flowspace
      </label>
      <button className="primary menuitem" disabled={busy} onClick={publish}>
        Publish snapshot
      </button>
      {items.map((i) => {
        if (i.pending)
          return (
            <section key={i.id}>
              <p>
                {busy
                  ? "Publishing…"
                  : "Unconfirmed snapshot. Revoke to remove it."}
              </p>
              <button disabled={busy} onClick={() => revoke(i)}>
                Revoke
              </button>
            </section>
          );
        const url = location.origin + "/#snapshot/" + i.id;
        return (
          <section key={i.id}>
            <strong>{i.title}</strong>
            <p>
              Version {i.version} · {new Date(i.published).toLocaleString()} ·{" "}
              {i.expires
                ? "Expires " + new Date(i.expires).toLocaleDateString()
                : "No expiry"}
            </p>
            <input
              aria-label="Snapshot link"
              readOnly
              value={url}
              onFocus={(e) => e.target.select()}
            />
            <div className="row">
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(url);
                    notify("Link copied.");
                  } catch {
                    notify("Select the link and copy manually.");
                  }
                }}
              >
                Copy link
              </button>
              <a
                href={
                  "mailto:?subject=" +
                  encodeURIComponent(
                    "Flowspace · " + i.title.replace(/[\r\n]/g, " "),
                  ) +
                  "&body=" +
                  encodeURIComponent(
                    "Read-only snapshot of " + i.title + "\n" + url,
                  )
                }
              >
                Email
              </a>
              <button onClick={() => revoke(i)}>Revoke</button>
            </div>
          </section>
        );
      })}
    </details>
  );
}
const types = {
  block: ({ data, width, height }: NodeProps<Node<Data>>) => (
    <>
      <Art d={data} w={width ?? 180} h={height ?? 90} />
      {Object.values(Position).map((side) => (
        <Handle
          key={side}
          id={side}
          position={side}
          type="source"
          isConnectable={false}
        />
      ))}
    </>
  ),
};
const edgeTypes = {
  wire: (props: Parameters<typeof WireView>[0]) => (
    <WireView {...props} readOnly />
  ),
};
export function Reader({ id }: { id: string }) {
  const [item, load] = useState<{
      project: Project;
      published: number;
      expires: number;
      duplicate: boolean;
    }>(),
    [error, fail] = useState(false),
    [index, choose] = useState(0);
  useEffect(() => {
    if (!/^[a-f0-9]{64}$/.test(id)) {
      fail(true);
      return;
    }
    fetch(endpoint + "/" + id, { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const value = await r.json();
        load({ ...value, project: clean(value.project) });
      })
      .catch(() => fail(true));
  }, [id]);
  if (!item)
    return (
      <main className="p-8">
        {error
          ? "Snapshot unavailable, expired or revoked."
          : "Opening snapshot…"}
      </main>
    );
  const p = item.project,
    ds = diagrams(p),
    d = ds[index];
  return (
    <main>
      <header className="row flex-wrap !h-auto py-3">
        <strong>{p.name} · Read-only snapshot</strong>Version {p.modified} ·
        Published {new Date(item.published).toLocaleString()}
        <select
          aria-label="Diagram"
          value={index}
          onChange={(e) => choose(+e.target.value)}
        >
          {ds.map((v, i) => (
            <option key={v.diagramId} value={i}>
              {v.diagramName}
            </option>
          ))}
        </select>
        {item.duplicate && (
          <button
            className="primary"
            onClick={() =>
              enter({
                ...p,
                id: uid(),
                name: p.name + " copy",
                created: Date.now(),
                modified: Date.now(),
              })
            }
          >
            Duplicate project
          </button>
        )}
        <a href="/">Dashboard</a>
      </header>
      <div className="canvas" style={{ background: d.paper }}>
        <ReactFlow
          key={index}
          fitView
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          deleteKeyCode={null}
          nodeTypes={types}
          connectionMode={ConnectionMode.Loose}
          nodes={d.nodes.map((n) => ({ ...n, draggable: false }))}
          edgeTypes={edgeTypes}
          edges={d.edges}
        >
          <Background />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
      <details className="p-3 overflow-auto max-h-60">
        <summary>Project and diagram details</summary>
        <pre className="whitespace-pre-wrap">
          {JSON.stringify(
            {
              description: p.description,
              globals: p.globals,
              nodes: d.nodes.map((n) => ({
                id: n.id,
                title: n.data.title,
                description: n.data.description,
                spec: n.data.spec,
              })),
              connections: d.edges,
            },
            null,
            2,
          )}
        </pre>
      </details>
    </main>
  );
}

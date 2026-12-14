# Security and data handling

This beta runs on a local computer. Publishing the source on GitHub does not publish your workspace. Never commit project exports, databases, link keys, personal screenshots or agent logs.

## Local boundary

The browser profile owns the editable IndexedDB data and link management secrets. Neither is encrypted by Flowspace. A person or extension with access to the profile can access it. Export project JSON before clearing browser storage. Backups include history and may retain removed data. AI exclusions have no effect on editable backups, ordinary PNGs or human sharing. Zod validates structure and referential integrity. Imported content stays text. Embedded HTML transfers are parsed for their data payload and never executed. Avoid untrusted very large diagrams because rendering and parsing can exhaust memory.

## Unlisted links

Use Share → People → Share link. The confirmation publishes only the chosen scope to serve.ts. This diagram omits project globals, other diagrams and project description. Entire project includes those fields. Neither publishes checkpoint history. Both include the project name, selected diagram content and system metadata, even AI-excluded fields. The ordinary workspace download is a separate editable file. No paid mail API is involved. Email opens a draft. No delivery receipt is available.

The browser generates a 256-bit secret with Web Crypto and saves it in localStorage before sending data. SHA-256 derives a distinct reader identifier. The SQLite table stores separate domain-separated hashes for lookup and deletion. Parameters are bound. The secret is required for revocation. Access is by possession and anyone can forward a reader link. The duplicate switch offers an in-app copy, never copy protection. Readers receive the snapshot data. Already viewed content, files and screenshots cannot be withdrawn.

Revoke from the original profile in Share. Expiry is enforced at read time. A periodic cleanup removes expired database rows. If browser storage is lost, the management key is lost. The local server operator can stop serving and manage the separate database. Do not distribute snapshots.sqlite. Backups of the server database can outlive revocation. Revoke pending links after interrupted requests. Avoid simultaneous publishing from multiple tabs.

## Server limits

Node 24 listens only on IPv4 loopback. The default origin is http://127.0.0.1:4191. PORT and FLOWSPACE_DB override port and database location. FLOWSPACE_ORIGIN selects a canonical origin for Host and non-GET Origin checks. The API accepts JSON, limits request size to 4 MiB, rejects history, permits at most 51 diagrams per snapshot and 3,000 graph records per diagram, with 250 stored snapshots. It uses a fixed minute window per socket address and HTTP method with 15 POSTs or 180 reads or deletions. Snapshot responses are excluded from the service worker cache. Do not log bearer URLs or authorisation headers.

This server is intended for local use. Host checks do not authenticate a publisher. A public deployment would need abuse controls, verified publisher authorisation, HTTPS, retention and recovery arrangements, trusted proxy configuration and independent review. No public website is configured. The [Cloudflare Workers free limits](https://developers.cloudflare.com/workers/platform/limits/) include 100,000 requests per day and 10 ms of CPU per invocation. [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) lists 5 million rows read, 100,000 rows written per day and 5 GB total storage on Free. Quotas can change. Paid plans can incur usage charges. D1 would need storage design for large records and separate runtime integration. Local SQLite avoids creating a cloud account.

## AI access

Authorise only dedicated files in trusted directories. Remove old copies and disconnect clients as described in [MCP_INTEGRATION.md](MCP_INTEGRATION.md). Diagram text may contain misleading instructions. Inspect the preview and proposals before sharing or applying. Claude links contain text in a local protocol URL and may be visible to the browser, OS or handler. No API key is needed. Use a minimal synthetic example when privately reporting a security defect to the repository owner.

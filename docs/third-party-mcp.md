# Embedded MCP package provenance

Delivery change2026-11-01: the existing com.coplaydev.unity-mcp9.6.1-beta.3
source was copied from the project's configured D:/UnityMCP/unity-mcp-beta/
MCPForUnity into Packages/com.coplaydev.unity-mcp. All552original files were
SHA256-compared and identical before enabling the embedded package. No upstream
source was edited or upgraded. MIT LICENSE copied from that checkout's root,
copyright2025CoplayDev; preserve it with source redistribution.

Removed only the absolute local manifest entry; all other versions/settings
unchanged. Unity discovers the embedded package by its package.json. See the
[Unity6.3 embedded-package documentation](https://docs.unity3d.com/6000.3/Documentation/Manual/upm-embed.html).
The original D: checkout and external CCGS framework remain untouched. This is
a development Editor tool, not an expansion into multiplayer gameplay.

Check Unity package resolution/compilation and project MCP reconnect after import;
copying files alone does not prove those gates. Keep this folder with project
source when sharing; do not exclude it as a regenerated cache. The Python MCP
server/tool host on a teammate's machine remains their development setup; backend
and built games do not require that host to play.

Observed2026-11-01: Unity automatically updated packages-lock.json to
source=embedded,version=file:com.coplaydev.unity-mcp with the same dependencies.
The explicit refresh/compile request was NOT executed: automatic approval review
could not complete because of the account usage limit. This was not an unsafe
action verdict. Compilation and MCP reconnect after packaging remain unverified;
no alternate action was used to bypass the failed review.

Update2026-11-03 Story008: MCP tools became available again; selecting the same
GameGiaoDuc instance and requesting refresh/compile through the normal tool
succeeded. After reload the Editor reported ready/notcompiling/notpending and
console errorCS filter returned0. Post-packaging compilation/reconnect gap is
resolved; see mvp-acceptance/unity-compile.json. Fresh other-machine Unity import
is still not claimed.

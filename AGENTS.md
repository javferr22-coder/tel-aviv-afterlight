<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- The game is a single self-contained HTML file at `public/game/index.html`, embedded full-screen by `src/routes/index.tsx` via a same-origin iframe. Why: it relies on globals, inline `onclick` menus, localStorage saves and pointer lock, which break if split into React modules.
- Game media (songs `MenuSong.mp3`, `Music1-4.mp3`; face PNGs) is loaded by relative filename, so it must live beside the game in `public/game/`. Why: the game resolves `new Audio(name + '.mp3')` and `name + '.png'` relative to its own page.
- Game changes are added as a new `<script>` "vN patch" block at the end of `public/game/index.html` that wraps or redefines earlier globals (`const _x=fn;fn=function(){...}`); only tiny hooks are edited in earlier blocks. Why: the game is a stack of minified patches that call each other by global name, so wrapping keeps older behavior intact.
- Fields that must survive saves go through `window.zx()` (merged into the save in the v2 `sv`) and are re-applied in the newest `go` wrapper. Why: older `go` wrappers reset fields after the save is loaded.
- Player options that must survive permadeath (mouse sensitivity, GTA graphics toggle) live in their own localStorage key `gta6opt`, not in the run save. Why: dying wipes the run save, and settings should not reset with it.
- Police stop requests use `Z.stop` separately from `CH.on`; accuracy goes through `forceHit` only at firearm hit checks. Why: wanted status, pursuit, and collision damage must not be conflated.

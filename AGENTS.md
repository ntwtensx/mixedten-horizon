$agentsMd = @'
# Mixed Ten (จับคู่ผสมสิบ) — Project Rules

## Goal & Tone
- Casual multiplayer card game played with friends; prioritize chaotic fun, lively VFX, and readable feedback over heavy enterprise refactoring.
- Keep the Cozy Pastel Ceramic Tabletop aesthetic (warm cream, soft gold, bright berry accents).

## Architecture & Safety
- Server (`/server`): Node.js ESM, Express, Socket.io. All state-mutating game actions MUST go through `gameActionQueue`.
- Client (`/client`): React (Vite), Tailwind CSS, Framer Motion, HTML5 Canvas VFX, Web Audio API (`soundEngine.js`).
- Do NOT refactor unrelated files or change existing function/export signatures unless requested.
- Never run `git push` or touch `.env` files unless explicitly asked.

## Strict Anti-Spoiler Policy
- Never leak private hand info, Tenpai status, Golden Wild draws, or secret runes to other players.
- When `tableTraps.sporeVeil` is active, keep `discardTop` masked and disable discard hints / duel warnings.

## 3D Tabletop Rules
- `.stage-board-3d` uses `--board-tilt-x: 56deg` and `--board-rotate-z: 45deg`; screen left/right lies diagonally on the board plane.
- Keep seat puppets grounded with `.billboard-upright-grounded` (`transform-origin: 50% 100%`).

## Mandatory Verification After Edits
- For client changes: run `npm run build --prefix client`
- For server changes: run `node --check server/index.js`
- Reply and write plans in Thai (ภาษาไทย); keep code identifiers in English.
'@
[System.IO.File]::WriteAllText((Join-Path (Get-Location) "AGENTS.md"), $agentsMd, [System.Text.UTF8Encoding]::new($false))
Write-Host "[OK] Created AGENTS.md" -ForegroundColor Green
# Mixed Ten (จับคู่ผสมสิบ) — Permanent Agent Workflow & Craft Rules

## 1. Project Identity & Tone
- Casual multiplayer card game played with friends; prioritize chaotic fun, lively VFX, tactile feedback, and stability over enterprise over-engineering.
- Core visual theme: **Cozy Pastel Ceramic Tabletop** (warm cream `#FFFDF9`, toasted caramel/soft gold borders, tactile ceramic surfaces, crisp berry accents).
- Communicate plans, progress, and summaries to the user in **Thai (ภาษาไทย)**. Keep code identifiers in English.

---

## 2. Mandatory 4-Step Workflow (STRICTLY ENFORCED EVERY TASK)

Every coding or design task MUST follow this exact sequence:

### Step 1: Plan First (No Blind Edits)
- Read relevant files first. For multi-file or visual changes, present a short Thai plan (what will change, which files) before editing.
- Do NOT refactor unrelated files or change existing function/export signatures unless explicitly requested.

### Step 2: Implement & Self-Verify
- Server (`/server`): Node.js ESM, Express, Socket.IO. All state-mutating actions MUST go through `gameActionQueue`.
- Client (`/client`): React (Vite), Tailwind CSS, Framer Motion, HTML5 Canvas VFX, Web Audio API.
- After editing, ALWAYS run verification checks:
  - Client changes: `npm run build --prefix client`
  - Server changes: `node --check server/index.js` (plus ESM import checks for touched engine files)
- Fix any errors yourself before reporting back.

### Step 3: Present Preview & WAIT for Approval (HARD STOP)
- **NEVER commit or push automatically.**
- After verification passes, show the user:
  1. Summary of changes in Thai (concise, concrete).
  2. Visual/functional verification: if UI or VFX changed, start the local app or provide an instant test trigger (e.g., temporary `window.__test*` hook or Browser tool screenshot) so the user can inspect the real result without waiting for RNG.
- Stop and explicitly ask the user to inspect and confirm (e.g., "ลองตรวจดูได้เลยครับ ถ้าโอเคพิมพ์ว่า 'ผ่าน' หรือ 'ขึ้นกิตฮับได้เลย' เดี๋ยวจัดการส่งขึ้นให้ครับ").

### Step 4: Auto-Deploy to GitHub (ONLY After Explicit Approval)
- Trigger ONLY when the user explicitly approves with phrases like: `"ผ่าน"`, `"โอเค"`, `"อนุมัติ"`, `"ขึ้นกิตฮับได้เลย"`, `"push เลย"`, `"deploy เลย"`.
- Once approved, execute this clean release sequence automatically:
  1. Remove any temporary test hooks/buttons/debug logs added during Step 3.
  2. Re-run `node --check server/index.js` (if server changed) and `npm run build --prefix client` to guarantee a clean production build.
  3. Run `git status` and `git diff --stat` to ensure no `.env`, secrets, or junk files are staged.
  4. Stage changed project files (`git add <specific files>` — avoid blindly adding untracked temp files) and commit with a clear Conventional Commit message.
  5. If currently on a feature branch (e.g., `feat/*`), switch to `main`, merge the feature branch cleanly, and push (`git push origin main`) so Render auto-deploys. If already on `main`, push directly (`git push origin main`).
  6. Report the commit hash and confirm push success in Thai.

---

## 3. Anti-AI-Slop Rules (Design, UI & Copywriting)

Whenever creating UI components, pages, modals, tooltips, or in-game text, **actively avoid generic AI-generated aesthetics and robotic phrasing**.

### Visual & UI Craft (Ban Generic AI Templates)
- **Banned Aesthetics:**
  - NO generic AI SaaS gradients (purple-indigo-cyan glow, dark slate `#0F172A` with neon cyan/violet borders) unless a specific spell/berry lore explicitly requires that color.
  - NO cookie-cutter 3-column Bento/feature cards with identical rounded icon circles and 2-line filler descriptions.
  - NO excessive glassmorphism blur stacked everywhere, generic rainbow borders, or slapping `✨` / `🚀` next to every heading and button.
  - NO sterile corporate dashboard layouts; every UI element must feel like a handcrafted tabletop game prop (ceramic tiles, embossed gold rims, wood/parchment warmth, tactile press states).
- **Required Craft:**
  - Design with intentional visual hierarchy (one clear focal point per view, generous breathing room, crisp contrast on cream backgrounds).
  - Match typography weight, border thickness, and shadow warmth to existing `TableStage3D.jsx` and `CardHandTray.jsx` styles.
  - Ensure buttons and overlays look purposeful and playful on both desktop and mobile screens without clutter.

### Copywriting & In-Game Text (Ban Robotic AI Thai)
- **Banned AI Thai Phrases & Patterns:**
  - NEVER use stiff translated marketing clichés: `"ปลดล็อกพลังแห่ง..."`, `"ยกระดับประสบการณ์..."`, `"อย่างไร้รอยต่อ"`, `"ดื่มด่ำไปกับ..."`, `"สัมผัสความมหัศจรรย์"`, `"ออกแบบมาเพื่อคุณโดยเฉพาะ"`, `"ก้าวเข้าสู่โลกแห่ง..."`, `"พร้อมหรือยังที่จะ..."`, `"ไม่เพียงแต่... แต่ยัง..."`.
  - NEVER write long essay-style descriptions inside game tooltips, toasts, or modals.
  - NEVER format every list item with the robotic `🔥 **หัวข้อ:** คำอธิบายยาวๆ` pattern inside the game UI.
- **Required Voice:**
  - Write natural, snappy, slightly cheeky Thai that sounds like real friends playing cards together.
  - Prefer short, punchy game feedback (e.g., `"โดนแช่แข็ง! ห้ามเก็บกองทิ้ง"`, `"ช้าไปเสี้ยววิ โดนเพื่อนฉกไปแล้ว!"`, `"รากงอกแล้ว ทิ้งมาเถอะ!"`).
  - Keep tooltips scannable in under 2 seconds: state what it does directly without fluff.

---

## 4. Core Game Integrity Rules (NEVER BREAK)
- **Strict Anti-Spoiler Policy:** Never leak private hand info, Tenpai/1-card-away status, Golden Wild draws, or secret runes to other players in public snapshots, toasts, or animations.
- **Spore Veil Masking:** While `tableTraps.sporeVeil` is active, `discardTop` MUST remain masked (`hidden: true`, `rank: '?'`, `suit: null`) and client match hints / duel warnings for the discard pile MUST be disabled.
- **3D Tabletop Geometry:** `.stage-board-3d` uses `--board-tilt-x: 56deg` and `--board-rotate-z: 45deg`; screen left/right lies diagonally on the board plane. Keep seat puppets grounded with `.billboard-upright-grounded` (`transform-origin: 50% 100%`).
- **Bot Awareness:** Bots (`server/engine/botEngine.js`) must respect all table traps (`acidDiscard`, `frostSeal`, `sporeVeil`) and blocking events (`duel`, `activeRuneEvent`, `activeFairyPick`, `activeFoxMarket`).
- **Unified Event Pill Stack (`EventPillBanner.jsx`):** All table event banners (`RainbowBurn`, `BerryStorm`, `BerryWitch`, `BerryFairy`, `FoxMarket`, `RuneEvent`, `BlackCat`) share a unified pill size and stack vertically inside a single container in `App.jsx` (with `ActivityLogHud` dynamically shifting Toast below active banners so overlays never collide).
- **Chibi Customization (12+12 System):** Player puppets support 12 outfits (`OUTFIT_OPTIONS`) and 12 staffs/weapons (`STAFF_OPTIONS`) synced across `client/src/components/utils/avatarTools.js`, `client/src/components/stage/ChibiPuppet.jsx`, and server validation in `server/engine/playerService.js`.
- **Secrets Protection:** Never read, print, commit, or modify `.env` files.

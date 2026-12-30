# Context for Claude Code

This project was started with Claude Code on another laptop. Read this file first, then:

- [`store/DEPLOYMENT.md`](store/DEPLOYMENT.md): the Google Play release journey, the
  **current step**, and every step left. Continue from the step marked 🟡.
- [`AGENTS.md`](AGENTS.md): Expo rules. Read versioned Expo docs before touching any Expo API.
- [`README.md`](README.md): how to run the app, its architecture, and the reasons behind
  each decision.

## The user

- Nitish Kumar, GitHub `DEVnitishOfficial`.
- A web developer (MERN, Next.js, React, Node, MongoDB, MySQL; builds AI features) who
  is **new to mobile development**.
- Built this game to learn React Native architecture and the full Play Store release.
- **Next goal:** "Rentora", a room-management app for tenants and landlords, which they
  plan to sell. Where it helps, point out lessons that carry over to Rentora.

## How to answer

- **Short and to the point:** bullets, tables, and real-life or industry analogies. **No
  long paragraphs.**
- Explain **architecture and the WHY**, not line-by-line code. Map ideas to web
  equivalents:
  - Expo Router ↔ Next.js App Router
  - Metro ↔ Webpack/Vite
  - EAS Build ↔ Vercel CI
- For release work, give **one step at a time** in this format: **What / Why / Analogy /
  Do this / Done when**. Then wait for the user to report back, often with a screenshot,
  before giving the next step.

## Git rules (strict)

- Pull the latest `main`, create a branch, make the change, and **leave it staged**
  (`git add <explicit paths>`). The user reviews, commits, pushes and opens the PR.
- Commit or push **only** when the user asks in that turn. **Never open a PR unless the
  user explicitly asks.**
- **Never add Claude attribution.** No `Co-Authored-By: Claude` lines in commits and no
  "Generated with Claude Code" in PRs. This overrides any default attribution setting.
- Use only the personal identity, set in the **repo-local** git config:
  `nitish kumar` / `nitish.naroun123@gmail.com`.
  - Never change the global git config.
  - Never use a work GitHub account for this repo.
  - If a push fails with 403 or shows the wrong author, check `git config user.email` and
    the remote URL first.
- Never stage the user's personal notes files, such as `my-diff.txt`.

## Decisions to keep (the user chose these)

- **Sound respects the phone's silent mode:** `playsInSilentMode: false`. On silent or
  vibrate, no sound plays.
- **Android, iOS and web from one codebase** (web added in December 2026; it was disabled
  before). Browser-only code goes in `.web.ts` files so the phone app stays unchanged.
  The website must work with touch (phones, tablets, touch laptops), mouse and keyboard.
- **Keep `react-dom`** (pinned by Expo). Removing it caused npm `ERESOLVE` errors when the
  lint tooling was installed.
- **No walls, in every mode:** a snake leaving the board comes in on the opposite side. Only
  biting itself puts it out; snakes can cross each other.
- **No ads, no analytics, no stored data.** Only group play uses the internet: it sends the
  player's name and moves to our Cloudflare server, which keeps them in memory until the room
  closes (the user approved this in December 2026). Any other change must also update the Play
  Data safety form and both copies of the privacy policy (`docs/` and the main folder).
- **The package name `com.devnitish.snakerush` is permanent.**
- **EAS:** `appVersionSource: "remote"`, and the production profile uses
  `autoIncrement`. For a new release, bump only `version` in `app.json`.
- **Install packages with `npx expo install`**, never plain `npm install <pkg>`.

## Later work

- Upgrade to Expo SDK 59 when it's stable. Expo Go only runs the latest SDK.
- Roadmap: engine unit tests, play against the computer, multiplayer.
- Then start Rentora.

# 🐍 Snake Rush

![Snake Rush](store/feature-graphic-1024x500.png)

A classic snake game for Android and the web, built with **React Native + Expo**.
Swipe (or use the arrow keys) to steer, eat to grow, and survive as the snake (and the music) speeds up.

This is also a learning project: it is built the way a production app would be, so its
structure and release setup can be reused for bigger apps. Every major decision and the
reason behind it is written down in [Design decisions](#-design-decisions-and-why).

---

## Contents

- [Features](#-features)
- [Tech stack](#-tech-stack)
- [Run it locally](#-run-it-locally)
- [Useful commands](#-useful-commands)
- [Project structure](#-project-structure)
- [How the app works](#-how-the-app-works)
- [Tuning the game](#-tuning-the-game)
- [Design decisions and why](#-design-decisions-and-why)
- [Troubleshooting](#-troubleshooting)
- [Building and releasing](#-building-and-releasing)
- [Web version](#-web-version)
- [Contributing](#-contributing)
- [Roadmap](#-roadmap)
- [License](#-license)

---

## ✨ Features

- Swipe controls that work anywhere on the screen, even without lifting your finger
- Plays in the browser too: phones, tablets, touch laptops and desktops, with keyboard controls
- **You vs Computer:** a race for food from 30 seconds to 60 minutes, on three levels, with
  − and + buttons to change your snake's speed at any moment
- **10 snakes in 8 colors**, from king cobra to python. Your choice is remembered
- The snake gets faster with every food it eats
- Original retro background music that also speeds up
- Win a match and party poppers go off. Winning, drawing and losing each have their own sound
- Separate sounds for eating and crashing, plus a mute button that is remembered
- Best score saved on the device
- Pause button, and an automatic pause when a call comes in or you switch apps
- No ads, no account, no tracking. Only playing with friends needs the internet

---

## 🧰 Tech stack

| Tool | Version | What it does here |
|---|---|---|
| [Expo](https://expo.dev) | SDK 58 | Framework and tooling on top of React Native (like Next.js is for React) |
| React Native | 0.88 | Renders real native Android/iOS views from React code |
| React | 19.3 | UI components and state |
| TypeScript | 6.0 (strict) | Type safety |
| Expo Router | 58 | File-based navigation (like the Next.js App Router) |
| react-native-gesture-handler | 3.3 | Swipe detection |
| expo-audio | 58 | Music and sound effects |
| expo-sqlite (`kv-store`) | 58 | Saves the best score, mute setting and chosen snake on the device |
| react-native-web | 0.21 | Renders the same components as HTML in the browser |
| expo-symbols | 58 | Native icons (Apple SF Symbols / Google Material Symbols) |
| EAS Build | cloud | Builds the Android app in the cloud, no Android Studio needed |

---

## 🚀 Run it locally

You do **not** need Android Studio or Xcode. The app runs on your real phone through the
free **Expo Go** app.

### Requirements

| You need | Version | Why |
|---|---|---|
| **Node.js** | 22.13 or newer (tested with 22.23) | Minimum Node version for Expo SDK 58 |
| **npm** | Comes with Node | The project uses `package-lock.json`, so use npm, not yarn or pnpm |
| **Git** | Any recent version | To clone the repo |
| **Expo Go** app on your phone | Must support **SDK 58** | Runs the app during development ([Android](https://play.google.com/store/apps/details?id=host.exp.exponent) / [iOS](https://apps.apple.com/app/expo-go/id982107779)) |
| Phone and computer on the **same Wi-Fi** | | Expo Go downloads the app from your computer over the network |

> **Heads-up about Expo Go versions:** Expo Go only runs the **latest** Expo SDK. If the
> store version of Expo Go has moved past SDK 58, either install an older Expo Go from
> [expo.dev/go](https://expo.dev/go), or upgrade this project to the new SDK.
> See [Troubleshooting](#-troubleshooting).

### Steps

```bash
# 1. Clone the repo
git clone https://github.com/DEVnitishOfficial/Snake-game_React-native.git
cd Snake-game_React-native

# 2. Install dependencies (exact versions from package-lock.json)
npm install

# 3. Start the development server
npx expo start
```

4. A **QR code** appears in the terminal.
   - **Android:** open Expo Go and tap **Scan QR code**.
   - **iPhone:** scan it with the Camera app.
5. The app opens on your phone. Edit any file in `src/`, save, and the phone updates
   instantly (Fast Refresh).

> **Sound check:** sounds only play when the phone is **not** on silent or vibrate, and
> media volume is up. This is on purpose. See [Design decisions](#audio).

> **In a browser:** run `npm run web`, or press `w` in the terminal. No phone needed.

---

## 🛠 Useful commands

| Command | What it does |
|---|---|
| `npx expo start` | Start the dev server (scan the QR code with your phone) |
| `npx expo start --clear` | Same, but clears the bundler cache first (fixes most "weird" issues) |
| `npx expo start --tunnel` | Use when your phone can't reach your computer on the local network |
| `npm run web` | Start the dev server and open the game in a browser |
| `npm run build:web` | Build the website into `dist/` |
| `npm test` | Run the game-rule tests |
| `npm run lint` | Lint the code with Expo's ESLint config |
| `npx tsc --noEmit` | Type-check the whole project |
| `npx expo-doctor` | Check dependency versions and config health |
| `npx expo install <package>` | **Always** use this to add packages; it picks versions that match SDK 58 |
| `npx expo install --fix` | Fix packages whose versions don't match the SDK |

Run `npm test`, `npm run lint`, `npx tsc --noEmit` and `npx expo-doctor` before opening a pull request.

### Room server (`server/`)

The server for playing with friends. It has its own `package.json`, so nothing in it
reaches the app. Run these inside `server/`, after `npm install` there:

| Command | What it does |
|---|---|
| `npm run dev` | Run the server on this computer (no Cloudflare account needed) |
| `npm test` | Play whole games against the real server over real connections (about 40 seconds) |
| `ROOMS_URL=wss://snake-rush-rooms.pages.dev npm test` | The same games on the live server |
| `npm run typecheck` | Type-check the server |

The server is online, and the app uses it by default, also in development. To work on the
server itself, run `npm run dev` in `server/` and start the app with
`EXPO_PUBLIC_ROOMS_URL=ws://localhost:8787`.

**To put a new version online:** `npm run deploy`. It publishes two parts:

| Part | What it is |
|---|---|
| `server/src` | A Cloudflare Worker with the rooms (Durable Objects) |
| `server/entrance` | A Cloudflare Pages project, `snake-rush-rooms.pages.dev`, that players connect to |

The room logic itself is tested by `npm test` in the main folder.

---

## 📁 Project structure

```
Snake-game_React-native/
├── src/
│   ├── app/                        # SCREENS ONLY. Each file is a route (Expo Router)
│   │   ├── _layout.tsx             # Root layout: navigation stack, gesture root, status bar
│   │   ├── index.tsx               # "/"     Home menu (title, Play, best score)
│   │   ├── game.tsx                # "/game" Classic game: wires all the pieces together
│   │   ├── match-setup.tsx         # "/match-setup" Choose the time and level
│   │   ├── match.tsx               # "/match" You vs Computer
│   │   ├── friends.tsx             # "/friends" Enter a name, create a room or join one
│   │   ├── room.tsx                # "/room" Waiting room, group game and results
│   │   └── my-snake.tsx            # "/my-snake" Choose a snake and color
│   │
│   ├── features/snake/             # EVERYTHING ABOUT THE GAME
│   │   ├── engine.ts               # Pure game rules: move, eat, grow, crash, speed (no React)
│   │   ├── match-engine.ts         # Player vs computer rules: two snakes, a clock, a winner
│   │   ├── group-engine.ts         # Group rules: 2 to 8 friends, last snake alive wins
│   │   ├── group-protocol.ts       # Messages between the app and the room server
│   │   ├── room-client.ts          # Connects to a room and gets back in after a lost connection
│   │   ├── rooms-url.ts            # Where the room server is
│   │   ├── computer-player.ts      # The computer's brain: picks its next direction
│   │   ├── __tests__/              # Tests for the rules and the computer player
│   │   ├── constants.ts            # Tuning knobs: grid size, speeds
│   │   ├── use-snake-game.ts       # The "brain + heartbeat": holds state, runs the game loop
│   │   ├── match-options.ts        # Match choices, their labels and URL parameters
│   │   ├── skins.ts                # The 10 snakes and 8 colors (looks only)
│   │   ├── use-match.ts            # Runs a match: like use-snake-game.ts, but frame by frame
│   │   ├── use-match-result.ts     # Plays the ending of a match once
│   │   ├── use-swipe.ts            # Finger movement → up/down/left/right
│   │   ├── use-keyboard.web.ts    # Arrow keys, WASD, Space, Enter, + and − (web only)
│   │   ├── use-game-sounds.ts      # Eat, crash, win, draw and lose sounds (react to EVENTS)
│   │   ├── use-game-music.ts       # Background music (follows game STATE)
│   │   ├── use-audio-unlock.web.ts # Gets past the browser's sound blocking (web only)
│   │   ├── music-source.ts / .web.ts # The music file; on web, copies joined for a gapless loop
│   │   ├── audio-mode.ts / .web.ts # Stay quiet when the phone is on silent
│   │   ├── kv-store.ts / .web.ts   # Where data is kept: SQLite on phones, localStorage on web
│   │   ├── storage.ts              # Everything saved on the device (best score, mute, chosen snake)
│   │   └── components/
│   │       ├── board.tsx           # Draws the board, snakes and food
│   │       ├── snake-body.tsx      # Draws one snake in its color and pattern
│   │       ├── snake-preview.tsx   # A still snake for menus
│   │       ├── skin-picker.tsx     # Color and snake choices
│   │       ├── party-poppers.tsx   # Confetti when you win
│   │       ├── speed-control.tsx   # − and + buttons in a match
│   │       ├── game-header.tsx     # Top bar: back, score or clock, mute, pause
│   │       └── game-overlay.tsx    # "Swipe to start", "Paused", "Game over" cards
│   │
│   ├── components/                 # Shared UI used by any screen
│   │   ├── primary-button.tsx
│   │   ├── choice-screen.tsx       # Frame for screens where you pick options
│   │   ├── option-group.tsx        # A row of choices where one is picked
│   │   └── icon-button.tsx
│   └── constants/theme.ts          # Colors, spacing, radius: the single source of styling
│
├── assets/                         # App icon, adaptive icons, splash, sounds (bundled in the app)
├── store/                          # Play Store kit: listing text, form answers, store graphics
├── public/index.html               # The HTML page the web version loads into
├── netlify.toml                    # Web hosting config
├── docs/                           # Privacy policy, published with GitHub Pages
├── app.json                        # App identity and native config (name, package, icons, permissions)
├── eas.json                        # Cloud build profiles (preview APK, production AAB)
└── AGENTS.md                       # Project rules for AI coding assistants
```

**There are no `android/` or `ios/` folders, on purpose.** Expo generates them at build time
from `app.json` (this is called *Continuous Native Generation*). Never create or edit them
by hand; change `app.json` or a config plugin instead.

---

## 🧠 How the app works

The code is split into layers. Each layer has one job and only talks to the layer next to it.

```
 Finger swipe
      │
      ▼
 use-swipe.ts ──► use-snake-game.ts ──► engine.ts
 (input)          (brain + heartbeat)   (pure rules)
                        │
          ┌─────────────┼───────────────────┐
          ▼             ▼                   ▼
   components/     use-game-sounds     use-game-music      storage.ts
   (draw state)    (on events)         (follows state)     (best score, mute)
```

| Layer | Job | Web equivalent |
|---|---|---|
| `engine.ts` | Pure functions: `state in → new state out`. No React, no sound, no UI | Service layer in Express |
| `use-snake-game.ts` | Holds the state, runs a timer (the heartbeat), reports events (`ate`, `crashed`) | Controller / Redux store |
| `components/` | Draw whatever state they are given. Make no decisions | React views |
| `use-game-sounds.ts` / `use-game-music.ts` | Turn game events and state into audio | Side-effect handlers |
| `storage.ts` | The only file that reads or writes the device storage | Data access layer |
| `app/game.tsx` | Connects all of the above | Page that composes components |

### One game tick (every 70–170 ms)

1. Take the next queued turn (if any) and move the head one cell. Past the edge, it comes in
   on the opposite side.
2. Bit itself? → **game over**.
3. Landed on food? → add the new head and **keep the tail** (the snake grows), score +1,
   place new food on a random empty cell.
4. Otherwise → add the new head and **drop the tail** (the snake moves).

Like a train: adding a car at the front and removing one at the back makes it move.
Skipping the removal makes it longer.

### Game states

```
READY ("Swipe to start") ─► PLAYING ─► GAME OVER ─► Play again ↺
                              ▲  │
                              └─ PAUSED   (pause button, incoming call, app switch)
```

---

## 🎛 Tuning the game

All gameplay numbers live in [`src/features/snake/constants.ts`](src/features/snake/constants.ts):

| Constant | Default | Effect |
|---|---|---|
| `GRID_SIZE` | `20` | Board is 20 × 20 cells |
| `INITIAL_SNAKE_LENGTH` | `3` | Starting length |
| `START_TICK_MS` | `170` | Time between moves at the start (lower = faster) |
| `MIN_TICK_MS` | `70` | Top speed |
| `SPEEDUP_PER_FOOD_MS` | `4` | How much faster each food makes the snake |

Music volume (`0.35`) and its maximum tempo (`1.5×`) are at the top of
[`use-game-music.ts`](src/features/snake/use-game-music.ts). Colors are in
[`src/constants/theme.ts`](src/constants/theme.ts).

---

## 🧭 Design decisions and why

### Platform and tooling

| Decision | Why |
|---|---|
| **Expo** instead of plain React Native CLI | The React Native team recommends Expo for new apps. It gives cloud builds, managed native config and a fast dev loop without Android Studio. Expo apps compile to the same native code as any React Native app. |
| **Upgraded to Expo SDK 58** right at the start | Expo Go only runs the latest SDK, and upgrading an empty project costs nothing, while upgrading a big one later is expensive. |
| **Expo Router** for navigation | File-based routing, same mental model as the Next.js App Router. It's the default for Expo apps. |
| **TypeScript, strict mode** | Catches mistakes before they reach a phone. |
| **No `android/` and `ios/` folders** (Continuous Native Generation) | Native projects are generated from `app.json`, so config stays in one readable file and SDK upgrades don't need hand-merging native code. |
| **Web from the same code** (`react-native-web`) | One codebase for the Play Store and the browser. Web was off at first and was added after the first Android release. |
| **`.web.ts` files** for browser differences | Metro picks `x.web.ts` for the website and `x.ts` for phones, so web code never ends up in the Android app. |
| **Web built as a single page** (`"output": "single"`) | A game needs no server and no search-engine pages, so plain static files are enough and hosting is free. |
| **`react-dom` pinned to 19.3.0** | npm auto-installed a newer `react-dom` that required a newer React, which broke installs. Pinning it to match React fixed that. Don't remove it. |
| **Always `npx expo install`** for packages | It picks versions known to work with the current SDK, avoiding native-module mismatches. |
| **Expo modules preferred** over third-party ones | They are maintained with the SDK, work in Expo Go, and break less on upgrades. |

### Code architecture

| Decision | Why |
|---|---|
| **Feature folders** (`features/snake/`) | Everything about one feature lives together. A bigger app adds `features/auth`, `features/payments` and so on, with the same shape. |
| **Screens stay thin** | Screens only arrange pieces. Logic lives in `features/`, like keeping business logic out of Express route handlers. |
| **Pure game engine** | The rules can be tested without a phone and reused (for example for a future computer opponent). |
| **Events vs state** | One-off things (ate, crashed) trigger sound **effects**. Lasting things (playing, paused) drive the **music**. The engine knows nothing about either. |
| **Shared theme file** | One place to change colors and spacing for the whole app. |

### Gameplay

| Decision | Why |
|---|---|
| **Snake drawn with plain `View`s** | A 20 × 20 board has at most 400 cells, which plain views handle easily. Graphics libraries such as Skia are for much heavier scenes. |
| **No walls, in every mode** | Leaving the board on one side comes in on the opposite one, so only biting yourself puts you out and high speeds stay playable. One function (`stepFrom` in `engine.ts`) decides this for all modes, the computer player and the room server. |
| **Matches advance by elapsed time, not a shared tick** | Each snake has its own speed. The rules work out every move in the time that passed, so a slow phone and a fast one get the same match. |
| **The computer finds food with a breadth-first search** | It always finds a shortest route, is easy to test, runs on the device and needs no internet. Harder levels move faster, wander less, and forget less often to check for a way out. |
| **Snakes stop growing at 40 cells in a match** | Two snakes growing for up to 60 minutes would fill the board. The score keeps counting. |
| **Changing speed keeps a half-finished wait half finished** | Restarting the wait on every tap would freeze the snake while someone taps quickly. |
| **Group games use one shared tick** | The host picks one speed for everyone, so the room server only has to send the board once per move. |
| **A disconnected snake waits, for 10 seconds in total** | Left moving straight on, a snake longer than the board is wide would bite itself before its player could return. Adding the time up stops anyone from pausing on purpose again and again. |
| **The server decides everything** | Apps send only turns and draw what comes back. Nobody can cheat, and every screen shows the same game. |
| **Snakes stop growing sooner in big groups** | 8 snakes of 40 cells would cover most of the board and be slow on older phones, so all snakes together get 160 cells. |
| **The celebration lives above the screens** | The board changes to the results after a moment. Inside either one, the confetti and the winning sound would be cut off. |
| **Players connect through Cloudflare Pages, not `workers.dev`** | Measured on Airtel in India: `workers.dev` went through Paris (218 ms there and back, slow to connect), `pages.dev` through Delhi (about 95 ms). |
| **Every player gets their own color** | The room keeps your chosen color if it is free, otherwise it picks an unused one. There are 8 colors for 8 players. |
| **Each room is a Cloudflare Durable Object** | A tiny server per room code, kept in memory only. Nothing is stored, so names are gone when the room closes. |
| **Snake looks are data, not images** | A snake is a short repeating pattern in `skins.ts`. Any snake works in any color, adding one takes a few lines, and there are no image files to download. The rules never read it, so no choice gives an edge. |
| **Timer kept in a hook, with a ref for the latest state** | The timer always reads fresh state (no stale closures) and is cleared when the game pauses or the screen closes, so it never leaks. |
| **U-turns ignored, and up to 2 queued turns** | Reversing would make the snake bite its own neck instantly. Queuing lets quick "up then left" swipes both register, while still blocking a sneaky U-turn between two moves. |
| **Food placed only on empty cells** | It can never appear under the snake, and the game ends cleanly if the board ever fills up. |
| **Speed-up per food, with a cap** | The game gets harder steadily but never becomes impossible. |
| **Auto-pause on app switch or call** | Unlike a browser tab, phone users get interrupted all the time. |
| **Swipe anywhere, without lifting the finger** | Bigger target than the board alone, and continuous swipes feel natural. |

### Audio

| Decision | Why |
|---|---|
| **Original sounds and music made for this project** | No copyright risk. Apps get removed from stores over music copyright claims. |
| **Music stored as WAV** | WAV loops without the small gap that MP3 adds, so the music repeats seamlessly. |
| **On web, 30 copies of the song joined in memory** | Browsers jump back to the start on every loop, which can be heard as a pause. One 7-minute track has no jump, and still downloads only one copy. |
| **Music at 35% volume, effects at full** | Like a movie soundtrack: background music sits under the important sound effects. |
| **Music tempo rises with speed (pitch kept the same)** | Adds tension as the game speeds up, without a chipmunk effect. |
| **Sound only when the phone isn't on silent or vibrate** | Respects the user's phone setting on both Android and iPhone. |
| **Mixes with other apps' audio** | The game never stops the user's own music app. |
| **Mute button, remembered** | People play on buses and in offices and expect a quick mute. |
| **Microphone and background playback turned off** (`app.json` audio plugin options) | The audio library adds them by default. A game asking for the microphone raises red flags in Play Store review and with users. |
| **Music player configured in a plain helper function** | React's lint rule forbids setting properties on a hook's result. The audio player is a native object that is meant to be configured that way, so the setup lives outside the hook. |

### Storage, icons and privacy

| Decision | Why |
|---|---|
| **`expo-sqlite/kv-store`** instead of AsyncStorage | Same simple API as AsyncStorage, but an Expo module, and it reads synchronously, so the best score is ready on the first render (no "0" flash). |
| **All storage behind `storage.ts`** | Screens never touch storage directly, so the storage method can change later without touching the UI. |
| **`expo-symbols` for icons** | Native-looking icons on each platform. `@expo/vector-icons` is being deprecated. |
| **Unused Android permissions removed** (`blockedPermissions`) | Fewer permissions means fewer questions from Google and more trust from users. |
| **Nothing is stored** | Only group play sends anything: a name and moves, kept in memory until the room closes. That keeps the privacy policy simple, and there is nothing to leak. |

### Release

| Decision | Why |
|---|---|
| **EAS Build** (cloud) | Builds and signs the Android app without a local Android setup. |
| **Two build profiles** | `preview` makes an APK to install directly on a phone. `production` makes the AAB that Google Play requires. |
| **Version codes managed by EAS** (`appVersionSource: remote`) | Every Play Store upload needs a higher version code. EAS increases it automatically, so it's never forgotten. |
| **Package name `com.devnitish.snakerush`** | The permanent ID of the app on Google Play. It can never change after the first upload. |
| **Privacy policy on GitHub Pages** | Google requires a public privacy policy URL for every app. GitHub Pages hosts it for free from `docs/`. |

---

## 🩺 Troubleshooting

| Problem | Fix |
|---|---|
| Phone still shows the old version after a pull or restart | Press `r` in the Expo terminal, or shake the phone and tap **Reload**. |
| `Unable to resolve "react-native-web"` | Run `npm install`; the web packages are missing. |
| No sound | Take the phone off silent/vibrate, turn up **media** volume, and check the speaker icon in the game header. |
| Expo Go says the project is **incompatible** | Your Expo Go is for a different SDK. Install the SDK 58 Expo Go from [expo.dev/go](https://expo.dev/go), or upgrade the project's SDK. |
| Phone can't connect to the dev server | Put both devices on the same Wi-Fi, allow Node through the Windows firewall, or run `npx expo start --tunnel`. |
| Expo starts on a port other than 8081 | Another program (for example Docker) is using 8081. That's fine; the QR code uses the new port. |
| `npm install` fails with `ERESOLVE` | Don't add packages with plain `npm install <pkg>`; use `npx expo install <pkg>`. Then run `npx expo install --fix`. |
| Strange bundler errors | `npx expo start --clear` |

---

## 📦 Building and releasing

Builds run in the cloud with **EAS** and need a free [Expo account](https://expo.dev).

```bash
npx eas-cli@latest login
npx eas-cli@latest init                                           # once: links the project to your Expo account

npx eas-cli@latest build --platform android --profile preview     # APK to install on your phone
npx eas-cli@latest build --platform android --profile production  # AAB for Google Play
```

The full Play Store checklist (listing text, form answers, store graphics and release steps)
is in [`store/README.md`](store/README.md).

The release journey is in [`store/DEPLOYMENT.md`](store/DEPLOYMENT.md): what's done, the
current step, what's left, and how to set up a new computer.

> The app icon and splash only appear in a real build. Expo Go shows its own.

---

## 🌐 Web version

| Device | Controls |
|---|---|
| Phone, tablet, touch laptop | Swipe anywhere around the board |
| Computer | Arrow keys or WASD, or drag with the mouse |
| Any keyboard | **Space** or **P** pauses and resumes, **Enter** plays again, **+** and **−** change your speed (You vs Computer) |

**Host it on Netlify:** choose **Add new site → Import an existing project**, pick this repo
and deploy. [`netlify.toml`](netlify.toml) already holds the build settings. After that,
every merge to `main` updates the website.

- The website and the Play Store app are released separately. Updating one never changes the other.
- Best scores stay in each browser or phone. They don't sync.

---

## 🤝 Contributing

1. Pull the latest `main` and create a branch: `git switch -c feature/<short-name>`.
2. Make your change. Keep screens thin and put game logic in `src/features/snake/`.
3. Run `npm test`, `npm run lint`, `npx tsc --noEmit` and `npx expo-doctor`.
4. Open a pull request into `main`.

---

## 🗺 Roadmap

- [ ] Publish on Google Play
- [x] Automated unit tests for the game engine
- [x] Play against the computer, with speed control and a choice of snakes
- [ ] Play with friends using a room code (the game is done; the server is online; test on real phones and release as 1.2.0)

---

## 📄 License

MIT. See [LICENSE](LICENSE).

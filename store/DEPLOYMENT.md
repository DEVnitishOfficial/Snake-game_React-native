# Snake Rush: Google Play deployment journey

What has been done, where we are now, and every step left to get Snake Rush live on Google
Play.

> **Last updated:** 2026-12-30
> **Current position:** Step 7 of 8, *Closed test*, running with version 1.0.0. Meanwhile,
> [version 1.2.0](#-version-120-next-update) is being prepared.

The store listing text, the Play Console form answers and the graphics are in
[`README.md`](README.md) in this folder. This file is the **journey and status**.

---

## 🗺 Roadmap

| # | Step | Status | When / proof |
|---|---|---|---|
| 1 | Put the contact email in the privacy policy, on `main` | ✅ Done | PR #3, 2026-12-16 |
| 2 | Put the privacy policy online (GitHub Pages) | ✅ Done | Live URL below |
| 3 | Create an Expo account and link the project | ✅ Done | PR #5, 2026-12-16 |
| 4 | Test build (APK) installed on a real phone | ✅ Done | 2026-12-16, screenshots in PR #6 |
| 5 | Store build (AAB) | ✅ Done | 2026-12-17, version 1.0.0 (code 2) |
| 6 | Play Console setup: app, forms, store listing | ✅ Done | App created 2026-12-17 |
| 7 | Closed test: 12+ testers for 14 days in a row | 🟡 **In progress** | 6 days done on 2026-12-26, so 14 days on about 2027-01-03 |
| 8 | Apply for production access, then go live | ⬜ | |

---

## 🔑 Key facts

| Item | Value |
|---|---|
| App name | Snake Rush |
| Package name (**permanent, never changes**) | `com.devnitish.snakerush` |
| GitHub repo | https://github.com/DEVnitishOfficial/Snake-game_React-native |
| Expo account / owner | `devnitishofficial` |
| EAS project ID | `db54ba3d-9d61-4e89-bf93-37228aa7b933` (in `app.json`) |
| Privacy policy URL | https://devnitishofficial.github.io/Snake-game_React-native/privacy-policy.html |
| Version in the closed test | `1.0.0` (code 2) |
| Next version | `1.2.0` (`version` in `app.json`), not built yet |
| Website | Netlify, updated by every merge to `main`. Separate from the Play Store |
| Room server | `wss://snake-rush-rooms.pages.dev`, on Cloudflare's free plan |
| Last version code used | **2**, so the next production build gets 3 automatically |
| Test build (APK, code 1) | https://expo.dev/accounts/devnitishofficial/projects/snake-rush/builds/28ef55d3-2fe2-4845-b0b2-20f49fad9b77 |
| Store build (AAB, code 2) | https://expo.dev/accounts/devnitishofficial/projects/snake-rush/builds/45381f74-6242-4606-abea-5006ad4b3f8c |
| Signing | Upload key stored by EAS; app signing key held by Google (Play App Signing) |
| Play Console account | Personal account, created after Nov 2023, so the closed-test rule applies |

---

## 💻 What survives a laptop reset

| Thing | Where it lives | Lost on reset? |
|---|---|---|
| All code and branches | GitHub | No. Everything is pushed |
| Android signing key (keystore) | Expo's servers (EAS credentials) | **No.** Builds from any laptop use the same key |
| Play Console app, forms and listing | Google | No |
| Builds (`.apk`, `.aab`) | expo.dev build pages (links above) | No. Download again from the build page. If the file has expired, run a new production build |
| Store graphics and listing text | `store/` in this repo | No |
| The `.aab` downloaded to the old laptop | Old laptop | **Yes.** Download it again from the build page |
| Git identity, Expo login, GitHub login | Old laptop | **Yes.** Redo them with the setup below |

### New laptop setup

1. Install **Node.js 22.13 or newer** (LTS), **Git**, **VS Code** and **Claude Code**.
2. Clone the repo and set your identity **for this repo only**:
   ```bash
   git clone https://DEVnitishOfficial@github.com/DEVnitishOfficial/Snake-game_React-native.git
   cd Snake-game_React-native
   git config user.name "nitish kumar"
   git config user.email "nitish.naroun123@gmail.com"
   ```
   - **Why repo-only:** if the laptop also has a work Git account, your personal commits
     won't go out under the work name. The username in the URL makes Git ask for, and
     remember, your personal GitHub login.
3. Install dependencies: `npm install`
4. Log in to Expo: `npx eas-cli@latest login` (account `devnitishofficial`), then check
   with `npx eas-cli@latest whoami`.
5. Check that everything works: `npx tsc --noEmit`, `npx expo lint`, `npx expo-doctor`.
6. Open the folder in VS Code and start Claude Code. [`CLAUDE.md`](../CLAUDE.md) loads
   automatically. Then say: *"Read store/DEPLOYMENT.md and continue from the current step."*

---

## ✅ Completed steps

### Step 1: Contact email in the privacy policy
- **Did:** put a working contact email in `docs/privacy-policy.html` and merged it to `main`.
- **Why:** Google requires a privacy policy with a way to contact the developer.

### Step 2: Privacy policy online
- **Did:** turned on GitHub Pages (branch `main`, folder `/docs`). The policy is now live
  at the URL above.
- **Why:** Google needs a **public URL**, even for apps that collect no data. GitHub Pages
  hosts it for free.

### Step 3: Expo account and project link
- **Did:** created the Expo account, then ran `npx eas-cli@latest login` and
  `npx eas-cli@latest init`. This added `owner` and `extra.eas.projectId` to `app.json`.
- **Why:** EAS needs to know which account owns the builds and the signing key.

### Step 4: Test build on the phone
- **Did:** ran `npx eas-cli@latest build --platform android --profile preview` and
  answered **Yes** to "Generate a new Android Keystore?". Installed the APK on the phone
  and checked the icon, name, splash, sounds, mute, best score and auto-pause.
- **Note:** answer **No** to *"Install and run on an emulator?"*. Answering Yes gives a
  harmless `adb` error, because Android Studio isn't installed.
- **Screenshots:** taken on the phone (1080 × 2358) and cropped to 1080 × 2134 with the
  status and navigation bars removed, because Play rejects images taller than 2:1. They're
  in `store/screenshots/` (PR #6).

### Step 5: Store build
- **Did:** ran `npx eas-cli@latest build --platform android --profile production` from
  `main`. It made an **AAB**, version 1.0.0, version code 2, and reused the Step 4 keystore.
- **Why AAB:** Google Play only accepts App Bundles for new apps. Google then makes a
  smaller APK for each phone.

### Step 6, finished parts
- **Created the app** in Play Console:
  - Name: Snake Rush
  - Package name: `com.devnitish.snakerush`
  - Language: English (US)
  - Type: **Game**
  - Price: **Free** (a free app can never become paid)
- **App content forms:** answered with the table in [`README.md`](README.md#play-console-app-content-answers).
  The key answer is **"No data collected or shared"**.
- **Store listing:** text and graphics entered from [`README.md`](README.md).

---

## ✅ Step 6: finish Play Console setup

**The problem at the time:** the *Default store listing* page showed **"Some languages have
errors"** next to English (United States), and its status was **Draft**.

**Already checked:** every image file meets Google's rules:

| File | Size and format |
|---|---|
| Icon | 512 × 512, 32-bit PNG |
| Feature graphic | 1024 × 500, 24-bit PNG, no alpha |
| Screenshots | 1080 × 2134, 24-bit PNG |

So the error is an **empty or unsaved field**.

**Do this:**
1. Open **Grow users → Store presence → Store listings → Default store listing**.
2. Scroll through **Common text assets** and **Graphics**. The broken field has red text.
3. Make sure these all have content:
   - App name, short description, full description
   - App icon, feature graphic
   - **At least 2 phone screenshots**

   Video and tablet screenshots are optional; leave them empty.
4. Click **Next**, which goes to step ② **Review**, then click **Save**. Nothing is stored
   until you save on the Review step.
5. Go back to the **Dashboard**. Under *"Finish setting up your game"*, every task must
   have a ✅.

**Done when:** the store listing no longer says *Draft*, every setup task is ✅, and
**Closed testing** is no longer locked 🔒.

---

## 🟡 Step 7: Closed test (12+ testers for 14 days) (current)

**Why:** new personal developer accounts must run a closed test before Google allows a
public release. It proves real people used the app. See Google's
[testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465).

**Analogy:** a restaurant's soft launch, where invited guests eat there before the grand
opening.

### 7a. Testers and settings
Go to **Test and release → Testing → Closed testing** and open the track.

| Tab | Do this |
|---|---|
| **Testers** | **Create email list** named "Snake Rush testers", then add each tester's **Gmail** (the account on their phone's Play Store) |
| **Testers → Feedback** | Your Gmail, so testers can report bugs |
| **Countries / regions** | Add **India**, or all countries. Testers outside these can't install |

💡 Recruit **15 testers**, not 12. If one person drops out and the count falls below 12,
the 14 days can start over.

### 7b. Create the release
1. Click **Create new release**.
2. If asked about app signing, accept the default, **"Use Google-generated key"**. Google
   keeps the master key and EAS keeps the upload key.
3. **Upload the `.aab`** from Step 5. If it's no longer on your laptop, download it again
   from the build page in *Key facts*.
4. **Release notes**: copy them from [`README.md`](README.md).
5. Click **Next**, then **Save**, then **Start rollout to Closed testing**.
6. If **Publishing overview** shows *"Send changes for review"*, click it.

### 7c. Google reviews the release
- This usually takes a few hours to a few days, sometimes up to about a week. You'll get an
  email.

### 7d. Invite the testers
After approval, go to **Testers** and copy the **"Join on Android / web"** link. Send it
with these instructions:
> 1. Open the link **on your phone**, signed in with the Gmail I added.
> 2. Tap **Become a tester**.
> 3. Install **Snake Rush** from the Play Store and play it a few times.
> 4. Don't leave the test for 14 days.

### 7e. During the 14 days
- **Watch the count:** the Dashboard's **Production** section shows *"X testers currently
  opted-in"* and the days completed.
- **Keep a feedback log** with what testers said and what you changed. Google asks about
  it in Step 8.
- **Ship one small update** based on feedback:
  1. Fix it on a branch, open a PR and merge it.
  2. Bump `version` in `app.json` (for example `1.0.0` → `1.0.1`).
  3. Run `npx eas-cli@latest build --platform android --profile production`. The version
     code goes to 3 automatically.
  4. Upload the new `.aab` to the **same closed testing track**.
- **Find testers among:** family, friends and colleagues. Developers also use
  tester-exchange communities (search *"Google Play closed testing 12 testers"* on
  Reddit or Discord), where you test their apps and they test yours.

**Done when:** **12+ testers have been opted in for 14 days in a row**, and **Apply for
production** is clickable on the Dashboard.

---

## 🟡 Version 1.2.0 (next update)

**What's new:** play with friends, open walls, You vs Computer, speed control, 10 snakes in
8 colors, and party poppers when you win. Version 1.1.0 was never built; its features are
included here.

| # | Do this | Status |
|---|---|---|
| 1 | Play a group game on two real phones, on different internet connections | 🟡 **Now** |
| 2 | Take new screenshots on the phone: home, My snake, vs computer, with friends, winning | ⬜ |
| 3 | Merge `release/1.2.0` | ⬜ |
| 4 | From `main`, run `npx eas-cli@latest build --platform android --profile production` | ⬜ |
| 5 | Update Data safety, Content rating and the store listing from [`README.md`](README.md) | ⬜ |
| 6 | Upload the `.aab` to the closed testing track with the 1.2.0 release notes, and send it for review together with step 5 | ⬜ |
| 7 | When it is approved, update the app from the Play Store and play one group game | ⬜ |

- **Testers get nothing** until step 6. The website already has everything, because every merge
  to `main` updates it.
- **The room server is separate from the app.** `npm run deploy` in `server/` updates it. From
  1.2.0 on, people keep older apps for a while, so the server must keep working with them.

---

## ⬜ Step 8: Production access and going live

### 8a. Apply for production access
Go to the **Dashboard**, find the **Production** section and click **Apply for
production**. Google asks about:

| Topic | What to answer |
|---|---|
| **Your closed test** | How you found testers, how engaged they were, the main feedback, and what you changed (use the 7e log) |
| **Your app** | Who it's for (casual players), and what makes it worth installing |
| **Production readiness** | How you know it's ready: no crashes, testers' feedback fixed |

Be specific and honest. Vague answers are the most common reason for rejection.

### 8b. Google's review
- It can take up to about a week.
- If Google says **"needs more testing"**, keep the closed test running, collect more
  feedback, and apply again.

### 8c. Create the production release
1. Go to **Test and release → Production → Create new release**.
2. Use **Add from library** to pick the latest `.aab` that was tested, so you don't need to
   rebuild.
3. Add the release notes.
4. Under **Countries / regions**, add the countries where the app should be available.
5. Click **Next**, then **Save**, then **Start rollout to Production**, then **Send for
   review**.
6. **Optional:** a staged rollout releases to a percentage of users first, for example 20%.

### 8d. 🎉 Live
- Store link: https://play.google.com/store/apps/details?id=com.devnitish.snakerush
- Tick **"Publish on Google Play"** in the main [`README.md`](../README.md) roadmap.

---

## 🔁 After launch: shipping updates

1. Make the change on a branch, open a PR and merge it into `main`.
2. Bump `version` in `app.json` (`1.0.1`, `1.1.0`, …). EAS raises the version code for you.
3. Run `npx eas-cli@latest build --platform android --profile production`.
4. Upload the build:
   - **Manually:** Play Console → Production → Create new release → upload the `.aab`.
   - **Automatically (later):** `npx eas-cli@latest submit --platform android`. This needs
     a Google Cloud **service account JSON key**. Never commit that key to Git.
5. Add release notes, then roll out.

**Rules that never change:**
- The version code must always go up.
- The package name and the signing key are permanent.

**Yearly upkeep:**
- Google raises the required **target API level** every year (deadline around 31 August).
  Upgrading to a newer **Expo SDK** handles this.
- **Expo Go** only runs the latest SDK. The project is on **SDK 58**. When **SDK 59** is
  stable, read the SDK 59 upgrade notes, then upgrade:
  1. `npx expo install expo@^59.0.0`
  2. `npx expo install --fix`

> Play Console moves its menus around now and then. If a menu path in this file doesn't
> match, use the task links on the **Dashboard** or the search bar at the top of Play
> Console.

# Snake Rush – Play Store kit

Everything needed to publish on Google Play: the assets, the listing text, the answers for
Play Console's forms, and the release steps. These files are not part of the app bundle.

## Assets

| File | Where it goes in Play Console | Required size |
|---|---|---|
| `play-icon-512.png` | Store listing → App icon | 512 × 512 PNG |
| `feature-graphic-1024x500.png` | Store listing → Feature graphic | 1024 × 500, no transparency |
| `screenshots/*.png` | Store listing → Phone screenshots | 2–8 images, long side ≤ 2× short side |

The screenshots were taken on a real phone (1080 × 2358) and cropped to 1080 × 2134. The
status and navigation bars are removed, because Play Console rejects images taller than 2:1.

The in-app icons and splash live in `../assets/` and are set in `../app.json`.

## Listing text

This text describes **1.2.0** (1.1.0 was never released). Put it in Play Console only together with that version, so the
listing never promises something the installed app doesn't have.

**App name** (max 30): `Snake Rush`

**Short description** (max 80):

```
Classic snake with a rush. Play solo, vs the computer or with friends. No ads!
```

**Full description** (max 4000):

```
Snake Rush is the classic snake game, rebuilt for today's phones.

Swipe to steer. Eat the berries. Grow longer. Go through a wall and come back on the other side. But be careful: bite your own tail and you're out.

THREE WAYS TO PLAY
• Classic: every bite makes you faster. How long can you last?
• You vs Computer: race for the same food, from 30 seconds to 60 minutes. The highest score wins
• With friends: 2 to 8 players, each on their own phone. Share a room code and play. The last snake alive wins, or the best score when time runs out

MAKE IT YOURS
• 10 snakes, including king cobra, python, viper and rattlesnake
• 8 colors for each of them
• Easy, Medium and Hard computer players
• Change your snake's speed at any moment in a match

FEATURES
• Simple swipe controls: play with one thumb
• Music that speeds up with your snake
• Original retro soundtrack and sound effects
• Best score and chosen snake saved on your phone
• Pause any time; the game also pauses itself when you leave the app
• Mute button for quiet places
• No ads and no account
• Play solo or against the computer without internet. Only playing with friends needs it

How long can you survive the rush?
```

**Release notes, v1.2.0** (max 500):

```
New: play with friends! 2 to 8 players in one room, on Android or in a browser.
New: open walls. Go out on one side, come back on the other.
New: You vs Computer! Race for food on three levels, from 30 seconds to 60 minutes.
New: 10 snakes in 8 colors. Your choice is remembered.
New: change your speed at any moment in a match.
New: party poppers when you win!
```

**Release notes, v1.0.0:**

```
First release of Snake Rush! Swipe to steer, eat to grow, and chase your best score.
```

**Category:** Game → Arcade

**Privacy policy URL** (after GitHub Pages is on):
`https://devnitishofficial.github.io/Snake-game_React-native/privacy-policy.html`

## Play Console "App content" answers

| Form | Answer |
|---|---|
| Privacy policy | URL above |
| App access | All functionality is available without special access |
| Ads | No, my app does not contain ads |
| Content rating (IARC) | Category: Game. Answer **No** to violence, sexual content, language, controlled substances, gambling, sharing location and digital purchases. **Yes** to users interacting: players in a room see each other's names |
| Target audience | 13–15, 16–17, 18+ (choosing under-13 brings in Google's Families policy) |
| Data safety | "Does your app collect or share any of the required user data types?" → **Yes**. Data type: **Personal info → Name**. Collected, not shared; processed ephemerally; optional; purpose: App functionality. Encrypted in transit: Yes |
| Advertising ID | No |
| Government apps | No |
| Financial features | My app doesn't provide any financial features |
| Health | No |
| News | No |

### What changes with 1.2.0

The closed test runs 1.0.0, which collects nothing. Send these **together with** the 1.2.0
release, not before: **Data safety** (was "No"), **Content rating** (users interacting was
"No") and the **store listing**.

## Release steps

```bash
# One time: link this project to your Expo account (adds a projectId to app.json)
npx eas-cli@latest login
npx eas-cli@latest init

# Test build: an APK you install directly on your phone
npx eas-cli@latest build --platform android --profile preview

# Store build: an .aab for Play Console (version code goes up automatically)
npx eas-cli@latest build --platform android --profile production
```

1. In Play Console: **Create app** → name `Snake Rush`, Game, Free.
2. Fill in **Store listing** and every **App content** form (tables above).
3. **Testing → Closed testing** → create a release → upload the `.aab` → add your 12+ testers
   (email list) → send them the opt-in link.
4. Keep at least 12 testers opted in for **14 days in a row**.
5. Dashboard → **Apply for production access** → wait for Google's review.
6. **Production** → create a release with the same `.aab` → roll out. 🎉

For later updates: change the code → bump `version` in `app.json` → production build →
upload to Play Console (or use `eas submit`).

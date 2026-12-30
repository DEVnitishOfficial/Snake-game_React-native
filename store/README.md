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

This text describes **1.1.0**. Put it in Play Console only together with that version, so the
listing never promises something the installed app doesn't have.

**App name** (max 30): `Snake Rush`

**Short description** (max 80):

```
Classic snake with a rush. Play solo or race the computer. 10 snakes, no ads!
```

**Full description** (max 4000):

```
Snake Rush is the classic snake game, rebuilt for today's phones.

Swipe to steer. Eat the berries. Grow longer. But be careful: one wrong turn into a wall or your own tail ends the run.

TWO WAYS TO PLAY
• Classic: every bite makes you faster. How long can you last?
• You vs Computer: race for the same food, from 30 seconds to 60 minutes. The highest score wins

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
• No ads, no account, no internet needed
• No personal data collected

How long can you survive the rush?
```

**Release notes, v1.1.0** (max 500):

```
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
| Content rating (IARC) | Category: Game. Answer **No** to violence, sexual content, language, controlled substances, gambling, user interaction/chat, sharing location and digital purchases |
| Target audience | 13–15, 16–17, 18+ (choosing under-13 brings in Google's Families policy) |
| Data safety | "Does your app collect or share any of the required user data types?" → **No** |
| Advertising ID | No |
| Government apps | No |
| Financial features | My app doesn't provide any financial features |
| Health | No |
| News | No |

### Changes for the version with group play

Submit these **together with** the first version that has "With friends", not before.

| Form | New answer |
|---|---|
| Data safety | "Does your app collect or share…?" → **Yes**. Data type: **Personal info → Name**. Collected, not shared; processed ephemerally; optional; purpose: App functionality. Encrypted in transit: Yes |
| Content rating (IARC) | Fill it in again and answer **Yes** to users interacting: players see each other's names |
| Listing text | Replace "no internet needed" and "No personal data collected". Remove "a wall or": snakes now go through walls |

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

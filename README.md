# ⚽ Pitchside

A football social network in a single HTML file: Instagram-style feed and stories combined with AllFootball-style scores, tables, transfers and news.

No build step, no dependencies. Open `index.html` and it runs.

## Features

- **Feed:** posts, football-shaped likes, a sliding comments page, sharing posts with friends, and hashtags
- **Stories:** text stories that disappear after 24 hours, with timestamps
- **Matches:** upcoming fixtures grouped by day, a LIVE badge only when the data says a match is in play, and confetti when the team you follow scores
- **Tables:** Premier League, La Liga and Serie A standings
- **Transfers:** official and agreed deals only (rumours excluded)
- **News:** results, previews and transfer stories
- **Predict:** the big six games each matchweek, 3 points for a correct pick, 0 for a wrong one, and a leaderboard
- **Accounts:** sign up and sign in, profile photo, bio and favourite club
- **Search:** friends, posts and news
- **Friends and chat:** friend requests and one-to-one chat (needs a backend, see below)
- **Layout:** bottom tab bar on phones, left sidebar on laptops and PCs, with light and dark themes

## Run it

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Deploy on GitHub Pages

1. Push this repo to GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **GitHub Actions** (if you want live data, see the next section) or **Deploy from a branch** with `main` and `/ (root)` for a plain static site.
4. Save. Your site appears at `https://<your-username>.github.io/<repo-name>/`.

## What works without a backend

| Works as a static site | Needs a backend |
| --- | --- |
| Feed, likes, comments, share sheet (simulated sending) | Real accounts shared between people |
| Tables, transfers, news, predictions | Friend requests and real chat |
| Local sign-up and sign-in (saved in your own browser only) | Stories shared with friends |
| Profile photo and bio (saved in your own browser) | A global prediction leaderboard |

Accounts created on the static site live only in the browser's `localStorage`. Passwords are stored as SHA-256 hashes on that device, which is fine for a demo and **not** real security.

The code also detects the `window.claude` runtime used when the page is published as a Claude artifact. In that mode it uses a shared database for friends, chat, stories and the leaderboard. On GitHub Pages that runtime does not exist, so those features stay in demo mode.

## Adding a real backend

Good options: **Supabase** or **Firebase** (auth, database and realtime). The pieces to replace are:

- sign-in and sign-up (the `#ago` handler)
- the `profiles`, `friends`, `stories`, `chats` and `leaderboard` collections (search the code for `DB.`)

## Live football data (free)

The site can refresh its tables, fixtures, results and news automatically at no cost, using the free tier of [football-data.org](https://www.football-data.org) and a scheduled GitHub Action. There is no server to run, and your API key stays secret.

How it works: every 30 minutes the workflow in `.github/workflows/deploy.yml` runs `scripts/update-data.mjs`, which calls the API and writes `data/standings.json` and `data/matches.json` into the published site. The page loads those files and falls back to its built-in snapshot if they are missing.

Setup:

1. Register at football-data.org and copy your API key from your account.
2. In your GitHub repo go to **Settings → Secrets and variables → Actions → New repository secret**. Name it `FD_KEY` and paste the key.
3. Go to **Settings → Pages** and set **Source** to **GitHub Actions** (not "Deploy from a branch").
4. Go to the **Actions** tab, open **Update data and deploy** and press **Run workflow**. After it finishes, your site has live data.

What you get: Premier League, La Liga and Serie A tables, this week's matches (the "big six" are picked by table position), prediction results that settle automatically, and result and preview news.

Free-tier limits to be aware of:

- 12 competitions only, 10 requests/minute, and scores are delayed. A match shows LIVE only when the latest data refresh says it is in play, and the data refreshes every 30 minutes, so live scores and followed-team confetti can lag. Real-time scores need a paid plan.
- The free tier is meant for personal and learning projects. Check football-data.org's terms before adding ads or charging anyone.
- Keep the "Data: football-data.org" credit that the site shows.
- GitHub pauses scheduled workflows after about 60 days without repo activity. If that happens, press **Run workflow** again.
- Transfers and the curated transfer news are not part of this API and stay hand-written.

The club badges are plain initials on purpose, so no club logos or crests are used.

## Roadmap

- real backend with accounts, friends and chat
- live scores and automatic results from a licensed API
- photo stories and unread-message badges

## Licence

MIT, see `LICENSE`. Replace `YOUR NAME` with your name.

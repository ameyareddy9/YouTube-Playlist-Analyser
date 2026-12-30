# YouTube Playlist Analyzer

**Live Demo:** https://youtube-playlist-analyser-f4wu.onrender.com/

YouTube doesn't let you search inside a playlist, check watch time at different speeds, or slice a course into a custom range. This app fixes that—fast, no database, no auth, and no external search libraries.

## Core Highlights
- **In-Playlist Search (Exact + Fuzzy):** Custom 2D DP **Levenshtein edit distance** algorithm written from scratch alongside exact substring matching. Tolerates typos based on word length (`0` edits for $\le 2$ chars, `1` for 3–5, `2` for $\ge 6$), ranks results by distance, and splits them into **Exact matches** and **Maybe relevant**.
- **Custom Range Selection:** Filter by an inclusive video range (`From` / `To`) without mutating the original data. Every metric updates live for that slice.
- **Playback Speed Breakdown:** Instant total durations across `1×`, `1.25×`, `1.5×`, `1.75×`, and `2×`.
- **Study Schedule:** Estimates completion days (`~X.X days`) strictly for your selected range based on daily study hours and playback speed.

## Tech Stack & Details
- **Backend:** Node.js, Express, YouTube Data API v3 (`dotenv`) — handles pagination past 50 videos, 50-ID duration batching, and manual ISO 8601 duration parsing.
- **Frontend:** Vanilla HTML, CSS, JavaScript — bold neo-brutalist UI with a collapsible video list that auto-expands on search.

## Project Structure
```text
YouTube-Playlist-Analyser/
├── .env                  # Local API key (gitignored)
├── .env.example
├── package.json
├── server.js             # Express server & /api/playlist route
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js            # Range, Levenshtein search, study planner
└── src/
    ├── duration.js       # ISO 8601 duration parser
    ├── playlistUrl.js    # URL validator & ID extractor
    └── youtube.js        # Paginated YouTube API fetcher
```

## Local Setup
1. Install dependencies:
   ```bash
   git clone <your-repo-url>
   cd YouTube-Playlist-Analyser
   npm install
   ```
2. Create a `.env` file in the root:
   ```env
   YOUTUBE_API_KEY=your_youtube_data_api_v3_key
   PORT=3000
   ```
3. Run the server:
   ```bash
   node server.js
   ```
4. Open `http://localhost:3000`.

## API Endpoint
- `GET /api/playlist?url=<encoded_playlist_url>` — Validates the URL, fetches playlist metadata and durations server-side, and returns `{ playlistId, title, channelTitle, videos }`.

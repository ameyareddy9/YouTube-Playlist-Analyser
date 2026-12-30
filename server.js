require("dotenv").config();

const express = require("express");
const path = require("path");
const { extractPlaylistId } = require("./src/playlistUrl");
const { fetchPlaylistData } = require("./src/youtube");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, "public")));

app.get("/api/playlist", async (req, res) => {
  const rawUrl = req.query.url;
  const result = extractPlaylistId(rawUrl);

  if (!result.ok) {
    return res.status(400).json({ error: result.error });
  }

  try {
    const playlist = await fetchPlaylistData(result.playlistId);
    return res.json(playlist);
  } catch (err) {
    console.error("Failed to fetch playlist:", err.message);
    return res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
    

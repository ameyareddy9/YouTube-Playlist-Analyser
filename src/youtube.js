const { parseIsoDurationToSeconds } = require("./duration");

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";

async function fetchJson(url) {
  const res = await fetch(url);
  const data = await res.json();

  if (!res.ok) {
    const apiReason = data?.error?.errors?.[0]?.reason;
    const apiMessage = data?.error?.message || "YouTube API request failed.";

    if (apiReason === "quotaExceeded") {
      throw new Error("YouTube API quota exceeded. Please try again tomorrow.");
    }
    throw new Error(apiMessage);
  }

  return data;
}

async function fetchPlaylistInfo(playlistId, apiKey) {
  const params = new URLSearchParams({
    part: "snippet",
    id: playlistId,
    fields: "items(snippet(title,channelTitle))",
    key: apiKey,
  });

  const data = await fetchJson(`${YOUTUBE_API_BASE}/playlists?${params}`);

  if (!data.items || data.items.length === 0) {
    throw new Error("Playlist not found or is private.");
  }

  return {
    title: data.items[0].snippet.title,
    channelTitle: data.items[0].snippet.channelTitle || "Unknown channel",
  };
}


async function fetchAllPlaylistItems(playlistId, apiKey) {
  const videos = [];
  let nextPageToken = "";

  do {
    const params = new URLSearchParams({
      part: "snippet,contentDetails",
      playlistId,
      maxResults: "50",
      fields:
        "nextPageToken,items(snippet(title,position),contentDetails(videoId))",
      key: apiKey,
    });

    if (nextPageToken) {
      params.set("pageToken", nextPageToken);
    }

    const data = await fetchJson(`${YOUTUBE_API_BASE}/playlistItems?${params}`);

    for (const item of data.items || []) {
      const videoId = item.contentDetails?.videoId;
      if (!videoId) continue;

      videos.push({
        videoId,
        position: item.snippet?.position ?? videos.length,
        title: item.snippet?.title || "Untitled video",
        durationSeconds: 0,
      });
    }

    nextPageToken = data.nextPageToken || "";
  } while (nextPageToken);

  return videos;
}

async function fetchVideoDurations(videoIds, apiKey) {
  const durationMap = new Map();

  for (let i = 0; i < videoIds.length; i += 50) {
    const batch = videoIds.slice(i, i + 50);

    const params = new URLSearchParams({
      part: "contentDetails",
      id: batch.join(","),
      fields: "items(id,contentDetails(duration))",
      key: apiKey,
    });

    const data = await fetchJson(`${YOUTUBE_API_BASE}/videos?${params}`);

    for (const item of data.items || []) {
      const seconds = parseIsoDurationToSeconds(item.contentDetails?.duration);
      durationMap.set(item.id, seconds);
    }
  }

  return durationMap;
}

async function fetchPlaylistData(playlistId) {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    throw new Error("Server is missing YOUTUBE_API_KEY in .env.");
  }

  const { title, channelTitle } = await fetchPlaylistInfo(playlistId, apiKey);
  const videos = await fetchAllPlaylistItems(playlistId, apiKey);

  const videoIds = videos.map((v) => v.videoId);
  const durationMap = await fetchVideoDurations(videoIds, apiKey);

  for (const video of videos) {
    video.durationSeconds = durationMap.get(video.videoId) ?? 0;
  }

  videos.sort((a, b) => a.position - b.position);

  return {
    playlistId,
    title,
    channelTitle,
    videos,
  };
}

module.exports = { fetchPlaylistData };

const ALLOWED_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
]);

const PLAYLIST_ID_REGEX = /^[A-Za-z0-9_-]{10,}$/;

function extractPlaylistId(rawUrl) {
  if (typeof rawUrl !== "string" || rawUrl.trim() === "") {
    return { ok: false, error: "Please enter a YouTube playlist URL." };
  }

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, error: "Invalid URL format." };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, error: "URL must use http or https." };
  }

  if (!ALLOWED_HOSTS.has(parsed.hostname)) {
    return { ok: false, error: "URL must be a YouTube domain." };
  }

  const listId = parsed.searchParams.get("list");
  if (!listId) {
    return { ok: false, error: "No playlist ID (list parameter) found in URL." };
  }

  if (!PLAYLIST_ID_REGEX.test(listId)) {
    return { ok: false, error: "Playlist ID format looks invalid." };
  }

  return { ok: true, playlistId: listId };
}

module.exports = { extractPlaylistId };

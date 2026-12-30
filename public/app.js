let currentPlaylist = null;

const form = document.getElementById("playlist-form");
const urlInput = document.getElementById("playlist-url");
const analyzeBtn = document.getElementById("analyze-btn");
const statusMsg = document.getElementById("status-msg");
const summarySection = document.getElementById("playlist-summary");
const playlistTitleEl = document.getElementById("playlist-title");
const totalVideosEl = document.getElementById("total-videos");
const totalDurationEl = document.getElementById("total-duration");
const videosSection = document.getElementById("videos-section");
const videoListEl = document.getElementById("video-list");

const PLAYBACK_SPEEDS = [1, 1.25, 1.5, 1.75, 2];
const speedGridEl = document.getElementById("speed-grid");


function formatDuration(totalSeconds) {
  const safeSeconds = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

function renderSpeedBreakdown(totalSeconds) {
  speedGridEl.replaceChildren();

  for (const speed of PLAYBACK_SPEEDS) {
    const pill = document.createElement("div");
    pill.className = "speed-pill";

    const label = document.createElement("span");
    label.className = "speed-label";
    label.textContent = `${speed}×`;

    const value = document.createElement("span");
    value.className = "speed-value";
    value.textContent = formatDuration(totalSeconds / speed);

    pill.append(label, value);
    speedGridEl.appendChild(pill);
  }
}


function setStatus(message, isError = false) {
  statusMsg.textContent = message;
  statusMsg.classList.toggle("error", isError);
}

function renderPlaylist(playlist) {
  playlistTitleEl.textContent = playlist.title;
  totalVideosEl.textContent = playlist.videos.length;

  const totalSeconds = playlist.videos.reduce(
    (sum, video) => sum + video.durationSeconds,
    0
  );
  totalDurationEl.textContent = formatDuration(totalSeconds);

    renderSpeedBreakdown(totalSeconds);

  videoListEl.replaceChildren();

  for (const video of playlist.videos) {
    const li = document.createElement("li");
    li.className = "video-item";

    const left = document.createElement("div");
    left.className = "video-left";

    const num = document.createElement("span");
    num.className = "video-num";
    num.textContent = `${video.position + 1}.`;

    const link = document.createElement("a");
    link.className = "video-title";
    link.href = `https://www.youtube.com/watch?v=${video.videoId}`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = video.title;

    left.append(num, link);

    const duration = document.createElement("span");
    duration.className = "video-duration";
    duration.textContent = formatDuration(video.durationSeconds);

    li.append(left, duration);
    videoListEl.appendChild(li);
  }

  summarySection.classList.remove("hidden");
  videosSection.classList.remove("hidden");
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const rawUrl = urlInput.value.trim();

  if (!rawUrl) {
    setStatus("Please enter a YouTube playlist URL.", true);
    return;
  }

  analyzeBtn.disabled = true;
  setStatus("Fetching playlist...");

  try {
    const res = await fetch(
      `/api/playlist?url=${encodeURIComponent(rawUrl)}`
    );
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || "Failed to fetch playlist.");
    }

    currentPlaylist = data;
    setStatus("");
    renderPlaylist(currentPlaylist);
  } catch (err) {
    setStatus(err.message, true);
  } finally {
    analyzeBtn.disabled = false;
  }
});

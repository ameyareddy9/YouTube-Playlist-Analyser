let currentPlaylist = null;
let rangeStart = 1;
let rangeEnd = 0;

const PLAYBACK_SPEEDS = [1, 1.25, 1.5, 1.75, 2];

const form = document.getElementById("playlist-form");
const urlInput = document.getElementById("playlist-url");
const analyzeBtn = document.getElementById("analyze-btn");
const statusMsg = document.getElementById("status-msg");
const summarySection = document.getElementById("playlist-summary");
const playlistTitleEl = document.getElementById("playlist-title");
const selectedCountEl = document.getElementById("selected-count");
const totalVideosEl = document.getElementById("total-videos");
const totalDurationEl = document.getElementById("total-duration");
const speedGridEl = document.getElementById("speed-grid");

const selectionControls = document.getElementById("selection-controls");
const rangeStartInput = document.getElementById("range-start");
const rangeEndInput = document.getElementById("range-end");
const applyRangeBtn = document.getElementById("apply-range-btn");
const resetRangeBtn = document.getElementById("reset-range-btn");
const rangeErrorEl = document.getElementById("range-error");

const videosSection = document.getElementById("videos-section");
const videoListEl = document.getElementById("video-list");

function formatDuration(totalSeconds) {
  const safeSeconds = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

function setStatus(message, isError = false) {
  statusMsg.textContent = message;
  statusMsg.classList.toggle("error", isError);
}

function setRangeError(message) {
  if (!message) {
    rangeErrorEl.textContent = "";
    rangeErrorEl.classList.add("hidden");
    return;
  }
  rangeErrorEl.textContent = message;
  rangeErrorEl.classList.remove("hidden");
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

function getActiveVideos() {
  if (!currentPlaylist) return [];
  return currentPlaylist.videos.slice(rangeStart - 1, rangeEnd);
}

function renderActiveView() {
  if (!currentPlaylist) return;

  const activeVideos = getActiveVideos();
  const totalSeconds = activeVideos.reduce(
    (sum, video) => sum + video.durationSeconds,
    0
  );

  playlistTitleEl.textContent = currentPlaylist.title;
  selectedCountEl.textContent = activeVideos.length;
  totalVideosEl.textContent = currentPlaylist.videos.length;
  totalDurationEl.textContent = formatDuration(totalSeconds);
  renderSpeedBreakdown(totalSeconds);

  videoListEl.replaceChildren();

  for (const video of activeVideos) {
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
  selectionControls.classList.remove("hidden");
  videosSection.classList.remove("hidden");
}

applyRangeBtn.addEventListener("click", () => {
  if (!currentPlaylist) return;

  const total = currentPlaylist.videos.length;
  const start = Number(rangeStartInput.value);
  const end = Number(rangeEndInput.value);

  if (!Number.isInteger(start) || !Number.isInteger(end)) {
    setRangeError("Please enter valid whole numbers for the range.");
    return;
  }
  if (start < 1 || end < 1 || start > total || end > total) {
    setRangeError(`Range must be between 1 and ${total}.`);
    return;
  }
  if (start > end) {
    setRangeError("Start video number cannot be greater than end video number.");
    return;
  }

  setRangeError("");
  rangeStart = start;
  rangeEnd = end;
  renderActiveView();
});

resetRangeBtn.addEventListener("click", () => {
  if (!currentPlaylist) return;
  setRangeError("");
  rangeStart = 1;
  rangeEnd = currentPlaylist.videos.length;
  rangeStartInput.value = rangeStart;
  rangeEndInput.value = rangeEnd;
  renderActiveView();
});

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
    rangeStart = currentPlaylist.videos.length > 0 ? 1 : 0;
    rangeEnd = currentPlaylist.videos.length;
    rangeStartInput.max = currentPlaylist.videos.length;
    rangeEndInput.max = currentPlaylist.videos.length;
    rangeStartInput.value = rangeStart;
    rangeEndInput.value = rangeEnd;

    setStatus("");
    setRangeError("");
    renderActiveView();
  } catch (err) {
    setStatus(err.message, true);
  } finally {
    analyzeBtn.disabled = false;
  }
});

let currentPlaylist = null;
let rangeStart = 1;
let rangeEnd = 0;
let isVideoListOpen = false;

const PLAYBACK_SPEEDS = [1, 1.25, 1.5, 1.75, 2];

const form = document.getElementById("playlist-form");
const urlInput = document.getElementById("playlist-url");
const analyzeBtn = document.getElementById("analyze-btn");
const statusMsg = document.getElementById("status-msg");
const summarySection = document.getElementById("playlist-summary");
const playlistTitleEl = document.getElementById("playlist-title");
const playlistChannelEl = document.getElementById("playlist-channel");
const selectedCountEl = document.getElementById("selected-count");
const totalVideosEl = document.getElementById("total-videos");
const totalDurationEl = document.getElementById("total-duration");
const speedGridEl = document.getElementById("speed-grid");

const studyPlannerSection = document.getElementById("study-planner");
const plannerRangeNoteEl = document.getElementById("planner-range-note");
const dailyHoursInput = document.getElementById("daily-hours");
const plannerSpeedSelect = document.getElementById("planner-speed");
const plannerResultEl = document.getElementById("planner-result");

const selectionControls = document.getElementById("selection-controls");
const rangeStartInput = document.getElementById("range-start");
const rangeEndInput = document.getElementById("range-end");
const applyRangeBtn = document.getElementById("apply-range-btn");
const resetRangeBtn = document.getElementById("reset-range-btn");
const rangeErrorEl = document.getElementById("range-error");

const searchInput = document.getElementById("search-input");
const clearSearchBtn = document.getElementById("clear-search-btn");
const exactHeadingEl = document.getElementById("exact-heading");
const fuzzySectionEl = document.getElementById("fuzzy-section");
const fuzzyListEl = document.getElementById("fuzzy-list");
const noResultsMsgEl = document.getElementById("no-results-msg");

const videosSection = document.getElementById("videos-section");
const toggleVideosBtn = document.getElementById("toggle-videos-btn");
const toggleVideosLabel = document.getElementById("toggle-videos-label");
const videosPanel = document.getElementById("videos-panel");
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

function renderStudyPlan(selectedRangeSeconds, selectedCount) {
  const hoursPerDay = Number(dailyHoursInput.value);
  const speed = Number(plannerSpeedSelect.value) || 1;

  plannerRangeNoteEl.textContent = `Planning videos #${rangeStart}–#${rangeEnd} (${selectedCount} videos)`;

  if (!hoursPerDay || hoursPerDay <= 0) {
    plannerResultEl.textContent = "Enter valid hours/day.";
    return;
  }

  const adjustedHours = selectedRangeSeconds / speed / 3600;
  const days = adjustedHours / hoursPerDay;
  const roundedDays = Math.ceil(days);
  const dayLabel = roundedDays === 1 ? "day" : "days";

  plannerResultEl.textContent = `~${days.toFixed(1)} days (${roundedDays} ${dayLabel} at ${speed}×)`;
}

function normalizeText(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }

  return dp[m][n];
}

function getMaxDistance(len) {
  if (len <= 2) return 0;
  if (len <= 5) return 1;
  return 2;
}

function searchVideos(videos, rawQuery) {
  const query = normalizeText(rawQuery);
  if (!query) {
    return { exact: videos, maybe: [], isSearching: false };
  }

  const queryWords = query.split(" ");
  const exact = [];
  const maybeScored = [];

  for (const video of videos) {
    const titleNorm = normalizeText(video.title);

    if (titleNorm.includes(query)) {
      exact.push(video);
      continue;
    }

    const titleWords = titleNorm.split(" ");
    let allWordsMatched = true;
    let totalDistance = 0;

    for (const qWord of queryWords) {
      const maxDist = getMaxDistance(qWord.length);
      let bestDist = Infinity;

      for (const tWord of titleWords) {
        if (tWord.includes(qWord)) {
          bestDist = 0;
          break;
        }
        const dist = levenshtein(qWord, tWord);
        if (dist < bestDist) bestDist = dist;
      }

      if (bestDist <= maxDist) {
        totalDistance += bestDist;
      } else {
        allWordsMatched = false;
        break;
      }
    }

    if (allWordsMatched) {
      maybeScored.push({ video, score: totalDistance });
    }
  }

  maybeScored.sort((a, b) => a.score - b.score);

  return {
    exact,
    maybe: maybeScored.map((entry) => entry.video),
    isSearching: true,
  };
}

function createVideoItem(video) {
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
  return li;
}

function getActiveVideos() {
  if (!currentPlaylist) return [];
  return currentPlaylist.videos.slice(rangeStart - 1, rangeEnd);
}

function updateVideoPanelVisibility(isSearching, matchCount) {
  const shouldShow = isVideoListOpen || isSearching;
  videosPanel.classList.toggle("hidden", !shouldShow);
  toggleVideosBtn.setAttribute("aria-expanded", String(shouldShow));

  if (isSearching) {
    toggleVideosLabel.textContent = `Search results (${matchCount})`;
  } else {
    toggleVideosLabel.textContent = shouldShow
      ? `Hide videos (${matchCount})`
      : `Show videos (${matchCount})`;
  }
}

function renderActiveView() {
  if (!currentPlaylist) return;

  const activeVideos = getActiveVideos();
  const rangeSeconds = activeVideos.reduce(
    (sum, video) => sum + video.durationSeconds,
    0
  );

  playlistTitleEl.textContent = currentPlaylist.title;
  playlistChannelEl.textContent = currentPlaylist.channelTitle
    ? `By ${currentPlaylist.channelTitle}`
    : "";
  playlistChannelEl.classList.toggle("hidden", !currentPlaylist.channelTitle);

  selectedCountEl.textContent = activeVideos.length;
  totalVideosEl.textContent = currentPlaylist.videos.length;
  totalDurationEl.textContent = formatDuration(rangeSeconds);
  renderSpeedBreakdown(rangeSeconds);
  renderStudyPlan(rangeSeconds, activeVideos.length);

  const { exact, maybe, isSearching } = searchVideos(
    activeVideos,
    searchInput.value
  );

  videoListEl.replaceChildren();
  fuzzyListEl.replaceChildren();

  for (const video of exact) {
    videoListEl.appendChild(createVideoItem(video));
  }
  for (const video of maybe) {
    fuzzyListEl.appendChild(createVideoItem(video));
  }

  exactHeadingEl.classList.toggle("hidden", !isSearching || exact.length === 0);
  fuzzySectionEl.classList.toggle("hidden", maybe.length === 0);
  noResultsMsgEl.classList.toggle(
    "hidden",
    !isSearching || exact.length > 0 || maybe.length > 0
  );

  updateVideoPanelVisibility(isSearching, exact.length + maybe.length);

  summarySection.classList.remove("hidden");
  studyPlannerSection.classList.remove("hidden");
  selectionControls.classList.remove("hidden");
  videosSection.classList.remove("hidden");
}

toggleVideosBtn.addEventListener("click", () => {
  if (searchInput.value.trim()) {
    searchInput.value = "";
    isVideoListOpen = false;
  } else {
    isVideoListOpen = !isVideoListOpen;
  }
  renderActiveView();
});

dailyHoursInput.addEventListener("input", () => {
  renderActiveView();
});

plannerSpeedSelect.addEventListener("change", () => {
  renderActiveView();
});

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

searchInput.addEventListener("input", () => {
  renderActiveView();
});

clearSearchBtn.addEventListener("click", () => {
  searchInput.value = "";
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
    searchInput.value = "";
    isVideoListOpen = false;

    setStatus("");
    setRangeError("");
    renderActiveView();
  } catch (err) {
    setStatus(err.message, true);
  } finally {
    analyzeBtn.disabled = false;
  }
});

/* =========================================
   1. MOVIE DATA AND CONFIGURATION
========================================= */

const STORAGE_KEY = "cinetrack.movies";
const KEY_STORAGE = "cinetrack.tmdbKey";
const THEME_STORAGE = "cinetrack.theme";
const PROFILE_STORAGE = "cinetrack.profile";
const DEFAULT_TMDB_KEY = "f06842d8928feb817d472955a0ce36b8";

const TMDB_BASE = "https://" + "api." + "themoviedb" + ".org" + "/3";
const TMDB_IMG =
  "https://" + "image." + "tmdb" + ".org" + "/t/p/" + "w500";
const YT_SEARCH =
  "https://" + "www." + "youtube" + ".com" + "/results?search_query=";

const starterMovies = [
  {
    id: 1,
    title: "The Dark Knight",
    genre: "Action Thriller",
    year: 2008,
    rating: 9.8,
    picture: "",
    plot: "Heath Ledger's Joker is unforgettable. Best superhero film ever made.",
    review:
      "Heath Ledger's Joker is unforgettable. Best superhero film ever made.",
    isWatched: true,
    isFavorite: true,
  },
  {
    id: 2,
    title: "Spider-Man: Into the Spider-Verse",
    genre: "Animation",
    year: 2018,
    rating: 8.4,
    picture: "",
    plot: "Teen Miles Morales becomes the Spider-Man of his universe and teams up with Spider-people from other dimensions.",
    review: "",
    isWatched: false,
    isFavorite: true,
  },
  {
    id: 3,
    title: "Inception",
    genre: "Sci-Fi",
    year: 2010,
    rating: 8.8,
    picture: "",
    plot: "A thief who steals secrets through dream-sharing technology is given the task of planting an idea.",
    review: "",
    isWatched: false,
    isFavorite: false,
  },
  {
    id: 4,
    title: "Parasite",
    genre: "Thriller",
    year: 2019,
    rating: 8.5,
    picture: "",
    plot: "Greed and class discrimination threaten a newly formed relationship between two households.",
    review: "",
    isWatched: false,
    isFavorite: true,
  },
];

const genreMap = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Sci-Fi",
  53: "Thriller",
  10752: "War",
  37: "Western",
};

function readStoredJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

let movies = readStoredJson(STORAGE_KEY, [...starterMovies]);
if (!Array.isArray(movies)) {
  movies = [...starterMovies];
}

let nextId = movies.reduce((max, movie) => Math.max(max, movie.id), 4) + 1;
let tmdbApiKey = localStorage.getItem(KEY_STORAGE) || DEFAULT_TMDB_KEY;
localStorage.setItem(KEY_STORAGE, tmdbApiKey);

let activeFilter = "all";
let activeSort = "newest";
let listQuery = "";
let trendingMovies = [];
let popularMovies = [];
let searchResults = [];
let showingSearchResults = false;
let featuredIndex = 0;

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(movies));
}

function findMovie(id) {
  return movies.find((movie) => movie.id === Number(id));
}

function createMovieCards(moviesToDisplay, isNewMovie = false) {
  let movieCards = "";

  for (let i = 0; i < moviesToDisplay.length; i++) {
    const { id, title, genre, year, rating, picture, isFavorite, isWatched } =
      moviesToDisplay[i];

    const isAlreadyAdded = movies.some((myMovie) => myMovie.id === id);
    const bgStyle = picture
      ? "background: url('" + picture + "') center / cover no-repeat;"
      : "";

    const heartHtml = !isNewMovie
      ? '<button type="button" class="heart favorite-button" data-movie-id="' +
        id +
        '">' +
        (isFavorite ? "♥" : "♡") +
        "</button>"
      : "";

    const buttonsHtml = !isNewMovie
      ? '<button type="button" class="watch-button" data-movie-id="' +
        id +
        '">' +
        (isWatched ? "Watched" : "To Watch") +
        "</button>" + '<button type="button" class="btn remove-movie-button" data-movie-id="' +
        id +
        '">Remove</button>'
      : '<button type="button" class="btn add-movie-button" data-movie-id="' +
        id +
        '" ' +
        (isAlreadyAdded ? "disabled" : "") +
        ">" +
        (isAlreadyAdded ? "Added to My List" : "Add to My List") +
        "</button>";

    movieCards +=
      '<article class="poster-card" data-movie-id="' +
      id +
      '" data-source="' +
      (isNewMovie ? "remote" : "local") +
      '" style="' +
      bgStyle +
      '">' +
      '<span class="chip">★ ' +
      rating +
      "</span>" +
      heartHtml +
      '<div class="card-info">' +
      "<h3>" +
      title +
      "</h3>" +
      '<div class="tags"><span>' +
      genre +
      "</span><span>" +
      year +
      "</span></div>" +
      buttonsHtml +
      "</div></article>";
  }

  return movieCards;
}

/* =========================================
   2. PAGES, RENDERING AND STATS
========================================= */

const moviesList = document.getElementById("list-grid");
const favoritesGrid = document.getElementById("favorites-grid");
const resultContainer = document.getElementById("search-results");
const trendingRow = document.getElementById("trending-row");
const toWatchRow = document.getElementById("dashboard-towatch-row");
const trendingStatus = document.getElementById("trending-status");
const exploreStatus = document.getElementById("explore-status");
const exploreHeading = document.getElementById("explore-heading");
const backToPopularBtn = document.getElementById("back-to-popular-btn");

function switchPage(pageName) {
  document.querySelectorAll(".page").forEach((section) => {
    section.classList.toggle("active", section.id === "page-" + pageName);
  });

  document.querySelectorAll(".nav-btn").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === pageName);
  });
}

function renderMyList(moviesToDisplay) {
  moviesList.innerHTML = moviesToDisplay.length
    ? createMovieCards(moviesToDisplay)
    : '<p class="muted">No movies match this filter.</p>';
  displayStats();
}

function renderSearchResults(results) {
  resultContainer.innerHTML = results.length
    ? createMovieCards(results, true)
    : "";
}

function getProcessedList() {
  let list = [...movies];

  if (activeFilter === "toWatch") {
    list = list.filter((movie) => !movie.isWatched);
  } else if (activeFilter === "watched") {
    list = list.filter((movie) => movie.isWatched);
  } else if (activeFilter === "favorites") {
    list = list.filter((movie) => movie.isFavorite);
  }

  if (listQuery) {
    const q = listQuery.toLowerCase();
    list = list.filter(
      (movie) =>
        movie.title.toLowerCase().includes(q) ||
        String(movie.genre).toLowerCase().includes(q),
    );
  }

  if (activeSort === "newest") {
    list.sort((a, b) => Number(b.year) - Number(a.year));
  } else if (activeSort === "rating") {
    list.sort((a, b) => Number(b.rating) - Number(a.rating));
  } else if (activeSort === "title") {
    list.sort((a, b) => a.title.localeCompare(b.title));
  }

  return list;
}

function displayStats() {
  const total = movies.length;
  const watched = movies.filter((movie) => movie.isWatched).length;
  const toWatch = total - watched;
  const fav = movies.filter((movie) => movie.isFavorite).length;

  document.getElementById("side-total").textContent = total;
  document.getElementById("side-watched").textContent = watched;
  document.getElementById("side-fav").textContent = fav;

  document.getElementById("count-all").textContent = total;
  document.getElementById("count-toWatch").textContent = toWatch;
  document.getElementById("count-watched").textContent = watched;
  document.getElementById("count-favorites").textContent = fav;
}

function renderFeaturedBanner() {
  const pool = movies.length ? movies : trendingMovies;
  const banner = document.getElementById("featured-banner");

  if (!pool.length) {
    banner.innerHTML = "<h2>No featured movie yet</h2>";
    return;
  }
  const movie = pool[featuredIndex % pool.length];
  const isLocal = Boolean(findMovie(movie.id));
  const posterStyle = movie.picture
    ? "background: url('" + movie.picture + "') center / cover no-repeat;"
    : "";
  const statusText = isLocal
    ? movie.isWatched
      ? "Watched"
      : "To Watch"
    : "Trending";
  const removeBtnHtml = isLocal
    ? '<button type="button" class="btn remove-movie-button" id="featured-remove-btn" data-movie-id="' +
      movie.id +
      '">Remove</button>'
    : "";

  banner.innerHTML =
    '<div class="hero-poster" style="' +
    posterStyle +
    '"><strong>' +
    movie.title +
    "</strong></div>" +
    '<div class="hero-info">' +
    '<span class="pick-badge">Today\'s Pick</span>' +
    '<h1 class="hero-title">' +
    movie.title +
    "</h1>" +
    '<div class="hero-meta"><span>' +
    movie.year +
    "</span><span>·</span><span>" +
    movie.genre +
    '</span><span>·</span><span class="hero-status">' +
    statusText +
    "</span></div>" +
    '<div class="hero-stars">★★★★★ ' +
    movie.rating +
    "/10</div>" +
    '<p class="hero-plot">' +
    (movie.review || movie.plot || "No plot description available.") +
    "</p>" +
    '<div class="hero-actions">' +
    '<button type="button" class="btn gradient" id="featured-details-btn" data-movie-id="' +
    movie.id +
    '" data-source="' +
    (isLocal ? "local" : "remote") +
    '">View Details</button>' +
    removeBtnHtml +
    "</div></div>";
}

function renderDashboardCategories() {
  const toWatchMovies = movies.filter((movie) => !movie.isWatched);
  toWatchRow.innerHTML = toWatchMovies.length
    ? createMovieCards(toWatchMovies)
    : '<p class="muted">Everything in your list is watched.</p>';

  const mini = document.getElementById("dashboard-mini-list");
  const slice = movies.slice(0, 6);
  mini.innerHTML = slice.length
    ? slice
        .map(
          (movie) =>
            '<div class="mini-item"><div><strong>' +
            movie.title +
            '</strong><div class="muted">' +
            movie.genre +
            " · " +
            movie.year +
            "</div></div><span>" +
            (movie.isWatched ? "Watched" : "To Watch") +
            "</span></div>",
        )
        .join("")
    : '<p class="muted">Your list is empty.</p>';
}

function renderExploreList() {
  if (showingSearchResults) {
    exploreHeading.textContent = "Search Results";
    backToPopularBtn.classList.remove("hidden");
    renderSearchResults(searchResults);
  } else {
    exploreHeading.textContent = "Popular right now";
    backToPopularBtn.classList.add("hidden");
    renderSearchResults(popularMovies);
  }
}

async function fillStarterPosters() {
  if (!tmdbApiKey) return;
  let changed = false;

  for (let i = 0; i < movies.length; i++) {
    if (movies[i].picture) continue;
    try {
      const matches = await searchMovies(movies[i].title);
      const hit = matches.find((item) => item.picture);
      if (hit) {
        movies[i].picture = hit.picture;
        changed = true;
      }
    } catch {
    }
  }

  if (changed) {
    saveState();
    renderAll();
  }
}

function renderAll() {
  renderMyList(getProcessedList());

  const favs = movies.filter((movie) => movie.isFavorite);
  favoritesGrid.innerHTML = favs.length
    ? createMovieCards(favs)
    : '<p class="muted">No favorite movies yet.</p>';

  if (trendingMovies.length) {
    trendingRow.innerHTML = createMovieCards(trendingMovies, true);
  }

  renderExploreList();

  document
    .getElementById("api-banner")
    .classList.toggle("hidden", Boolean(tmdbApiKey));

  renderFeaturedBanner();
  renderDashboardCategories();
  renderProfile();
}

/* =========================================
   3. MOVIE MANAGEMENT & DETAILS DIALOG
========================================= */

function addNewMovie(title, rating, genre, picture, plot) {
  movies.unshift({
    id: nextId++,
    title,
    genre,
    year: new Date().getFullYear(),
    rating,
    picture,
    plot,
    review: "",
    isWatched: false,
    isFavorite: false,
  });
  saveState();
  renderAll();
}

function removeMovie(targetId) {
  if (!window.confirm("Are you sure?")) return;
  movies = movies.filter((movie) => movie.id !== Number(targetId));
  saveState();
  renderAll();
}

function toggleWatch(targetId) {
  const movie = findMovie(targetId);
  if (!movie) return;
  movie.isWatched = !movie.isWatched;
  saveState();
  renderAll();
}
function toggleFavorite(targetId) {
  const movie = findMovie(targetId);
  if (!movie) return;
  movie.isFavorite = !movie.isFavorite;
  saveState();
  renderAll();
}

function findRemoteMovie(targetId) {
  return [...searchResults, ...popularMovies, ...trendingMovies].find(
    (movie) => movie.id === Number(targetId),
  );
}

function addRemoteMovie(targetId) {
  const selected = findRemoteMovie(targetId);
  if (!selected || findMovie(targetId)) return;

  movies.unshift({ ...selected, review: "" });
  saveState();
  renderAll();
}

const modal = document.getElementById("details-modal");
const modalBody = document.getElementById("modal-body");

function openDetails(movieId, source) {
  const localMovie = findMovie(movieId);
  const remoteMovie = findRemoteMovie(movieId);
  const movie = localMovie || (source === "remote" ? remoteMovie : null);
  if (!movie) return;

  const watchUrl =
    YT_SEARCH +
    encodeURIComponent(movie.title + " " + movie.year + " official trailer");

  const localControls = localMovie
    ? '<form id="review-form" class="stack">' +
      '<label class="field-label" for="review-input">My Review</label>' +
      '<textarea id="review-input" rows="3" placeholder="Write your review...">' +
      (localMovie.review || "") +
      "</textarea>" +
      '<button type="submit" class="btn gradient">Save Review</button>' +
      "</form>" +
      '<div class="modal-actions">' +
      '<button type="button" id="modal-watch-btn" class="watch-button">' +
      (localMovie.isWatched ? "Mark as To Watch" : "Mark as Watched") +
      "</button>" +
      '<button type="button" id="modal-fav-btn" class="btn ghost">' +
      (localMovie.isFavorite ? "Remove Favorite" : "Add Favorite") +
      "</button>" +
      '<button type="button" id="modal-remove-btn" class="btn remove-movie-button">Remove</button>' +
      "</div>"
    : '<div class="modal-actions">' +
      '<button type="button" id="modal-add-btn" class="btn add-movie-button">Add to My List</button>' +
      "</div>";

  modalBody.innerHTML =
    "<h2>" +
    movie.title +
    "</h2>" +
    '<p class="muted">' +
    movie.genre +
    " · " +
    movie.year +
    " · ★ " +
    movie.rating +
    "/10</p>" +
    "<p>" +
    (movie.plot || "No plot summary available.") +
    "</p>" +
    localControls +
    '<div class="modal-actions">' +
    '<a href="' +
    watchUrl +
    '" target="_blank" rel="noopener noreferrer" class="btn gradient full watch-now-link">Watch Now</a>' +
    "</div>";

  modal.classList.remove("hidden");

  if (localMovie) {
    document
      .getElementById("review-form")
      .addEventListener("submit", (event) => {
        event.preventDefault();
        localMovie.review = document
          .getElementById("review-input")
          .value.trim();
        saveState();
        renderAll();
        modal.classList.add("hidden");
      });

    document.getElementById("modal-watch-btn").onclick = () => {
      toggleWatch(localMovie.id);
      openDetails(localMovie.id, "local");
    };
    document.getElementById("modal-fav-btn").onclick = () => {
      toggleFavorite(localMovie.id);
      openDetails(localMovie.id, "local");
    };
    document.getElementById("modal-remove-btn").onclick = () => {
      removeMovie(localMovie.id);
      modal.classList.add("hidden");
    };
  } else {
    document.getElementById("modal-add-btn").onclick = () => {
      addRemoteMovie(movie.id);
      openDetails(movie.id, "local");
    };
  }
}

document.getElementById("modal-close").addEventListener("click", () => {
  modal.classList.add("hidden");
});

modal.addEventListener("click", (event) => {
  if (event.target === modal) {
    modal.classList.add("hidden");
  }
});

document.addEventListener("click", (event) => {
  const navBtn = event.target.closest("[data-page]");
  if (navBtn) {
    switchPage(navBtn.dataset.page);
    return;
  }

  const goBtn = event.target.closest("[data-go]");
  if (goBtn) {
    switchPage(goBtn.dataset.go);
    return;
  }
  if (event.target.closest("#view-all-towatch")) {
    activeFilter = "toWatch";
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.filter === "toWatch");
    });
    switchPage("my-list");
    renderAll();
    return;
  }

  const featuredBtn = event.target.closest("#featured-details-btn");
  if (featuredBtn) {
    openDetails(featuredBtn.dataset.movieId, featuredBtn.dataset.source);
    return;
  }

  const featuredRemoveBtn = event.target.closest("#featured-remove-btn");
  if (featuredRemoveBtn) {
    removeMovie(featuredRemoveBtn.dataset.movieId);
    return;
  }

  const button = event.target.closest("button");
  if (button) {
    const id = button.dataset.movieId;
    if (button.classList.contains("favorite-button")) {
      toggleFavorite(id);
      return;
    }
    if (button.classList.contains("watch-button")) {
      toggleWatch(id);
      return;
    }
    if (button.classList.contains("remove-movie-button")) {
      removeMovie(id);
      return;
    }
    if (button.classList.contains("add-movie-button")) {
      addRemoteMovie(id);
      return;
    }
  }

  const card = event.target.closest(".poster-card");
  if (card) {
    openDetails(card.dataset.movieId, card.dataset.source);
  }
});

/* =========================================
   4. FILTERS, SORT, THEME & SETTINGS
========================================= */

document.querySelectorAll(".tab-btn").forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn === button);
    });
    renderAll();
  });
});

document.getElementById("sort-select").addEventListener("change", (event) => {
  activeSort = event.target.value;
  renderAll();
});

document.getElementById("reset-list-btn").addEventListener("click", () => {
  if (!window.confirm("Are you sure?")) return;
  movies = [];
  nextId = 1;
  saveState();
  renderAll();
});

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(THEME_STORAGE, theme);
  const label = theme === "dark" ? "Baby Purple Light" : "Dark Mode";
  document.getElementById("theme-toggle").textContent = label;
  document.getElementById("settings-theme-btn").textContent =
    "Switch to " + label;
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "dark";
  applyTheme(current === "dark" ? "light" : "dark");
}

document.getElementById("theme-toggle").addEventListener("click", toggleTheme);
document
  .getElementById("settings-theme-btn")
  .addEventListener("click", toggleTheme);

const apiKeyInput = document.getElementById("api-key-input");
apiKeyInput.value = tmdbApiKey;

document
  .getElementById("settings-form")
  .addEventListener("submit", (event) => {
    event.preventDefault();
    tmdbApiKey = apiKeyInput.value.trim();
    localStorage.setItem(KEY_STORAGE, tmdbApiKey);
    document.getElementById("settings-message").textContent = "API key saved!";
    loadTrending();
    loadPopular();
    renderAll();
  });

/* =========================================
   5. MANUAL MOVIE FORM
========================================= */

const titleInput = document.getElementById("manual-title");
const genreInput = document.getElementById("manual-genre");
const ratingInput = document.getElementById("manual-rating");
const urlInput = document.getElementById("manual-url");
const plotInput = document.getElementById("manual-plot");
const fileInput = document.getElementById("manual-file");
const messageBox = document.getElementById("message");
const form = document.getElementById("add-form");

function showMessage(messageText) {
  messageBox.textContent = messageText;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
async function handleSubmit(event) {
  event.preventDefault();

  const title = titleInput.value.trim();
  const rating = Number(ratingInput.value);
  const genre = genreInput.value;
  const plot = plotInput.value.trim();
  const file = fileInput.files.item(0);
  let picture = urlInput.value.trim();

  if (title === "") {
    showMessage("Please enter the title");
    return;
  }

  if (Number.isNaN(rating) || rating < 1 || rating > 10) {
    showMessage("Rating must be between 1 and 10");
    return;
  }

  if (file) {
    picture = await readFileAsDataUrl(file);
  }

  addNewMovie(title, rating, genre, picture, plot);
  showMessage("Your new movie has been added!");
  form.reset();
}

form.addEventListener("submit", handleSubmit);

/* =========================================
   6. TMDB SEARCH, POPULAR NOW & TRENDING
========================================= */

function mapTmdbMovie(movie) {
  const firstGenreId = Array.isArray(movie.genre_ids)
    ? movie.genre_ids.at(0)
    : undefined;

  return {
    id: movie.id,
    title: movie.title || movie.original_title || "Untitled",
    genre: genreMap[firstGenreId] ?? "Movie",
    year: movie.release_date ? movie.release_date.slice(0, 4) : "TBA",
    rating: movie.vote_average ? Number(movie.vote_average.toFixed(1)) : 0,
    picture: movie.poster_path ? TMDB_IMG + movie.poster_path : "",
    plot: movie.overview || "",
    isWatched: false,
    isFavorite: false,
  };
}

async function searchMovies(searchTitle) {
  const url =
    TMDB_BASE +
    "/search/movie?query=" +
    encodeURIComponent(searchTitle) +
    "&api_key=" +
    encodeURIComponent(tmdbApiKey);
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("TMDB search failed with status " + response.status);
  }

  const data = await response.json();
  return Array.isArray(data.results) ? data.results.map(mapTmdbMovie) : [];
}

async function loadTrending() {
  if (!tmdbApiKey) {
    trendingMovies = [];
    trendingRow.innerHTML = "";
    trendingStatus.textContent =
      "Add your TMDB key in Settings to load trending movies.";
    return;
  }

  trendingStatus.textContent = "Searching...";
  try {
    const url =
      TMDB_BASE +
      "/trending/movie/week?api_key=" +
      encodeURIComponent(tmdbApiKey);
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("TMDB trending failed with status " + response.status);
    }
    const data = await response.json();
    trendingMovies = Array.isArray(data.results)
      ? data.results.map(mapTmdbMovie)
      : [];
    trendingStatus.textContent = trendingMovies.length ? "" : "No matches found";
    renderAll();
  } catch {
    trendingStatus.textContent = "Could not load";
  }
}

async function loadPopular() {
  if (!tmdbApiKey) {
    popularMovies = [];
    if (!showingSearchResults) {
      resultContainer.innerHTML = "";
      exploreStatus.textContent =
        "Add your TMDB key in Settings to see popular movies.";
    }
    return;
  }

  if (!showingSearchResults) {
    exploreStatus.textContent = "Searching...";
  }

  try {
    const url =
      TMDB_BASE + "/movie/popular?api_key=" + encodeURIComponent(tmdbApiKey);
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("TMDB popular failed with status " + response.status);
    }
    const data = await response.json();
    popularMovies = Array.isArray(data.results)
      ? data.results.map(mapTmdbMovie)
      : [];
    if (!showingSearchResults) {
      exploreStatus.textContent = popularMovies.length ? "" : "No matches found";
      renderExploreList();
    }
  } catch {
    if (!showingSearchResults) {
      exploreStatus.textContent = "Could not load";
    }
  }
}

const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");

searchInput.addEventListener("input", () => {
  listQuery = searchInput.value.trim();
  renderMyList(getProcessedList());
});
searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const query = searchInput.value.trim();
  if (!query) {
    showingSearchResults = false;
    exploreStatus.textContent = "";
    renderExploreList();
    return;
  }

  switchPage("explore");
  if (!tmdbApiKey) {
    exploreStatus.textContent = "Add your TMDB key in Settings first.";
    return;
  }

  showingSearchResults = true;
  exploreStatus.textContent = "Searching...";
  try {
    searchResults = await searchMovies(query);
    exploreStatus.textContent = searchResults.length ? "" : "No matches found";
    renderExploreList();
  } catch {
    exploreStatus.textContent = "Could not load";
  }
});

backToPopularBtn.addEventListener("click", () => {
  showingSearchResults = false;
  searchInput.value = "";
  listQuery = "";
  exploreStatus.textContent = "";
  renderExploreList();
  renderMyList(getProcessedList());
});

const defaultProfile = {
  name: "Movie Fan",
  initials: "MF",
  bio: "Sci-fi and thriller lover.",
};

let userProfile = readStoredJson(PROFILE_STORAGE, { ...defaultProfile });

const profileModal = document.getElementById("profile-modal");
const profileNameEl = document.getElementById("profile-name");
const profileAvatarEl = document.getElementById("profile-avatar");
const profileDialogAvatarEl = document.getElementById("profile-dialog-avatar");
const profileDialogStatsEl = document.getElementById("profile-dialog-stats");
const profileNameInput = document.getElementById("profile-name-input");
const profileInitialsInput = document.getElementById("profile-initials-input");
const profileBioInput = document.getElementById("profile-bio-input");
const profileMessage = document.getElementById("profile-message");

function renderProfile() {
 const cleanName = (userProfile.name || "").trim() || "Movie Fan";
  const cleanInitials = (
    (userProfile.initials || "").trim() ||  cleanName.slice(0, 2)
  ).toUpperCase();

  profileNameEl.textContent = cleanName;
  profileAvatarEl.textContent = cleanInitials;
  profileDialogAvatarEl.textContent = cleanInitials;

  const watched = movies.filter((movie) => movie.isWatched).length;
  const fav = movies.filter((movie) => movie.isFavorite).length;
  profileDialogStatsEl.textContent =
    movies.length + " titles · " + watched + " watched · " + fav + " favorites";
}

document.getElementById("profile-btn").addEventListener("click", () => {
  renderProfile();
 profileNameInput.value = userProfile.name || "";
  profileInitialsInput.value = userProfile.initials || "";
  profileBioInput.value = userProfile.bio || "";
  profileMessage.textContent = "";
  profileModal.classList.remove("hidden");
});

document.getElementById("profile-modal-close").addEventListener("click", () => {
  profileModal.classList.add("hidden");
});

profileModal.addEventListener("click", (event) => {
  if (event.target === profileModal) {
    profileModal.classList.add("hidden");
  }
});

document.getElementById("profile-form").addEventListener("submit", (event) => {
  event.preventDefault();
  userProfile = {
    name: profileNameInput.value.trim() || "Movie Fan",
    initials: (
      profileInitialsInput.value.trim() ||
      profileNameInput.value.trim().slice(0, 2) ||
      "MF"
    ).toUpperCase(),
    bio: profileBioInput.value.trim(),
 };
  localStorage.setItem(PROFILE_STORAGE, JSON.stringify(userProfile));
  renderProfile();
  profileMessage.textContent = "Profile saved!";
});

setInterval(() => {
  const pool = movies.length ? movies : trendingMovies;
  if (pool.length > 1) {
    featuredIndex = (featuredIndex + 1) % pool.length;
    renderFeaturedBanner();
  }
}, 6000);

applyTheme(localStorage.getItem(THEME_STORAGE) || "dark");
renderAll();
loadTrending();
fillStarterPosters();
loadPopular();

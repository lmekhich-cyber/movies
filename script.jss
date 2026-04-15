const OMDB_API_KEY = "YOUR_OMDB_API_KEY"; // ← à remplacer
const OMDB_BASE_URL = "https://www.omdbapi.com/";

const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const typeFilter = document.getElementById("typeFilter");
const genreFilter = document.getElementById("genreFilter");
const actorFilter = document.getElementById("actorFilter");
const yearSort = document.getElementById("yearSort");
const resultsGrid = document.getElementById("resultsGrid");
const resultsInfo = document.getElementById("resultsInfo");
const detailsSection = document.getElementById("detailsSection");
const detailsContent = document.getElementById("detailsContent");
const closeDetailsBtn = document.getElementById("closeDetailsBtn");

let rawResults = []; // résultats enrichis (avec détails complets)

/* Utilitaires */

function buildUrl(params) {
  const url = new URL(OMDB_BASE_URL);
  url.searchParams.set("apikey", OMDB_API_KEY);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") {
      url.searchParams.set(k, v);
    }
  });
  return url.toString();
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Erreur réseau");
  return res.json();
}

/* Recherche principale */

async function searchMovies() {
  const query = searchInput.value.trim();
  if (!query) {
    resultsInfo.textContent = "Saisis un titre pour lancer une recherche.";
    resultsGrid.innerHTML = "";
    return;
  }

  resultsInfo.textContent = "Recherche en cours…";
  resultsGrid.innerHTML = "";

  try {
    const url = buildUrl({ s: query, type: typeFilter.value || undefined });
    const data = await fetchJson(url);

    if (data.Response === "False") {
      resultsInfo.textContent = data.Error || "Aucun résultat trouvé.";
      rawResults = [];
      return;
    }

    // data.Search = liste de résultats "légers"
    const baseResults = data.Search || [];

    // On enrichit chaque résultat avec un appel par imdbID pour récupérer
    // genres, acteurs, synopsis, etc.
    const detailedPromises = baseResults.map((item) =>
      fetchJson(buildUrl({ i: item.imdbID, plot: "short" }))
    );

    const detailedResults = await Promise.all(detailedPromises);

    rawResults = detailedResults;
    applyFiltersAndRender();
  } catch (err) {
    console.error(err);
    resultsInfo.textContent =
      "Une erreur est survenue lors de la récupération des données.";
  }
}

/* Filtres + tri */

function applyFiltersAndRender() {
  let filtered = [...rawResults];

  const genreQuery = genreFilter.value.trim().toLowerCase();
  const actorQuery = actorFilter.value.trim().toLowerCase();

  if (genreQuery) {
    filtered = filtered.filter((item) => {
      const genres = (item.Genre || "").toLowerCase();
      return genres.includes(genreQuery);
    });
  }

  if (actorQuery) {
    filtered = filtered.filter((item) => {
      const actors = (item.Actors || "").toLowerCase();
      return actors.includes(actorQuery);
    });
  }

  if (yearSort.value === "asc") {
    filtered.sort((a, b) => (parseInt(a.Year) || 0) - (parseInt(b.Year) || 0));
  } else if (yearSort.value === "desc") {
    filtered.sort((a, b) => (parseInt(b.Year) || 0) - (parseInt(a.Year) || 0));
  }

  renderResults(filtered);
}

/* Affichage des cartes */

function renderResults(list) {
  resultsGrid.innerHTML = "";

  if (!list.length) {
    resultsInfo.textContent = "Aucun résultat ne correspond aux filtres.";
    return;
  }

  resultsInfo.textContent = `${list.length} titre(s) affiché(s).`;

  list.forEach((item) => {
    const card = document.createElement("article");
    card.className = "result-card";
    card.addEventListener("click", () => openDetails(item));

    const posterWrapper = document.createElement("div");
    posterWrapper.className = "result-poster-wrapper";

    const poster = document.createElement("img");
    poster.className = "result-poster";
    poster.src =
      item.Poster && item.Poster !== "N/A"
        ? item.Poster
        : "https://via.placeholder.com/300x450?text=No+Image";
    poster.alt = item.Title || "Affiche";

    const typeBadge = document.createElement("div");
    typeBadge.className = "result-type-badge";
    typeBadge.textContent = (item.Type || "").toUpperCase();

    const yearBadge = document.createElement("div");
    yearBadge.className = "result-year-badge";
    yearBadge.textContent = item.Year || "—";

    posterWrapper.appendChild(poster);
    posterWrapper.appendChild(typeBadge);
    posterWrapper.appendChild(yearBadge);

    const body = document.createElement("div");
    body.className = "result-body";

    const title = document.createElement("h3");
    title.className = "result-title";
    title.textContent = item.Title || "Sans titre";

    const meta = document.createElement("div");
    meta.className = "result-meta";
    meta.textContent = [
      item.Genre && item.Genre !== "N/A" ? item.Genre : null,
      item.imdbRating && item.imdbRating !== "N/A"
        ? `IMDb ${item.imdbRating}/10`
        : null,
    ]
      .filter(Boolean)
      .join(" • ");

    body.appendChild(title);
    body.appendChild(meta);

    card.appendChild(posterWrapper);
    card.appendChild(body);

    resultsGrid.appendChild(card);
  });
}

/* Détails */

function openDetails(item) {
  detailsSection.classList.add("active");
  closeDetailsBtn.style.display = "flex";

  const genres = item.Genre && item.Genre !== "N/A" ? item.Genre : "—";
  const actors = item.Actors && item.Actors !== "N/A" ? item.Actors : "—";
  const director = item.Director && item.Director !== "N/A" ? item.Director : "—";
  const writer = item.Writer && item.Writer !== "N/A" ? item.Writer : "—";
  const runtime = item.Runtime && item.Runtime !== "N/A" ? item.Runtime : "—";
  const country = item.Country && item.Country !== "N/A" ? item.Country : "—";
  const language = item.Language && item.Language !== "N/A" ? item.Language : "—";
  const awards = item.Awards && item.Awards !== "N/A" ? item.Awards : "—";
  const plot = item.Plot && item.Plot !== "N/A" ? item.Plot : "Synopsis non disponible.";

  const imdbRating =
    item.imdbRating && item.imdbRating !== "N/A"
      ? `${item.imdbRating}/10`
      : "—";

  const imdbVotes =
    item.imdbVotes && item.imdbVotes !== "N/A" ? item.imdbVotes : "—";

  const year = item.Year || "—";
  const typeLabel = item.Type ? item.Type.toUpperCase() : "—";

  detailsContent.innerHTML = `
    <div class="details-section-inner">
      <div class="details-poster-wrapper">
        <img src="${
          item.Poster && item.Poster !== "N/A"
            ? item.Poster
            : "https://via.placeholder.com/500x750?text=No+Image"
        }" alt="Affiche de ${item.Title || ""}" />
      </div>
      <div class="details-main">
        <h2 class="details-title">${item.Title || "Sans titre"}</h2>
        <div class="details-subtitle">${typeLabel} • ${year}</div>

        <div class="details-tags">
          <span class="details-tag">${genres}</span>
          <span class="details-tag">Pays : ${country}</span>
          <span class="details-tag">Langue : ${language}</span>
          <span class="details-tag">Durée : ${runtime}</span>
        </div>

        <div class="details-rating">
          <span><strong>IMDb :</strong> ${imdbRating}</span>
          <span>Votes : ${imdbVotes}</span>
        </div>

        <div class="details-plot">${plot}</div>

        <div class="details-section-block">
          <strong>Acteurs :</strong> ${actors}
        </div>
        <div class="details-section-block">
          <strong>Réalisateur :</strong> ${director}
        </div>
        <div class="details-section-block">
          <strong>Scénariste :</strong> ${writer}
        </div>
        <div class="details-section-block">
          <strong>Récompenses :</strong> ${awards}
        </div>

        <div class="details-section-block">
          <strong>ID IMDb :</strong>
          <a href="https://www.imdb.com/title/${item.imdbID}/" target="_blank" rel="noreferrer">
            ${item.imdbID}
          </a>
        </div>
      </div>
    </div>
  `;
}

function closeDetails() {
  detailsSection.classList.remove("active");
  closeDetailsBtn.style.display = "none";
}

/* Événements */

searchBtn.addEventListener("click", searchMovies);

searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    searchMovies();
  }
});

[typeFilter, genreFilter, actorFilter, yearSort].forEach((el) => {
  el.addEventListener("input", () => {
    if (!rawResults.length) return;
    applyFiltersAndRender();
  });
});

detailsSection.addEventListener("click", (e) => {
  if (e.target === detailsSection) {
    closeDetails();
  }
});

closeDetailsBtn.addEventListener("click", closeDetails);

const TOTAL_POKEMON = 151;
const API_BASE = "https://pokeapi.co/api/v2/pokemon/";

let allPokemon = [];

let activeType = "all";
let sortField = "id";
let sortDir = "asc";
let searchQuery = "";

const grid = document.getElementById("pokemonGrid");
const skeletonGrid = document.getElementById("skeletonGrid");
const searchInput = document.getElementById("searchInput");
const clearBtn = document.getElementById("clearSearch");
const typeFilters = document.getElementById("typeFilters");
const sortWrap = document.getElementById("sortWrap");
const resultsCount = document.getElementById("resultsCount");
const noResults = document.getElementById("noResults");
const modalOverlay = document.getElementById("modalOverlay");
const modalContent = document.getElementById("modalContent");
const modalClose = document.getElementById("modalClose");

function showSkeletons() {
    const skeletons = Array.from({ length: 24 }, () => {
        return `
      <div class="skeleton-card">
        <div class="skeleton-img"></div>
        <div class="skeleton-line" style="width:60%"></div>
        <div class="skeleton-line" style="width:40%"></div>
      </div>
    `;
    }).join("");
    skeletonGrid.innerHTML = skeletons;
}

function hideSkeletons() {
    skeletonGrid.innerHTML = "";
}

async function fetchAllPokemon() {
    showSkeletons();

    const requests = Array.from({ length: TOTAL_POKEMON }, (_, i) =>
        fetch(`${API_BASE}${i + 1}`).then((res) => res.json()),
    );

    try {
        const results = await Promise.all(requests);
        allPokemon = results.map((p) => ({
            id: p.id,
            name: p.name,
            image:
                p.sprites.other["official-artwork"].front_default ||
                p.sprites.front_default,
            sprite: p.sprites.front_default,
            types: p.types.map((t) => t.type.name),
            height: p.height,
            weight: p.weight,
            stats: p.stats.map((s) => ({
                name: s.stat.name,
                value: s.base_stat,
            })),
            abilities: p.abilities.map((a) => a.ability.name),
            baseExp: p.base_experience,
        }));

        buildTypeFilters();
        hideSkeletons();
        renderList();
    } catch (err) {
        console.error("Failed to fetch Pokémon data:", err);
        hideSkeletons();
        grid.innerHTML = `<p style="color:var(--text-muted);padding:40px 20px;">Could not load data. Check your connection and refresh.</p>`;
    }
}

function buildTypeFilters() {
    typeFilters.innerHTML =
        '<button class="type-btn active" data-type="all">All</button>';

    const typesSet = allPokemon
        .flatMap((p) => p.types)
        .reduce((acc, type) => {
            if (!acc.includes(type)) acc.push(type);
            return acc;
        }, [])
        .sort();

    typesSet.forEach((type) => {
        const btn = document.createElement("button");
        btn.className = "type-btn";
        btn.dataset.type = type;
        btn.textContent = type;
        typeFilters.appendChild(btn);
    });
}

function getFilteredList() {
    let list = allPokemon;

    if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        list = list.filter((p) => p.name.includes(q));
    }

    if (activeType !== "all") {
        list = list.filter((p) => p.types.includes(activeType));
    }

    list = [...list].sort((a, b) => {
        let valA, valB;
        if (sortField === "id") {
            valA = a.id;
            valB = b.id;
        } else if (sortField === "name") {
            valA = a.name;
            valB = b.name;
        } else if (sortField === "weight") {
            valA = a.weight;
            valB = b.weight;
        } else if (sortField === "height") {
            valA = a.height;
            valB = b.height;
        }

        if (typeof valA === "string") {
            return sortDir === "asc"
                ? valA.localeCompare(valB)
                : valB.localeCompare(valA);
        }
        return sortDir === "asc" ? valA - valB : valB - valA;
    });

    return list;
}

function renderList() {
    const list = getFilteredList();

    const existing = grid.querySelector(".pokemon-grid");
    if (existing) existing.remove();

    if (list.length === 0) {
        noResults.classList.remove("hidden");
        resultsCount.textContent = "";
        return;
    }

    noResults.classList.add("hidden");
    resultsCount.textContent = `${list.length} Pokémon`;

    const pokemonGrid = document.createElement("div");
    pokemonGrid.className = "pokemon-grid";

    list.forEach((p, index) => {
        const card = document.createElement("div");
        card.className = "card";
        card.style.animationDelay = `${Math.min(index * 0.03, 0.5)}s`;

        const typeTags = p.types
            .map((t) => `<span class="type-tag type-${t}">${t}</span>`)
            .join("");

        card.innerHTML = `
      <span class="card-id">#${p.id}</span>
      <div class="card-img-wrap">
        <img
          class="card-img"
          src="${p.image}"
          alt="${p.name}"
          loading="lazy"
        />
      </div>
      <span class="card-name">${p.name}</span>
      <div class="card-types">${typeTags}</div>
    `;

        card.addEventListener("click", () => openModal(p));
        pokemonGrid.appendChild(card);
    });

    grid.appendChild(pokemonGrid);
}

function openModal(p) {
    const typeTags = p.types
        .map((t) => `<span class="type-tag type-${t}">${t}</span>`)
        .join("");

    const statRows = p.stats
        .map((s) => {
            const pct = Math.min((s.value / 180) * 100, 100);
            return `
        <div class="stat-row">
          <span class="stat-name">${formatStatName(s.name)}</span>
          <span class="stat-val">${s.value}</span>
          <div class="stat-bar-bg">
            <div class="stat-bar-fill" style="width:${pct}%"></div>
          </div>
        </div>
      `;
        })
        .join("");

    modalContent.innerHTML = `
    <div class="modal-header">
      <span class="modal-id">#${p.id}</span>
      <img class="modal-img" src="${p.image}" alt="${p.name}" />
      <h2 class="modal-name">${p.name}</h2>
      <div class="modal-types">${typeTags}</div>
    </div>

    <div class="modal-section">
      <p class="modal-section-title">Measurements</p>
      <div class="modal-info-grid">
        <div class="info-box">
          <span class="label">Height</span>
          <span class="value">${(p.height / 10).toFixed(1)} m</span>
        </div>
        <div class="info-box">
          <span class="label">Weight</span>
          <span class="value">${(p.weight / 10).toFixed(1)} kg</span>
        </div>
        <div class="info-box">
          <span class="label">Base Exp</span>
          <span class="value">${p.baseExp ?? "—"}</span>
        </div>
        <div class="info-box">
          <span class="label">Generation</span>
          <span class="value">Gen I</span>
        </div>
      </div>
    </div>

    <div class="modal-section">
      <p class="modal-section-title">Base Stats</p>
      <div class="modal-stats">${statRows}</div>
    </div>
  `;

    modalOverlay.classList.remove("hidden");
    document.body.style.overflow = "hidden";
}

function closeModal() {
    modalOverlay.classList.add("hidden");
    document.body.style.overflow = "";
}

function formatStatName(name) {
    const map = {
        hp: "HP",
        attack: "Attack",
        defense: "Defense",
        "special-attack": "Sp. Atk",
        "special-defense": "Sp. Def",
        speed: "Speed",
    };
    return map[name] || name;
}

function debounce(fn, delay) {
    let timer;
    return function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), delay);
    };
}

fetchAllPokemon();
searchInput.addEventListener(
    "input",
    debounce((e) => {
        searchQuery = e.target.value;
        clearBtn.classList.toggle("visible", searchQuery.length > 0);
        renderList();
    }, 300),
);

clearBtn.addEventListener("click", () => {
    searchInput.value = "";
    searchQuery = "";
    clearBtn.classList.remove("visible");
    renderList();
});

typeFilters.addEventListener("click", (e) => {
    const btn = e.target.closest(".type-btn");
    if (!btn) return;

    typeFilters.querySelector(".active")?.classList.remove("active");
    btn.classList.add("active");
    activeType = btn.dataset.type;
    renderList();
});

sortWrap.addEventListener("click", (e) => {
    const btn = e.target.closest(".sort-btn");
    if (!btn) return;

    const field = btn.dataset.sort;

    if (field === sortField) {
        sortDir = sortDir === "asc" ? "desc" : "asc";
    } else {
        sortWrap.querySelector(".sort-btn.active")?.classList.remove("active");
        btn.classList.add("active");
        sortField = field;
        sortDir = "asc";
    }

    const arrow = btn.querySelector(".sort-arrow");
    if (arrow) arrow.textContent = sortDir === "asc" ? "↑" : "↓";

    renderList();
});

modalClose.addEventListener("click", closeModal);
modalOverlay.addEventListener("click", (e) => {
    if (e.target === modalOverlay) closeModal();
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
});

fetchAllPokemon();

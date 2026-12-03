const form = document.querySelector("#search-form");
const searchButton = form.querySelector("button");
const statusMessage = document.querySelector("#search-status");
const palList = document.querySelector(".pal-list");
const cardTemplate = document.querySelector("#pal-card");

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Request failed (HTTP ${response.status}).`);
  }
  return response.json();
}

function addOptions(select, options) {
  for (const option of options) {
    select.add(new Option(option.name, String(option.id)));
  }
}

async function loadFilters() {
  try {
    const filters = await getJson("/api/filters");
    addOptions(form.elements.typeId, filters.types);
    addOptions(form.elements.suitabilityId, filters.suitabilities);
    statusMessage.textContent = "Choose a filter or press Search to see all Pals.";
    searchButton.disabled = false;
  } catch (error) {
    statusMessage.textContent = "Could not load the filters. Check the server and reload this page.";
    console.error(error);
  }
}

function makeCard(pal, hasWorkFilter) {
  const card = cardTemplate.content.cloneNode(true);
  card.querySelector("h3").textContent = pal.name;
  const types = pal.types.join(", ") || "No element listed";
  card.querySelector(".pal-types").textContent = `#${pal.paldeckNumber} · ${types}`;

  const workText = card.querySelector(".pal-work");
  if (hasWorkFilter) {
    const job = pal.work[0]; // The API returns only the selected job in this case.
    workText.textContent = job.name;
    const badge = card.querySelector(".pal-level");
    badge.textContent = `Level ${job.level}`;
    badge.hidden = false;
  } else {
    workText.textContent = pal.work.length
      ? pal.work.map(job => `${job.name} (Lv. ${job.level})`).join(" · ")
      : "No work suitability listed.";
  }
  return card;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault(); // Keep the page open while the search runs.
  if (searchButton.disabled) return;

  // Form field names match the query parameters accepted by /api/pals.
  const params = new URLSearchParams();
  for (const [key, value] of new FormData(form)) {
    if (value.trim()) params.set(key, value.trim());
  }

  searchButton.disabled = true;
  palList.replaceChildren();
  statusMessage.textContent = "Searching…";
  try {
    const pals = await getJson(`/api/pals?${params}`);
    const cards = pals.map(pal => makeCard(pal, params.has("suitabilityId")));
    palList.replaceChildren(...cards);
    statusMessage.textContent = pals.length === 0
      ? "No Pals match these filters."
      : `${pals.length} ${pals.length === 1 ? "Pal" : "Pals"} found.`;
  } catch (error) {
    statusMessage.textContent = "Search failed. Check the server and try again.";
    console.error(error);
  } finally {
    searchButton.disabled = false;
  }
});

loadFilters();

// Connect the webpage to Flask search API
const app = document.getElementById("app");
const form = document.getElementById("form");
const input = document.getElementById("q");
const list = document.getElementById("list");
const meta = document.getElementById("meta");
const themeToggle = document.getElementById("themeToggle");
const searchButton = form.querySelector('button[type="submit"]');
const searchUrl = app.dataset.searchUrl;

// Keep track of current request to ensure it can be cancelled if needed
let activeRequest = null;

// Update search button while query still processing
function setLoading(loading) {
  searchButton.disabled = loading;
  searchButton.textContent = loading ? "Searching…" : "Search";
  form.setAttribute("aria-busy", String(loading));
}

// Display message when there's no results
function showMessage(title, message) {
  list.replaceChildren();
  const panel = document.createElement("div");
  panel.className = "empty";
  const symbol = document.createElement("div");
  symbol.className = "empty-symbol";
  symbol.setAttribute("aria-hidden", "true");
  symbol.textContent = "⌕";
  const heading = document.createElement("h3");
  heading.textContent = title;
  const description = document.createElement("p");
  description.textContent = message;
  panel.append(symbol, heading, description);
  list.append(panel);
}

// Validating whether result URL is valid and uses http or https
function validWebUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

// Display the ranked search results
// Search engine returns URLs and scores
function showResults(results) {
  // Clear previous search results
  list.replaceChildren();

  for (const [index, result] of results.entries()) {
    // Skip URLs that's not valid
    const url = validWebUrl(result.url);
    if (!url) continue;

    // Create a separate card box for each webpage
    const article = document.createElement("article");
    article.className = "result";

    const headingRow = document.createElement("div");
    headingRow.className = "result-heading";

    // Display domain name
    const domain = document.createElement("div");
    domain.className = "domain";
    const domainIcon = document.createElement("span");
    domainIcon.className = "domain-icon";
    domainIcon.setAttribute("aria-hidden", "true");
    domainIcon.textContent = "↗";
    const hostname = document.createElement("span");
    hostname.textContent = url.hostname;
    domain.append(domainIcon, hostname);

    // Create the result's ranking position
    const rank = document.createElement("span");
    rank.className = "rank";
    rank.textContent = `#${index + 1}`;
    headingRow.append(domain, rank);

    // Create a clickable link to the webpage
    const title = document.createElement("h3");
    const anchor = document.createElement("a");
    anchor.href = url.href;

    // Open results in a new tab
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";

    // Use the title path as the title
    anchor.textContent = url.pathname === "/"
      ? `${url.hostname} — Home page`
      : `${url.hostname}${url.pathname}`;
    title.append(anchor);

    // Display the relevance score 
    const description = document.createElement("p");
    const score = Number(result.score);
    description.textContent = Number.isFinite(score)
      ? `Relevance score: ${score.toFixed(3)}`
      : "Indexed page";

    // Show the full url below the result
    const urlText = document.createElement("div");
    urlText.className = "url";
    urlText.textContent = url.href;

    // Add the completed result card to the webpage
    article.append(headingRow, title, description, urlText);
    list.append(article);
  }

  // Show a message if none of the returned URLs are valid.
  if (!list.childElementCount) {
    showMessage("No valid result links", "The search returned no usable web URLs.");
  }
}

// Sends the user's query to Flask and display the returned result
async function run(query) {
  query = query.trim();
  if (!query) { input.focus(); return; }

  // Cancel the previous request if the user starts another search
  if (activeRequest) activeRequest.abort();
  const controller = new AbortController();
  activeRequest = controller;

  // Update the interface to show that a search is running
  app.classList.add("has-results");
  input.value = query;
  setLoading(true);
  meta.textContent = "Searching your index…";
  list.replaceChildren();

  // Save the search query in browser URL
  const pageUrl = new URL(window.location.href);
  pageUrl.searchParams.set("q", query);
  window.history.replaceState(null, "", pageUrl);

  try {
    // Send a GET request to the Flask /api/search endpoint
    const response = await fetch(`${searchUrl}?${new URLSearchParams({q: query})}`, {
      signal: controller.signal,
      headers: {"Accept": "application/json"}
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || `Server returned ${response.status}`);

    // Extract search results and query execution time
    const found = Array.isArray(data.results) ? data.results : [];
    const elapsed = Number(data.elapsed_ms);
    const elapsedLabel = Number.isFinite(elapsed) ? `${elapsed.toFixed(2)} ms` : "time unavailable";

    meta.textContent = `${found.length} ${found.length === 1 ? "result" : "results"} for “${query}” · ${elapsedLabel} search time`;

    // Show results or a message if no documents match
    if (found.length) showResults(found);
    else showMessage("No results found", "Try a different term or a shorter query.");
  } catch (error) {
    // Ignore errors caused by intentionally cancelling an old request
    if (error.name === "AbortError") return;

    // Display an error message if the search request fails
    meta.textContent = "Unable to complete search";
    showMessage("Search unavailable", error.message || "Please check the Flask server.");
  } finally {
    // Restore the search button only if this is still the active request
    if (activeRequest === controller) {
      activeRequest = null;
      setLoading(false);
    }
  }
}

// Clear the results and return to initial search interface
function reset() {
  // Cancel any search that is still running
  if (activeRequest) activeRequest.abort();
  activeRequest = null;

  setLoading(false);
  app.classList.remove("has-results");

  // Clear the query and displayed results
  input.value = "";
  list.replaceChildren();
  const pageUrl = new URL(window.location.href);

  // Remove query parameter
  pageUrl.searchParams.delete("q");
  window.history.replaceState(null, "", pageUrl);
  input.focus();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Run a search when user submits the form
form.addEventListener("submit", event => {
  event.preventDefault();
  run(input.value);
});

// Search by clicking suggested query chips
document.getElementById("chips").addEventListener("click", event => {
  if (event.target.classList.contains("chip")) run(event.target.textContent);
});

// Reset the interface when the new Search button is clicked
document.getElementById("newSearch").addEventListener("click", reset);

// Toggle between light and dark
themeToggle.addEventListener("click", () => {
  const next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", next);
  themeToggle.setAttribute("aria-label", next === "light" ? "Switch to dark mode" : "Switch to light mode");
});

// Run a search if the browser URL already contains query
const initialQuery = new URL(window.location.href).searchParams.get("q");
if (initialQuery && initialQuery.trim()) run(initialQuery);

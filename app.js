const API_URL = "https://api.github.com/users";

const form = document.getElementById("search-form");
const input = document.getElementById("search-input");
const statusEl = document.getElementById("status");
const profileEl = document.getElementById("profile");
const reposSection = document.getElementById("repos-section");
const reposEl = document.getElementById("repos");

// escape text before putting it in innerHTML (avoid XSS)
function esc(str) {
  const div = document.createElement("div");
  div.textContent = str ?? "";
  return div.innerHTML;
}

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.className = "mt-5 " + (isError ? "text-red-400" : "text-gray-400");
  statusEl.hidden = !message;
}

async function fetchJSON(url) {
  const res = await fetch(url, {
    headers: { Accept: "application/vnd.github+json" },
  });
  if (res.status === 404) throw new Error("User not found.");
  if (res.status === 403) throw new Error("API rate limit reached. Try again in a few minutes.");
  if (!res.ok) throw new Error(`Request failed (${res.status}).`);
  return res.json();
}

function stat(value, label) {
  return `
    <div class="bg-gray-950 border border-gray-800 rounded-lg px-3 py-1.5 text-sm text-gray-300">
      <strong class="block text-base text-white">${value}</strong>${label}
    </div>`;
}

function renderProfile(user) {
  const joined = new Date(user.created_at).toLocaleDateString("en-US", {
    year: "numeric", month: "short", day: "numeric",
  });

  profileEl.innerHTML = `
    <div class="flex flex-col sm:flex-row items-center sm:items-start gap-5 p-5 bg-gray-900 border border-gray-800 rounded-xl text-center sm:text-left">
      <img src="${esc(user.avatar_url)}" alt="${esc(user.login)} avatar"
           class="w-28 h-28 rounded-full shrink-0 ring-2 ring-gray-700" />
      <div>
        <h3 class="text-2xl font-semibold">${esc(user.name || user.login)}</h3>
        <p class="text-gray-400 mb-2">@${esc(user.login)}</p>
        ${user.bio ? `<p class="mb-3">${esc(user.bio)}</p>` : ""}
        <div class="flex flex-wrap justify-center sm:justify-start gap-2 mb-3">
          ${stat(user.public_repos, "Repos")}
          ${stat(user.followers, "Followers")}
          ${stat(user.following, "Following")}
          ${stat(user.public_gists, "Gists")}
        </div>
        <div class="flex flex-wrap justify-center sm:justify-start gap-x-4 gap-y-1 text-sm text-gray-400 mb-4">
          ${user.location ? `<span>📍 ${esc(user.location)}</span>` : ""}
          ${user.company ? `<span>🏢 ${esc(user.company)}</span>` : ""}
          ${user.blog ? `<span>🔗 ${esc(user.blog)}</span>` : ""}
          <span>📅 Joined ${joined}</span>
        </div>
        <a href="${esc(user.html_url)}" target="_blank" rel="noopener"
           class="inline-block px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm transition">
          View on GitHub
        </a>
      </div>
    </div>
  `;
  profileEl.hidden = false;
}

function renderRepos(repos) {
  if (!repos.length) {
    reposEl.innerHTML = `<p class="text-gray-400">No public repositories.</p>`;
  } else {
    reposEl.innerHTML = repos
      .map(
        (r) => `
        <article class="bg-gray-900 border border-gray-800 rounded-lg p-4 hover:border-gray-600 transition">
          <a href="${esc(r.html_url)}" target="_blank" rel="noopener"
             class="font-semibold text-blue-400 hover:underline">${esc(r.name)}</a>
          <p class="text-sm text-gray-400 mt-1.5 mb-3">${esc(r.description || "No description")}</p>
          <div class="flex flex-wrap gap-4 text-xs text-gray-400">
            ${r.language ? `<span>● ${esc(r.language)}</span>` : ""}
            <span>⭐ ${r.stargazers_count}</span>
            <span>🍴 ${r.forks_count}</span>
          </div>
        </article>`
      )
      .join("");
  }
  reposSection.hidden = false;
}

async function searchUser(username) {
  const name = username.trim();
  if (!name) return;

  profileEl.hidden = true;
  reposSection.hidden = true;
  setStatus("Loading...");

  try {
    const [user, repos] = await Promise.all([
      fetchJSON(`${API_URL}/${encodeURIComponent(name)}`),
      fetchJSON(`${API_URL}/${encodeURIComponent(name)}/repos?sort=updated&per_page=6`),
    ]);
    setStatus("");
    renderProfile(user);
    renderRepos(repos);
  } catch (err) {
    setStatus(err.message, true);
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  searchUser(input.value);
});

document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    input.value = chip.textContent;
    searchUser(chip.textContent);
  });
});

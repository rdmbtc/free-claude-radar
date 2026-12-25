(() => {
  "use strict";

  const state = {
    catalog: null,
    providers: [],
    filter: "all",
    search: "",
    selectedIds: [],
    router: "omniroute",
    shell: "powershell",
  };

  const el = {
    kpiPermanent: document.getElementById("kpiPermanent"),
    kpiNoCard: document.getElementById("kpiNoCard"),
    kpiTools: document.getElementById("kpiTools"),
    kpiUpdated: document.getElementById("kpiUpdated"),
    filterPills: document.getElementById("filterPills"),
    searchInput: document.getElementById("searchInput"),
    providerGrid: document.getElementById("providerGrid"),
    stackList: document.getElementById("stackList"),
    stackCount: document.getElementById("stackCount"),
    resetStackBtn: document.getElementById("resetStackBtn"),
    cmdTitle: document.getElementById("cmdTitle"),
    cmdOutput: document.getElementById("cmdOutput"),
    jsonTitle: document.getElementById("jsonTitle"),
    jsonOutput: document.getElementById("jsonOutput"),
    downloadJsonBtn: document.getElementById("downloadJsonBtn"),
    submitTopBtn: document.getElementById("submitTopBtn"),
    submitFooterBtn: document.getElementById("submitFooterBtn"),
    communityNotice: document.getElementById("communityNotice"),
  };

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function categoryMeta(cat) {
    switch (cat) {
      case "permanent": return { label: "PERMANENT FREE", cls: "tag-permanent" };
      case "trial": return { label: "TRIAL CREDIT", cls: "tag-trial" };
      case "local": return { label: "LOCAL OFFLINE", cls: "tag-local" };
      case "community": return { label: "UNOFFICIAL · PROMO", cls: "tag-community" };
      case "retired": return { label: "RETIRED", cls: "tag-retired" };
      default: return { label: cat.toUpperCase(), cls: "tag-local" };
    }
  }

  function toolMeta(tc) {
    switch (tc) {
      case "verified": return { label: "Tool calling: Verified", cls: "ok" };
      case "model-dependent": return { label: "Tool calling: Model-dependent", cls: "warn" };
      case "limited": return { label: "Tool calling: Limited", cls: "warn" };
      case "retired": return { label: "API retired", cls: "dead" };
      default: return { label: `Tool calling: ${tc}`, cls: "" };
    }
  }

  function privacyBadge(level) {
    if (level === "good") return { label: "Privacy: Strong", cls: "ok" };
    if (level === "warn") return { label: "Privacy: Check training policy", cls: "warn" };
    if (level === "retired") return { label: "Discontinued", cls: "dead" };
    return { label: "Privacy: Standard", cls: "" };
  }

  function updateKPIs() {
    // Count only official active entries so unofficial promos never inflate official KPIs
    const officialActive = state.providers.filter((p) => p.category !== "retired" && p.category !== "community");
    el.kpiPermanent.textContent = state.providers.filter((p) => p.category === "permanent").length;
    el.kpiNoCard.textContent = officialActive.filter((p) => p.noCard).length;
    el.kpiTools.textContent = officialActive.filter((p) => p.toolCalling === "verified").length;
    if (state.catalog?.updated_at) {
      el.kpiUpdated.textContent = state.catalog.updated_at;
    }
  }

  function matchesFilter(p) {
    if (state.filter === "permanent" && p.category !== "permanent") return false;
    if (state.filter === "no-card" && !(p.noCard && p.category !== "retired" && p.category !== "community")) return false;
    if (state.filter === "tool-verified" && p.toolCalling !== "verified") return false;
    if (state.filter === "trial" && p.category !== "trial") return false;
    if (state.filter === "local" && p.category !== "local") return false;
    if (state.filter === "community" && p.category !== "community") return false;
    if (state.filter === "retired" && p.category !== "retired") return false;

    if (state.search) {
      const q = state.search.toLowerCase();
      const hay = `${p.name} ${p.bestModels} ${p.limits} ${p.privacy} ${p.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  function renderDirectory() {
    if (el.communityNotice) {
      el.communityNotice.hidden = state.filter !== "community";
    }
    const items = state.providers.filter(matchesFilter);
    if (!items.length) {
      el.providerGrid.innerHTML = `<div class="empty-box">No providers match this filter. Try clearing the search box.</div>`;
      return;
    }

    el.providerGrid.innerHTML = items.map((p) => {
      const isSelected = state.selectedIds.includes(p.id);
      const isRetired = p.category === "retired";
      const isCommunity = p.category === "community";
      const isApiCompatible = p.apiCompatible !== false && !isRetired;
      const cat = categoryMeta(p.category);
      const tool = toolMeta(p.toolCalling);
      const priv = privacyBadge(p.privacyLevel);
      const btnText = isRetired
        ? "Retired"
        : !isApiCompatible
          ? "Web / MCP Only"
          : isSelected
            ? "✓ In Stack"
            : "+ Add to Stack";
      const linkText = isRetired ? "Status ↗" : !isApiCompatible ? "Open Site ↗" : "Get Key ↗";

      return `
        <article class="provider-card ${isSelected ? "selected" : ""} ${isRetired ? "retired" : ""} ${isCommunity ? "community" : ""}">
          <div class="card-top">
            <h3 class="card-title">${escapeHtml(p.name)}</h3>
            <span class="tag ${cat.cls}">${escapeHtml(cat.label)}</span>
          </div>

          <div class="meta-rows">
            <div class="meta-row"><strong>Models:</strong> ${escapeHtml(p.bestModels)}</div>
            <div class="meta-row"><strong>Limits:</strong> ${escapeHtml(p.limits)}</div>
            <div class="meta-row"><strong>Context:</strong> ${escapeHtml(p.contextWindow)} · <strong>Privacy:</strong> ${escapeHtml(p.privacy)}</div>
          </div>

          <div class="card-badges">
            <span class="micro-badge ${tool.cls}">${escapeHtml(tool.label)}</span>
            ${!isRetired ? `<span class="micro-badge ${p.noCard ? "ok" : "warn"}">${p.noCard ? "No card" : "Check billing"}</span>` : ""}
            <span class="micro-badge ${priv.cls}">${escapeHtml(priv.label)}</span>
          </div>

          <div class="card-actions">
            <button
              type="button"
              class="btn btn-sm ${isSelected ? "btn-primary" : "btn-ghost"}"
              data-toggle-id="${escapeHtml(p.id)}"
              ${!isApiCompatible ? "disabled" : ""}
            >${btnText}</button>
            <a class="btn btn-ghost btn-sm btn-icon-link" href="${escapeHtml(p.signupUrl)}" target="_blank" rel="noopener noreferrer">
              ${linkText}
            </a>
          </div>
        </article>
      `;
    }).join("");
  }

  function getSelectedProviders() {
    return state.selectedIds
      .map((id) => state.providers.find((p) => p.id === id))
      .filter(Boolean);
  }

  function renderStackList() {
    const selected = getSelectedProviders();
    el.stackCount.textContent = `${selected.length} selected`;

    if (!selected.length) {
      el.stackList.innerHTML = `<div class="empty-box">Pick at least one provider from the directory above to generate your failover config.</div>`;
      return;
    }

    el.stackList.innerHTML = selected.map((p, i) => `
      <div class="stack-item">
        <div class="stack-left">
          <span class="stack-order ${i === 0 ? "" : "fallback"}">#${i + 1} ${i === 0 ? "PRIMARY" : "FALLBACK"}</span>
          <div class="stack-info">
            <div class="stack-name">${escapeHtml(p.name)}</div>
            <div class="stack-sub">${escapeHtml(p.envVar || "local")}</div>
          </div>
        </div>
        <div class="stack-controls">
          <button type="button" class="mini-btn" title="Move up" data-move-up="${i}" ${i === 0 ? "disabled" : ""}>↑</button>
          <button type="button" class="mini-btn" title="Move down" data-move-down="${i}" ${i === selected.length - 1 ? "disabled" : ""}>↓</button>
          <button type="button" class="mini-btn" title="Remove" data-remove-id="${escapeHtml(p.id)}">×</button>
        </div>
      </div>
    `).join("");
  }

  function buildCommands(selected) {
    const isPS = state.shell === "powershell";
    const envLines = selected
      .filter((p) => p.envVar && p.category !== "local")
      .map((p) => isPS
        ? `$env:${p.envVar}="YOUR_${p.envVar}"`
        : `export ${p.envVar}="YOUR_${p.envVar}"`
      );

    if (state.router === "omniroute") {
      el.cmdTitle.textContent = isPS
        ? "OmniRoute CLI Setup — Windows PowerShell (localhost:20128)"
        : "OmniRoute CLI Setup — macOS / Linux (localhost:20128)";

      const manualLaunch = isPS
        ? `$env:ANTHROPIC_BASE_URL="http://localhost:20128"\n$env:ANTHROPIC_AUTH_TOKEN="YOUR_OMNIROUTE_KEY"\nclaude`
        : `export ANTHROPIC_BASE_URL="http://localhost:20128"\nexport ANTHROPIC_AUTH_TOKEN="YOUR_OMNIROUTE_KEY"\nclaude`;

      return [
        "# 1. Install OmniRoute + Claude Code locally",
        "npm install -g omniroute @anthropic-ai/claude-code",
        "",
        "# 2. Start your local gateway & open dashboard",
        "omniroute serve",
        "# Open http://localhost:20128 -> Providers -> add your own keys",
        "",
        "# 3. Export placeholder keys (optional env template)",
        ...(envLines.length ? envLines : ["# Add your chosen provider keys inside the local dashboard"]),
        "",
        "# 4. Auto-configure & launch Claude Code through OmniRoute",
        "omniroute setup-claude",
        "omniroute launch",
        "",
        "# Or point Claude Code manually (NO /v1 suffix!):",
        manualLaunch,
      ].join("\n");
    }

    el.cmdTitle.textContent = isPS
      ? "Claude Code Router (CCR) — Windows PowerShell (127.0.0.1:3456)"
      : "Claude Code Router (CCR) — macOS / Linux (127.0.0.1:3456)";

    const ccrPath = isPS
      ? `# Save the JSON below to: $HOME\\.claude-code-router\\config.json`
      : `# Save the JSON below to: ~/.claude-code-router/config.json`;

    return [
      "# 1. Install Claude Code Router + Claude Code locally",
      "npm install -g @musistudio/claude-code-router @anthropic-ai/claude-code",
      "",
      "# 2. Set your own API keys in this terminal",
      ...(envLines.length ? envLines : ["# No cloud env vars selected"]),
      "",
      ccrPath,
      "# 3. Start local router UI or CLI & launch Claude Code",
      "ccr start",
      "ccr code",
    ].join("\n");
  }

  function buildJsonConfig(selected) {
    if (state.router === "omniroute") {
      el.jsonTitle.textContent = "omniroute-free-stack.json (Placeholder Blueprint)";
      const comboChain = selected.map((p, idx) => ({
        priority: idx + 1,
        role: idx === 0 ? "primary" : "fallback",
        provider: p.omnirouteProviderKey || p.id,
        name: p.name,
        base_url: p.baseUrl,
        api_key_placeholder: p.category === "local" ? "ollama" : `YOUR_${p.envVar || "API_KEY"}`,
        suggested_models: p.bestModels,
        tool_calling: p.toolCalling,
      }));
      return JSON.stringify({
        router: "omniroute",
        gateway_url: "http://localhost:20128",
        anthropic_base_url_note: "No /v1 suffix for ANTHROPIC_BASE_URL",
        generated_by: "https://free-claude-radar.pages.dev",
        failover_combo: comboChain,
      }, null, 2);
    }

    el.jsonTitle.textContent = "config.json (Claude Code Router Format)";
    const providers = selected.map((p) => {
      if (p.ccrProviderBlock) return p.ccrProviderBlock;
      if (!p.baseUrl) return null;
      const base = p.baseUrl.replace(/\/$/, "");
      return {
        name: p.omnirouteProviderKey || p.id,
        api_base_url: base.endsWith("/chat/completions") ? base : `${base}/chat/completions`,
        api_key: p.category === "local" ? "local" : `$${p.envVar || "API_KEY"}`,
        models: [String(p.bestModels || "model-id").split(",")[0].trim()],
      };
    }).filter(Boolean);
    const primary = providers[0];
    const fallbackRef = primary ? `${primary.name},${primary.models[0]}` : "provider,model";
    const bg = providers[1] || primary;
    const bgRef = bg ? `${bg.name},${bg.models[0]}` : fallbackRef;

    return JSON.stringify({
      LOG: false,
      HOST: "127.0.0.1",
      PORT: 3456,
      Providers: providers,
      Router: {
        default: fallbackRef,
        background: bgRef,
        think: fallbackRef,
        longContext: fallbackRef,
      },
    }, null, 2);
  }

  function renderBuilder() {
    const selected = getSelectedProviders();
    renderStackList();
    el.cmdOutput.textContent = buildCommands(selected);
    el.jsonOutput.textContent = buildJsonConfig(selected);
  }

  function resetDefaultStack() {
    state.selectedIds = state.providers
      .filter((p) => p.defaultSelected && p.category !== "retired")
      .map((p) => p.id);
    renderDirectory();
    renderBuilder();
  }

  function copyText(text, btn) {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(text).then(() => {
      const orig = btn.textContent;
      btn.textContent = "Copied";
      btn.classList.add("copied");
      setTimeout(() => {
        btn.textContent = orig;
        btn.classList.remove("copied");
      }, 1500);
    }).catch(() => {});
  }

  function bindEvents() {
    el.filterPills.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter]");
      if (!btn) return;
      state.filter = btn.dataset.filter;
      el.filterPills.querySelectorAll(".pill-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderDirectory();
    });

    el.searchInput.addEventListener("input", (e) => {
      state.search = e.target.value.trim();
      renderDirectory();
    });

    el.providerGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-toggle-id]");
      if (!btn || btn.disabled) return;
      const id = btn.dataset.toggleId;
      const idx = state.selectedIds.indexOf(id);
      if (idx === -1) state.selectedIds.push(id);
      else state.selectedIds.splice(idx, 1);
      renderDirectory();
      renderBuilder();
    });

    el.stackList.addEventListener("click", (e) => {
      const up = e.target.closest("[data-move-up]");
      const down = e.target.closest("[data-move-down]");
      const rem = e.target.closest("[data-remove-id]");

      if (up) {
        const i = Number(up.dataset.moveUp);
        if (i > 0) {
          [state.selectedIds[i - 1], state.selectedIds[i]] = [state.selectedIds[i], state.selectedIds[i - 1]];
          renderBuilder();
        }
      } else if (down) {
        const i = Number(down.dataset.moveDown);
        if (i < state.selectedIds.length - 1) {
          [state.selectedIds[i + 1], state.selectedIds[i]] = [state.selectedIds[i], state.selectedIds[i + 1]];
          renderBuilder();
        }
      } else if (rem) {
        state.selectedIds = state.selectedIds.filter((id) => id !== rem.dataset.removeId);
        renderDirectory();
        renderBuilder();
      }
    });

    el.resetStackBtn.addEventListener("click", resetDefaultStack);

    document.querySelectorAll("[data-router]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.router = btn.dataset.router;
        document.querySelectorAll("[data-router]").forEach((b) => b.classList.toggle("active", b === btn));
        renderBuilder();
      });
    });

    document.querySelectorAll("[data-shell]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.shell = btn.dataset.shell;
        document.querySelectorAll("[data-shell]").forEach((b) => b.classList.toggle("active", b === btn));
        renderBuilder();
      });
    });

    document.querySelectorAll("[data-copy-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = document.getElementById(btn.dataset.copyTarget);
        if (target) copyText(target.textContent, btn);
      });
    });

    el.downloadJsonBtn.addEventListener("click", () => {
      const filename = state.router === "omniroute" ? "omniroute-free-stack.json" : "config.json";
      const blob = new Blob([el.jsonOutput.textContent], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });
  }

  async function init() {
    bindEvents();
    try {
      const res = await fetch("./data/providers.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state.catalog = data;
      state.providers = Array.isArray(data.providers) ? data.providers : [];
      if (data.repo_url) {
        const issueUrl = `${data.repo_url.replace(/\/$/, "")}/issues/new?template=submit-provider.yml`;
        if (el.submitTopBtn) el.submitTopBtn.href = issueUrl;
        if (el.submitFooterBtn) el.submitFooterBtn.href = issueUrl;
      }
      updateKPIs();
      resetDefaultStack();
    } catch (err) {
      el.providerGrid.innerHTML = `<div class="empty-box">Could not load <code>data/providers.json</code> (${escapeHtml(err.message)}). Serve this folder over HTTP (e.g. <code>npx serve .</code> or Cloudflare Pages).</div>`;
    }
  }

  init();
})();

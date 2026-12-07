// Interactive visualizations for Demystifying Interleaved Visual Reasoning
(function () {
  const D = window.SITE_DATA;
  if (!D) return;

  const BLUE = [44, 92, 166];
  const ORANGE = [191, 90, 30];
  const DAGGER = new Set(D.daggerBenches || []);

  function cellStyle(v, scale) {
    if (v === null || v === undefined) return "";
    const a = 0.1 + 0.8 * Math.min(Math.abs(v) / scale, 1.0);
    const [r, g, b] = v >= 0 ? BLUE : ORANGE;
    const fg = a > 0.55 ? "#FFFFFF" : "var(--ink)";
    return `background:rgba(${r},${g},${b},${a.toFixed(2)});color:${fg}`;
  }

  function fmtDelta(v, nd = 0) {
    if (v === null || v === undefined) return "·";
    const s = (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(nd);
    return (s === "+0" || s === "−0" || s === "+0.0" || s === "−0.0") ? "0" : s;
  }

  function legendHTML(scale, lo, hi) {
    return `<div class="hm-legend">
      <span class="hm-sw" style="${cellStyle(-scale, scale)}"></span><span>${lo}</span>
      <span class="hm-sw" style="${cellStyle(-scale / 3, scale)}"></span>
      <span class="hm-sw" style="background:var(--paper2)"></span>
      <span class="hm-sw" style="${cellStyle(scale / 3, scale)}"></span>
      <span class="hm-sw" style="${cellStyle(scale, scale)}"></span><span>${hi}</span>
    </div>`;
  }

  // Tooltip controller
  const tip = document.getElementById("tooltip");
  function bindTooltips(container) {
    container.querySelectorAll("[data-tt-title]").forEach((el) => {
      el.addEventListener("mouseenter", (e) => {
        tip.innerHTML = `<div class="tt-title">${el.dataset.ttTitle}</div>` +
          `<div class="tt-val">${el.dataset.ttVal}</div>` +
          (el.dataset.ttSub ? `<div class="tt-sub">${el.dataset.ttSub}</div>` : "");
        tip.classList.add("show");
        moveTip(e);
      });
      el.addEventListener("mousemove", moveTip);
      el.addEventListener("mouseleave", () => tip.classList.remove("show"));
    });
  }
  function moveTip(e) {
    const pad = 14;
    let x = e.clientX + pad;
    let y = e.clientY + pad;
    const w = tip.offsetWidth || 240;
    const h = tip.offsetHeight || 70;
    if (x + w > window.innerWidth - 12) x = e.clientX - w - pad;
    if (y + h > window.innerHeight - 12) y = e.clientY - h - pad;
    tip.style.left = x + "px";
    tip.style.top = y + "px";
  }

  // Render 30-subset benchmark taxonomy cards
  function renderBenchmarkGrid() {
    const el = document.getElementById("bench-taxonomy");
    if (!el) return;
    el.innerHTML = D.categories.map((cat) => `
      <div class="bench-cat">
        <div class="bench-cat-title">
          <span>${cat.label}</span>
          <span class="bench-cat-count">${cat.benches.length}</span>
        </div>
        <div class="bench-pills">
          ${cat.benches.map(([id, name]) => `<span class="bench-pill">${name}</span>`).join("")}
        </div>
      </div>
    `).join("");
  }

  // Generic 30-subset heatmap renderer
  function renderHeat30(targetId, cfg, opts = {}) {
    const el = document.getElementById(targetId);
    if (!el) return;
    const scale = opts.scale || 25;
    const showDagger = !!opts.showDagger;
    const lw = opts.lw || 215;
    const cols = `${lw}px repeat(30, minmax(24px, 1fr)) 54px`;

    let html = `<div class="hm-scroll"><div class="hm" style="grid-template-columns:${cols}">`;
    // Category header row
    html += `<div></div>`;
    D.categories.forEach((cat, gi) => {
      html += `<div class="cat${gi ? " gap" : ""}" style="grid-column:span ${cat.benches.length}">${cat.short}</div>`;
    });
    html += `<div class="cat gap">Avg</div>`;

    // Benchmark vertical column labels
    html += `<div></div>`;
    D.categories.forEach((cat, gi) => {
      cat.benches.forEach(([id, name], bi) => {
        const g = (gi && bi === 0) ? " gap" : "";
        const label = (showDagger && DAGGER.has(id)) ? `${name} †` : name;
        html += `<div class="cl v${g}">${label}</div>`;
      });
    });
    html += `<div class="cl v gap">Macro Avg</div>`;

    // Data rows
    cfg.rows.forEach((row) => {
      const sep = row.sep ? " sep" : "";
      html += `<div class="rl${sep}">${row.label}</div>`;
      const got = [];
      D.categories.forEach((cat, gi) => {
        cat.benches.forEach(([id, name], bi) => {
          const g = (gi && bi === 0) ? " gap" : "";
          const v = row.vals[id];
          if (v === null || v === undefined) {
            html += `<div class="c na${sep}${g}" data-tt-title="${name} (${cat.label})" data-tt-val="Pending / N/A" data-tt-sub="${row.label}">·</div>`;
            return;
          }
          got.push(v);
          if (row.kind === "abs") {
            html += `<div class="c ref${sep}${g}" data-tt-title="${name} (${cat.label})" data-tt-val="${v.toFixed(1)}%" data-tt-sub="${row.label}">${Math.round(v)}</div>`;
          } else {
            const st = cellStyle(v, scale);
            html += `<div class="c${sep}${g}" style="${st}" data-tt-title="${name} (${cat.label})" data-tt-val="${fmtDelta(v, 1)} pts" data-tt-sub="${row.label}">${fmtDelta(v, 0)}</div>`;
          }
        });
      });

      // Macro average column
      if (got.length < 30) {
        const m = got.length ? (got.reduce((a, b) => a + b, 0) / got.length).toFixed(1) : "—";
        html += `<div class="c na gap${sep}" data-tt-title="Partial Coverage (${got.length}/30)" data-tt-val="Mean over ${got.length} subsets: ${m}" data-tt-sub="${row.label}">${got.length}</div>`;
      } else {
        const m = got.reduce((a, b) => a + b, 0) / got.length;
        if (row.kind === "abs") {
          html += `<div class="c ref b gap${sep}" data-tt-title="30-Subset Macro Average" data-tt-val="${m.toFixed(1)}%" data-tt-sub="${row.label}">${m.toFixed(1)}</div>`;
        } else {
          html += `<div class="c b gap${sep}" style="${cellStyle(m, scale)}" data-tt-title="30-Subset Macro Delta" data-tt-val="${fmtDelta(m, 1)} pts" data-tt-sub="${row.label}">${fmtDelta(m, 1)}</div>`;
        }
      }
    });

    html += `</div></div>`;
    html += `<div class="hm-footer">${legendHTML(scale, opts.lo || "Lower than ref", opts.hi || "Higher than ref")}` +
      `<div style="font-size:0.78rem;color:var(--muted)">Hover any cell for exact decimal &amp; category</div></div>`;
    if (cfg.note) {
      html += `<p class="hm-note">${cfg.note}</p>`;
    }
    el.innerHTML = html;
    bindTooltips(el);
  }

  // Stage 1 Tabs
  function initStage1() {
    const tabs = document.querySelectorAll("#stage1-tabs .tab-btn");
    function show(key) {
      tabs.forEach((t) => t.classList.toggle("active", t.dataset.key === key));
      const cfg = D.stage1[key];
      const titleEl = document.getElementById("stage1-title");
      if (titleEl) titleEl.textContent = cfg.title;
      renderHeat30("stage1-heatmap", cfg, {
        scale: 25,
        showDagger: key === "tm",
        lw: key === "latent_all" ? 235 : 210,
        lo: key === "latent_all" ? "Latent worse" : "Lower than standard",
        hi: key === "latent_all" ? "Latent better" : "Higher than standard",
      });
    }
    tabs.forEach((t) => t.addEventListener("click", () => show(t.dataset.key)));
    show("tm");
  }

  // Stage 1 Category Comparison Bar Chart (standard - direct)
  function renderStage1CategoryBars() {
    const el = document.getElementById("stage1-cat-bars");
    if (!el) return;
    const c = D.stage1CategoryCompare;
    const maxVal = 26;
    let html = `<div class="chart-rows">`;
    c.categories.forEach((cat, i) => {
      const tm = c.tm_std_vs_dir[i];
      const sn = c.u1sft_std_vs_dir[i];
      const tmW = Math.min(Math.abs(tm) / maxVal * 100, 100).toFixed(1);
      const snW = Math.min(Math.abs(sn) / maxVal * 100, 100).toFixed(1);
      html += `<div style="display:grid;grid-template-columns:108px 1fr;gap:12px;align-items:center;${i === c.categories.length - 1 ? "padding-top:8px;border-top:1px solid var(--rule);" : ""}">
        <div class="clab" style="${i === c.categories.length - 1 ? "font-weight:800" : ""}">${cat}</div>
        <div style="display:flex;flex-direction:column;gap:4px;">
          <div style="display:grid;grid-template-columns:86px 1fr 54px;gap:8px;align-items:center;">
            <span style="font-size:0.75rem;color:var(--muted);text-align:right">ThinkMorph</span>
            <div class="div-track"><div class="dbar ${tm >= 0 ? "pos" : "neg"}" style="width:${tmW}%"></div></div>
            <span class="cval" style="font-size:0.78rem">${fmtDelta(tm, 1)}</span>
          </div>
          <div style="display:grid;grid-template-columns:86px 1fr 54px;gap:8px;align-items:center;">
            <span style="font-size:0.75rem;color:var(--muted);text-align:right">U1-SFT</span>
            <div class="div-track"><div class="dbar ${sn >= 0 ? "pos" : "neg"}" style="width:${snW}%"></div></div>
            <span class="cval" style="font-size:0.78rem">${fmtDelta(sn, 1)}</span>
          </div>
        </div>
      </div>`;
    });
    html += `</div>`;
    el.innerHTML = html;
  }

  // Stage 2 17-Condition Intervention Heatmap
  function initStage2() {
    const tabs = document.querySelectorAll("#stage2-tabs .tab-btn");
    const target = document.getElementById("stage2-heatmap");
    const titleEl = document.getElementById("stage2-title");
    const labels = {
      "ThinkMorph-7B": "ThinkMorph-7B — 17 Swap Interventions × 11 Benchmarks",
      "U1-8B-MoT": "SenseNova U1-8B-MoT — 17 Swap Interventions × 11 Benchmarks",
      "U1-8B-MoT-SFT": "SenseNova U1-SFT — 17 Swap Interventions + Same-Reader/Different-Drawer Control",
      "U1-Interleaved": "SenseNova U1-Interleaved — 17 Swap Interventions × 11 Benchmarks",
      "U1.5-8B-MoT": "SenseNova U1.5-8B-MoT — 17 Swap Interventions × 11 Benchmarks",
    };

    function show(mkey) {
      tabs.forEach((t) => t.classList.toggle("active", t.dataset.key === mkey));
      if (titleEl) titleEl.textContent = labels[mkey];
      const rows = D.stage2[mkey];
      const hasExtra = mkey === "U1-8B-MoT-SFT";
      const allConds = D.stage2Groups.flatMap((g) => g.conds);
      const groupStarts = new Set();
      let idx = 0;
      D.stage2Groups.forEach((g, gi) => {
        if (gi > 0) groupStarts.add(idx);
        idx += g.conds.length;
      });

      const cols = `148px 48px repeat(${allConds.length}, minmax(40px, 1fr))` + (hasExtra ? " 66px" : "");
      let html = `<div class="hm-scroll"><div class="hm hm-s2" style="grid-template-columns:${cols}">`;
      // Group header row
      html += `<div></div><div></div>`;
      D.stage2Groups.forEach((g, gi) => {
        html += `<div class="cat${gi ? " gap" : ""}" style="grid-column:span ${g.conds.length}">${g.label}</div>`;
      });
      if (hasExtra) html += `<div class="cat gap">Drawer</div>`;

      // Condition headers
      html += `<div></div><div class="cl">gen</div>`;
      allConds.forEach(([ck, clab], ci) => {
        html += `<div class="cl${groupStarts.has(ci) ? " gap" : ""}">${clab}</div>`;
      });
      if (hasExtra) html += `<div class="cl gap">vs. U1</div>`;

      // Rows
      rows.forEach((r) => {
        html += `<div class="rl">${r.label} <span style="color:var(--muted);font-weight:400;margin-left:4px;font-size:0.73rem">(${r.drawn})</span></div>`;
        html += `<div class="c ref" data-tt-title="${r.label} — gen (own image)" data-tt-val="${r.gen.toFixed(1)}%" data-tt-sub="${r.drawn}/${r.total} items drew an image">${Math.round(r.gen)}</div>`;
        allConds.forEach(([ck, clab], ci) => {
          const [v, st] = r.conds[ck];
          const g = groupStarts.has(ci) ? " gap" : "";
          const bold = (mkey === "ThinkMorph-7B" && st >= 2) ? " b" : "";
          const star = (mkey === "ThinkMorph-7B" ? (st === 1 ? "*" : "") : (st >= 1 ? "*" : ""));
          const sigNote = st >= 2 ? "Bonferroni-significant (paired McNemar)" : (st === 1 ? "p < 0.05 (paired McNemar)" : "not significant");
          html += `<div class="c${bold}${g}" style="${cellStyle(v, 25)}" data-tt-title="${r.label} · ${clab}" data-tt-val="${fmtDelta(v, 1)} pts vs. gen (${r.gen.toFixed(1)}%)" data-tt-sub="${r.drawn}/${r.total} drawn · ${sigNote}">${fmtDelta(v, 1)}${star}</div>`;
        });
        if (hasExtra) {
          const dv = r.diff_drawer;
          html += `<div class="c gap" style="${cellStyle(dv, 25)}" data-tt-title="Same Reader, Different Drawer (${r.label})" data-tt-val="U1-SFT − U1: ${fmtDelta(dv, 1)} pts" data-tt-sub="Identical understanding weights & pre-image CoT; none significant across 11 subsets">${fmtDelta(dv, 1)}</div>`;
        }
      });

      html += `</div></div>`;
      html += `<div class="hm-footer">${legendHTML(25, "Worse than own image (gen)", "Better than own image (gen)")}` +
        `<div style="font-size:0.78rem;color:var(--muted)">${mkey === "ThinkMorph-7B" ? "Bold: Bonferroni-significant · * p<0.05 (paired McNemar)" : "* p<0.05 (paired McNemar, uncorrected)"}</div></div>`;
      html += `<p class="hm-note">Paired prefix replay on items where the model drew an image (count in parentheses). Maze uses original prompt. ` +
        (hasExtra ? "Rightmost column compares U1-SFT vs. U1 gen: both share byte-identical understanding weights and identical pre-image CoT across all 2,346 paired items—swapping the entire drawing expert produces zero significant differences across all 11 benchmarks." :
          (mkey === "ThinkMorph-7B" ? "Only VSP Maze shows severe sensitivity across content removal, low denoising steps (2/5), input copy, mean image, and latent feedback; on other benchmarks, only 'Other Item' causes 7–11 pt drops on CV-Bench, ChartQA, and SAT." :
            "Removing the image (skip, knockout, black, gray, noise) barely moves accuracy on any benchmark; only replacing with another item's maze distracts the model.")) + `</p>`;

      target.innerHTML = html;
      bindTooltips(target);
    }

    tabs.forEach((t) => t.addEventListener("click", () => show(t.dataset.key)));
    show("ThinkMorph-7B");
  }

  // Oracle Heatmap + Readability Check Table
  function renderOracleAndReadcheck() {
    const oEl = document.getElementById("oracle-heatmap");
    if (oEl) {
      const cols = `260px 54px repeat(${D.oracleCols.length - 1}, minmax(54px, 1fr))`;
      let html = `<div class="hm-scroll"><div class="hm hm-oracle" style="grid-template-columns:${cols}">`;
      html += `<div></div>`;
      D.oracleCols.forEach((c, i) => {
        html += `<div class="cl${i === 6 ? " gap" : ""}">${c}</div>`;
      });
      D.oracleRows.forEach((row, ri) => {
        const sep = ri === 4 ? " sep" : "";
        html += `<div class="rl${sep}">${row.label}</div>`;
        const sigSet = new Set(row.sig);
        row.vals.forEach((v, i) => {
          const g = i === 6 ? " gap" : "";
          if (v === null || v === undefined) {
            html += `<div class="c na${sep}${g}">·</div>`;
          } else if (i === 0) {
            html += `<div class="c ref${sep}${g}" data-tt-title="${row.label}" data-tt-val="gen: ${v.toFixed(1)}%">${Math.round(v)}</div>`;
          } else {
            const star = sigSet.has(i) ? "*" : "";
            html += `<div class="c${sep}${g}" style="${cellStyle(v, 40)}" data-tt-title="${row.label} · ${D.oracleCols[i]}" data-tt-val="${fmtDelta(v, 1)} pts vs. gen${star ? " (p<0.05)" : ""}">${fmtDelta(v, 1)}${star}</div>`;
          }
        });
      });
      html += `</div></div>`;
      oEl.innerHTML = html;
      bindTooltips(oEl);
    }

    const rEl = document.getElementById("readcheck-tbody");
    if (rEl) {
      rEl.innerHTML = D.readcheckRows.map((r, i) => `
        <tr>
          <td><strong>${r.model}</strong></td>
          <td class="num">${r.vstar_crop}</td>
          <td class="num">${r.jigsaw_gt}</td>
          <td class="num">${r.jigsaw_wrong}</td>
          <td class="num">${r.maze_none}</td>
          <td class="num">${i === 0 ? `<strong>${r.maze_gt}</strong>` : r.maze_gt}</td>
          <td class="num">${r.maze_wrong}</td>
          <td class="num">${i === 0 ? `<strong>${r.copy_rate}</strong>` : r.copy_rate}</td>
        </tr>
      `).join("");
    }
  }

  // Stage 2 Mechanism: 28-layer knockout strip
  function renderLayerStrip() {
    const el = document.getElementById("layer-strip");
    if (!el) return;
    let html = "";
    for (let i = 0; i < 28; i++) {
      const hot = i >= 16 && i <= 20;
      html += `<div class="lcell${hot ? " hot" : ""}" data-tt-title="Transformer Layer ${i}" data-tt-val="${hot ? "Critical Readout Window (L16–20)" : "Minimal Impact"}" data-tt-sub="${hot ? "Masking image KV drops Maze 35.8 → 24.3 (ViT-only mask: 25.3); VAE-only mask stays 34–36" : "Masking other 4-layer windows keeps Maze at 32–36"}">${i}</div>`;
    }
    el.innerHTML = html;
    bindTooltips(el);
  }

  // Stage 3 Training Ablations Tabs
  function initStage3() {
    const tabs = document.querySelectorAll("#stage3-tabs .tab-btn");
    const titleEl = document.getElementById("stage3-title");
    function show(mode) {
      tabs.forEach((t) => t.classList.toggle("active", t.dataset.key === mode));
      const cfg = D.stage3[mode];
      if (titleEl) titleEl.textContent = cfg.title;
      renderHeat30("stage3-heatmap", cfg, {
        scale: 25,
        lw: 230,
        lo: "Lower than reference",
        hi: "Higher than reference",
      });
    }
    tabs.forEach((t) => t.addEventListener("click", () => show(t.dataset.key)));
    show("standard");
  }

  // Q4 SFT Diagnostic core-11 compact heatmap
  function renderSFTCore11(targetId, rows) {
    const el = document.getElementById(targetId);
    if (!el) return;
    const core11 = [
      ["VSP_maze", "Maze"], ["BLINK_Jigsaw", "Jigsaw"], ["VisPuzzle", "VisPz"],
      ["CV-Bench-2D", "CV2D"], ["CV-Bench-3D", "CV3D"], ["SAT_circular", "SAT"],
      ["MMVP", "MMVP"], ["VStarBench", "V*"], ["BLINK", "BLINK"],
      ["ChartQA_h_bar", "ChQ-H"], ["ChartQA_v_bar", "ChQ-V"],
    ];
    const cols = `180px repeat(11, minmax(36px, 1fr)) 52px`;
    let html = `<div class="hm-scroll"><div class="hm hm-core11" style="grid-template-columns:${cols}">`;
    html += `<div></div>`;
    core11.forEach(([, n]) => { html += `<div class="cl">${n}</div>`; });
    html += `<div class="cl gap">Avg</div>`;

    rows.forEach((row) => {
      const sep = row.sep ? " sep" : "";
      html += `<div class="rl${sep}">${row.label}</div>`;
      const got = [];
      core11.forEach(([id, n]) => {
        const v = row.vals[id];
        if (v === null || v === undefined) {
          html += `<div class="c na${sep}">·</div>`;
        } else {
          got.push(v);
          if (row.kind === "abs") {
            html += `<div class="c ref${sep}" data-tt-title="${n}" data-tt-val="${v.toFixed(1)}%">${Math.round(v)}</div>`;
          } else {
            html += `<div class="c${sep}" style="${cellStyle(v, 25)}" data-tt-title="${n}" data-tt-val="${fmtDelta(v, 1)} pts">${fmtDelta(v, 0)}</div>`;
          }
        }
      });
      const m = got.reduce((a, b) => a + b, 0) / got.length;
      if (row.kind === "abs") {
        html += `<div class="c ref b gap${sep}">${m.toFixed(1)}</div>`;
      } else {
        html += `<div class="c b gap${sep}" style="${cellStyle(m, 25)}">${fmtDelta(m, 1)}</div>`;
      }
    });
    html += `</div></div>`;
    el.innerHTML = html;
    bindTooltips(el);
  }

  // Copy BibTeX button
  function initCopy() {
    const btn = document.getElementById("copy-bib");
    const pre = document.getElementById("bib-code");
    if (!btn || !pre) return;
    btn.addEventListener("click", () => {
      navigator.clipboard.writeText(pre.textContent.trim()).then(() => {
        btn.textContent = "Copied!";
        setTimeout(() => { btn.textContent = "Copy BibTeX"; }, 1800);
      });
    });
  }

  renderBenchmarkGrid();
  initStage1();
  renderStage1CategoryBars();
  initStage2();
  renderOracleAndReadcheck();
  renderLayerStrip();
  initStage3();
  renderSFTCore11("showo2-hm", D.sftDiagnostic.showo2.rows);
  renderSFTCore11("vilau-hm", D.sftDiagnostic.vilau.rows);
  initCopy();
})();

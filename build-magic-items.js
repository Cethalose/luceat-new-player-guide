#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const SOURCE = path.resolve(__dirname, "../Luceat/data/systems/dnd-5e-srd-5.1/magic-items.json");
const TARGET = path.resolve(__dirname, "magic-items.html");

const CATEGORY_LABELS = {
    "wondrous-items": "Wondrous Item",
    potion: "Potion",
    ring: "Ring",
    weapon: "Weapon",
    armor: "Armor & Shield",
    wand: "Wand",
    staff: "Staff",
    scroll: "Scroll",
    rod: "Rod",
    ammunition: "Ammunition"
};

function esc(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function buildPage() {
    const items = JSON.parse(fs.readFileSync(SOURCE, "utf8"));
    items.sort((a, b) => a.name.localeCompare(b.name, "en"));

    const cards = items.map(item => {
        const catLabel = CATEGORY_LABELS[item.category] || item.category;
        const raritySlug = String(item.rarity || "Common").toLowerCase().replace(/\s+/g, "-");
        const attuneNote = item.requiresAttunement
            ? `<span class="attune-tag">✦ ${esc(item.attunementRequirement?.raw || "Requires attunement")}</span>`
            : "";
        const chargesNote = item.charges
            ? `<span>${item.charges.max} charges (${item.charges.recharge === "none" ? "no recharge" : item.charges.recharge === "full" ? "full at dawn" : `${item.charges.recharge} at dawn`})</span>`
            : "";
        const valText = item.valueGp > 0 ? `${item.valueGp.toLocaleString("en-US")} gp` : "Varies";
        const tier = item.rarityTier < 0 ? 99 : item.rarityTier;
        const desc = esc(item.summary || item.description || "");
        const fullDesc = item.description && item.description !== item.summary
            ? `<details class="mi-more"><summary>Full SRD rules</summary><p>${esc(item.description).replace(/\n\n/g, "</p><p>")}</p></details>`
            : "";

        return `    <article id="${esc(item.id)}" data-kind="${esc(item.category)}" data-rarity="${esc(raritySlug)}" data-tier="${tier}" data-attune="${item.requiresAttunement ? "true" : "false"}" data-name="${esc(item.name)}" data-value="${item.valueGp || 0}">
      <small>${esc(catLabel)} · <span class="mi-rarity mi-r-${esc(raritySlug)}">${esc(item.rarity)}</span></small>
      <h3>${esc(item.name)}</h3>
      <b><code>${esc(item.id)}</code></b>
      ${attuneNote}
      <p>${desc}</p>
      ${fullDesc}
      <footer>${esc(valText)}${chargesNote}</footer>
    </article>`;
    }).join("\n");

    const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Magic Items | Luceat New Player’s Guide</title>
    <meta name="description" content="Browse all 362 standard D&D 5e SRD 5.1 magic items in Luceat — weapons, armor, potions, rings, rods, scrolls, staves, wands, and wondrous items.">
    <link rel="stylesheet" href="styles.css">
    <link rel="stylesheet" href="world.css">
    <link rel="stylesheet" href="equipment.css">
    <link rel="icon" href="art/star.svg">
    <style>
      .mi-rarity { font-weight: 600; }
      .mi-r-common { color: #cbd5e1; }
      .mi-r-uncommon { color: #86efac; }
      .mi-r-rare { color: #93c5fd; }
      .mi-r-very-rare { color: #d8b4fe; }
      .mi-r-legendary { color: #fcd34d; }
      .mi-r-artifact { color: #fda4af; }
      .attune-tag { display: inline-block; font-size: 0.78rem; color: #e9d5ff; background: rgba(167, 139, 250, 0.14); border: 1px solid rgba(167, 139, 250, 0.35); border-radius: 999px; padding: 2px 8px; margin: 4px 0 6px; }
      .mi-more { margin-top: 6px; font-size: 0.88rem; }
      .mi-more summary { cursor: pointer; color: var(--gold, #e5c07b); font-weight: 600; }
      .mi-more p { margin: 6px 0 0; }
    </style>
    <script defer src="magic-items.js"></script>
  </head>
  <body><a class="skip" href="#content">Skip to content</a>
<nav class="mast" aria-label="Main"><div class="shell"><a class="logo" href="index.html"><img src="art/star.svg" width="58" height="46" alt="">LUCEAT</a><div class="modules"><a href="index.html">Guide</a><a href="classes.html">Classes</a><a href="spells.html">Spellbook</a><a href="progression.html">Progression</a><a href="equipment.html">Equipment</a><a href="magic-items.html" aria-current="page">Magic Items</a></div><a class="search" aria-label="Search magic items" href="#browse"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg></a></div></nav>
<header class="vista guide short" id="content">
  <img fetchpriority="high" src="art/wizard.webp" alt="A spellcaster inspects arcane relics and enchanted gear.">
  <div class="shell"><div class="intro">
    <div class="kicker">Luceat &nbsp; / &nbsp; Field guide</div>
    <h1>Magic Items</h1><div class="rule" aria-hidden="true">✦</div>
    <p>All ${items.length} standard D&amp;D 5e SRD 5.1 magic items — enchanted blades, protective rings, potions, wands, staves, and wondrous relics.</p>
    <a class="gold" href="#browse">Browse magic items &nbsp; →</a>
  </div></div>
</header>
<main class="shell" id="browse">
  <div class="row"><h2>The arcane vault</h2><a href="#rules">Magic item rules ↓</a></div>
  <p class="section-intro">Filter by category, rarity, or attunement requirement. Every item below is playable in Luceat with real attunement slots, passive bonuses, charges, dawn recharge, and one-click or chat activation.</p>
  <div class="tools" hidden>
    <label>Search magic items<input type="search" id="find" placeholder="Try flame tongue, bag of holding, healing"></label>
    <label>Category<select id="kind">
      <option value="">All categories</option>
      <option value="wondrous-items">Wondrous Items</option>
      <option value="potion">Potions</option>
      <option value="ring">Rings</option>
      <option value="weapon">Weapons</option>
      <option value="armor">Armor &amp; Shields</option>
      <option value="wand">Wands</option>
      <option value="staff">Staves</option>
      <option value="scroll">Scrolls</option>
      <option value="rod">Rods</option>
      <option value="ammunition">Ammunition</option>
    </select></label>
    <label>Rarity<select id="rarity">
      <option value="">All rarities</option>
      <option value="common">Common</option>
      <option value="uncommon">Uncommon</option>
      <option value="rare">Rare</option>
      <option value="very-rare">Very Rare</option>
      <option value="legendary">Legendary</option>
      <option value="artifact">Artifact</option>
      <option value="varies">Varies</option>
    </select></label>
    <label>Attunement<select id="attune">
      <option value="">Any</option>
      <option value="yes">Requires attunement</option>
      <option value="no">No attunement</option>
    </select></label>
    <label>Order by<select id="sort"><option value="name">Name</option><option value="rarity">Rarity</option><option value="value">Base value</option></select></label>
    <button type="button" id="clear">Reset</button>
    <output id="count" aria-live="polite"></output>
  </div>
  <div id="magic-grid" class="gear-grid">
${cards}
  </div>

  <section id="rules" style="margin-top:3rem">
    <h2>Using Magic Items in Luceat</h2>
    <ul>
      <li><strong>Attunement (3 slots; Artificers 4 / 5 / 6):</strong> Items marked <em>Requires attunement</em> must be attuned before their magical properties activate. Click any item in your <strong>Pack</strong> tab to press <strong>✦ Attune</strong>, or type <code>I attune to the Ring of Protection</code> in chat. Artificers expand their limit at levels 10 (4), 14 (5, plus <em>Magic Item Savant</em> bypassing class/race/spell prerequisites), and 18 (6).</li>
      <li><strong>Equipping &amp; Wearing:</strong> Magic weapons, shields, and armor equip into your <strong>Main Hand</strong>, <strong>Off Hand</strong>, and <strong>Armor</strong> slots. Rings, cloaks, boots, amulets, and other wondrous gear are tracked as <strong>Worn</strong> in your Equipped section.</li>
      <li><strong>Charges &amp; Dawn Recharge:</strong> Wands, staves, rods, and charged relics track remaining charges in your Pack. Crossing dawn (06:00) automatically rolls each item’s recharge dice and expires timed potion buffs. Spending the final charge on fragile wands/staves rolls the standard 5e d20 check (destroyed on a natural 1).</li>
      <li><strong>Finding Magic Gear:</strong> Earn rarity-scaled magic items from Rank 7 and higher <strong>Adventurers’ Guild</strong> contracts, discover hidden relics while searching ruins, shrines, barrows, and caves on the <strong>5-ft tactical map</strong>, or buy <em>Potions of Healing</em> and <em>Potions of Greater Healing</em> at Town Herbalists.</li>
    </ul>
  </section>
</main>
<footer class="foot"><div class="shell"><p>Luceat New Player’s Guide · D&amp;D 5e SRD 5.1 (CC BY 4.0) · <a href="NOTICE.md">Notices</a></p></div></footer>
</body>
</html>
`;

    fs.writeFileSync(TARGET, html, "utf8");
    console.log(`Generated ${TARGET} with ${items.length} magic items.`);
}

buildPage();

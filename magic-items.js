"use strict";

const grid = document.querySelector("#magic-grid");
const items = Array.from(grid.children);
const find = document.querySelector("#find");
const kind = document.querySelector("#kind");
const rarity = document.querySelector("#rarity");
const attune = document.querySelector("#attune");
const sort = document.querySelector("#sort");
const count = document.querySelector("#count");

function normalize(text) {
    return text.toLowerCase().replace(/['’]/g, "").replace(/[-_]/g, " ");
}
const keywords = new Map(items.map(item => [item, normalize(item.id + " " + item.textContent)]));

function filterMagicItems() {
    const raw = find.value.trim();
    const terms = raw ? normalize(raw).split(/\s+/) : [];
    let matches = 0;
    for (const item of items) {
        const text = keywords.get(item);
        const okKind = !kind.value || item.dataset.kind === kind.value;
        const okRarity = !rarity.value || item.dataset.rarity === rarity.value;
        const okAttune = !attune.value ||
            (attune.value === "yes" && item.dataset.attune === "true") ||
            (attune.value === "no" && item.dataset.attune === "false");
        const okTerms = !terms.length || terms.every(term => text.includes(term));
        item.hidden = !(okKind && okRarity && okAttune && okTerms);
        if (!item.hidden) matches++;
    }
    count.textContent = matches ? `${matches} of ${items.length} magic items` :
        "No matching magic items. Try fewer words or reset the filters.";
}

function orderMagicItems() {
    items.sort((a, b) => {
        if (sort.value === "rarity") {
            const diff = Number(a.dataset.tier) - Number(b.dataset.tier);
            if (diff) return diff;
        } else if (sort.value === "value") {
            const av = Number(a.dataset.value) || Infinity;
            const bv = Number(b.dataset.value) || Infinity;
            if (av !== bv) return av - bv;
        }
        return a.dataset.name.localeCompare(b.dataset.name, "en");
    });
    grid.replaceChildren(...items);
}

find.addEventListener("input", filterMagicItems);
kind.addEventListener("change", filterMagicItems);
rarity.addEventListener("change", filterMagicItems);
attune.addEventListener("change", filterMagicItems);
sort.addEventListener("change", orderMagicItems);
document.querySelector("#clear").addEventListener("click", () => {
    find.value = kind.value = rarity.value = attune.value = "";
    sort.value = "name";
    orderMagicItems();
    filterMagicItems();
    find.focus();
});

document.querySelector(".tools").hidden = false;
orderMagicItems();
filterMagicItems();

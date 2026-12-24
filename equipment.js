"use strict";

const gear = document.querySelector("#gear");
const items = Array.from(gear.children);
const find = document.querySelector("#find");
const kind = document.querySelector("#kind");
const sort = document.querySelector("#sort");
const count = document.querySelector("#count");

// Treat an item ID and a typed name with spaces or apostrophes alike.
function normalize(text) {
    return text.toLowerCase().replace(/['’]/g, "").replace(/[-_]/g, " ");
}
const keywords = new Map(items.map(item => [item, normalize(item.id + " " + item.textContent)]));

function filterEquipment() {
    const terms = normalize(find.value.trim()).split(/\s+/);
    let matches = 0;
    for (const item of items) {
        const text = keywords.get(item);
        item.hidden = (kind.value && kind.value !== item.dataset.kind) ||
            !terms.every(term => text.includes(term));
        if (!item.hidden) matches++;
    }
    count.textContent = matches ? `${matches} of ${items.length} items` :
        "No matching items. Try fewer words or reset the filters.";
}

function numeric(item, field) {
    // Sundries without individual prices or weights sort after measured goods.
    return item.dataset[field] === "" ? Infinity : Number(item.dataset[field]);
}

function orderEquipment() {
    items.sort((a,b) => {
        const field = sort.value;
        const diff = field === "name" ? 0 : numeric(a, field) - numeric(b, field);
        return diff || a.dataset.name.localeCompare(b.dataset.name, "en");
    });
    gear.replaceChildren(...items);
}

find.addEventListener("input", filterEquipment);
kind.addEventListener("change", filterEquipment);
sort.addEventListener("change", orderEquipment);
document.querySelector("#clear").addEventListener("click", () => {
    find.value = kind.value = "";
    sort.value = "name";
    orderEquipment();
    filterEquipment();
    find.focus();
});

document.querySelector(".tools").hidden = false;
orderEquipment();
filterEquipment();

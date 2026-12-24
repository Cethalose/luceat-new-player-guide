"use strict";

const gear = document.querySelector("#gear");
const items = Array.from(gear.children);
const find = document.querySelector("#find");
const kind = document.querySelector("#kind");
const sort = document.querySelector("#sort");
const count = document.querySelector("#count");

function filterEquipment() {
    const terms = find.value.trim().toLowerCase().split(/\s+/);
    let matches = 0;
    for (const item of items) {
        const text = item.textContent.toLowerCase();
        item.hidden = (kind.value && kind.value !== item.dataset.kind) ||
            !terms.every(term => text.includes(term));
        if (!item.hidden) matches++;
    }
    count.textContent = matches ? `${matches} of ${items.length} items` :
        "No matching items. Try fewer words or reset the filters.";
}

function orderEquipment() {
    items.sort((a,b) => {
        const field = sort.value;
        const diff = field === "name" ? 0 : Number(a.dataset[field]) - Number(b.dataset[field]);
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

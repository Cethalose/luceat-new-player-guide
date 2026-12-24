"""Refresh the static equipment cards from a local Luceat items.json."""
from html import escape
import json
from pathlib import Path
import sys

def times(seconds):
    return f"{seconds // 60} min" if seconds >= 60 else f"{seconds} sec"


def describe(item, catalogue):
    kind = item["type"]
    if kind == "weapon":
        w = item["weapon"]
        props = w["properties"]
        label = w["category"] + (" ranged" if "ranged" in props else " melee")
        damage = w["damage"]
        if "versatileDamage" in w:
            damage += " / " + w["versatileDamage"]
        stat = damage + " " + w["damageType"] if damage != "0" else "Restrains instead of dealing damage"
        notes = [p.capitalize() for p in props if p not in ("ranged", "ammunition", "special")]
        if "range" in w:
            notes.append("{normal}/{long} ft".format(**w["range"]))
        if "ammunitionId" in w:
            notes.append(catalogue[w["ammunitionId"]]["name"])
        if item["id"] == "lance":
            notes.append("Two hands on foot, disadvantage within 5 ft")
        if item["id"] == "net":
            notes.append("Large or smaller creatures with a solid form only")
        return label, stat, notes
    if kind == "ammunition":
        weapons = [i["name"] for i in catalogue.values() if i.get("weapon", {}).get("ammunitionId") == item["id"]]
        return "Ammunition", f'Bundle of {item["bundleSize"]}', sorted(weapons)
    a = item["armor"]
    if kind == "shield":
        return "Shield", f'+{a["armorClassBonus"]} AC', ["One hand", "One action to put on or remove"]
    stat = f'AC {a["baseArmorClass"]}'
    if a["allowsDexterityModifier"]:
        stat += " + Dex"
    if "maxDexterityModifier" in a:
        stat += f' (max +{a["maxDexterityModifier"]})'
    notes = []
    if a["strengthRequirement"]:
        notes.append(f'Str {a["strengthRequirement"]}')
    if a["stealthDisadvantage"]:
        notes.append("Stealth disadvantage")
    notes.append(f'Put on in {times(a["donSeconds"])}, remove in {times(a["doffSeconds"])}')
    return a["category"] + " armor", stat, notes


def card(item, catalogue):
    label, stat, notes = describe(item, catalogue)
    kind = "armor" if item["type"] == "shield" else item["type"]
    name = escape(item["name"])
    price, weight = item["valueGp"], item["weightLb"]
    coin = f"{price:,} gp" if price >= 1 else f"{price*10:g} sp"
    if price < 0.1:
        coin = f"{price*100:g} cp"
    mass = f"{weight} lb" if weight else "Negligible weight"
    detail = " · ".join(notes) or "No special properties"
    return f'''    <article id="{escape(item["id"])}" data-kind="{kind}" data-name="{name}" data-price="{price}" data-weight="{weight}">
      <small>{escape(label)}</small>
      <h3>{name}</h3>
      <b>{escape(stat)}</b>
      <p>{escape(detail)}</p>
      <footer>{coin}<span>{mass}</span></footer>
    </article>'''


if __name__ == "__main__":
    catalogue = {i["id"]: i for i in json.loads(Path(sys.argv[1]).read_text(encoding="utf8"))
                 if i["type"] in ("armor", "weapon", "shield", "ammunition") and "valueGp" in i}
    if len(catalogue) != 54:
        raise ValueError("Review the I1 catalogue before changing its scope.")
    path = Path(__file__).with_name("equipment.html")
    head, rest = path.read_text(encoding="utf8").split("<!-- catalogue -->\n")
    _, tail = rest.split("<!-- end catalogue -->")
    cards = [card(item, catalogue) for item in sorted(catalogue.values(), key=lambda i: i["name"])]
    path.write_text(head + "<!-- catalogue -->\n" + "\n".join(cards) + "\n<!-- end catalogue -->" + tail, encoding="utf8")

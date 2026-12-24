"""Refresh the static equipment cards from a local Luceat items.json."""
from html import escape
import json
from pathlib import Path
import sys

def times(seconds):
    return f"{seconds // 60} min" if seconds >= 60 else f"{seconds} sec"


def title(key):
    return key.replace("-", " ").capitalize()


def field_gear(item):
    kind = item["type"]
    label = {
        "container": "Container",
        "pack": "Equipment pack",
        "tool": "Tool",
        "spellcasting-focus": "Spellcasting focus",
        "adventuring-gear": "Adventuring gear",
    }[kind]
    notes = []
    cap = item.get("capacity", {})
    if "weightLb" in cap:
        notes.append(f'{cap["weightLb"]} lb capacity')
    if "cubicFeet" in cap:
        notes.append(f'{cap["cubicFeet"]} ft³')
    if "liquidPints" in cap:
        pints = cap['liquidPints']
        notes.append(f'{pints} pint' if pints <= 1 else f'{pints} pints')
    if "units" in cap:
        options = []
        for key in cap['accepts']:
            amount = cap['parchmentUnits'] if key == 'parchment' else cap['units']
            options.append(f'{amount} {key.replace("-", " ")}')
        notes.append(" or ".join(options))
    if item.get("charges"):
        notes.append(f'{item["charges"]} uses')
    if item.get("unitsPerBundle", 1) > 1:
        notes.append(f'Bundle of {item["unitsPerBundle"]}')
    if item.get("magical"):
        notes.append("Magical")
    if item.get("toolGroup") and item["toolGroup"] != item["id"]:
        notes.append(title(item["toolGroup"]))
    if kind == "pack":
        notes.append(f'{len(item["contents"])} kinds of gear')
    return label, " · ".join(notes), [item["rules"]] if item.get("rules") else []


def contents(item, catalogue):
    if not item.get("contents"):
        return ""
    rows = []
    for entry in item["contents"]:
        part = catalogue[entry["id"]]
        quantity = entry["quantity"]
        rows.append(f'<li>{quantity} × {escape(part["name"])}</li>')
    return '<details><summary>Inside the pack</summary><ul>' + "".join(rows) + "</ul></details>"


def describe(item, catalogue):
    if item.get("i2"):
        return field_gear(item)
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
    if price is None:
        coin, mass = "Pack only", "Weight unlisted"
        price, weight = "", ""
    else:
        coin = f"{price:,} gp" if price >= 1 else f"{price*10:g} sp"
        if price < 0.1:
            coin = f"{price*100:g} cp"
        mass = f"{weight:g} lb" if weight else "Negligible weight"
    detail = " · ".join(notes)
    if not detail and kind == "weapon":
        detail = "No special properties"
    if item.get("i2"):
        stat = f'<code>{escape(item["id"])}</code>' + (f'<br>{escape(stat)}' if stat else "")
    else:
        stat = escape(stat)
    return f'''    <article id="{escape(item["id"])}" data-kind="{kind}" data-name="{name}" data-price="{price}" data-weight="{weight}">
      <small>{escape(label)}</small>
      <h3>{name}</h3>
      <b>{stat}</b>
      <p>{escape(detail)}</p>{contents(item, catalogue)}
      <footer>{coin}<span>{mass}</span></footer>
    </article>'''


if __name__ == "__main__":
    catalogue = {i["id"]: i for i in json.loads(Path(sys.argv[1]).read_text(encoding="utf8"))
                 if i.get("i2") or (i["type"] in ("armor", "weapon", "shield", "ammunition") and "valueGp" in i)}
    if len(catalogue) != 198:
        raise ValueError("Review the I1 and I2 catalogue scope.")
    path = Path(__file__).with_name("equipment.html")
    head, rest = path.read_text(encoding="utf8").split("<!-- catalogue -->\n")
    _, tail = rest.split("<!-- end catalogue -->")
    cards = [card(item, catalogue) for item in sorted(catalogue.values(), key=lambda i: i["name"])]
    path.write_text(head + "<!-- catalogue -->\n" + "\n".join(cards) + "\n<!-- end catalogue -->" + tail, encoding="utf8")

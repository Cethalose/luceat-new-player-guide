"use strict";
(() => {
    const hero = document.querySelector("#spotlight");
    const cards = [...document.querySelectorAll(".gallery a[data-motto]")];
    const slides = cards.map(card => ({
        id: card.className.slice("theme-".length),
        name: card.querySelector("h3").textContent,
        href: card.getAttribute("href"),
        alt: card.dataset.portraitAlt,
        motto: card.dataset.motto
    }));
    // Keep the static first slide for readers without JavaScript.
    slides.unshift(slides.splice(slides.findIndex(s => s.id === "wizard"), 1)[0]);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const controls = hero.querySelector(".spot-controls");
    const toggle = controls.querySelector("#rotate");
    const link = hero.querySelector(".gold");
    const title = hero.querySelector("h1");
    const requested = new URLSearchParams(location.search).get("class") || location.hash.slice(1);
    const direct = slides.findIndex(s => s.id === requested);
    let current = Math.max(0, direct);
    let rotating = direct < 0 && !reduced.matches;
    let timer;
    let revision = 0;

    function schedule() {
        clearTimeout(timer);
        toggle.textContent = rotating ? "Pause" : "Resume";
        title.setAttribute("aria-live", rotating ? "off" : "polite");
        if (!rotating || document.hidden || link.matches(":hover, :focus")) return;
        timer = setTimeout(() => show(current + 1), 7000);
    }

    function show(index) {
        current = (index + slides.length) % slides.length;
        const slide = slides[current];
        const version = ++revision;
        const art = new Image();
        art.alt = slide.alt;
        art.onload = () => {
            if (version !== revision) return;
            hero.querySelector("img").replaceWith(art);
            hero.className = "vista portrait theme-" + slide.id;
            hero.querySelector(".kicker span").textContent =
                String(current + 1).padStart(2, "0") + " of " + slides.length;
            title.textContent = slide.name;
            hero.querySelector("p").textContent = slide.motto;
            link.href = slide.href;
            link.textContent = "Explore " + slide.name + "  →";
        };
        art.src = "art/" + slide.id + ".webp";
        schedule();
    }

    controls.hidden = false;
    for (const button of controls.querySelectorAll("[data-step]")) {
        button.addEventListener("click", () => {
            rotating = false;
            show(current + Number(button.dataset.step));
        });
    }
    toggle.addEventListener("click", () => {
        rotating = !rotating;
        schedule();
    });
    for (const event of ["pointerenter", "pointerleave", "focus", "blur"]) {
        link.addEventListener(event, schedule);
    }
    document.addEventListener("visibilitychange", schedule);
    reduced.addEventListener("change", () => {
        if (reduced.matches) rotating = false;
        schedule();
    });
    if (current) show(current);
    else schedule();
})();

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

    const copy = hero.querySelectorAll(".intro > :not(.spot-controls)");
    let effects = [];
    function finishTransition() {
        for (const effect of effects) {
            if (effect.playState === "running") effect.finish();
        }
        effects = [];
        hero.querySelector("img[aria-hidden]")?.remove();
    }

    function show(index, animate = true) {
        current = (index + slides.length) % slides.length;
        const slide = slides[current];
        const version = ++revision;
        const art = new Image();
        art.alt = slide.alt;
        art.onload = async () => {
            // Decode before starting the clock so slow devices see the whole fade.
            if (art.decode) await art.decode().catch(() => {});
            if (version !== revision) return;
            finishTransition();
            const previous = hero.querySelector("img");
            if (animate && !reduced.matches && art.animate) {
                // Keep the old portrait opaque underneath until the new one covers it.
                previous.setAttribute("aria-hidden", "true");
                previous.after(art);
                const fade = art.animate([
                    {opacity:0, transform:"translateX(4%)"},
                    {opacity:1, transform:"translateX(0)"}
                ], {duration:1500, easing:"ease-in-out"});
                fade.finished.then(() => previous.remove());
                const outgoing = Array.from(copy, el => el.animate(
                    [{opacity:1}, {opacity:0}], {duration:400, fill:"forwards"}
                ));
                effects = [fade, ...outgoing];
                await outgoing[0].finished;
                for (const effect of outgoing) effect.cancel();
            } else {
                previous.replaceWith(art);
            }
            if (version !== revision) return;

            hero.className = "vista portrait theme-" + slide.id;
            hero.querySelector(".kicker span").textContent =
                String(current + 1).padStart(2, "0") + " of " + slides.length;
            title.textContent = slide.name;
            hero.querySelector("p").textContent = slide.motto;
            link.href = slide.href;
            link.textContent = "Explore " + slide.name + "  →";
            if (animate && !reduced.matches && art.animate) {
                effects.push(...Array.from(copy, el => el.animate([
                    {opacity:0, translate:"0 18px"}, {opacity:1, translate:"0 0"}
                ], {duration:850, easing:"ease-out"})));
            }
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
        if (reduced.matches) { rotating = false; finishTransition(); }
        schedule();
    });
    if (current) show(current, false);
    else schedule();
})();

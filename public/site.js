// Progressive enhancement: without this file (or with reduced motion) every demo shows its finished state.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.documentElement.classList.add("js");

  const restart = (el, cls) => {
    el.classList.remove(cls);
    void el.offsetWidth; // Flush styles so the animations start over.
    el.classList.add(cls);
  };

  addEventListener("DOMContentLoaded", () => {
    const wide = matchMedia("(min-width: 901px)");
    const says = [...document.querySelectorAll(".say")];
    const scenes = says.map((say) => say.nextElementSibling);
    const tabs = [...document.querySelectorAll("[data-step]")];

    const mark = (index) => {
      says.forEach((say, i) => say.classList.toggle("on", i === index));
      scenes.forEach((scene, i) => scene.classList.toggle("on", i === index));
      tabs.forEach((tab, i) => {
        tab.classList.toggle("past", i < index);
        if (i === index) tab.setAttribute("aria-current", "step");
        else tab.removeAttribute("aria-current");
      });
    };
    mark(0);

    // Wide screens: the step crossing the middle of the viewport drives the pinned scene.
    const middle = new IntersectionObserver(
      (entries) => {
        if (!wide.matches) return;
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const index = says.indexOf(e.target);
          mark(index);
          scenes[index].classList.add("play");
        }
      },
      { rootMargin: "-48% 0px -48% 0px" },
    );
    says.forEach((say) => middle.observe(say));

    // Command line demo: runs through once, then each line can be run by hand.
    let timers = [];
    const run = (demo, index) => {
      demo.querySelectorAll(".term li").forEach((li, i) => li.classList.toggle("on", i === index));
      demo.querySelectorAll(".mirror li")[index].classList.add("on");
    };

    const seen = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          // On wide screens later scenes wait for their step; the first is on screen before its step reaches the middle.
          if (!isIntersecting || (wide.matches && target.classList.contains("scene") && target !== scenes[0])) continue;
          target.classList.add("play");
          if (target.hasAttribute("data-cli")) timers = [0, 1, 2, 3].map((i) => setTimeout(run, 300 + i * 900, target, i));
          seen.unobserve(target);
        }
      },
      { threshold: 0.4 },
    );
    document.querySelectorAll("[data-play]").forEach((el) => seen.observe(el));

    document.addEventListener("click", (event) => {
      const step = event.target.closest("[data-step]");
      if (step) return says[Number(step.dataset.step)].scrollIntoView({ block: "center" });
      const command = event.target.closest("[data-run]");
      if (command) {
        timers.forEach(clearTimeout);
        const demo = command.closest("[data-cli]");
        const index = Number(command.dataset.run);
        restart(demo.querySelectorAll(".mirror li")[index], "on");
        run(demo, index);
        return;
      }
      const target = event.target.closest(".replay")?.closest("[data-replay]");
      if (!target) return;
      if (!target.classList.contains("demo")) return restart(target, "play");
      for (const animation of target.getAnimations({ subtree: true })) {
        animation.currentTime = 0;
        animation.play();
      }
    });

    // Replay a feature drawing when the pointer returns to it.
    document.querySelectorAll(".features li").forEach((li) =>
      li.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "mouse") restart(li, "play");
      }),
    );
  });
}

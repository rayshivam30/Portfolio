(() => {
  "use strict";

  const root = document.documentElement;
  const themeToggle = document.querySelector("#theme-toggle");
  function updateThemeLabel() {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    themeToggle.setAttribute("aria-label", "Switch to " + next + " mode");
  }
  updateThemeLabel();
  themeToggle.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    updateThemeLabel();
    try { localStorage.setItem("portfolio-theme", root.dataset.theme); } catch {}
  });
  document.querySelector("#year").textContent = new Date().getFullYear();

  const menu = document.querySelector("#navigation");
  const toggle = document.querySelector("#menu-toggle");
  const navLinks = [...menu.querySelectorAll("a")];
  const sections = navLinks.map(link => document.querySelector(link.hash));

  function setMenu(open) {
    menu.classList.toggle("expanded", open);
    toggle.setAttribute("aria-expanded", String(open));
    if (open) navLinks[0].focus();
  }
  toggle.addEventListener("click", () => setMenu(!menu.classList.contains("expanded")));
  document.addEventListener("click", event => {
    if (!toggle.contains(event.target)) setMenu(false);
  });
  document.addEventListener("focusin", event => {
    if (!menu.contains(event.target) && !toggle.contains(event.target)) setMenu(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.classList.contains("expanded")) {
      setMenu(false);
      toggle.focus();
    }
  });
  window.matchMedia("(max-width: 800px)").addEventListener("change", () => setMenu(false));

  // Use the requested section when About and Contact both fit on the last screen.
  let current = -1;
  function highlightSection() {
    const marker = Math.max(window.innerHeight * .3, 115);
    let index = sections.findLastIndex(section => section.getBoundingClientRect().top <= marker);
    if (window.innerHeight + scrollY >= root.scrollHeight - 2) {
      index = location.hash === "#about" ? 2 : 3;
    }
    if (index === current) return;
    current = index;
    navLinks.forEach((link, i) => {
      if (i === index) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  window.addEventListener("scroll", highlightSection, { passive: true });
  window.addEventListener("resize", highlightSection);
  window.addEventListener("hashchange", highlightSection);
  highlightSection();

  const terminal = document.querySelector("#terminal");
  const viewer = document.querySelector("#project-dialog");
  for (const dialog of [terminal, viewer]) {
    dialog.querySelector(".dismiss").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  }

  function openTerminal() {
    setMenu(false);
    terminal.showModal();
    document.querySelector("#command").focus();
  }
  document.querySelector("#computer").addEventListener("click", openTerminal);
  document.querySelector(".terminal-link").addEventListener("click", openTerminal);
  document.addEventListener("keydown", event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k" && !viewer.open) {
      event.preventDefault();
      if (terminal.open) terminal.close();
      else openTerminal();
    }
  });
  if (navigator.platform.includes("Mac")) document.querySelector("kbd").textContent = "⌘ K";

  function makeGallery(gallery) {
    const slides = [...gallery.querySelectorAll("a")];
    const controls = document.createElement("div");
    controls.className = "gallery-controls";
    const caption = document.createElement("span");
    caption.setAttribute("aria-live", "polite");
    const photo = new Image();
    const fullSize = slides[0].cloneNode(false);
    fullSize.append(photo);
    fullSize.title = "Open full-size screenshot";
    gallery.replaceChildren(fullSize, controls);
    let index = 0;
    function show(offset) {
      index = (index + offset + slides.length) % slides.length;
      const slide = slides[index];
      photo.alt = slide.textContent;
      photo.src = fullSize.href = slide.href;
      caption.textContent = slide.textContent;
    }
    controls.append(caption);
    if (slides.length > 1) {
      for (const direction of [-1, 1]) {
        const button = document.createElement("button");
        button.className = direction === -1 ? "icon-button previous" : "icon-button";
        button.setAttribute("aria-label", direction === -1 ? "Previous screenshot" : "Next screenshot");
        button.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#arrow"/></svg>';
        button.addEventListener("click", () => show(direction));
        controls.append(button);
      }
    }
    show(0);
  }

  // Each card keeps a useful direct destination if JS or dialog support is unavailable.
  if (viewer.showModal) {
    for (const card of document.querySelectorAll(".project")) {
      const link = card.querySelector(".project-open");
      link.setAttribute("aria-haspopup", "dialog");
      link.addEventListener("click", event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const body = viewer.querySelector("#detail-body");
        viewer.querySelector("#detail-title").textContent = link.textContent.trim();
        body.replaceChildren(card.querySelector(".tags").cloneNode(true),
          card.querySelector("template").content.cloneNode(true));
        const gallery = body.querySelector(".gallery");
        if (gallery) makeGallery(gallery);
        viewer.showModal();
        viewer.scrollTop = 0;
      });
    }
  }

  const email = document.querySelector("#email");
  const feedback = document.querySelector("#copy-status");
  let feedbackTimeout;
  document.querySelector("#copy-email").addEventListener("click", async () => {
    clearTimeout(feedbackTimeout);
    try {
      await navigator.clipboard.writeText(email.textContent);
      feedback.textContent = "Email copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(email);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      feedback.textContent = "Address selected. Copy it from the selection.";
    }
    feedbackTimeout = setTimeout(() => { feedback.textContent = ""; }, 3500);
  });
})();

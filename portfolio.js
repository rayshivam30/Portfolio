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

  // A phone keyboard can shrink and pan the visible area without resizing the page.
  const viewport = window.visualViewport;
  function fitTerminal() {
    if (!viewport || !terminal.open) return;
    terminal.style.setProperty("--view-top", viewport.offsetTop + "px");
    terminal.style.setProperty("--view-height", viewport.height + "px");
  }
  viewport?.addEventListener("resize", fitTerminal);
  viewport?.addEventListener("scroll", fitTerminal);

  function openTerminal(event) {
    setMenu(false);
    const touch = event.pointerType === "touch" || matchMedia("(pointer: coarse), (max-width: 760px)").matches;
    // Otherwise showModal focuses the close button, leaving the keyboard hidden.
    terminal.querySelector("#command").autofocus = event.type === "keydown" || !touch;
    terminal.showModal();
    fitTerminal();
  }
  document.querySelector("#computer").addEventListener("click", openTerminal);
  document.querySelector(".terminal-link").addEventListener("click", openTerminal);
  document.addEventListener("keydown", event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k" && !viewer.open) {
      event.preventDefault();
      if (terminal.open) terminal.close();
      else openTerminal(event);
    }
  });
  if (navigator.platform.includes("Mac")) document.querySelector("kbd").textContent = "⌘ K";

  function makeGallery(gallery) {
    const slides = [...gallery.querySelectorAll("a")];
    const controls = document.querySelector("#gallery-controls").content.firstElementChild.cloneNode(true);
    const caption = controls.querySelector(".slide-caption");
    const count = controls.querySelector(".slide-count");
    const expand = controls.querySelector(".expand");
    const original = controls.querySelector(".original");
    // Overlap the slides so changing aspect ratios never moves the controls.
    const preview = document.createElement("div");
    preview.className = "preview";
    for (const slide of slides) {
      const photo = new Image();
      photo.alt = slide.textContent;
      photo.src = slide.href;
      slide.replaceChildren(photo);
      preview.append(slide);
    }
    gallery.replaceChildren(preview, controls);
    let index = 0;
    function show(offset) {
      index = (index + offset + slides.length) % slides.length;
      const slide = slides[index];
      slides.forEach(item => item.classList.toggle("current", item === slide));
      caption.textContent = slide.querySelector("img").alt;
      original.href = slide.href;
      count.textContent = `${index + 1} / ${slides.length}`;
    }
    function zoom(enlarged) {
      viewer.classList.toggle("zoomed", enlarged);
      expand.title = enlarged ? "Restore project view" : "Enlarge screenshot";
      expand.setAttribute("aria-label", expand.title);

      controls.querySelector(".expand path").setAttribute("d", enlarged
        ? "M4 9h5V4m6 0v5h5m0 6h-5v5M9 20v-5H4"
        : "M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5");
      viewer.scrollTop = 0;
    }
    preview.addEventListener("click", event => {
      if (event.target === preview || matchMedia("(max-width: 760px)").matches) return;
      if (viewer.classList.contains("zoomed") || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      zoom(true);
    });
    expand.addEventListener("click", () => zoom(!viewer.classList.contains("zoomed")));
    controls.querySelector(".previous").addEventListener("click", () => show(-1));
    controls.querySelector(".next").addEventListener("click", () => show(1));
    viewer.onkeydown = event => {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        show(event.key === "ArrowLeft" ? -1 : 1);
      }
    };
    viewer.oncancel = event => {
      if (viewer.classList.contains("zoomed")) {
        event.preventDefault();
        zoom(false);
      }
    };
    zoom(false);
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
        const detail = card.querySelector("template").content.cloneNode(true);
        viewer.querySelector("#detail-actions").replaceChildren(detail.querySelector(".project-links"));
        body.replaceChildren(detail);
        makeGallery(body.querySelector(".gallery"));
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

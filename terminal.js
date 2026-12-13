(() => {
  "use strict";

  const dialog = document.getElementById("terminal");
  const output = document.getElementById("terminal-output");
  const form = document.getElementById("terminal-form");
  const input = document.getElementById("command");
  const projects = [
    ["signaldesk", "SignalDesk", "Support tickets and a customer portal"],
    ["razorpay", "GatewayLab", "Razorpay-inspired payment sandbox"],
    ["builder", "AI App Builder", "Generate and preview React apps"],
    ["devnexus", "DevNexus", "Incident tracking for engineering teams"],
  ];
  const commands = ["whoami", "projects", "skills", "contact", "resume", "github", "theme", "clear", "exit"];
  const completions = [...commands, "about", "ls", "help", ...projects.map(([id]) => "open " + id)];
  const history = [];
  let cursor = 0;
  let draft = "";

  function line(...parts) {
    const row = document.createElement("div");
    row.append(...parts);
    output.append(row);
    if (output.childElementCount > 150) output.firstElementChild.remove();
    return row;
  }

  function label(text, className) {
    const span = document.createElement("span");
    span.className = className;
    span.textContent = text;
    return span;
  }

  function suggestion(command) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "term-command";
    button.textContent = command;
    button.addEventListener("click", () => run(command));
    return button;
  }

  function link(text, href) {
    const anchor = document.createElement("a");
    anchor.textContent = text;
    anchor.href = href;
    if (!href.startsWith("mailto:")) {
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
    }
    return anchor;
  }

  function showProjects() {
    for (const [id, name, description] of projects) {
      line(suggestion("open " + id), "  ", label(name, "term-accent"), " · ", description);
    }
  }

  function openProject(name) {
    const key = name.replace(/[\s_-]/g, "");
    const project = projects.find(([id, title]) => id === key || title.toLowerCase().replaceAll(" ", "") === key);
    const target = project && document.querySelector("#" + project[0] + " .project-open");
    if (!target) {
      line("Choose a project to open.");
      return showProjects();
    }
    dialog.close();
    target.click();
  }

  function run(raw) {
    const text = raw.trim();
    if (!text) return;
    if (history[history.length - 1] !== text) history.push(text);
    if (history.length > 50) history.shift();
    cursor = history.length;
    input.value = draft = "";
    const echo = line(label("$ " + text, "term-echo"));
    const [command, ...args] = text.toLowerCase().split(/\s+/);
    switch (command) {
      case "help":
        line(...commands.flatMap(name => [suggestion(name), " "]));
        line("Try ", suggestion("open signaldesk"), " or use ", suggestion("ls"), " to list projects.");
        line("Use ↑ and ↓ for command history, Tab to complete, and Esc to close.");
        break;
      case "about":
      case "whoami":
        line(label("Shivam Ray", "term-accent"), " · Full-stack developer in Bhopal, India");
        line("I focus on backend systems and developer tools. I’m studying computer science at UIT–RGPV and expect to graduate in May 2027.");
        break;
      case "projects":
      case "ls":
        showProjects();
        break;
      case "open":
        openProject(args.join(" "));
        break;
      case "skills":
        for (const term of document.querySelectorAll(".skills dt")) {
          line(label(term.textContent.padEnd(15), "term-accent"), term.nextElementSibling.textContent);
        }
        break;
      case "contact":
        line(link("shivamray4292@gmail.com", "mailto:shivamray4292@gmail.com"), " · ",
          link("LinkedIn", "https://www.linkedin.com/in/shivam-ray-143041411/"), " · ",
          link("LeetCode", "https://leetcode.com/u/rayshivam/"), " · ", suggestion("github"));
        break;
      case "resume":
        line(link("View Shivam’s résumé (PDF) ↗", "assets/shivam-ray-resume.pdf"));
        break;
      case "github":
        line(link("github.com/rayshivam30 ↗", "https://github.com/rayshivam30"));
        break;
      case "theme":
        document.getElementById("theme-toggle").click();
        line("Theme switched.");
        break;
      case "clear":
        output.replaceChildren();
        break;
      case "exit":
        dialog.close();
        break;
      default:
        line("Unknown command. Try ", suggestion("help"), ".");
    }
    if (!dialog.open) return;
    // Start long responses at the command, even if only a few lines fit.
    if (echo.isConnected) {
      output.scrollTop += echo.getBoundingClientRect().top - output.getBoundingClientRect().top;
    }
    if (input.autofocus) input.focus({ preventScroll: true });
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    run(input.value);
  });

  input.addEventListener("keydown", event => {
    if (event.isComposing || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
    if (event.key === "Tab" && input.value) {
      const matches = completions.filter(name => name.startsWith(input.value.toLowerCase()));
      if (matches.length !== 1 || matches[0] === input.value) return;
      event.preventDefault();
      input.value = matches[0];
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      if (cursor === history.length) draft = input.value;
      cursor = Math.max(0, Math.min(history.length, cursor + (event.key === "ArrowUp" ? -1 : 1)));
      input.value = history[cursor] ?? draft;
      input.setSelectionRange(input.value.length, input.value.length);
    }
  });

  line("Hi, I’m ", label("Shivam", "term-accent"), ". Type a command or pick one below.");
  line(suggestion("whoami"), " ", suggestion("projects"), " ", suggestion("contact"), " ", suggestion("help"));
})();

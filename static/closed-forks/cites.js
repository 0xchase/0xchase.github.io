// Author–year citations.
//   Reference list: <ul class="refs"><li id="ref-key" data-cite="Lewis 1986">…</li></ul>
//   Parenthetical:  <a class="cite" href="#ref-key"></a>              -> (Lewis 1986)
//   Narrative:      <a class="cite narr" href="#ref-key"></a>         -> Lewis (1986)
//   Possessive:     <a class="cite narr poss" href="#ref-key"></a>    -> Lewis's (1986)
//   Year only:      <a class="cite year" href="#ref-key"></a>         -> 1986
//   Locator:        data-loc="ch. 6" on any of these                  -> Lewis (1986, ch. 6)
// Adjacent parenthetical cites merge into one: (Stalnaker 1968; Lewis 1973).
// Each cite links to its entry and shows it on hover; entries are sorted
// alphabetically and get links back to every place they are cited.
export function cites() {
  const list = document.querySelector("ul.refs");
  if (!list) return;
  const uses = new Map(); // key -> [anchor ids]

  document.querySelectorAll("a.cite").forEach((a, i) => {
    const key = a.getAttribute("href").replace(/^#ref-/, "");
    const li = document.getElementById("ref-" + key);
    a.id = `cite-${key}-${i}`;
    if (!li) { a.textContent = "(?)"; console.warn("missing reference", key); return; }
    const label = li.dataset.cite;
    const split = label.lastIndexOf(" ");
    const author = label.slice(0, split);
    const year = label.slice(split + 1) + (a.dataset.loc ? `, ${a.dataset.loc}` : "");
    a.textContent = a.classList.contains("year") ? year
      : a.classList.contains("narr") ? `${author}${a.classList.contains("poss") ? "'s" : ""} (${year})`
      : `${author} ${year}`;
    a.title = li.textContent.trim();
    (uses.get(key) ?? uses.set(key, []).get(key)).push(a.id);
  });

  // Wrap runs of adjacent parenthetical cites in one pair of brackets.
  // Runs are collected before any text is inserted, so each run is bracketed once.
  const paren = (n) => n && n.nodeType === 1 && n.matches("a.cite:not(.narr):not(.year)");
  const runs = [];
  document.querySelectorAll("a.cite:not(.narr):not(.year)").forEach((a) => {
    if (paren(a.previousSibling)) return; // not the first of its run
    const run = [a];
    while (paren(run[run.length - 1].nextSibling)) run.push(run[run.length - 1].nextSibling);
    runs.push(run);
  });
  for (const run of runs) {
    const group = document.createElement("span");
    group.className = "cite-group";
    run[0].before(group);
    group.append("(");
    run.forEach((a, i) => group.append(...(i ? ["; ", a] : [a])));
    group.append(")");
  }

  const items = [...list.children].sort((x, y) =>
    x.dataset.cite.localeCompare(y.dataset.cite));
  for (const li of items) {
    for (const id of uses.get(li.id.slice(4)) ?? []) {
      const back = document.createElement("a");
      back.href = "#" + id;
      back.className = "ref-back";
      back.textContent = "↩";
      back.setAttribute("aria-label", "Back to citation");
      li.append(" ", back);
    }
    list.append(li);
  }
}

---
paths:
  - README.md
  - docs/**
  - images/**
  - wiki/**
  - plugins/*/README.md
  - plugins/*/images/**
---

# Pages and pictures

- **The README is the front page.** It says in a few seconds what this is and how to start. Look at every change to it as GitHub shows it, wide and on a phone.
- **Write for someone new here:** short sentences, plain words, what they get before how it works. `©` with the year goes in the footer.
- **`docs/`** is plain GitHub Markdown, and Read the Docs builds it from `main`. Build it with `sphinx-build -W docs docs/_build`. A new page also goes into the sidebar in `docs/conf.py`. *(A warning fails the `docs (build)` check.)*
- **`wiki/`** is the [wiki](https://github.com/DataCrusade1999/datacrusade-plugins/wiki). A workflow publishes it with each release, and an edit made on the website is replaced. Pages link to each other by file name without `.md`, and to pictures by their full address on the wiki.
<<<<<<< HEAD
- **`ACCESSIBILITY.md` makes promises about every page:** alt text, headings in order, link texts that make sense alone, no movement, a contrast of 7 to 1 on the docs site (not inside code examples), and nothing that only a picture or a chart says. Keep them, or change the statement. The `lint` check holds the first three. The rest needs eyes.
- **Pictures are drawn by `images/art.py`,** never by hand (`lint` compares them), in the Overprint look of [riso-tape](https://github.com/DataCrusade1999/riso-tape). Blue and pink ink on cool paper, navy text, hard offset shadows, dots, and a second ink a hair out of register on names of 40px and more.
=======
- **`ACCESSIBILITY.md` makes promises about every page:** alt text, headings in order, link texts that make sense alone, no movement, a contrast of 7 to 1 on the docs site (not inside code examples), and nothing that only a picture or a chart says. Keep them, or change the statement.
- **Pictures are drawn by `images/art.py`,** never by hand, in the Overprint look of [riso-tape](https://github.com/DataCrusade1999/riso-tape). Blue and pink ink on cool paper, navy text, hard offset shadows, dots, and a second ink a hair out of register on names of 40px and more.
>>>>>>> feat/44-interview
  - Pink never carries text, there is no green, and red only means stopped or failed.
  - A state shows a word and a shape, not only a colour.
  - Every picture has a `title` and a `desc` that say what it shows.
- **Icons** are 512 px squares made from the marks that `images/art.py` writes. The directory takes a plugin's icon only once.

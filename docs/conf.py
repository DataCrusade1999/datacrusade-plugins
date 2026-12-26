"""The docs site. Build it with: sphinx-build -W docs docs/_build"""

project = "datacrusade-plugins"
author = "Ashutosh Pandey"
copyright = "2026, Ashutosh Pandey"

extensions = ["myst_parser", "sphinx_copybutton"]
exclude_patterns = ["_build", "requirements.*"]

# The pages are plain GitHub Markdown, so they read the same on GitHub.
myst_enable_extensions = ["alert", "gfm_autolink"]
myst_heading_anchors = 3
copybutton_exclude = ".linenos, .gp"

html_theme = "furo"
html_title = "datacrusade-plugins"
html_static_path = ["_static"]
html_css_files = ["hub.css"]
html_favicon = "_static/logo.svg"
# Colours of riso-tape's Overprint theme, in the dark on its plum background: https://github.com/DataCrusade1999/riso-tape
# Text and links keep a contrast of 7 to 1 on every background here, as ACCESSIBILITY.md promises.
html_theme_options = {
    "light_logo": "logo.svg",
    "dark_logo": "logo.svg",
    "source_repository": "https://github.com/DataCrusade1999/datacrusade-plugins/",
    "source_branch": "dev",
    "source_directory": "docs/",
    "light_css_variables": {
        "color-brand-primary": "#1D2340",
        "color-brand-content": "#00558A",
        "color-brand-visited": "#5B2A86",
        "color-foreground-secondary": "#42485C",
        "color-foreground-muted": "#42485C",
        "color-sidebar-background": "#F1F2EE",
        "color-sidebar-background-border": "#0078BF",
    },
    "dark_css_variables": {
        "color-brand-primary": "#F1F2EE",
        "color-brand-content": "#91C1DB",
        "color-brand-visited": "#DCC6F7",
        "color-foreground-secondary": "#CDDFE5",
        "color-foreground-muted": "#CDDFE5",
        "color-background-primary": "#25142C",
        "color-background-secondary": "#1A0D20",
        "color-background-hover": "#351E3F",
        "color-background-border": "#5A3D66",
        "color-foreground-primary": "#F1F2EE",
        "color-sidebar-background": "#1A0D20",
        "color-sidebar-background-border": "#FF48B0",
    },
}

# The sidebar. It is added here and not written in index.md, where GitHub would show it as code.
SIDEBAR = """
```{toctree}
:hidden:
:caption: Use it

getting-started
repo-foreman
foreman-guard
preview
versioning
```

```{toctree}
:hidden:
:caption: Behind it

safety
publishing
ROADMAP
GitHub <https://github.com/DataCrusade1999/datacrusade-plugins>
```
"""


def add_sidebar(app, docname, source):
    if docname == "index":
        source[0] += SIDEBAR


def setup(app):
    app.connect("source-read", add_sidebar)

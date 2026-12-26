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
html_theme_options = {
    "light_logo": "logo.svg",
    "dark_logo": "logo.svg",
    "source_repository": "https://github.com/DataCrusade1999/datacrusade-plugins/",
    "source_branch": "dev",
    "source_directory": "docs/",
    "light_css_variables": {
        "color-brand-primary": "#125452",
        "color-brand-content": "#0E6B68",
        "color-sidebar-background": "#F1F7F6",
        "color-sidebar-background-border": "#D3E4E2",
    },
    "dark_css_variables": {
        "color-brand-primary": "#FFC53D",
        "color-brand-content": "#7FD6CF",
        "color-background-primary": "#0E1B1B",
        "color-background-secondary": "#122423",
        "color-sidebar-background": "#0B1716",
        "color-sidebar-background-border": "#1F3533",
    },
}

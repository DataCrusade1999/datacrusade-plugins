# Linters that come as an image. CI gives them the files to read, and no token.
# lychee looks for dead links.
FROM lycheeverse/lychee:0.24.2@sha256:e2d19e57cf6ab037026f20b8e449a1f30d9d7f81eef4194763aab2eab20bd28d AS lychee
# actionlint is for the workflows. Its image also brings shellcheck and pyflakes, which CI uses for the scripts.
FROM rhysd/actionlint:1.7.12@sha256:b1934ee5f1c509618f2508e6eb47ee0d3520686341fec936f3b79331f9315667 AS actionlint

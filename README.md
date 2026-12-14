# Jiayan Guo — Orbital Research Homepage

The root page is the orbital desk experience, migrated from the approved Sites v36 source (`6f0f94eb44dedbc782309581eac63ecbb2e4d2cc`). `/classic/` provides the text-first research page. All runtime assets are self-hosted under `orbital/` and `research-assets/`; no Sites backend is required.

The migration is prepared for GitHub Pages branch publishing from `master` and `/ (root)`. `.nojekyll` serves the prepared static files without Jekyll. Confirm that source in Settings → Pages before publishing. There is no build or dependency installation step. To preview locally, run `python3 -m http.server 8000` in this directory.

The previous Jekyll source remains in the repository and on branch `backup/before-orbital-home-2026-10-18`, at commit `15a2a6aacc06b5ab1c1dc1db69f548ba2c067f9a`. To roll back, revert the migration commit through a normal new commit, including removal of `.nojekyll`, then republish through the same Pages source. Do not force-push or delete repository history.

The existing Sites publication is retained separately and is not changed by this migration. QA recordings and screenshots are local-only and are not part of this repository.

## Cabin interactions

Both LCDs are live canvas maps. Keep their drawing coordinates and hit regions together in `orbital/workstation-screens.js`. The same artwork and links are available when WebGL fails but Canvas 2D works. With the cabin canvas focused, keys 1–4 open About, Research, Projects and Papers. Key 5 opens the writing pad and key 6 toggles the task lamp. A visitor can download their text explicitly. The in-page draft stays in memory, is never sent to a server, and is lost on reload.

Research Notes draws the localized research and publication templates directly onto the bound book. `orbital/notes-art.js` lays out the handwriting and `orbital/notes-reader.js` projects its accessible links using `orbital/surface-reading.js`. Keep the source templates readable in plain mode. Use the arrow keys, swipe horizontally or use the arrows below the page to turn the pages. The menu filters papers by year. The separate writing pad retains its editable text field. Font sources and license notices live in `orbital/fonts/`.

Changes to keyboard, mat, mouse or cabin mesh layout can invalidate the baked lightmaps. Keep standalone fittings separate and verify the bake counts after editing the scene. Use the browser's reduced-motion setting to check immediate page turns and focus transitions.

## Research profile
The cabin links directly to `/classic/` and `/classic/#publications` during startup. The latter opens all papers, while a normal profile visit starts with the selected list. The complete archive remains readable without JavaScript. All author names are rendered in the HTML so the search can include collapsed names. Keep the exact author order in `data/publications.json` and include an `authorSource` if the author list came from a separate record.

The profile shares its language setting with the cabin. Change common translations in `orbital/i18n.js` and profile-only translations in `classic/language.js` when changing English text. Regenerate news and publications as needed, then run `python3 scripts/version_homepage_assets.py` to refresh cache keys. Run the three scripts with `--check` before publishing.

## News maintenance

Edit `data/news.json`, then run `python3 scripts/render_news.py`. Entries are rendered newest first into the orbital News panel and `/classic/#news`. `python3 scripts/render_news.py --check` detects stale generated HTML. Paper links and track labels come from the supplied public OpenReview records; `publishedAt` is the record publication date, not an acceptance notification date.

## Publication maintenance

`data/publications.json` supplies both publication views and their counts. Run `python3 scripts/render_publications.py` after editing it, then use `--check` to verify generated output. The archive has 27 confirmed records, including all 17 previous entries and 10 verified additions; the five-paper selected view is preserved. This is a curated archive, not a claim of exhaustive Scholar coverage. Preprints and accepted papers are labeled separately. RynnVLA-002 is linked under its accepted 2026 WorldVLA title and is counted once; the 2025 WorldVLA preprint is a distinct work. Both generators require News paper titles, links and venues to match the archive.

---

## Original template documentation

A Github Pages template for academic websites. This was forked (then detached) by [Stuart Geiger](https://github.com/staeiou) from the [Minimal Mistakes Jekyll Theme](https://mmistakes.github.io/minimal-mistakes/), which is © 2016 Michael Rose and released under the MIT License. See LICENSE.md.

I think I've got things running smoothly and fixed some major bugs, but feel free to file issues or make pull requests if you want to improve the generic template / theme.

### Note: if you are using this repo and now get a notification about a security vulnerability, delete the Gemfile.lock file. 

# Instructions

1. Register a GitHub account if you don't have one and confirm your e-mail (required!)
1. Fork [this repository](https://github.com/academicpages/academicpages.github.io) by clicking the "fork" button in the top right. 
1. Go to the repository's settings (rightmost item in the tabs that start with "Code", should be below "Unwatch"). Rename the repository "[your GitHub username].github.io", which will also be your website's URL.
1. Set site-wide configuration and create content & metadata (see below -- also see [this set of diffs](http://archive.is/3TPas) showing what files were changed to set up [an example site](https://getorg-testacct.github.io) for a user with the username "getorg-testacct")
1. Upload any files (like PDFs, .zip files, etc.) to the files/ directory. They will appear at https://[your GitHub username].github.io/files/example.pdf.  
1. Check status by going to the repository settings, in the "GitHub pages" section
1. (Optional) Use the Jupyter notebooks or python scripts in the `markdown_generator` folder to generate markdown files for publications and talks from a TSV file.

See more info at https://academicpages.github.io/

## To run locally (not on GitHub Pages, to serve on your own computer)

1. Clone the repository and made updates as detailed above
1. Make sure you have ruby-dev, bundler, and nodejs installed: `sudo apt install ruby-dev ruby-bundler nodejs`
1. Run `bundle clean` to clean up the directory (no need to run `--force`)
1. Run `bundle install` to install ruby dependencies. If you get errors, delete Gemfile.lock and try again.
1. Run `bundle exec jekyll liveserve` to generate the HTML and serve it from `localhost:4000` the local server will automatically rebuild and refresh the pages on change.

# Changelog -- bugfixes and enhancements

There is one logistical issue with a ready-to-fork template theme like academic pages that makes it a little tricky to get bug fixes and updates to the core theme. If you fork this repository, customize it, then pull again, you'll probably get merge conflicts. If you want to save your various .yml configuration files and markdown files, you can delete the repository and fork it again. Or you can manually patch. 

To support this, all changes to the underlying code appear as a closed issue with the tag 'code change' -- get the list [here](https://github.com/academicpages/academicpages.github.io/issues?q=is%3Aclosed%20is%3Aissue%20label%3A%22code%20change%22%20). Each issue thread includes a comment linking to the single commit or a diff across multiple commits, so those with forked repositories can easily identify what they need to patch.

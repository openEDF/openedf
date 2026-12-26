# Sources

Run these from the top folder of the repository.

## Dashboard

`src/dashboard/` holds the page template, styles, script, starting factory model and icons. The build joins them with the sample CSV and the license into one offline HTML file, and updates the script hash in its content security policy.

```bash
python3 src/dashboard/build.py
```

It needs only Python 3. If you edit the built HTML file directly, the browser will block its script because the hash no longer matches.

## Worksheets and registers

`src/worksheets/` holds the element definitions as `.psv` files (columns separated by `|`), the v0.1 originals they were derived from, and the generator.

```bash
python3 -m pip install lxml Pillow
python3 src/worksheets/build.py
python3 src/worksheets/validate.py
```

It also needs the DejaVu fonts at `/usr/share/fonts/truetype/dejavu/`. On Debian or Ubuntu, install the `fonts-dejavu-core` package. A different Pillow version can wrap some text differently; the published files were built with Pillow 13.0.0.

## Check everything

```bash
python3 src/check.py
```

This runs on every pull request. It confirms that the dashboard matches its sources, the worksheets are well-formed, the registers agree with them, and links between files work.

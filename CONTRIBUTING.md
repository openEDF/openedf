# Contributing to openEDF™

Thank you for helping. You do not need to write code: a well-described gap in the framework is a valuable contribution.

## Ways to contribute

- **Report a problem:** something is wrong, broken or unclear.
- **Challenge the framework:** a stage, function, control or risk lane does not match how your enterprise works.
- **Propose a change:** describe the problem before the solution.
- **Submit a pull request:** for corrections, worksheets, the dashboard or documentation.

[Open an issue](https://github.com/openEDF/openedf/issues/new/choose) first for anything larger than a small correction, so nobody spends time on a change that will not fit.

**Never post confidential information.** Do not include your employer's or client's policies, contracts, names, data or screenshots. Describe the situation in general terms or use synthetic examples.

## What fits

openEDF™ stays:

- **Vendor-neutral.** No product, platform or supplier is required or promoted.
- **Evidence-based.** Claims about performance or compliance need a source. Sample results are always labeled synthetic.
- **Clear about accountability.** AI prepares, automation checks, and named people decide.
- **Usable offline.** The dashboard stays a single file with no network requests, trackers or external libraries.

## Where to make a change

Some files are generated. Change the source, not the output.

| To change | Edit | Then run |
|---|---|---|
| Dashboard behavior, layout or style | `src/dashboard/` | `python3 src/dashboard/build.py` |
| Sample data | `Dashboard/EDF_Sample_Factory_v0.5.csv` | `python3 src/dashboard/build.py` |
| Worksheets and registers | `src/worksheets/` | `python3 src/worksheets/build.py` then `python3 src/worksheets/validate.py` |
| The walkthrough | Describe the change in an issue | A maintainer edits the Word file |

The dashboard build needs only Python 3. The worksheet build also needs the `lxml` and `Pillow` packages and the DejaVu fonts in `/usr/share/fonts/truetype/dejavu/`, the usual location on Debian and Ubuntu. See [src/README.md](src/README.md).

Element IDs follow a rule: the prefix names the accountable function. If accountability moves, the element gets a new ID, the former ID is recorded, and retired numbers are never reused.

## Submitting a pull request

1. Fork the repository and create a branch.
2. Make one focused change.
3. Rebuild any generated files, then run `python3 src/check.py`.
4. Open the dashboard in a browser if you changed it, and say which browser you used.
5. Sign off every commit with `git commit -s`.
6. Open the pull request and fill in the template.

A maintainer reviews every pull request. SprintBench LLC maintains openEDF™ and decides what is merged and released. If a change is declined, we will say why.

## Contribution terms

By submitting a contribution, you agree that:

1. **You keep your copyright.** You grant SprintBench LLC a perpetual, worldwide, royalty-free, nonexclusive, irrevocable license to use, copy, publish, distribute, modify, create derivative works of and sublicense your contribution as part of openEDF™, including under later versions of its license.
2. **You have the right to contribute it.** It is your own work, or you have permission to submit it under these terms, including from your employer where that is needed.
3. **You identify anything that is not yours.** Name the source and license of any third-party material. Say so if you know of a patent that covers what you are contributing.
4. **AI assistance is allowed and disclosed.** Say when AI produced a substantial part, and review it yourself before submitting. You are responsible for what you submit.
5. **No trademark rights are granted.** Contributing does not give you rights in the openEDF™ or SprintBench™ names.

Your `Signed-off-by` line certifies the [Developer Certificate of Origin 1.1](https://developercertificate.org/) and your agreement to these terms.

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

# openEDF™
**The open Enterprise Delivery Factory framework**<br>
Originated by SprintBench™

AI can shorten the work. The enterprise still has to approve, verify, accept and pay for it. openEDF™ is a vendor-neutral framework for seeing and managing that whole path, from approved demand to demonstrated outcomes.

**[Download the latest release](https://github.com/openEDF/openedf/releases/latest)** · [Try the hosted dashboard](https://app.sprintbench.com/openedf/dashboard/) · [Ask a question or suggest a change](https://github.com/openEDF/openedf/issues/new/choose)

![openEDF visual notation: human, policy, control, AI element, decision and evidence symbols, with risk lanes L1 to L4](Visuals/EDF_Visual_Notation_v0.3.png)

## Start here

1. Download `openEDF_v0.8.zip` from the latest release and extract it.
2. Read `01_openEDF_Operational_Walkthrough_v0.8` (PDF or Word).
3. Open `Dashboard/openEDF_Dashboard_v0.8.html` in a web browser. It runs offline, and your data stays on your computer.

No account is needed. All sample data is synthetic.

## What is in this repository

| Path | Contents |
|---|---|
| `01_openEDF_Operational_Walkthrough_v0.8` | Volume I, for executives and delivery teams |
| [`Dashboard/`](Dashboard) | The single-file dashboard and its sample data |
| [`Function_Views/`](Function_Views) | 80 worksheets for 16 functions, editable DrawIO versions, and the element registers |
| [`Visuals/`](Visuals) | The visual notation key |
| [`src/`](src) | The sources that build the dashboard and worksheets |

The folders match the release ZIP, plus the sources. Open any file above to view it, and use its **Download raw file** button to save just that one.

The dashboard is a reference implementation. It has no sign-in, roles or approval steps, so add your own controls before production use.

## Check your download

Compare the ZIP's SHA-256 hash with the one published separately at [sprintbench.com/openedf](https://sprintbench.com/openedf).

- Windows (PowerShell): `Get-FileHash .\openEDF_v0.8.zip -Algorithm SHA256`
- macOS: `shasum -a 256 openEDF_v0.8.zip`
- Linux: `sha256sum openEDF_v0.8.zip`

## Contribute

Challenges, corrections and improvements are welcome. Telling us where openEDF™ does not match how your enterprise works is as useful as code. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

This repository uses SHA-256 object IDs. Cloning it needs Git 2.30 or later, and some older Git tools cannot open it yet. The release ZIP works everywhere.

## Background

openEDF™ follows [The Third Repricing](https://lnkd.in/p/gR2FGihA) and [AI Moved the Bottleneck](https://www.linkedin.com/pulse/ai-moved-bottleneck-gregory-king-cfz4c) by Gregory B. King. A technical volume and a reference implementation will follow.

## License

© 2026 SprintBench LLC. Free to use, adapt and redistribute with attribution, under the terms in [LICENSE.txt](LICENSE.txt). openEDF™ and SprintBench™ are trademarks of SprintBench LLC.

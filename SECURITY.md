# Security Policy

## Report a vulnerability privately

Use [the private report form](https://github.com/openEDF/openedf/security/advisories/new). **Please do not open a public issue.**

Include the file and version, the steps to reproduce, and what an attacker could do. Do not include real company or personal data.

We aim to acknowledge a report within 5 business days. We will tell you what we find, and credit you when a fix is published unless you prefer otherwise.

## Supported versions

Only the latest release receives fixes. Check the [releases page](https://github.com/openEDF/openedf/releases).

## What to expect from the dashboard

The download edition is a reference implementation that runs from a file on your own computer.

- It makes no network requests, and a content security policy blocks them.
- It stores nothing after you close it.
- It has **no sign-in, roles, approvals or audit trail**, by design. Their absence is not a vulnerability. Add your own controls before production use.

Things we do want to hear about include a CSV or model file that can run script in the dashboard, any way to make it send data elsewhere, or a published file that does not match its hash.

## Verify what you downloaded

Hashes are published at [sprintbench.com/openedf](https://sprintbench.com/openedf), separately from the files. If yours does not match, do not open the file, and report it.

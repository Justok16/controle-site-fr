# controle-site-fr

[![npm](https://img.shields.io/npm/v/controle-site-fr)](https://www.npmjs.com/package/controle-site-fr) [![Tests](https://github.com/Justok16/controle-site-fr/actions/workflows/ci.yml/badge.svg)](https://github.com/Justok16/controle-site-fr/actions/workflows/ci.yml) [![MIT License](https://img.shields.io/badge/license-MIT-blue)](LICENSE) [![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/Justok16/controle-site-fr/badge)](https://scorecard.dev/viewer/?uri=github.com/Justok16/controle-site-fr) [![OpenSSF Best Practices](https://www.bestpractices.dev/projects/17715/badge)](https://www.bestpractices.dev/projects/17715)

*[Version française](README.md)*

**Checks a website written in French and circles every mistake on the real page, with the fix.**

[![Demo: a site address is typed, its seven pages are read, then the home page appears with its mistakes circled in red pencil](https://raw.githubusercontent.com/Justok16/controle-site-fr/main/docs/demo.gif)](https://controle-site.dig16.fr/)

Broken links, missing legal notice, wrong company number (SIRET), accessibility, SEO, French typography, leftover "lorem ipsum": more than 80 checks, free, no account, no cookies. Built for small business websites. Reports are in plain French, because the people who fix these sites usually speak French.

| You want to… | Just… |
| --- | --- |
| check a whole live site, nothing to install | type its address at [controle-site.dig16.fr](https://controle-site.dig16.fr/) |
| check your text while you write it | install [the WordPress plugin](https://controle-site.dig16.fr/extension-wordpress) |
| check a folder, or stop a faulty deployment | run `npx controle-site-fr my-site/`, or add [the GitHub Action](#github-actions) |
| ask Claude, ChatGPT or Mistral | connect [the MCP address](#from-claude-chatgpt-mistral-or-your-editor-mcp) |

Useful to you? A star on this repository helps other people find it.

The report shows the real page, with every mistake circled in pencil and a note in the margin on how to fix it:

![Report on a sample site: the home page marked in red pencil, with notes in the margin](https://raw.githubusercontent.com/Justok16/controle-site-fr/main/docs/rapport-en-ligne.png)

See also [all 72 rules with fixes](https://controle-site.dig16.fr/en/rules), [what we found on 1,076 real French trade websites](https://controle-site.dig16.fr/en/study), and the [EU withdrawal button checker](https://controle-site.dig16.fr/en/eu-withdrawal-button-checker) for any online shop, with the official wording in 24 languages.

## Usage

Requires [Node.js](https://nodejs.org/) 22 or later.

```bash
npx controle-site-fr my-site/
```

![Terminal report example](https://raw.githubusercontent.com/Justok16/controle-site-fr/main/docs/demo.png)

`my-site/` is the folder containing your `.html` files. Exit code: `0` when there is no error, `1` when there is at least one, `2` on usage errors.

## In WordPress

A free plugin checks the text while you write it, then the whole site from the admin screens, and fixes French spacing in one click. Its screens are in French. [Try it in your browser or download it](https://controle-site.dig16.fr/extension-wordpress). Source: [`wordpress`](https://github.com/Justok16/controle-site-fr/tree/main/wordpress).

## From Claude, ChatGPT, Mistral or your editor (MCP)

A public MCP server exposes the same checks to AI assistants. It is listed in the [official MCP Registry](https://registry.modelcontextprotocol.io/?q=io.github.Justok16%2Fcontrole-site-fr) as `io.github.Justok16/controle-site-fr`. Read-only, no account, no key:

```text
https://controle-site-fr.vercel.app/mcp
```

In Claude Code: `claude mcp add --transport http controle-site-fr https://controle-site-fr.vercel.app/mcp`. Seven tools: `controler_site` (check a whole live site), `controler_page` (one live page, its links included), `controler_html`, `modele_mentions_legales` (legal notice template), `adresse_hebergeur` (hosting provider address), `verifier_siret`, `corriger_typographie`. [Step-by-step guide](https://controle-site.dig16.fr/assistants-ia) (in French).

## What is checked

The full rule list, with level and reference (WCAG, law), is [on the website](https://controle-site.dig16.fr/en/rules), with examples, and in [docs/regles.md](docs/regles.md).

Three levels: **alerte** (error — fix before going live), **attention** (warning — have a look), **conseil** (tip — good practice).

| Family | What the tool looks for |
|---|---|
| `typo` | French typography: missing non-breaking space before `: ; ! ?` and `»` or after `«`; regular space instead of a non-breaking one; straight quotes `"…"`; `...` instead of `…`. Only French text is checked (`lang` attributes are respected). |
| `page` | Missing `lang`, missing charset, no mobile viewport, missing/too long/duplicate `<title>`, missing or too long meta description, missing `<h1>`. |
| `brouillon` | Placeholder text: "Lorem ipsum", `TODO` notes, "Votre texte ici", sample phone numbers or e-mails, unreplaced template variables `{{ … }}`. |
| `images` | Missing or useless `alt` text, missing file, image smaller than its displayed size, image over 500 kB, image without `width` and `height` (layout shift). |
| `liens` | Missing page or file, missing anchor, empty link or link without text, malformed `tel:` or `mailto:`, vague link text (“cliquez ici”), orphan page (no other page links to it). With `--externe`: broken links to other websites. |
| `telephone` | French phone number shown as plain text instead of a tappable link. |
| `formulaires` | Field without a label, form without a link to the privacy policy (GDPR). |
| `vie-privee` | Tracker (Google Analytics, Meta Pixel, Hotjar, YouTube embed…) loaded without a cookie consent tool (ePrivacy, art. 5(3)). |
| `referencement` | `robots.txt` blocking the whole site (`Disallow: /` left over after development); missing `sitemap.xml`, sitemap pointing to a missing page or forgetting a page; broken canonical, hreflang or structured data; an image or iframe inside `<head>`, after which Google stops reading the title and description. |
| `accessibilite` | Accessibility: zoom disabled on mobile, invalid language code, button without a name, `<iframe>` without a title, duplicate `id`, skipped heading level. Each message cites the relevant [WCAG 2.2](https://www.w3.org/TR/WCAG22/) success criterion. |
| `legal` | French legal requirements: no "Mentions légales" page; legal notice without hosting provider, publication director or phone number (article 1-1 of the LCEN); no company registration number; SIREN or SIRET whose checksum is wrong. |

Legal checks are a proofreading aid, not legal advice. The official list of mandatory notices is on [Service Public Entreprendre](https://entreprendre.service-public.gouv.fr/vosdroits/F37351).

## Options

| Option | Effect |
|---|---|
| `--corriger` | Automatically fix French typography in the files (non-breaking spaces, « » quotes, ellipsis). |
| `--externe` | Also check links to other websites (connects to the internet). |
| `--json` | JSON report, for another program. |
| `--markdown` | Markdown report for issues or comments. Inside GitHub Actions, a summary is also written to the job page automatically. |
| `--sarif` | [SARIF 2.1.0](https://sarifweb.azurewebsites.net/) report, read by GitHub Code scanning, GitLab and code editors. |
| `--junit` | JUnit XML report, read by Jenkins, GitLab (Tests tab), Azure DevOps, CircleCI and Bitbucket. |
| `--gitlab` | GitLab Code Quality report: issues show up in GitLab merge requests. |
| `-o, --sortie report.xml` | Write the report to a file instead of printing it. |
| `--init` | Create the `.controle-site-fr.json` settings file. |
| `--github` | GitHub Actions annotations (automatic inside GitHub Actions). |
| `--strict` | Also fail on warnings. |
| `--niveau alerte` | Only show errors (`avertissement` and `info` also exist). |
| `--ignorer typo,liens/http` | Ignore a whole family or a single rule. |
| `--exclure drafts,old.html` | Do not check these folders or files. |
| `--orthographe` | Also checks spelling against the French Hunspell dictionary. Hints only: proper nouns, acronyms and capitalised words are skipped; building-trade words missing from the dictionary (démoussage, remaniage…) are accepted. Needs two extra packages: `npm install --save-dev dictionary-fr nspell` (or `npx -p controle-site-fr -p dictionary-fr -p nspell controle-site-fr site --orthographe`). About 600 MB of memory and a few seconds to load. |
| `--particulier` | Personal (non-business) site: only the hosting provider is required in the legal notice. |
| `--sans-couleur` | No colors. |
| `--regles` | List all 72 rules (details in [docs/regles.md](docs/regles.md), in French and English). |

### Automatic fixes (`--corriger`)

Rewrites HTML files: `Bonjour!` → `Bonjour&nbsp;!`, `"oui"` → `«&nbsp;oui&nbsp;»`, `...` → `…`. Only French text is changed — never tags, attributes, code (`<pre>`, `<code>`, `<script>`) or `data-controle="ignorer"` passages. Running it twice changes nothing. Commit your work first to review the diff.

### External links (`--externe`)

By default the tool never connects to the internet. With `--externe`, each `http(s)` address is tested once, at most 8 at a time, with a 10-second timeout (HEAD first, then GET if the server refuses HEAD).

| Rule | Level | Case |
|---|---|---|
| `liens/externe-introuvable` | error | The page no longer exists (404 or 410). |
| `liens/externe-erreur` | warning | The target site is down (5xx) or returns another error. |
| `liens/externe-injoignable` | warning | Unknown domain, connection refused, invalid certificate or no answer. |

Sites that block bots (401, 403, 429 — LinkedIn for example) are not reported: there is no way to know whether the page exists.

### Configuration file

A `.controle-site-fr.json` file at the root of the site (`npx controle-site-fr --init` creates it):

```json
{
  "$schema": "https://unpkg.com/controle-site-fr/schema.json",
  "ignorer": ["typo/guillemets-droits"],
  "exclure": ["drafts"],
  "professionnel": true,
  "externe": true,
  "externesIgnores": ["linkedin.com"],
  "orthographe": true,
  "motsAcceptes": ["zinguerie", "visio"]
}
```

`orthographe` turns on `--orthographe`; `motsAcceptes` lists correct words the dictionary does not know (trade terms). The `$schema` line gives completion and validation in VS Code and other editors. A misspelled setting is rejected with a clear message and a suggestion.

To skip a specific passage, add `data-controle="ignorer"`:

```html
<p data-controle="ignorer">Hello! This text is left alone.</p>
```

Or use an ESLint-style comment (no rule name = all rules):

```html
<!-- controle-site-fr ignorer-ligne-suivante liens/http -->
<a href="http://old-partner.example">Partner</a>

<p>Ouvert 7j/7!</p> <!-- controle-site-fr ignorer-ligne typo -->

<!-- controle-site-fr ignorer-fichier brouillon -->
```

## GitHub Actions

The action is on [GitHub Marketplace](https://github.com/marketplace/actions/controle-site-fr).

```yaml
- uses: Justok16/controle-site-fr@v0.16.0
  with:
    dossier: public
```

The build fails if an error remains, and each problem is shown **on the affected line** in the pull request.

| Input | Role | Default |
|---|---|---|
| `dossier` | Folder containing the HTML pages. | `.` |
| `options` | Extra command options, e.g. `--strict --externe`. | none |
| `orthographe` | `true` to also check spelling (installs the French dictionary). | `false` |
| `version` | Tool version to use. | `latest` |

To track problems in **Security and quality → Code scanning**:

```yaml
permissions:
  contents: read
  security-events: write
steps:
  - uses: actions/checkout@v7
  - uses: actions/setup-node@v7
    with:
      node-version: 22
  - run: npx controle-site-fr public/ --sarif > controle-site-fr.sarif || true
  - uses: github/codeql-action/upload-sarif@v4
    with:
      sarif_file: controle-site-fr.sarif
```

## GitLab CI, Jenkins, Azure DevOps…

```yaml
controle-site:
  image: node:22
  script:
    - npx controle-site-fr public/ --gitlab --sortie quality.json || true
    - npx controle-site-fr public/ --junit --sortie controle.xml
  artifacts:
    when: always
    reports:
      codequality: quality.json
      junit: controle.xml
```

Jenkins, Azure DevOps, CircleCI and Bitbucket read the same JUnit file.

## pre-commit

With [pre-commit](https://pre-commit.com), in `.pre-commit-config.yaml`:

```yaml
repos:
  - repo: https://github.com/Justok16/controle-site-fr
    rev: 88d758cc94a45b9a92a7b41267ac207c1ff6f252  # v0.16.0
    hooks:
      - id: controle-site-fr
        args: ['public']
```

## API

```js
import { controlerDossier, controlerHtml, controlerLiensExternes, rapportSarif } from 'controle-site-fr';

const result = controlerDossier('my-site');          // offline, synchronous
console.log(result.total);                            // { alerte: 0, avertissement: 2, info: 5 }

const problems = controlerHtml('<html lang="fr">…</html>');

const withExternal = await controlerLiensExternes(result, { parallele: 4, delai: 5000 });
const sarif = rapportSarif(withExternal);
```

Each problem looks like `{ fichier, ligne, niveau, regle, message, extrait, aide }` (file, line, level, rule, message, excerpt, help). TypeScript types are included.

## Project quality

More than 210 automated tests cover about 98% of the code (`npm run couverture`). Property-based tests ([fast-check](https://fast-check.dev)) throw thousands of random pages at the tool: it must never crash, and automatic fixes must be stable and never alter tags. They run on every change on Windows and Linux with Node.js 22 to 26, alongside ESLint, CodeQL and OpenSSF Scorecard.

## Contributing

First open-source contribution? The [starter issues](https://github.com/Justok16/controle-site-fr/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22) say what to change, where, and how to check it; each starts with a summary in English. False-positive reports and rule ideas are welcome too, in English or French. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). Published by [DIG16](https://dig16.fr/), a French web studio for tradespeople.

=== Contrôle Site FR – Broken links, mentions légales and French typography ===
Tags: broken links, accessibility, typography, seo, french
Requires at least: 6.2
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.0.0
License: MIT
License URI: https://opensource.org/license/mit

Proofreads your whole French site: broken links, legal notice, images, accessibility, SEO basics and typography. Fixes the spacing in one click.

== Description ==

A link that leads to a 404 page, a legal notice without the name of the web host, a forgotten "Lorem ipsum", an exclamation mark alone at the start of a line: your visitors see them before you do.

**Contrôle Site FR reads every page of your site and shows each mistake where it is, with the correction.** Open "Outils" (Tools), then "Contrôle du site", and start reading.

This plugin is made for websites written in French. Its screens are in French, because its rules are about French law and French typography.

= What is checked =

* **Links** (liens cassés): missing pages, missing anchors, empty links, links to other sites that no longer answer.
* **Legal notice** (mentions légales): publisher, web host, publication director, phone number, SIREN or SIRET number with a wrong check digit, outdated law articles.
* **French typography** (typographie française): non-breaking spaces before : ; ! ? (espaces insécables), quotation marks, ellipses.
* **Images**: missing text alternative, missing dimensions, missing files, files that are too heavy.
* **Accessibility**: buttons and fields without a name, skipped heading levels, page language, blocked zoom.
* **SEO basics**: missing, long or repeated titles and descriptions, pages closed to search engines by mistake, sitemap errors.
* **Forms and privacy**: link to the privacy policy, analytics loaded without consent.
* **Drafts left behind**: "Lorem ipsum", "Votre texte ici" and fields that were never filled in.

Every rule is explained, with its source, on [controle-site.dig16.fr/regles](https://controle-site.dig16.fr/regles).

= Typography, fixed in one click =

The plugin prepares the corrections, shows them page by page, and saves only the ones you keep. An undo button puts the previous text back. Code, formulas, shortcode tags, web addresses and blocks added by other plugins are never changed. After saving, the plugin reads the public pages again to make sure that the correction is really there.

= One page, before you publish it =

In the list of pages or posts, "Relire" checks a single page, even a draft or a private page. A page behind a password cannot be read.

= What it does not do =

* It does not guarantee that your site complies with the law. The legal checks help you proofread; they are not legal advice.
* It adds nothing to the pages of your site: no script, no style, no credit.
* There is no account, no paid version and no advertising.

= Privacy and external services =

Your browser reads the pages of your site and checks them on the spot. No page, no text and no statistics are sent to another service, and nothing is stored in the database. The totals of the last check stay in your browser.

If you keep the box "Vérifier aussi les liens vers d’autres sites" ticked, your own WordPress site asks each address linked from your pages whether it still answers. Those sites see one visit from your server, and nothing else.

The report shows your pages as your visitors see them. Their images and fonts load from the places your pages name, as in any visit; the plugin adds nothing of its own.

The links "La règle en détail" open a page on controle-site.dig16.fr, only when you click them.

= Source code =

The JavaScript in this plugin is bundled, not minified. Its source, its tests and its build script are public: [github.com/Justok16/controle-site-fr](https://github.com/Justok16/controle-site-fr), folders `wordpress`, `src`, `serveur` and `site/scripts`. To build it, run `npm install`, then `node wordpress/fabriquer.js`. Bundled libraries and their licences are listed in `licences.txt`.

== Installation ==

1. In WordPress, open "Plugins", then "Add Plugin".
2. Search for "Contrôle Site FR", install the plugin and activate it.
3. Open "Tools", then "Contrôle du site".
4. Choose what you want to check, then press "Relire le site".

== Frequently Asked Questions ==

= Who can run a check? =

People who can edit every page: administrators and editors. Saving the corrections also needs the right to post unfiltered HTML, which WordPress gives to both roles on a single site.

= How many pages are read? =

The 300 most recent items of each type: pages, posts, products and other public content. Up to 1,500 links are checked. The home page and the legal notice are always read. If a page does not answer, the report names it.

= My site is under construction, hidden or protected. Does it work? =

Yes. When the home page does not answer a visitor, the plugin reads it with your own session. You can also ask for it with the box "Mon site n’est pas encore ouvert au public".

= Some typography mistakes are not fixed. Why? =

They are not in the text of the page: they come from the menu, the theme or a page builder such as Elementor. The report shows them, and you correct them in the builder.

= A link is reported as broken, but it works. =

Some sites turn robots away. The plugin asks twice and reports only missing pages (404 and 410) and domain names that no longer exist. If you see a mistake, please report it: [github.com/Justok16/controle-site-fr/issues](https://github.com/Justok16/controle-site-fr/issues).

= My site is not built with WordPress. =

The same check is available online, with nothing to install: [controle-site.dig16.fr](https://controle-site.dig16.fr/).

== Screenshots ==

1. The start: what to check, and how.
2. The report: the page marked in pen, then each mistake with its correction.
3. Typography: every change is shown before it is saved.

== Changelog ==

= 1.0.0 =
* First version: checks the whole site or a single page, drafts included, and fixes the typography.

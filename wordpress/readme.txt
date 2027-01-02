=== Contrôle Site FR – Broken links, mentions légales and French typography ===
Tags: broken links, accessibility, typography, seo, french
Requires at least: 6.2
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.1.1
License: MIT
License URI: https://opensource.org/license/mit

Proofreads your French site, as you write and page by page: broken links, legal notice, images, accessibility, and typography fixed in one click.

== Description ==

A link that leads to a 404 page, a legal notice without the name of the web host, a forgotten "Lorem ipsum", an exclamation mark alone at the start of a line: your visitors see them before you do.

**Contrôle Site FR reads your text while you write it, and every page of your site when you ask, and shows each mistake where it is, with the correction.**

This plugin is made for websites written in French. Its screens are in French, because its rules are about French law and French typography.

= While you write =

In the block editor, the pen icon at the top right opens "Contrôle du texte". The text is read again each time you stop typing:

* drafts left behind, links that lead nowhere or say only "click here", images without a description, skipped headings, a phone number nobody can tap;
* a press on a mistake selects its block and says how to correct it;
* "Corriger la typographie" puts every non-breaking space, quotation mark and ellipsis in place, and "Annuler" takes them all back;
* "Vérifier les liens" follows each link of the text.

The same check waits for you in the last panel before you publish. It never blocks anything.

= The whole site =

Open "Outils" (Tools), then "Contrôle du site", and press "Relire le site". The report shows each page marked in pen, as your visitors see it.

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

= One page, as a visitor sees it =

In the list of pages or posts, "Relire" checks a single page with its menu, its images and its footer, even a draft or a private page. A page behind a password cannot be read.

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

The two scripts of this plugin are bundled, not minified. Its source, its tests and its build script are public: [github.com/Justok16/controle-site-fr](https://github.com/Justok16/controle-site-fr), folders `wordpress`, `src`, `serveur` and `site/scripts`. To build it, run `npm install`, then `node wordpress/fabriquer.js`. Bundled libraries and their licences are listed in `licences.txt`.

== Installation ==

1. In WordPress, open "Plugins", then "Add Plugin".
2. Search for "Contrôle Site FR", install the plugin and activate it.
3. To check the whole site: open "Tools", then "Contrôle du site", and press "Relire le site".
4. To check a text while you write it: open a page or a post, then press the pen icon at the top right. On a phone, press the three dots, then "Panneaux" (Panels), then "Contrôle du texte".

== Frequently Asked Questions ==

= Who can run a check? =

In the editor, anyone who can write: authors and contributors too. The whole site is for people who can edit every page: administrators and editors. Saving the corrections also needs the right to post unfiltered HTML, which WordPress gives to both roles on a single site.

= How many pages are read? =

The 300 most recent items of each type: pages, posts, products and other public content. Up to 1,500 links are checked. The home page and the legal notice are always read. If a page does not answer, the report names it.

= My site is under construction, hidden or protected. Does it work? =

Yes. When the home page does not answer a visitor, the plugin reads it with your own session. You can also ask for it with the box "Mon site n’est pas encore ouvert au public".

= Does it work with the classic editor? =

The panel needs the block editor. In the classic editor, the "Publish" box has a link, "Relire la version enregistrée", that checks the last saved version.

= Some typography mistakes are not fixed. Why? =

They are not in the text of the page: they come from the menu, the theme or a page builder such as Elementor. The report shows them, and you correct them in the builder.

= A link is reported as broken, but it works. =

Some sites turn robots away. The plugin asks twice and reports only missing pages (404 and 410) and domain names that no longer exist. If you see a mistake, please report it: [github.com/Justok16/controle-site-fr/issues](https://github.com/Justok16/controle-site-fr/issues).

= My site is not built with WordPress. =

The same check is available online, with nothing to install: [controle-site.dig16.fr](https://controle-site.dig16.fr/).

== Screenshots ==

1. The report: the page marked in pen, then each mistake with its correction.
2. While you write: the mistakes of the text, and the typography fixed in one click.
3. Typography of the whole site: every change is shown before it is saved.
4. The start: what to check, and how.

== Changelog ==

= 1.1.1 =
* Fixed: a home page reached both as "/" and as "/index.html" was read twice, and its mistakes counted twice.
* Fixed: a missing image now shows in the corrected page, at its place and size, instead of an empty frame.

= 1.1.0 =
* New: in the block editor, the text is checked while you write it and just before you publish. Typography fixed in one click, links checked on demand.
* New: in the classic editor, a link checks the saved version.

= 1.0.0 =
* First version: checks the whole site or a single page, drafts included, and fixes the typography.

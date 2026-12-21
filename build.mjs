// Generoi index.html (fi) ja english/index.html (en) tiedostoista
// content/cv.json, content/ui.json ja templates/page.html.
// Pelkkä Node, ei npm-paketteja. Aja: node build.mjs

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(root, p), 'utf8');

const cv = JSON.parse(read('content/cv.json'));
const ui = JSON.parse(read('content/ui.json'));
const template = read('templates/page.html');

const SITE = 'https://jessejmakela.github.io/CV/';
const LANGS = {
  fi: { out: 'index.html', base: '', url: SITE, ogLocale: 'fi_FI', alt: 'en', pdf: 'Jesse-Makela-CV.pdf' },
  en: { out: 'english/index.html', base: '../', url: SITE + 'english/', ogLocale: 'en_GB', alt: 'fi', pdf: 'Jesse-Makela-CV-EN.pdf' },
};

// ---------- 1. Tarkistus: jokaisella kaksikielisellä kentällä on molemmat kielet ----------
function validate(node, path, errors) {
  if (Array.isArray(node)) {
    node.forEach((v, i) => validate(v, `${path}[${i}]`, errors));
  } else if (node && typeof node === 'object') {
    if ('fi' in node || 'en' in node) {
      for (const l of ['fi', 'en']) {
        if (typeof node[l] !== 'string' || node[l].trim() === '') {
          errors.push(`${path}: kieli "${l}" puuttuu tai on tyhjä`);
        }
      }
      return;
    }
    for (const [k, v] of Object.entries(node)) validate(v, `${path}.${k}`, errors);
  }
}
const errors = [];
validate(cv, 'cv', errors);
validate(ui, 'ui', errors);
if (errors.length) {
  console.error('Build epäonnistui, käännös puuttuu:\n  ' + errors.join('\n  '));
  process.exit(1);
}

// ---------- 2. Apurit ----------
const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Teksti HTML:ksi. "TODO:"-osuus korostetaan näkyväksi, jotta se ei unohdu.
function text(s) {
  const i = s.indexOf('TODO:');
  if (i === -1) return esc(s);
  return esc(s.slice(0, i)) + `<mark class="todo">${esc(s.slice(i))}</mark>`;
}
const prettyUrl = (u) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
const indent = (html, n) => html.replace(/^(?=.)/gm, ' '.repeat(n));

function picture({ base, name, alt, size, cls, lazy, formats }) {
  const sources = formats
    .filter((f) => f !== 'jpg')
    .map((f) => `<source srcset="${base}img/${name}.${f}" type="image/${f}">`)
    .join('');
  return `<picture class="${cls}">${sources}<img src="${base}img/${name}.jpg" alt="${esc(alt)}" width="${size}" height="${size}"${
    lazy ? ' loading="lazy" decoding="async"' : ' fetchpriority="high"'
  }></picture>`;
}

// ---------- 3. Osioiden renderöinti ----------
function render(lang) {
  const L = LANGS[lang];
  const t = (o) => o[lang];
  const p = cv.person;

  const section = (id, body, extra = '') =>
    indent(
      `<section class="section${extra}" id="${id}" aria-labelledby="h-${id}">
  <h2 class="section__title" id="h-${id}">${esc(t(ui.sections[id]))}</h2>
${indent(body, 2)}
</section>`,
      8
    );

  const hero = indent(
    `<section class="hero">
  <div class="wrap hero__inner">
    ${picture({ base: L.base, name: 'jesse-makela', alt: t(p.photoAlt), size: 480, cls: 'hero__photo', lazy: false, formats: ['avif', 'webp', 'jpg'] })}
    <div class="hero__text">
      <p class="status"><span class="status__prompt" aria-hidden="true">&gt;</span> ${lang === 'fi' ? 'tila' : 'status'}: <strong>${text(t(p.status))}</strong><span class="status__cursor" aria-hidden="true"></span></p>
      <h1 class="hero__name">${esc(p.name)}</h1>
      <p class="hero__title">${esc(t(p.title))}</p>
      <p class="hero__cta"><a class="btn btn--primary" href="mailto:${p.email}">${esc(t(ui.contactButton))}</a></p>
      <h2 class="visually-hidden">${esc(t(ui.contactHeading))}</h2>
      <ul class="contact">
        <li><span class="contact__label">${esc(t(ui.emailLabel))}</span> <a href="mailto:${p.email}">${esc(p.email)}</a></li>
        <li><span class="contact__label">${esc(t(ui.phoneLabel))}</span> <a href="tel:${p.phone}">${esc(p.phoneDisplay)}</a></li>
        <li><span class="contact__label">${esc(t(ui.locationLabel))}</span> ${esc(t(p.location))}</li>
        <li><span class="contact__label">LinkedIn</span> <a href="${p.linkedin}" rel="me">${esc(prettyUrl(p.linkedin))}</a></li>
        <li><span class="contact__label">GitHub</span> <a href="${p.github}" rel="me">${esc(prettyUrl(p.github))}</a></li>
      </ul>
    </div>
  </div>
</section>`,
    4
  );

  const profile = section('profile', cv.profile.map((s) => `<p>${text(t(s))}</p>`).join('\n'), ' section--profile');

  const tags = (list, todo) =>
    `<ul class="tags">${list.map((x) => `<li class="tag">${esc(typeof x === 'string' ? x : t(x))}</li>`).join('')}${
      todo ? `<li>${text(t(todo))}</li>` : ''
    }</ul>`;

  const projects = section(
    'projects',
    `<div class="projects">
${cv.projects
  .map((pr) => {
    const link = pr.link
      ? `<p class="project__link"><a href="${pr.link.url}" data-print="${esc(pr.link.label)}">${esc(t(pr.linkLabel))} →</a></p>`
      : pr.linkTodo
      ? `<p class="project__link">${text(t(pr.linkTodo))}</p>`
      : '';
    return `  <article class="project">
    <h3 class="project__name">${esc(t(pr.name))}</h3>
    ${pr.description ? `<p>${text(t(pr.description))}</p>` : ''}
    <dl class="project__meta">
      <div><dt>${esc(t(ui.roleLabel))}</dt><dd>${text(t(pr.role))}</dd></div>
      <div><dt>${esc(t(ui.outcomeLabel))}</dt><dd>${text(t(pr.outcome))}</dd></div>
    </dl>
    ${tags(pr.tags, pr.tagsTodo)}
    ${link}
  </article>`;
  })
  .join('\n')}
</div>`
  );

  const entries = (list, kind) =>
    `<div class="timeline">
${list
  .map((e) => {
    const items = kind === 'education' ? e.details : e.bullets;
    const ul = items.length ? `\n    <ul class="entry__list">${items.map((b) => `<li>${text(t(b))}</li>`).join('')}</ul>` : '';
    return `  <article class="entry">
    <div class="entry__head">
      <h3 class="entry__title">${text(t(kind === 'education' ? e.degree : e.title))}</h3>
      <p class="entry__period">${text(t(e.period))}</p>
    </div>
    <p class="entry__org">${esc(t(e.org))}</p>${ul}
  </article>`;
  })
  .join('\n')}
</div>`;

  const education = section('education', entries(cv.education, 'education'));
  const work = section('work', entries(cv.work, 'work'));
  const bulletList = (items, indentBy) =>
    items && items.length
      ? `\n${' '.repeat(indentBy)}<ul class="entry__list">${items.map((b) => `<li>${text(t(b))}</li>`).join('')}</ul>`
      : '';
  const organizations = section(
    'organizations',
    `<div class="orgs">
${cv.organizations
  .map(
    (o) => `  <article class="org">
    <div class="entry__head">
      <h3 class="org__name">${esc(t(o.name))}</h3>${o.period ? `\n      <p class="entry__period">${text(t(o.period))}</p>` : ''}
    </div>${bulletList(o.bullets, 4)}
    <div class="timeline">
${o.roles
  .map(
    (r) => `      <div class="entry${r.current === false ? ' entry--ended' : ''}">
        <div class="entry__head">
          <h4 class="entry__title">${text(t(r.title))}</h4>
          <p class="entry__period">${text(t(r.period))}</p>
        </div>${bulletList(r.bullets, 8)}
      </div>`
  )
  .join('\n')}
    </div>
  </article>`
  )
  .join('\n')}
</div>`
  );

  const skills = section(
    'skills',
    cv.skills
      .map((g) => {
        const body = g.items.length
          ? tags(g.items, g.todo) + (g.note ? `\n<p class="side__note">${text(t(g.note))}</p>` : '')
          : `<ul class="plain">${(g.itemsText || []).map((x) => `<li>${text(t(x))}</li>`).join('')}</ul>`;
        return `<h3 class="side__label">${esc(t(g.label))}</h3>\n${body}`;
      })
      .join('\n'),
    ' section--side'
  );

  const languages = section(
    'languages',
    `<dl class="langs">${cv.languages
      .map((l) => `<div><dt>${esc(t(l.name))}</dt><dd>${esc(t(l.level))}</dd></div>`)
      .join('')}</dl>`,
    ' section--side'
  );

  const interests = section(
    'interests',
    `${picture({ base: L.base, name: 'qlicks-laulu', alt: t(cv.interests.photoAlt), size: 640, cls: 'interests__photo', lazy: true, formats: ['webp', 'jpg'] })}
<ul class="plain">${cv.interests.items.map((x) => `<li>${text(t(x))}</li>`).join('')}</ul>`,
    ' section--side section--interests'
  );

  const now = new Date();
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Helsinki', day: 'numeric', month: 'numeric', year: 'numeric' })
      .formatToParts(now)
      .map((x) => [x.type, x.value])
  );
  const buildDate = `${parts.day}.${parts.month}.${parts.year}`;
  const buildIso = `${parts.year}-${parts.month.padStart(2, '0')}-${parts.day.padStart(2, '0')}`;

  const vars = {
    lang,
    name: esc(p.name),
    pageTitle: esc(t(ui.pageTitle)),
    description: esc(t(ui.description)),
    canonical: L.url,
    urlFi: LANGS.fi.url,
    urlEn: LANGS.en.url,
    ogImage: SITE + 'img/og-image.jpg',
    ogLocale: L.ogLocale,
    base: L.base,
    skipLink: esc(t(ui.skipLink)),
    altLang: L.alt,
    altHref: lang === 'fi' ? 'english/' : '../',
    langSwitch: esc(t(ui.langSwitch)),
    printButton: esc(t(ui.printButton)),
    pdfHref: L.base + L.pdf,
    references: esc(t(ui.references)),
    updated: esc(t(ui.updated)),
    buildDate,
    buildIso,
    hero,
    profile,
    projects,
    education,
    work,
    organizations,
    skills,
    languages,
    interests,
  };

  const html = template.replace(/\{\{(\w+)\}\}/g, (m, k) => {
    if (!(k in vars)) throw new Error(`Pohjassa tuntematon muuttuja ${m}`);
    return vars[k];
  });
  return html;
}

// ---------- 4. Kirjoitus ja TODO-raportti ----------
for (const lang of Object.keys(LANGS)) {
  const html = render(lang);
  const out = join(root, LANGS[lang].out);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  const todos = (html.match(/<mark class="todo">/g) || []).length;
  console.log(`✓ ${LANGS[lang].out}${todos ? `  (${todos} TODO-merkintää)` : ''}`);
}

// ---------- 5. Valmiit PDF-tiedostot Chromella ----------
// Ohita: node build.mjs --no-pdf. Chromen polun voi antaa CHROME_PATH-muuttujalla.
function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ];
  return candidates.find((c) => c && existsSync(c));
}

if (process.argv.includes('--no-pdf')) {
  console.log('– PDF:t ohitettu (--no-pdf)');
} else {
  const chrome = findChrome();
  if (!chrome) {
    console.warn('! Chromea ei löytynyt, PDF:iä ei päivitetty. Aseta CHROME_PATH tai aja --no-pdf.');
  } else {
    for (const lang of Object.keys(LANGS)) {
      const { out, pdf } = LANGS[lang];
      const target = join(root, pdf);
      execFileSync(chrome, [
        '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
        '--virtual-time-budget=6000', `--print-to-pdf=${target}`,
        pathToFileURL(join(root, out)).href,
      ], { stdio: 'ignore' });
      const pages = Number((readFileSync(target, 'latin1').match(/\/Count (\d+)/) || [])[1]);
      const note = pages > 2 ? `  ! ${pages} sivua, tavoite on enintään 2` : `  (${pages} sivua)`;
      console.log(`✓ ${pdf}${note}`);
    }
  }
}

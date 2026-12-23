// Normalizes structured data in src/raw and the sitemap dates. Idempotent: run after adding or editing a page.
//   npm run schema            rewrite files
//   npm run schema -- --check exit 1 if anything is out of date
// Every page ends up with one JSON-LD @graph. Shared @ids: /#org, /#website, /about.html#william-todd.
// Kit names, descriptions and prices are read from the cards on templates.html, so the markup always matches the page.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW = path.join(ROOT, 'src/raw');
const CHECK = process.argv.includes('--check');
const BASE = 'https://cyberchecklists.com/';
const ORG = { '@id': `${BASE}#org` };
const SITE = { '@id': `${BASE}#website` };
const PERSON_ID = `${BASE}about.html#william-todd`;
const PERSON = {
  '@type': 'Person', '@id': PERSON_ID, name: 'William Todd', jobTitle: 'IT Support and Cybersecurity Engineer',
  url: `${BASE}about.html`, sameAs: ['https://www.linkedin.com/in/william-todd-10919824a/', 'https://github.com/JakeddoT'],
};
const FREE = { '@type': 'Offer', price: '0', priceCurrency: 'USD' };
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const PDF = 'application/pdf';

const ORG_EXTRA = {
  description: 'Free cybersecurity guides, checklists and tools, plus editable security policy template kits, for small businesses, retail and point-of-sale, medical and dental practices, and MSPs.',
  founder: PERSON,
  publishingPrinciples: `${BASE}editorial-policy.html`,
  contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', url: `${BASE}contact.html`, availableLanguage: 'en' },
  knowsAbout: ['Small business cybersecurity', 'Security policy templates', 'Incident response', 'Email authentication (DMARC, SPF, DKIM)',
    'Data breach notification laws', 'HIPAA security for medical and dental practices', 'FTC Safeguards Rule',
    'PCI DSS for point-of-sale systems', 'Cyber insurance readiness', 'AI and LLM application security testing'],
  sameAs: ['https://williamddot.gumroad.com/'],
};

// Interactive tools: page slug -> WebApplication fields.
const APPS = {
  'security-self-assessment': { applicationCategory: 'BusinessApplication' },
  'phishing-quiz-spot-the-scam': { name: 'CyberChecklists phishing quiz', applicationCategory: 'EducationalApplication' },
  'ai-app-risk-assessment': { name: 'CyberChecklists AI app risk assessment', applicationCategory: 'SecurityApplication' },
  'dmarc-spf-checker': {
    name: 'CyberChecklists DMARC and SPF checker', applicationCategory: 'SecurityApplication',
    featureList: ['DMARC record lookup and policy check', 'SPF record lookup', 'DKIM lookup at the Microsoft 365, Google and other common selectors', 'Plain-English fixes for each result'],
  },
};

// Free downloads: page slug -> files offered on that page.
const DOWNLOADS = {
  'cybersecurity-risk-register-template': [['cybersecurity-risk-register-template.xlsx', XLSX, 'Cybersecurity risk register template (Excel)', 'Excel risk register with 15 scored small-business risks, a 5x5 heat map, and likelihood and impact scales.']],
  'phishing-red-flags-poster': [['phishing-red-flags-poster.pdf', PDF, 'Phishing red flags poster', 'One printable page: 10 red flags to check before clicking, paying or signing in.']],
  'data-breach-notification-laws-by-state': [['state-data-breach-notification-chart-2026.pdf', PDF, 'State data breach notification chart 2026', 'Printable chart of the breach notice laws of all 50 states, D.C. and Puerto Rico.']],
  'security-self-assessment': [['small-business-security-self-assessment.pdf', PDF, 'Small business security self-assessment (printable)', 'Printable version of the 20-question security self-assessment.']],
  'free-tools': [['staff-security-rules-poster.pdf', PDF, 'Staff security rules poster', 'One printable page: 8 rules that stop most scams, from MFA codes and call-backs to gift card requests.']],
};

// Kit screenshots hosted on this site.
const KIT_IMAGES = {
  uumdg: 'ai-pentest-kit', 'ai-pentest-consultant-pack': 'consultant', 'iso-42001-nist-ai-rmf-gap-assessment': 'iso-nist',
  'mcp-agent-security-kit': 'mcp-kit', 'payload-pack-pro': 'payload-pro',
};

const read = (f) => fs.readFileSync(f, 'utf8');
const stale = [];
function write(f, text) {
  if (fs.existsSync(f) && read(f) === text) return;
  stale.push(path.relative(ROOT, f));
  if (!CHECK) fs.writeFileSync(f, text);
}
const unescape = (s) => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').trim();
const LD = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
const nodesIn = (html) => [...html.matchAll(LD)].flatMap(([, j]) => { const d = JSON.parse(j); return d['@graph'] ?? [d]; }).map(({ '@context': _, ...n }) => n);

function product(card) {
  const code = card.match(/gumroad\.com\/l\/([\w-]+)/)[1];
  const amt = card.match(/class="amt">([\s\S]*?)<\/span>/) ?? card.match(/<b class="odo"[^>]*>([\s\S]*?)<\/b>/);
  const img = KIT_IMAGES[code];
  return {
    '@type': 'Product', '@id': `${BASE}templates.html#kit-${code}`, name: unescape(card.match(/<h3>([\s\S]*?)<\/h3>/)[1]),
    description: unescape(card.match(/<\/h3><p>([\s\S]*?)<\/p>/)[1]), url: `${BASE}templates.html#kit-${code}`,
    ...(img && { image: [1, 2].map((n) => `${BASE}img/kits/${img}-${n}.jpg`) }),
    sku: code, brand: { '@type': 'Brand', name: 'CyberChecklists' },
    offers: {
      '@type': 'Offer', url: `https://williamddot.gumroad.com/l/${code}`, price: `${unescape(amt[1].replace(/<s>.*?<\/s>/, '')).replace('$', '')}.00`, priceCurrency: 'USD',
      availability: 'https://schema.org/InStock', seller: ORG,
      hasMerchantReturnPolicy: { '@type': 'MerchantReturnPolicy', applicableCountry: 'US', returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow', merchantReturnDays: 30 },
    },
  };
}

const lastmod = {};
for (const file of fs.readdirSync(RAW).filter((f) => f.endsWith('.head.html')).sort()) {
  const slug = file.replace('.head.html', '');
  const headFile = path.join(RAW, file);
  const mainFile = path.join(RAW, `${slug}.main.html`);
  const url = slug === 'index' ? BASE : `${BASE}${slug}.html`;
  let head = read(headFile);
  let main = read(mainFile);
  let nodes = [...nodesIn(head), ...nodesIn(main)];
  if (!nodes.length) continue;
  const description = unescape(head.match(/<meta name="description" content="([^"]*)"/)[1]);
  const visibleDate = main.match(/Updated (\d{4}-\d\d-\d\d)/)?.[1];

  // Rebuilt below on every run.
  nodes = nodes.filter((n) => !['Product', 'DigitalDocument', 'Person', 'ProfilePage'].includes(n['@type']) && !(n['@type'] === 'WebApplication' && slug !== 'security-self-assessment') && n['@id'] !== `${BASE}#webpage`);

  const crumbs = nodes.find((n) => n['@type'] === 'BreadcrumbList')?.itemListElement ?? [];
  const article = nodes.find((n) => ['Article', 'BlogPosting'].includes(n['@type']));
  for (const n of nodes) {
    if (n.author) n.author = PERSON;
    if (n.dateModified && visibleDate && n['@type'] !== 'Dataset' && n.dateModified.slice(0, 10) !== visibleDate) {
      n.dateModified = visibleDate + n.dateModified.slice(10);
      head = head.replace(/(article:modified_time" content=")\d{4}-\d\d-\d\d/, `$1${visibleDate}`);
    }
  }
  if (article) {
    article['@id'] = `${url}#article`;
    if (crumbs.length === 3) article.articleSection = crumbs[1].name;
    if (main.includes('class="takeaway"')) article.speakable = { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.takeaway'] };
    else delete article.speakable;
  }

  // FAQ markup is copied from the visible answers, so the two can't drift apart.
  const faq = nodes.find((n) => n['@type'] === 'FAQPage');
  if (faq) {
    const shown = main.match(/<h2[^>]*>Frequently asked questions<\/h2>([\s\S]*?)(?:<h2|<\/section>|<\/article>)/)?.[1];
    const pairs = [...(shown ?? '').matchAll(/<details[^>]*>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)];
    if (!pairs.length) throw new Error(`${slug}: FAQ markup without visible questions`);
    faq.mainEntity = pairs.map(([, q, a]) => ({ '@type': 'Question', name: unescape(q), acceptedAnswer: { '@type': 'Answer', text: unescape(a) } }));
    const odd = JSON.stringify(faq).match(/&#?\w+;/);
    if (odd) throw new Error(`${slug}: unhandled entity ${odd[0]} in the FAQ`);
  }

  if (slug === 'index') {
    Object.assign(nodes.find((n) => n['@type'] === 'Organization'), ORG_EXTRA);
    nodes.push({ '@type': 'WebPage', '@id': `${BASE}#webpage`, url: BASE, name: unescape(head.match(/<title>(.*?)<\/title>/)[1]), description, isPartOf: SITE, about: ORG, primaryImageOfPage: { '@type': 'ImageObject', url: `${BASE}og.png` }, inLanguage: 'en-US' });
  }

  if (slug === 'about') {
    nodes = nodes.filter((n) => n !== article);
    const [, created] = head.match(/article:published_time" content="([^"]+)/);
    const [, modified] = head.match(/article:modified_time" content="([^"]+)/);
    nodes.unshift({ '@type': 'ProfilePage', '@id': `${url}#webpage`, url, name: 'About William Todd, CyberChecklists', description, dateCreated: created, dateModified: modified, mainEntity: { '@id': PERSON_ID }, isPartOf: SITE, inLanguage: 'en-US' }, {
      ...PERSON, description: 'IT support and cybersecurity engineer who works with small businesses and point-of-sale systems, and writes the CyberChecklists guides and templates.', worksFor: ORG,
      knowsAbout: ['Small business cybersecurity', 'Point-of-sale (POS) system security', 'Security policy writing', 'Incident response', 'Email authentication (DMARC, SPF, DKIM)', 'Microsoft 365 security', 'HIPAA Security Rule', 'FTC Safeguards Rule', 'PCI DSS'],
    });
  }

  if (APPS[slug]) {
    let app = nodes.find((n) => n['@type'] === 'WebApplication');
    if (!app) nodes.splice(1, 0, (app = { '@type': 'WebApplication', url, description }));
    Object.assign(app, { '@id': `${url}#app`, operatingSystem: 'Any (web browser)', browserRequirements: 'Requires JavaScript', isAccessibleForFree: true, offers: FREE, author: PERSON, publisher: ORG, inLanguage: 'en-US', ...APPS[slug] });
    const dates = article ?? { dateModified: visibleDate };
    if (dates.datePublished) app.datePublished = dates.datePublished;
    app.dateModified = dates.dateModified;
  }

  for (const [name, encodingFormat, title, text] of DOWNLOADS[slug] ?? []) {
    if (!main.includes(`href="${name}"`) || !fs.existsSync(path.join(ROOT, 'public', name))) throw new Error(`${slug}: ${name} is not linked or missing`);
    nodes.push({ '@type': 'DigitalDocument', '@id': `${BASE}${name}`, name: title, description: text, url: `${BASE}${name}`, encodingFormat, isAccessibleForFree: true, author: PERSON, publisher: ORG, inLanguage: 'en-US' });
  }

  if (slug === 'templates') {
    main = main.replace(/<div class="(docx|binder)"(?: id="[^"]*")?>(?=[\s\S]*?gumroad\.com\/l\/([\w-]+))/g, '<div class="$1" id="kit-$2">');
    const cards = main.split(/(?=<div class="(?:docx|binder)" id="kit-)/).slice(1);
    const kits = cards.map(product);
    const free = product('<h3>Free Employee Offboarding Security Checklist</h3><p>One-page editable Word checklist: accounts, MFA, shared passwords, SaaS, devices, files.</p><span class="amt">$0</span>gumroad.com/l/dkgifm');
    free['@id'] = free.url = free.offers.url;
    delete free.offers.hasMerchantReturnPolicy;
    kits.push(free);
    const list = nodes.find((n) => n['@type'] === 'CollectionPage').mainEntity;
    list.numberOfItems = kits.length;
    list.itemListElement = kits.map((k, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@id': k['@id'] } }));
    nodes.push(...kits);
  }

  if (slug === 'healthcare-data-breach-statistics') {
    const csv = 'data/healthcare-breaches-monthly.csv';
    if (!main.includes(`href="${csv}"`) || !fs.existsSync(path.join(ROOT, 'public', csv))) throw new Error(`${slug}: ${csv} is not linked or missing`);
    Object.assign(nodes.find((n) => n['@type'] === 'Dataset'), {
      '@id': `${url}#dataset`, creator: PERSON, publisher: ORG, isAccessibleForFree: true, datePublished: article.datePublished.slice(0, 10),
      keywords: ['healthcare data breaches', 'HIPAA breaches', 'HHS OCR breach portal'],
      isBasedOn: { '@type': 'Dataset', name: 'HHS OCR breach portal: breaches affecting 500 or more individuals', description: 'Breaches of unsecured protected health information affecting 500 or more individuals, as reported to the HHS Office for Civil Rights.', url: 'https://ocrportal.hhs.gov/ocr/breach/breach_report.jsf', creator: { '@type': 'GovernmentOrganization', name: 'U.S. Department of Health and Human Services, Office for Civil Rights' } },
      spatialCoverage: { '@type': 'Place', name: 'United States' },
      distribution: [{ '@type': 'DataDownload', name: 'Monthly breach counts and people affected', encodingFormat: 'text/csv', contentUrl: BASE + csv }],
    });
  }

  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }).replace(/</g, '\\u003c');
  let placed = false;
  head = head.replace(LD, () => (placed ? '' : ((placed = true), `<script type="application/ld+json">${json}</script>`)));
  write(headFile, head);
  write(mainFile, main.replace(LD, ''));

  lastmod[url] = nodes.filter((n) => n['@type'] !== 'Dataset').map((n) => n.dateModified).find(Boolean)?.slice(0, 10);
}

// Hub pages and the homepage have no edit date of their own, so they carry no lastmod rather than a made-up one.
const smFile = path.join(ROOT, 'public/sitemap.xml');
write(smFile, read(smFile).replace(/<loc>([^<]+)<\/loc>(?:<lastmod>[^<]*<\/lastmod>)?/g, (_, loc) => {
  if (!(loc in lastmod)) throw new Error(`sitemap lists ${loc}, which has no page in src/raw`);
  return `<loc>${loc}</loc>${lastmod[loc] ? `<lastmod>${lastmod[loc]}</lastmod>` : ''}`;
}));

console.log(stale.length ? `${CHECK ? 'out of date' : 'updated'}: ${stale.length} files` : 'schema up to date');
if (CHECK && stale.length) process.exit(1);

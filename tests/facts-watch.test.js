// Pure helpers of scripts/facts-watch.js (the weekly check of the AWS pages behind tests/facts.json).
// No network: only the text normalization and the quote/watch matching are tested here.
// Usage: node tests/facts-watch.test.js
const { decode, norm, pageText, fragments, needles, missingFrom } = require('../scripts/facts-watch.js');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const eq = (a, b, m) => { const same = JSON.stringify(a) === JSON.stringify(b); ok(same, m + (same ? '' : ` — got ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`)); };

// decode
eq(decode('a&nbsp;b &lt;p&gt; &quot;x&quot; &apos;y&apos;'), 'a b <p> "x" \'y\'', 'decode: named entities');
eq(decode('&lsquo;a&rsquo; &ldquo;b&rdquo; 1&ndash;2 &mdash;'), '\'a\' "b" 1-2 -', 'decode: typographic quotes and dashes');
eq(decode('&#36;29 &#8804; &#x24;5 &#X3c;1 &#x1F600;'), '$29 ≤ $5 <1 😀', 'decode: decimal and hex numeric entities (any case, beyond U+FFFF)');
eq(decode('&amp;lt; R&amp;D &amp;#36;'), '&lt; R&D &#36;', 'decode: &amp; is decoded last, so escaped entities stay escaped');

// norm
eq(norm('  Less  Than\n30\tMinutes '), 'less than 30 minutes', 'norm: lower case, whitespace collapsed and trimmed');
eq(norm('“A” „B" ‘c’ `d`'), '"a" "b" \'c\' \'d\'', 'norm: curly quotes become straight quotes');
eq(norm('1–2 — 3 − 4'), '1-2 - 3 - 4', 'norm: en/em dash and minus become a hyphen');
eq(norm('Basic | Core checks • Health · API'), 'basic core checks health api', 'norm: table and list separators become spaces');
eq(norm('&lt; 30&nbsp;mins'), '< 30 mins', 'norm: entities are decoded first');
eq(pageText('These PoPs host <a href="x">Amazon CloudFront</a>, a CDN (<a>Amazon Route 53</a> ) and more.'),
  'these pops host amazon cloudfront, a cdn (amazon route 53) and more.', 'pageText: no stray space where a link meets punctuation');

// pageText
eq(pageText('<html><head><style>p { color: red }</style><script>var x = "<b>no</b>";</script></head><body><h1>S3</h1><p>Up to <b>50&nbsp;TB</b></p></body></html>'),
  's3 up to 50 tb', 'pageText: tags, scripts and styles removed; text normalized');
eq(pageText('<td>&lt; 15 mins</td><td>&#x3c; 1 hour</td>'), '< 15 mins < 1 hour', 'pageText: an escaped "<" in the text survives tag removal');

// fragments
eq(fragments('All new object uploads are encrypted'), ['all new object uploads are encrypted'], 'fragments: a plain quote is one fragment');
eq(fragments('up to eight MFA devices ... of any type you like … more'), ['up to eight mfa devices', 'of any type you like'], 'fragments: split on "..." and "…"; parts under 3 words are dropped');
eq(fragments('Standard RIs | up to 72% off | 1-year or 3-year terms'), ['standard ris up to 72% off 1-year or 3-year terms'], 'fragments: a table row quoted with "|" is one fragment without the separators');
eq(fragments('Too short'), [], 'fragments: nothing to check when every part is under 3 words');

// needles: watch terms win over the quote; a fact with neither is only checked for reachability
eq(needles({ quote: 'One two three four', watch: ['T3.Micro', '< 30 mins'] }), ['t3.micro', '< 30 mins'], 'needles: watch terms (normalized) are used when present');
eq(needles({ quote: 'One two three four' }), ['one two three four'], 'needles: otherwise the fragments of the quote');
eq(needles({ sources: ['x'] }), [], 'needles: none for a fact without quote or watch terms');
eq(needles({ watch: [] }), [], 'needles: an empty watch list counts as none');

// missingFrom: all of a fact's source pages are searched
const p1 = pageText('<p>Spot Instances: up to a 90% discount</p>'), p2 = pageText('<p>A warning that is issued two minutes before the interruption</p>');
eq(missingFrom({ watch: ['90% discount', 'two minutes before'] }, [p1, p2]), [], 'missingFrom: each watch term may be on a different source page');
eq(missingFrom({ watch: ['90% discount', 'five minutes before'] }, [p1, p2]), ['five minutes before'], 'missingFrom: a watch term on no page is reported');
eq(missingFrom({ quote: 'issued two minutes before the interruption' }, [p1, p2]), [], 'missingFrom: a quote found on the second source passes');
eq(missingFrom({ quote: 'up to a 90% discount ... issued two minutes before' }, [p1, p2]).length, 1, 'missingFrom: a quote must be whole on one page (fragments spread over two pages do not pass)');
eq(missingFrom({ quote: 'this text is gone' }, [p1, p2]), ['this text is gone'], 'missingFrom: a quote on no page is reported');

console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
process.exit(fails ? 1 : 0);

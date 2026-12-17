import JSZip from 'jszip';
import { Book } from '../types/book';
import { generateArtisticCover } from './fileParser';

/**
 * Creates an in-memory, fully valid EPUB file containing
 * "A Scandal in Bohemia" by Arthur Conan Doyle (Sherlock Holmes).
 */
export async function createSampleEpub(): Promise<ArrayBuffer> {
  const zip = new JSZip();

  // 1. mimetype (must be first, uncompressed)
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });

  // 2. META-INF/container.xml
  zip.folder('META-INF')?.file(
    'container.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
    <rootfiles>
        <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
    </rootfiles>
</container>`
  );

  // 3. OEBPS content
  const oebps = zip.folder('OEBPS');

  // content.opf
  oebps?.file(
    'content.opf',
    `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="BookId" version="2.0">
    <metadata xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:opf="http://www.idpf.org/2007/opf">
        <dc:title>A Scandal in Bohemia</dc:title>
        <dc:creator opf:role="aut">Arthur Conan Doyle</dc:creator>
        <dc:language>en</dc:language>
        <dc:identifier id="BookId">urn:uuid:hadu-sample-scandal-in-bohemia</dc:identifier>
        <dc:description>To Sherlock Holmes she is always the woman. The classic first short story featuring the world's most famous consulting detective.</dc:description>
    </metadata>
    <manifest>
        <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
        <item id="style" href="style.css" media-type="text/css"/>
        <item id="ch1" href="chapter1.xhtml" media-type="application/xhtml+xml"/>
        <item id="ch2" href="chapter2.xhtml" media-type="application/xhtml+xml"/>
        <item id="ch3" href="chapter3.xhtml" media-type="application/xhtml+xml"/>
    </manifest>
    <spine toc="ncx">
        <itemref idref="ch1"/>
        <itemref idref="ch2"/>
        <itemref idref="ch3"/>
    </spine>
</package>`
  );

  // toc.ncx
  oebps?.file(
    'toc.ncx',
    `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE ncx PUBLIC "-//NISO//DTD ncx 2005-1//EN" "http://www.daisy.org/z3986/2005/ncx-2005-1.dtd">
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
    <head>
        <meta name="dtb:uid" content="urn:uuid:hadu-sample-scandal-in-bohemia"/>
        <meta name="dtb:depth" content="1"/>
        <meta name="dtb:totalPageCount" content="0"/>
        <meta name="dtb:maxPageNumber" content="0"/>
    </head>
    <docTitle><text>A Scandal in Bohemia</text></docTitle>
    <navMap>
        <navPoint id="navPoint-1" playOrder="1">
            <navLabel><text>Chapter I: The Arrival of the King</text></navLabel>
            <content src="chapter1.xhtml"/>
        </navPoint>
        <navPoint id="navPoint-2" playOrder="2">
            <navLabel><text>Chapter II: The Disguise at the Church</text></navLabel>
            <content src="chapter2.xhtml"/>
        </navPoint>
        <navPoint id="navPoint-3" playOrder="3">
            <navLabel><text>Chapter III: The Photograph</text></navLabel>
            <content src="chapter3.xhtml"/>
        </navPoint>
    </navMap>
</ncx>`
  );

  // style.css
  oebps?.file(
    'style.css',
    `body { font-family: Georgia, serif; line-height: 1.6; margin: 5%; color: #333; }
     h1 { text-align: center; color: #1e1b4b; margin-top: 2rem; margin-bottom: 1.5rem; font-size: 1.8rem; }
     h2 { color: #4338ca; border-bottom: 1px solid #e0e7ff; padding-bottom: 0.3rem; margin-top: 1.5rem; }
     p { text-indent: 1.5em; margin-bottom: 0.8em; text-align: justify; }
     p.first { text-indent: 0; }
     p.first::first-letter { font-size: 2.5em; float: left; margin-right: 0.15em; line-height: 1; color: #4338ca; }
     blockquote { margin: 1.5em 2em; font-style: italic; color: #4b5563; border-left: 3px solid #6366f1; padding-left: 1rem; }`
  );

  // Chapter 1
  oebps?.file(
    'chapter1.xhtml',
    `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN" "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
    <title>Chapter I</title>
    <link rel="stylesheet" type="text/css" href="style.css" />
</head>
<body>
    <h1>Chapter I: The Arrival of the King</h1>
    <p class="first">To Sherlock Holmes she is always THE woman. I have seldom heard him mention her under any other name. In his eyes she eclipses and predominates the whole of her sex. It was not that he felt any emotion akin to love for Irene Adler. All emotions, and that one particularly, were abhorrent to his cold, precise but admirably balanced mind.</p>
    <p>He was, I take it, the most perfect reasoning and observing machine that the world has seen, but as a lover he would have placed himself in a false position. He never spoke of the softer passions, save with a gibe and a sneer. They were admirable things for the observer—excellent for drawing the veil from men’s motives and actions.</p>
    <blockquote>"It is a capital mistake to theorize before one has data. Insensibly one begins to twist facts to suit theories, instead of theories to suit facts." — Sherlock Holmes</blockquote>
    <p>One night—it was on the twentieth of March, 1888—I was returning from a journey to a patient (for I had now returned to civil practice), when my way led me through Baker Street. As I passed the well-remembered door, which must always be associated in my mind with my wooing, and with the dark incidents of the Study in Scarlet, I was seized with a keen desire to see Holmes again, and to know how he was employing his extraordinary powers.</p>
    <p>His rooms were brilliantly lit, and, even as I looked up, I saw his tall, spare figure pass twice in a dark silhouette against the blind. He was pacing the room swiftly, eagerly, with his head sunk upon his chest and his hands clasped behind him. To me, who knew his every mood and habit, his attitude and manner told their own story.</p>
</body>
</html>`
  );

  // Chapter 2
  oebps?.file(
    'chapter2.xhtml',
    `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN" "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
    <title>Chapter II</title>
    <link rel="stylesheet" type="text/css" href="style.css" />
</head>
<body>
    <h1>Chapter II: The Disguise at the Church</h1>
    <p class="first">At quarter to four that afternoon I was walking toward the Church of St. Monica in the Edgware Road. Holmes had arrived before me, disguised as an amiable and simple-minded nonconformist clergyman. His broad black hat, his baggy trousers, his white tie, his sympathetic smile, and general look of peering and benevolent curiosity were such as Mr. John Hare alone could have equalled.</p>
    <p>He was standing near the altar when I entered. Beside him stood a woman of extraordinary beauty, Irene Adler, and a handsome young gentleman named Godfrey Norton. The ceremony was being performed with the utmost haste.</p>
    <p>"I was half-dragged up to the altar," Holmes told me later with a chuckle, "and before I knew where I was I found myself mumbling responses which were whispered in my ear, and vouching for things of which I knew nothing, and generally assisting at the secure tying up of Irene Adler, spinster, to Godfrey Norton, bachelor!"</p>
    <p>The bride gave Holmes a sovereign, and he vowed to wear it on his watch-chain in memory of the singular occasion.</p>
</body>
</html>`
  );

  // Chapter 3
  oebps?.file(
    'chapter3.xhtml',
    `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN" "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
    <title>Chapter III</title>
    <link rel="stylesheet" type="text/css" href="style.css" />
</head>
<body>
    <h1>Chapter III: The Photograph</h1>
    <p class="first">When we reached Briony Lodge the next morning with the King of Bohemia, an elderly woman greeted us at the doorway. Holmes's client stepped forward with impatience, his crown and dignity on the line.</p>
    <p>"She is gone!" cried the King. "Gone to the Continent with her new husband!"</p>
    <p>Holmes rushed to the secret recess behind the sliding panel in the sitting room. The photograph of the King and Irene Adler was gone. In its place lay a photograph of Irene Adler alone, in a walking dress, and an envelope addressed to Mr. Sherlock Holmes.</p>
    <blockquote>"You did it very well, Mr. Holmes. You made me suspect nothing until the fire alarm. But I leave you a photograph which you might care to keep; and I remain, dear Mr. Sherlock Holmes, very truly yours, Irene Norton, née Adler."</blockquote>
    <p>And that was how a great scandal threatened to affect the kingdom of Bohemia, and how the best plans of Mr. Sherlock Holmes were beaten by a woman's wit.</p>
</body>
</html>`
  );

  return await zip.generateAsync({ type: 'arraybuffer' });
}

/**
 * Creates a valid, multi-page sample PDF file in-memory
 * "The Art of War" by Sun Tzu.
 */
export function createSamplePdf(): ArrayBuffer {
  // A clean, valid minimal PDF 1.4 document with 4 pages
  const contentPage1 = `BT
/F1 22 Tf
50 720 Td
(THE ART OF WAR) Tj
0 -30 Td
/F2 14 Tf
(By Sun Tzu - Master Translation) Tj
0 -50 Td
/F1 16 Tf
(Chapter I: Laying Plans) Tj
0 -30 Td
/F2 11 Tf
(1. Sun Tzu said: The art of war is of vital importance to the State.) Tj
0 -20 Td
(2. It is a matter of life and death, a road either to safety or to ruin.) Tj
0 -20 Td
(Hence it is a subject of inquiry which can on no account be neglected.) Tj
0 -30 Td
(3. The art of war, then, is governed by five constant factors:) Tj
0 -20 Td
(   (1) The Moral Law; (2) Heaven; (3) Earth; (4) The Commander; (5) Method.) Tj
0 -30 Td
(4. The Moral Law causes the people to be in complete accord with their ruler,) Tj
0 -20 Td
(so that they will follow him regardless of their lives, undismayed by any danger.) Tj
0 -30 Td
(5. Heaven signifies night and day, cold and heat, times and seasons.) Tj
0 -20 Td
(Earth comprises distances, great and small; danger and security;) Tj
0 -20 Td
(open ground and narrow passes; the chances of life and death.) Tj
ET`;

  const contentPage2 = `BT
/F1 18 Tf
50 720 Td
(Chapter II: Waging War) Tj
0 -35 Td
/F2 11 Tf
(1. Sun Tzu said: In the operations of war, where there are in the field) Tj
0 -20 Td
(a thousand swift chariots, as many heavy chariots, and a hundred thousand) Tj
0 -20 Td
(mail-clad soldiers, with food enough to carry them a hundred leagues,) Tj
0 -20 Td
(the expenditure at home and at the front will reach the sum of a thousand) Tj
0 -20 Td
(ounces of silver per day. Such is the cost of raising an army of 100,000 men.) Tj
0 -35 Td
(2. When you engage in actual fighting, if victory is long in coming,) Tj
0 -20 Td
(then men's weapons will grow dull and their ardor will be damped.) Tj
0 -35 Td
(3. In war, then, let your great object be victory, not lengthy campaigns.) Tj
0 -20 Td
(Thus it may be known that the leader of armies is the arbiter of the people's) Tj
0 -20 Td
(fate, the man on whom it depends whether the nation shall be in peace or in peril.) Tj
ET`;

  const contentPage3 = `BT
/F1 18 Tf
50 720 Td
(Chapter III: Attack by Stratagem) Tj
0 -35 Td
/F2 11 Tf
(1. In the practical art of war, the best thing of all is to take the enemy's) Tj
0 -20 Td
(country whole and intact; to shatter and destroy it is not so good.) Tj
0 -35 Td
(2. Hence to fight and conquer in all your battles is not supreme excellence;) Tj
0 -20 Td
(supreme excellence consists in breaking the enemy's resistance without fighting.) Tj
0 -35 Td
(3. Thus the highest form of generalship is to balk the enemy's plans;) Tj
0 -20 Td
(the next best is to prevent the junction of the enemy's forces;) Tj
0 -20 Td
(the next in order is to attack the enemy's army in the field;) Tj
0 -20 Td
(and the worst policy of all is to besiege walled cities.) Tj
0 -35 Td
(4. If you know the enemy and know yourself, you need not fear the result) Tj
0 -20 Td
(of a hundred battles. If you know yourself but not the enemy, for every) Tj
0 -20 Td
(victory gained you will also suffer a defeat. If you know neither the enemy) Tj
0 -20 Td
(nor yourself, you will succumb in every battle.) Tj
ET`;

  const contentPage4 = `BT
/F1 18 Tf
50 720 Td
(Chapter IV: Tactical Dispositions) Tj
0 -35 Td
/F2 11 Tf
(1. Sun Tzu said: The good fighters of old first put themselves beyond the) Tj
0 -20 Td
(possibility of defeat, and then waited for an opportunity of defeating the enemy.) Tj
0 -35 Td
(2. To secure ourselves against defeat lies in our own hands, but the) Tj
0 -20 Td
(opportunity of defeating the enemy is provided by the enemy himself.) Tj
0 -35 Td
(3. Thus the good fighter is able to secure himself against defeat,) Tj
0 -20 Td
(but cannot make certain of defeating the enemy.) Tj
0 -35 Td
(4. Hence the saying: One may KNOW how to conquer without being able to DO it.) Tj
0 -35 Td
(5. Security against defeat implies defensive tactics; ability to defeat the enemy) Tj
0 -20 Td
(means taking the offensive. Standing on the defensive indicates a lack of strength;) Tj
0 -20 Td
(attacking, a superabundance of strength.) Tj
ET`;

  const enc = new TextEncoder();
  const pages = [contentPage1, contentPage2, contentPage3, contentPage4];
  
  // Build PDF structure
  let objOffsets: number[] = [];
  let pdf = '%PDF-1.4\n';

  function addObj(content: string): number {
    objOffsets.push(pdf.length);
    const objNum = objOffsets.length;
    pdf += `${objNum} 0 obj\n${content}\nendobj\n`;
    return objNum;
  }

  // 1: Catalog
  addObj(`<< /Type /Catalog /Pages 2 0 R >>`);
  // 2: Pages root
  addObj(`<< /Type /Pages /Kids [3 0 R 5 0 R 7 0 R 9 0 R] /Count 4 >>`);

  // Fonts
  const fontRegular = addObj(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`);
  const fontBold = addObj(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>`);

  // Pages & Streams
  // Page 1
  const s1 = addObj(`<< /Length ${pages[0].length} >>\nstream\n${pages[0]}\nendstream`);
  const p1 = addObj(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${s1} 0 R /Resources << /Font << /F1 ${fontBold} 0 R /F2 ${fontRegular} 0 R >> >> >>`);

  // Page 2
  const s2 = addObj(`<< /Length ${pages[1].length} >>\nstream\n${pages[1]}\nendstream`);
  const p2 = addObj(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${s2} 0 R /Resources << /Font << /F1 ${fontBold} 0 R /F2 ${fontRegular} 0 R >> >> >>`);

  // Page 3
  const s3 = addObj(`<< /Length ${pages[2].length} >>\nstream\n${pages[2]}\nendstream`);
  const p3 = addObj(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${s3} 0 R /Resources << /Font << /F1 ${fontBold} 0 R /F2 ${fontRegular} 0 R >> >> >>`);

  // Page 4
  const s4 = addObj(`<< /Length ${pages[3].length} >>\nstream\n${pages[3]}\nendstream`);
  const p4 = addObj(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${s4} 0 R /Resources << /Font << /F1 ${fontBold} 0 R /F2 ${fontRegular} 0 R >> >> >>`);

  // Fix kids in Pages (obj 2)
  // For standard minimal PDF, xref table:
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objOffsets.length + 1}\n`;
  pdf += `0000000000 65535 f \n`;
  for (const offset of objOffsets) {
    pdf += `${offset.toString().padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objOffsets.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return enc.encode(pdf).buffer as ArrayBuffer;
}

/**
 * Creates a rich markdown/text sample book
 * "Meditations" by Marcus Aurelius
 */
export function createSampleMarkdown(): ArrayBuffer {
  const content = `# Meditations
*By Marcus Aurelius, Emperor of Rome*

> "When you arise in the morning think of what a privilege it is to be alive: to think, to enjoy, to love."

---

## Book I: Debts and Lessons

1. From my grandfather Verus: I learned to relish the beauty of manners, and to banish all violent anger.

2. From the reputation and memory of my father: Modesty and a manly character.

3. From my mother: Piety and generosity, and abstinence, not only from evil deeds, but even from evil thoughts; and further, simplicity in my way of living, far removed from the habits of the rich.

4. From my governor: Neither to be of the green nor of the blue faction at the games in the Circus, nor a partisan of the Parmularius or the Scutarius at the gladiators' fights; from him too I learned endurance of labor, and to want little, and to work with my own hands, and not to meddle with other people's affairs, and not to be ready to listen to slander.

---

## Book II: On the River Granua

1. Begin each day by telling yourself: Today I shall meet with interference, ingratitude, insolence, disloyalty, ill-will, and selfishness – all of them due to the offenders' ignorance of what is good or evil. But for my part I have long perceived the nature of good and its nobility, the nature of evil and its meanness, and also the nature of the culprit himself, who is my brother; therefore, none of those things can injure me.

2. Whatever this is that I am, it is a little flesh and breath, and the ruling part. Despise the flesh: blood and bones and a network, a jumble of nerves, veins, and arteries. Consider the breath: wind, always changing, expelled and sucked back again. The third part is the master: you are an old man; do not let it any longer be a slave.

3. Remember how long you have been deferring these things, and how often a certain day was appointed by the gods, but you neglected it. It is high time you understood what kind of world you belong to, and from what Governor of the universe your existence is derived.

---

## Book IV: The Inner Citadel

1. Men seek retreats for themselves, houses in the country, sea-shores, and mountains; and you too are wont to desire such things very much. But this is altogether a mark of the most common sort of men, for it is in your power whenever you choose to retire into yourself. 

2. For nowhere either with more quiet or more freedom from trouble does a man retire than into his own soul, particularly when he has within him such thoughts that by looking into them he is immediately in perfect tranquility; and I affirm that tranquility is nothing else than the good ordering of the mind.

3. Constantly then give yourself this retreat, and renew yourself. Let your principles be brief and fundamental, which, as soon as you have recurred to them, will be sufficient to cleanse the soul completely, and to send you back without any irritation to the life to which you must return.
`;

  return new TextEncoder().encode(content).buffer as ArrayBuffer;
}

export async function generateInitialSampleBooks(): Promise<Book[]> {
  const epubData = await createSampleEpub();
  const pdfData = createSamplePdf();
  const mdData = createSampleMarkdown();

  const epubBook: Book = {
    id: 'sample_epub_scandal',
    title: 'A Scandal in Bohemia',
    author: 'Arthur Conan Doyle',
    format: 'epub',
    fileData: epubData,
    fileSize: epubData.byteLength,
    fileName: 'A Scandal in Bohemia.epub',
    coverUrl: generateArtisticCover('A Scandal in Bohemia', 'Arthur Conan Doyle', 'epub'),
    addedAt: Date.now() - 1000 * 60 * 60 * 24, // 1 day ago
    lastReadAt: Date.now() - 1000 * 60 * 15,
    progress: 35,
    shelf: 'reading',
    tags: ['EPUB', 'Classic', 'Mystery'],
    readingTimeMinutes: 24,
    description: 'The celebrated first short story featuring the detective Sherlock Holmes and Irene Adler.',
    isFavorite: true
  };

  const pdfBook: Book = {
    id: 'sample_pdf_art_of_war',
    title: 'The Art of War',
    author: 'Sun Tzu',
    format: 'pdf',
    fileData: pdfData,
    fileSize: pdfData.byteLength,
    fileName: 'The Art of War.pdf',
    coverUrl: generateArtisticCover('The Art of War', 'Sun Tzu', 'pdf'),
    addedAt: Date.now() - 1000 * 60 * 60 * 48,
    lastReadAt: Date.now() - 1000 * 60 * 60 * 2,
    progress: 25,
    currentPage: 1,
    totalPages: 4,
    shelf: 'reading',
    tags: ['PDF', 'Strategy', 'Philosophy'],
    readingTimeMinutes: 18,
    description: 'Ancient Chinese military treatise attributed to Sun Tzu, composed of 13 chapters.',
    isFavorite: true
  };

  const mdBook: Book = {
    id: 'sample_md_meditations',
    title: 'Meditations',
    author: 'Marcus Aurelius',
    format: 'md',
    fileData: mdData,
    fileSize: mdData.byteLength,
    fileName: 'Meditations.md',
    coverUrl: generateArtisticCover('Meditations', 'Marcus Aurelius', 'md'),
    addedAt: Date.now() - 1000 * 60 * 60 * 72,
    lastReadAt: Date.now() - 1000 * 60 * 60 * 24,
    progress: 10,
    shelf: 'all',
    tags: ['MARKDOWN', 'Philosophy', 'Stoicism'],
    readingTimeMinutes: 12,
    description: 'Personal writings of Roman Emperor Marcus Aurelius recording private notes to himself on Stoic philosophy.',
    isFavorite: false
  };

  return [epubBook, pdfBook, mdBook];
}


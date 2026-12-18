import { card, mod, prac, q } from '../kit'
import { PRON_SHORT } from './pron'

// Arabic course, group A1: pronunciation (AR2). Minimal pairs for the sounds an Italian speaker merges, length and
// shadda, hamza, the stress rule, the article in connected speech. Pausal forms unless a case ending is the point.
//
// CLAIMS THE AUTHOR IS NOT FULLY SURE ABOUT (reviewers: please check):
//   1. Dialect notes on ق (hamza in Cairo and Damascus, g in the Gulf and among Bedouin): broad strokes.
//   2. Minimal pairs chosen from dictionary forms; هَلْ is a particle, the others are nouns.

export const arPronuncia = mod(
  'ar-pron',
  'Pronuncia',
  'Le coppie di suoni da non confondere, vocali lunghe e shadda, hamza e ʿayn, la regola dell’accento, l’articolo nel discorso',
  'a1',
  `<p class="lead">Per un italiano l'arabo ha pochi suoni davvero nuovi, ma conta distinguerli: <b>كَلْب</b> [KALB] è il cane, <b>قَلْب</b> [QALB] è il cuore. Questo modulo allena le coppie che l'orecchio italiano tende a fondere, poi la lunghezza delle vocali, l'accento e l'articolo nella frase.</p>
${PRON_SHORT}
<h3>1. Le coppie da non confondere</h3>
<p>Ogni riga ha due parole che differiscono per un solo suono. Leggile ad alta voce alternandole, finché la differenza diventa naturale.</p>
<div class="tblw"><table><tr><th>Coppia</th><th>Parola 1</th><th>Parola 2</th><th>Come si distinguono</th></tr>
<tr><td>ك / ق</td><td>كَلْب [KALB] cane</td><td>قَلْب [QALB] cuore</td><td>la q si chiude molto più in fondo, contro l’ugola</td></tr>
<tr><td>ه / ح</td><td>هَلْ [HAL] particella delle domande sì/no</td><td>حَلّ [ḤALL] soluzione</td><td>la h è un respiro leggero; la ḥ un soffio forte con la gola stretta</td></tr>
<tr><td>ح / خ</td><td>حَال [ḤAAL] stato, condizione</td><td>خَال [KHAAL] zio (materno)</td><td>la ḥ è liscia, la kh raschia come la jota spagnola</td></tr>
<tr><td>ء / ع</td><td>أَلَم [A-lam] dolore</td><td>عَلَم [ʿA-lam] bandiera</td><td>la hamza è un colpo secco; la ʿayn una stretta della gola, con voce</td></tr>
<tr><td>س / ص</td><td>سَيْف [SAYF] spada</td><td>صَيْف [ṢAYF] estate</td><td>la ṣ ha la lingua bassa e la a scura, quasi o</td></tr>
<tr><td>ت / ط</td><td>تِين [TIIN] fichi</td><td>طِين [ṬIIN] fango</td><td>come sopra: ṭ enfatica, suono più cupo</td></tr>
<tr><td>د / ض</td><td>دَرْب [DARB] sentiero</td><td>ضَرْب [ḌARB] colpo</td><td>ḍ enfatica</td></tr>
<tr><td>ث / س</td><td>ثَوْب [THAWB] veste</td><td>سَيْف [SAYF] spada</td><td>th con la lingua tra i denti, s dietro i denti</td></tr>
<tr><td>ذ / ز</td><td>ذَهَب [DHA-hab] oro</td><td>زَهْرَة [ZAH-ra] fiore</td><td>dh con la lingua tra i denti, z come la s di <i>rosa</i></td></tr>
</table></div>
<h3>2. Come si fanno i suoni di gola</h3>
<ul><li><b>ح [ḥ]</b>: appanna un vetro con un «hhh» forte, poi stringi un po' la gola: è la ḥ. Non raschia.</li><li><b>ع [ʿ]</b>: è la stessa posizione della ḥ, ma <b>con la voce</b>. Prova a dire «aaa» stringendo la gola come per un piccolo conato: عَيْن [ʿAYN] (occhio), عَلَم [ʿA-lam].</li><li><b>ء [ʾ]</b>: il colpo di glottide che fai in mezzo a «a-a» detto staccato. Dentro la parola si sente bene: سُؤَال [su-ʾAAL] (domanda), رَأْس [RAʾS] (testa), بِئْر [BIʾR] (pozzo), مَاء [MAAʾ] (acqua).</li><li><b>خ [kh]</b> e <b>غ [gh]</b>: la stessa posizione, in fondo al palato; la prima senza voce (jota spagnola), la seconda con la voce (r francese): غُرْفَة [GHUR-fa].</li></ul>
<h3>3. Le enfatiche e la vocale scura</h3>
<p>ص ض ط ظ si dicono con il dorso della lingua basso e spinto indietro. L'effetto più facile da sentire è sulla vocale vicina: la a diventa scura, quasi una o. سَيْف [SAYF] ha una a chiara, صَيْف [ṢAYF] una a cupa. Lo stesso scurimento, più leggero, avviene vicino a ق خ غ: قَلْب [QALB], خَال [KHAAL]. Se non riesci ancora a fare l'enfatica, scurire la vocale basta già a farti capire.</p>
<h3>4. Lunghezza: vocali e consonanti</h3>
<p>In arabo la lunghezza cambia il significato, come la doppia in italiano (<i>caro</i> e <i>carro</i>). Tieni le vocali lunghe per il doppio del tempo:</p>
<ul><li><b>Vocale breve / lunga</b>: جَمَل [JA-mal] (cammello) e جَمَال [ja-MAAL] (bellezza). Nota che anche l'accento si sposta.</li><li><b>Consonante semplice / doppia</b>: حَمَام [ḥa-MAAM] (colombe) e حَمَّام [ḥam-MAAM] (bagno). La shadda si tiene come la m di <i>mamma</i>.</li></ul>
<h3>5. La regola dell'accento</h3>
<p>L'accento arabo non si scrive ma si calcola dalle sillabe, contando dalla fine. Una sillaba è <b>leggera</b> se finisce con una vocale breve (ka, mi), <b>pesante</b> se ha una vocale lunga o finisce con una consonante (taa, mad).</p>
<ol><li>Se l'ultima sillaba ha una vocale lunga + consonante, o due consonanti, l'accento va lì: كِتَاب [ki-TAAB], جَمِيل [ja-MIIL].</li><li>Altrimenti, se la penultima è pesante, l'accento va sulla penultima: مُدَرِّس [mu-DAR-ris] (insegnante), شُكْرًا [SHUK-ran].</li><li>Altrimenti va sulla terzultima: مَكْتَبَة [MAK-ta-ba] (biblioteca), جَامِعَة [JAA-mi-ʿa] (università), طَاوِلَة [ṬAA-wi-la] (tavolo).</li></ol>
<p>L'articolo al- non prende mai l'accento: الْكِتَاب [al-ki-TAAB]. Nel parlato egiziano si sente spesso mad-RA-sa al posto di [MAD-ra-sa]: se lo senti, non è un errore, è il dialetto.</p>
<h3>6. Parola da sola e parola nella frase</h3>
<p>Le parole hanno una desinenza di caso (-u, -a, -i, spesso con la n del tanwīn) che <b>cade quando ti fermi</b>, a fine frase o quando dici la parola da sola. Il corso scrive la forma «in pausa», quella che usi davvero: كِتَاب [ki-TAAB]. La forma piena, che sentirai in un telegiornale o leggendo ad alta voce un testo formale, è كِتَابٌ [ki-TAA-bun]. All'inizio non serve produrla: basta riconoscerla.</p>
<h3>7. L'articolo nella frase</h3>
<p>La a di al- si dice solo a inizio frase. Dopo una parola che finisce in vocale cade e la l si lega alla parola prima: <b>فِي</b> [FII] (in) + الْبَيْت si dice <i>fil-bayt</i>, «nella casa». Con le lettere solari la l si assimila come sempre: فِي + الشَّمْس si dice <i>fish-shams</i>, «al sole». Le trascrizioni del corso mostrano le parole una per una; nelle frasi dei moduli successivi troverai la forma legata scritta per intero.</p>
<h3>8. La ق nei dialetti</h3>
<p>Nello standard la ق è sempre [q]. Nei dialetti cambia: al Cairo e a Damasco diventa spesso una hamza (قَلْب si sente come «ʾalb»), nel Golfo e tra i beduini una g («galb»). Per farti capire ovunque usa la [q] dello standard.</p>
<h3>In sintesi</h3>
<p>Allena le coppie ك/ق, ه/ح, ح/خ, ء/ع e le enfatiche; tieni lunghe le vocali lunghe e doppie le consonanti con la shadda; calcola l'accento dalla fine della parola; nella frase la a di al- cade dopo una vocale.</p>
<div class="say"><b>Da leggere, alternando.</b> «كَلْب، قَلْب. سَيْف، صَيْف. جَمَل، جَمَال.» [KALB QALB SAYF ṢAYF JA-mal ja-MAAL]</div>`,
  [
    q(
      'q1',
      'Che differenza c’è tra كَلْب e قَلْب?',
      ['cane e cuore: k e q di gola', 'sono la stessa parola', 'cane e cani', 'cuore e cuori'],
      0,
      'Cambia solo la prima consonante: كَلْب [KALB] con la k è il cane, قَلْب [QALB] con la q di gola è il cuore.',
    ),
    q(
      'q2',
      'Qual è la differenza tra ح [ḥ] e ع [ʿ]?',
      [
        'ʿ è la ḥ detta con la voce',
        'ḥ è la ʿ detta raschiando',
        'sono due nomi della stessa lettera',
        'ʿ si legge come una a',
      ],
      0,
      'Le due lettere si fanno nella stessa posizione della gola: la ḥ è un soffio senza voce, la ʿ ha la voce.',
    ),
    q(
      'q3',
      'Dove cade l’accento in مَكْتَبَة (biblioteca)?',
      ['[MAK-ta-ba]', '[mak-TA-ba]', '[mak-ta-BA]', 'non ha accento'],
      0,
      'Le ultime due sillabe, ta e ba, sono leggere: l’accento risale alla terzultima, mak, che è chiusa da consonante.',
    ),
    q(
      'q4',
      'Che cosa cambia tra حَمَام e حَمَّام?',
      ['la m doppia: colombe e bagno', 'la vocale finale', 'il genere della parola', 'niente, sono due grafie'],
      0,
      'La shadda raddoppia la m: حَمَام [ḥa-MAAM] sono le colombe, حَمَّام [ḥam-MAAM] è il bagno.',
    ),
    q(
      'q5',
      'Come si sente vicino a una enfatica come ص la vocale a?',
      ['scura, quasi una o', 'chiara, quasi una e', 'più lunga', 'nasale'],
      0,
      'Le enfatiche abbassano e arretrano la lingua: la a vicina si scurisce, come in صَيْف [ṢAYF] contro سَيْف [SAYF].',
    ),
    q(
      'q6',
      'Come si dice «nella casa», فِي più الْبَيْت?',
      ['fil-bayt', 'fii al-bayt', 'fi-lal-bayt', 'fiy-bayt'],
      0,
      'Dopo la vocale di فِي la a dell’articolo cade e la l si lega alla parola prima: si sente fil-bayt.',
    ),
    q(
      'q7',
      'Perché il corso scrive كِتَاب [ki-TAAB] e non kitaabun?',
      ['è la forma in pausa, detta da sola', 'kitaabun è un errore', 'kitaabun è il plurale', 'è la forma egiziana'],
      0,
      'La desinenza del caso cade quando ci si ferma: detta da sola la parola è كِتَاب [ki-TAAB], la forma piena è كِتَابٌ [ki-TAA-bun].',
    ),
    q(
      'q8',
      'Che cosa distingue جَمَل da جَمَال?',
      ['la a lunga: cammello e bellezza', 'la consonante iniziale', 'l’articolo', 'il plurale'],
      0,
      'Nella seconda parola la a è lunga e l’accento si sposta: جَمَل [JA-mal] è il cammello, جَمَال [ja-MAAL] la bellezza.',
    ),
  ],
  [
    card('c1', 'ك / ق', 'كَلْب [KALB] cane, قَلْب [QALB] cuore: la q si chiude più in fondo alla gola.'),
    card('c2', 'ه / ح', 'هَلْ [HAL] particella di domanda, حَلّ [ḤALL] soluzione: respiro leggero contro soffio forte.'),
    card('c3', 'ح / خ', 'حَال [ḤAAL] stato, خَال [KHAAL] zio: la ḥ non raschia, la kh sì.'),
    card('c4', 'ء / ع', 'أَلَم [A-lam] dolore, عَلَم [ʿA-lam] bandiera: colpo secco contro stretta della gola con voce.'),
    card('c5', 'س / ص', 'سَيْف [SAYF] spada, صَيْف [ṢAYF] estate: con l’enfatica la a diventa scura.'),
    card(
      'c6',
      'Lunghezza',
      'جَمَل [JA-mal] cammello, جَمَال [ja-MAAL] bellezza; حَمَام [ḥa-MAAM] colombe, حَمَّام [ḥam-MAAM] bagno.',
    ),
    card(
      'c7',
      'Accento',
      'Ultima se lunga + consonante o due consonanti; altrimenti penultima se pesante; altrimenti terzultima. Mai sull’articolo.',
    ),
    card(
      'c8',
      'Forma in pausa',
      'Detta da sola la parola perde la desinenza: كِتَاب [ki-TAAB]; forma piena كِتَابٌ [ki-TAA-bun].',
    ),
    card('c9', 'al- nella frase', 'Dopo una vocale la a di al- cade: فِي + الْبَيْت = fil-bayt (nella casa).'),
  ],
  [
    prac(
      'p1',
      'Leggi le coppie ad alta voce e traduci: كَلْب / قَلْب, سَيْف / صَيْف, تِين / طِين.',
      'كَلْب [KALB] cane / قَلْب [QALB] cuore; سَيْف [SAYF] spada / صَيْف [ṢAYF] estate; تِين [TIIN] fichi / طِين [ṬIIN] fango.',
    ),
    prac(
      'p2',
      'Segna la sillaba accentata: مُدَرِّس, جَامِعَة, كِتَاب, شُكْرًا.',
      'مُدَرِّس [mu-DAR-ris] (penultima chiusa), جَامِعَة [JAA-mi-ʿa] (ultime due leggere: terzultima), كِتَاب [ki-TAAB] (ultima lunga e chiusa), شُكْرًا [SHUK-ran] (penultima chiusa).',
    ),
    prac(
      'p3',
      'Leggi e spiega la differenza: حَمَام e حَمَّام, جَمَل e جَمَال.',
      'حَمَام [ḥa-MAAM] colombe, حَمَّام [ḥam-MAAM] bagno: la shadda raddoppia la m. جَمَل [JA-mal] cammello, جَمَال [ja-MAAL] bellezza: la a lunga sposta anche l’accento.',
    ),
    prac(
      'p4',
      'Leggi le parole con la hamza e con la ʿayn: سُؤَال, رَأْس, عَيْن, عَلَم.',
      'سُؤَال [su-ʾAAL] domanda, رَأْس [RAʾS] testa (colpo di glottide), عَيْن [ʿAYN] occhio, عَلَم [ʿA-lam] bandiera (stretta della gola con voce).',
    ),
    prac(
      'p5',
      'Come si dicono «nella casa» (فِي + الْبَيْت) e «al sole» (فِي + الشَّمْس)?',
      'fil-bayt e fish-shams: la a dell’articolo cade dopo la vocale di فِي; davanti alla solare ش la l si assimila e la ش raddoppia.',
    ),
  ],
)

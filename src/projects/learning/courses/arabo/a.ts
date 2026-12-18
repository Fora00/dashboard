import { card, mod, prac, q } from '../kit'
import { PRON_FULL } from './pron'

// Arabic course (Modern Standard Arabic), group A1, for an Italian speaker. Text only, offline.
//
// PRONUNCIATION CONVENTION (the same in every module): see pron.ts. Every Arabic word carries full harakat (normal
// texts do not print them); the respelling [ ] is checked mechanically by respell.test.ts (syllables, stress rule,
// consonants). Pausal pronunciation: a word said alone drops its case ending (كِتَاب [ki-TAAB], not kitaabun).
//
// CLAIMS THE AUTHOR IS NOT FULLY SURE ABOUT (reviewers: please check):
//   1. Stress: the "classical" MSA rule taught in Italian textbooks; Egyptian and Levantine speakers stress some
//      words differently (mad-RA-sa). The course states it.
//   2. ض described as an emphatic d: the modern pronunciation, not the historical lateral sound.

export const arAlfabeto = mod(
  'ar-alfabeto',
  'L’alfabeto arabo',
  'Le 28 lettere, le forme legate, le vocali brevi (harakat), shadda, tāʾ marbūṭa, l’articolo al-',
  'a1',
  `<p class="lead">L'arabo si scrive <b>da destra a sinistra</b>, con <b>28 lettere</b> che sono quasi tutte consonanti. Sembra difficile, ma il sistema è regolare: ogni lettera ha un solo suono, e molte si distinguono solo per i puntini. In un paio di settimane leggerai parole come <b>كِتَاب</b> [ki-TAAB] (libro) e <b>بَيْت</b> [BAYT] (casa).</p>
<h3>Come funziona la scrittura</h3>
<ul><li><b>Da destra a sinistra</b>: la prima lettera di كِتَاب è la ك, quella più a destra. I numeri invece si leggono da sinistra a destra, come da noi.</li><li><b>Sempre legato</b>: non esiste lo stampatello. Le lettere di una parola si uniscono tra loro, e per questo ogni lettera ha fino a <b>quattro forme</b>: isolata, iniziale, centrale e finale. La base è la stessa, cambia l'attacco.</li><li><b>Le vocali brevi non si scrivono</b>: nei giornali e nei cartelli trovi solo le consonanti e le vocali lunghe. Le vocali brevi (le <b>harakat</b>, piccoli segni sopra e sotto la lettera) si stampano nei libri per bambini, nei testi per chi impara e nel Corano. In questo corso ci sono <b>sempre</b>.</li><li><b>Niente maiuscole</b>: l'arabo non ha lettere maiuscole né minuscole.</li></ul>
<h3>Come leggere le trascrizioni (in tutto il corso)</h3>
${PRON_FULL}
<h3>1. Le 28 lettere</h3>
<p>Le forme vanno lette da destra: isolata, iniziale (si lega a sinistra), centrale, finale. Il trattino «ـ» indica dove la lettera si attacca alle altre.</p>
<div class="tblw"><table><tr><th>Forme</th><th>Nome</th><th>Suono</th><th>Esempio</th></tr>
<tr><td>ا ـا</td><td>alif</td><td>vocale lunga <b>aa</b>; a inizio parola regge la hamza</td><td>بَاب [BAAB] porta</td></tr>
<tr><td>ب بـ ـبـ ـب</td><td>bāʾ</td><td>b</td><td>بَيْت [BAYT] casa</td></tr>
<tr><td>ت تـ ـتـ ـت</td><td>tāʾ</td><td>t</td><td>تُفَّاح [tuf-FAAḤ] mele</td></tr>
<tr><td>ث ثـ ـثـ ـث</td><td>thāʾ</td><td><b>th</b> di <i>think</i></td><td>ثَلَاثَة [tha-LAA-tha] tre</td></tr>
<tr><td>ج جـ ـجـ ـج</td><td>jīm</td><td><b>j</b>, la g di <i>giorno</i></td><td>جَمِيل [ja-MIIL] bello</td></tr>
<tr><td>ح حـ ـحـ ـح</td><td>ḥāʾ</td><td><b>ḥ</b>, h soffiata forte</td><td>حُبّ [ḤUBB] amore</td></tr>
<tr><td>خ خـ ـخـ ـخ</td><td>khāʾ</td><td><b>kh</b>, come la jota spagnola</td><td>خُبْز [KHUBZ] pane</td></tr>
<tr><td>د ـد</td><td>dāl</td><td>d</td><td>دَرْس [DARS] lezione</td></tr>
<tr><td>ذ ـذ</td><td>dhāl</td><td><b>dh</b>, la th di <i>this</i></td><td>ذَهَب [DHA-hab] oro</td></tr>
<tr><td>ر ـر</td><td>rāʾ</td><td>r vibrata, come in italiano</td><td>رَجُل [RA-jul] uomo</td></tr>
<tr><td>ز ـز</td><td>zāy</td><td><b>z</b>, la s di <i>rosa</i></td><td>زَيْت [ZAYT] olio</td></tr>
<tr><td>س سـ ـسـ ـس</td><td>sīn</td><td>s di <i>sole</i></td><td>سَلَام [sa-LAAM] pace</td></tr>
<tr><td>ش شـ ـشـ ـش</td><td>shīn</td><td><b>sh</b>, la sc di <i>scena</i></td><td>شَمْس [SHAMS] sole</td></tr>
<tr><td>ص صـ ـصـ ـص</td><td>ṣād</td><td><b>ṣ</b>, s enfatica</td><td>صَغِير [ṣa-GHIIR] piccolo</td></tr>
<tr><td>ض ضـ ـضـ ـض</td><td>ḍād</td><td><b>ḍ</b>, d enfatica</td><td>ضَيْف [ḌAYF] ospite</td></tr>
<tr><td>ط طـ ـطـ ـط</td><td>ṭāʾ</td><td><b>ṭ</b>, t enfatica</td><td>طَالِب [ṬAA-lib] studente</td></tr>
<tr><td>ظ ظـ ـظـ ـظ</td><td>ẓāʾ</td><td><b>ẓ</b>, dh enfatica</td><td>ظُهْر [ẒUHR] mezzogiorno</td></tr>
<tr><td>ع عـ ـعـ ـع</td><td>ʿayn</td><td><b>ʿ</b>, contrazione della gola</td><td>عَيْن [ʿAYN] occhio</td></tr>
<tr><td>غ غـ ـغـ ـغ</td><td>ghayn</td><td><b>gh</b>, la r francese</td><td>غُرْفَة [GHUR-fa] stanza</td></tr>
<tr><td>ف فـ ـفـ ـف</td><td>fāʾ</td><td>f</td><td>فِيل [FIIL] elefante</td></tr>
<tr><td>ق قـ ـقـ ـق</td><td>qāf</td><td><b>q</b>, k in fondo alla gola</td><td>قَلَم [QA-lam] penna</td></tr>
<tr><td>ك كـ ـكـ ـك</td><td>kāf</td><td>k</td><td>كَلْب [KALB] cane</td></tr>
<tr><td>ل لـ ـلـ ـل</td><td>lām</td><td>l</td><td>لَيْل [LAYL] notte</td></tr>
<tr><td>م مـ ـمـ ـم</td><td>mīm</td><td>m</td><td>مَاء [MAAʾ] acqua</td></tr>
<tr><td>ن نـ ـنـ ـن</td><td>nūn</td><td>n</td><td>نُور [NUUR] luce</td></tr>
<tr><td>ه هـ ـهـ ـه</td><td>hāʾ</td><td><b>h</b> aspirata, come in <i>house</i></td><td>هُوَ [HU-wa] lui</td></tr>
<tr><td>و ـو</td><td>wāw</td><td>w; vocale lunga <b>uu</b></td><td>وَرْدَة [WAR-da] rosa</td></tr>
<tr><td>ي يـ ـيـ ـي</td><td>yāʾ</td><td>y; vocale lunga <b>ii</b></td><td>يَد [YAD] mano</td></tr>
</table></div>
<h3>2. Famiglie di lettere: conta i puntini</h3>
<p>Molte lettere hanno la stessa forma di base e cambiano solo per i <b>puntini</b>, sopra o sotto. Imparale a gruppi:</p>
<ul><li><b>ب ت ث</b>: un punto sotto (b), due sopra (t), tre sopra (th). Nella forma iniziale anche <b>ن</b> (n, un punto sopra) e <b>ي</b> (y, due sotto) hanno lo stesso dentino: نـ يـ.</li><li><b>ج ح خ</b>: punto sotto (j), nessun punto (ḥ), punto sopra (kh).</li><li><b>د ذ</b> e <b>ر ز</b>: senza punto e con punto sopra.</li><li><b>س ش</b>: tre dentini, senza punti (s) o con tre punti (sh).</li><li><b>ص ض</b>, <b>ط ظ</b>, <b>ع غ</b>: senza punto e con un punto sopra.</li><li><b>ف ق</b>: un punto sopra (f) o due (q).</li></ul>
<h3>3. Sei lettere che non si legano a sinistra</h3>
<p><b>ا د ذ ر ز و</b> si attaccano alla lettera che viene prima, ma <b>mai</b> a quella che viene dopo: la lettera successiva riparte con la forma iniziale. Per questo in وَرْدَة [WAR-da] (rosa) vedi quattro pezzi staccati: و, ر, د e ة (anche la د non si lega a sinistra). Non è uno spazio tra parole: la parola è una sola.</p>
<h3>4. I suoni nuovi per un italiano</h3>
<p>Quasi tutte le lettere hanno un suono che conosci già. Quelle nuove sono poche, e il modulo Pronuncia le allena una per una:</p>
<ul><li><b>ح</b> [ḥ] contro <b>ه</b> [h]: la prima è un soffio forte con la gola stretta, la seconda una h leggera. حُبّ [ḤUBB] (amore) non è هُوَ [HU-wa] (lui).</li><li><b>خ</b> [kh] e <b>غ</b> [gh]: raschiate, come la jota spagnola e la r francese.</li><li><b>ق</b> [q] contro <b>ك</b> [k]: قَلَم [QA-lam] (penna) si dice più in gola di كَلْب [KALB] (cane).</li><li><b>ع</b> [ʿ]: il suono più tipico dell'arabo, una stretta della gola, come all'inizio di un conato. Si impara ascoltando: عَيْن [ʿAYN] (occhio).</li><li><b>Le enfatiche</b> ص ض ط ظ: la lingua si abbassa e va indietro, e la a vicina diventa scura, quasi una o: صَغِير [ṣa-GHIIR], طَالِب [ṬAA-lib].</li><li><b>ث</b> [th] e <b>ذ</b> [dh]: le due «th» dell'inglese.</li></ul>
<h3>5. Le vocali: harakat, lunghe e dittonghi</h3>
<p>Le vocali brevi sono tre segni: <b>fatḥa</b> (una lineetta sopra) = a, <b>kasra</b> (una lineetta sotto) = i, <b>ḍamma</b> (un piccolo wāw sopra) = u. Il <b>sukūn</b> (un cerchietto sopra) dice che la consonante <b>non</b> ha vocale.</p>
<table><tr><th>Segno</th><th>Nome</th><th>Esempio</th></tr>
<tr><td>ـَ</td><td>fatḥa</td><td>بَ [ba]</td></tr>
<tr><td>ـِ</td><td>kasra</td><td>بِ [bi]</td></tr>
<tr><td>ـُ</td><td>ḍamma</td><td>بُ [bu]</td></tr>
<tr><td>ـْ</td><td>sukūn (nessuna vocale)</td><td>كَلْب [KALB]: la l non ha vocale</td></tr>
<tr><td>ـّ</td><td>shadda (consonante doppia)</td><td>تُفَّاح [tuf-FAAḤ]</td></tr>
</table>
<p><b>Le vocali lunghe</b> si scrivono con una lettera: fatḥa + alif = <b>aa</b>, kasra + yāʾ = <b>ii</b>, ḍamma + wāw = <b>uu</b>: بَا [baa], بِي [bii], بُو [buu]. Con il sukūn, و e ي fanno i <b>dittonghi</b>: بَيْ [bay], بَوْ [baw]. La lunghezza conta: è come la doppia in italiano (<i>pala</i> e <i>palla</i>), cambia la parola.</p>
<p>Il <b>tanwīn</b> (vocale doppia) aggiunge una n: بٌ [bun], بٍ [bin], بًا [ban]. Lo incontri subito in due parole di tutti i giorni: شُكْرًا [SHUK-ran] (grazie) e مَرْحَبًا [MAR-ḥa-ban] (ciao).</p>
<h3>6. Tre lettere speciali</h3>
<ul><li><b>ة tāʾ marbūṭa</b>: una h con due punti sopra, solo a fine parola; segna quasi sempre il <b>femminile</b>. Detta da sola la parola finisce in <b>a</b> e la t non si sente: مَدْرَسَة [MAD-ra-sa] (scuola), سَيَّارَة [say-YAA-ra] (macchina).</li><li><b>ى alif maqṣūra</b>: una ي senza punti, solo a fine parola; si legge <b>aa</b>: عَلَى [ʿA-laa] (su).</li><li><b>ء hamza</b>: il colpo di glottide. Da sola (مَاء [MAAʾ], acqua) o sopra un «sostegno» أ ؤ ئ: سُؤَال [su-ʾAAL] (domanda). A inizio parola sta sull'alif: أَب [AB] (padre), أُمّ [UMM] (madre); lì non la trascriviamo, perché ogni vocale iniziale la contiene già.</li></ul>
<h3>7. L'articolo al- e le lettere solari</h3>
<p>L'arabo ha un solo articolo, <b>الْ</b> [al], attaccato alla parola, uguale per maschile, femminile e plurale. Davanti a metà delle lettere la l si sente: sono le <b>lettere lunari</b>, come in الْقَمَر [al-QA-mar] (la luna), الْبَيْت [al-BAYT] (la casa), الْكِتَاب [al-ki-TAAB] (il libro).</p>
<p>Davanti alle altre 14, le <b>lettere solari</b>, la l si scrive ma <b>non si pronuncia</b>: la consonante dopo diventa doppia (prende la shadda). الشَّمْس [ash-SHAMS] (il sole), النُّور [an-NUUR] (la luce), الدَّرْس [ad-DARS] (la lezione). Le solari sono quelle che si dicono con la punta della lingua: <b>ت ث د ذ ر ز س ش ص ض ط ظ ل ن</b>. Trucco: i nomi vengono da شَمْس (sole, solare) e قَمَر [QA-mar] (luna, lunare).</p>
<h3>8. I numeri</h3>
<p>Nel mondo arabo trovi due serie di cifre: quelle «arabe» che usiamo noi (1, 2, 3), comuni in Marocco, Algeria e Tunisia, e quelle «arabo-indiane», comuni in Egitto e nel Golfo: <b>٠ ١ ٢ ٣ ٤ ٥ ٦ ٧ ٨ ٩</b> (da 0 a 9). Si leggono da sinistra a destra anche dentro un testo arabo: ٢٠٢٦ = 2026.</p>
<h3>In sintesi</h3>
<p>Impara le lettere a famiglie (stessa forma, puntini diversi), ricorda le sei che non si legano a sinistra (ا د ذ ر ز و), allena i pochi suoni nuovi (ح خ ع غ ق e le enfatiche). Leggi ogni parola ad alta voce da destra, lettera per lettera, prima di guardare la trascrizione.</p>
<div class="say"><b>Da leggere.</b> «بَاب، بَيْت، كِتَاب، قَلَم، شَمْس، قَمَر.» [BAAB BAYT ki-TAAB QA-lam SHAMS QA-mar]</div>`,
  [
    q(
      'q1',
      'In che direzione si scrive e si legge l’arabo?',
      ['da destra a sinistra', 'da sinistra a destra', 'dall’alto in basso', 'in entrambe le direzioni'],
      0,
      'Le parole arabe si scrivono e si leggono da destra a sinistra; solo i numeri vanno da sinistra a destra.',
    ),
    q(
      'q2',
      'Quante lettere ha l’alfabeto arabo?',
      ['28 consonanti', '26 come l’italiano', '33 come il russo', '22 come l’ebraico'],
      0,
      'L’alfabeto arabo ha 28 lettere, quasi tutte consonanti: le vocali brevi sono segni sopra o sotto le lettere.',
    ),
    q(
      'q3',
      'Quale gruppo di lettere non si lega mai alla lettera che segue?',
      ['ا د ذ ر ز و', 'ب ت ث ن ي', 'س ش ص ض', 'ج ح خ ع'],
      0,
      'Alif, dāl, dhāl, rāʾ, zāy e wāw si attaccano solo a destra: dopo di loro la lettera successiva riparte dalla forma iniziale.',
    ),
    q(
      'q4',
      'Come si legge كِتَاب (libro)?',
      ['[ki-TAAB]', '[KAA-tib]', '[ki-TAA-bu]', '[ku-TUB]'],
      0,
      'La kasra sotto la ك dà ki, fatḥa più alif dà la a lunga: كِتَاب [ki-TAAB], accento sull’ultima sillaba lunga e chiusa.',
    ),
    q(
      'q5',
      'Che cosa indica la shadda sopra una consonante?',
      ['la consonante è doppia', 'la vocale è lunga', 'la parola è femminile', 'la consonante non ha vocale'],
      0,
      'La shadda raddoppia la consonante, come una doppia italiana: تُفَّاح [tuf-FAAḤ]. L’assenza di vocale si segna invece con il sukūn.',
    ),
    q(
      'q6',
      'Come si legge «il sole», articolo più شَمْس?',
      ['[ash-SHAMS]', '[al-SHAMS]', '[al-sham-SUN]', '[a-SHAMS]'],
      0,
      'La ش è una lettera solare: la l dell’articolo non si sente e la ش diventa doppia, quindi الشَّمْس [ash-SHAMS].',
    ),
    q(
      'q7',
      'Quale lettera è la ʿayn, il suono di gola che l’italiano non ha?',
      ['ع (ʿayn)', 'غ (ghayn)', 'ح (ḥāʾ)', 'ه (hāʾ)'],
      0,
      'La ع è la ʿayn, una contrazione della gola; la غ con il punto è la ghayn, una r francese.',
    ),
    q(
      'q8',
      'Come finisce مَدْرَسَة (scuola) detta da sola?',
      ['muta: [MAD-ra-sa]', 'con una t: [mad-RA-sat]', 'con una h forte', 'con una i lunga'],
      0,
      'La ة finale è la tāʾ marbūṭa: in una parola detta da sola la t non si pronuncia e resta la a.',
    ),
  ],
  [
    card('c1', 'Direzione', 'Da destra a sinistra, sempre legato, niente maiuscole. I numeri si leggono da sinistra.'),
    card(
      'c2',
      'Quattro forme',
      'Ogni lettera cambia attacco a seconda della posizione: isolata, iniziale, centrale, finale. ب بـ ـبـ ـب.',
    ),
    card('c3', 'ا د ذ ر ز و', 'Le sei lettere che non si legano mai alla lettera che segue.'),
    card(
      'c4',
      'Harakat',
      'fatḥa ـَ = a, kasra ـِ = i, ḍamma ـُ = u, sukūn ـْ = nessuna vocale, shadda ـّ = consonante doppia.',
    ),
    card('c5', 'Vocali lunghe', 'fatḥa + ا = aa, kasra + ي = ii, ḍamma + و = uu: بَاب [BAAB], فِيل [FIIL], نُور [NUUR].'),
    card('c6', 'ح ه خ', 'ح [ḥ] h soffiata forte; ه [h] h leggera; خ [kh] raschiata come la jota spagnola.'),
    card(
      'c7',
      'Enfatiche',
      'ص ض ط ظ = ṣ ḍ ṭ ẓ: lingua bassa e indietro, la a vicina si scurisce. صَغِير [ṣa-GHIIR], طَالِب [ṬAA-lib].',
    ),
    card(
      'c8',
      'ة tāʾ marbūṭa',
      'Solo a fine parola, segna il femminile; detta da sola non si sente: مَدْرَسَة [MAD-ra-sa], سَيَّارَة [say-YAA-ra].',
    ),
    card(
      'c9',
      'Lettere solari',
      'ت ث د ذ ر ز س ش ص ض ط ظ ل ن: la l di الْ non si sente e la lettera raddoppia. الشَّمْس [ash-SHAMS], ma الْقَمَر [al-QA-mar].',
    ),
    card(
      'c10',
      'ع ʿayn',
      'Una stretta della gola, senza equivalente italiano: عَيْن [ʿAYN] (occhio). Non confonderla con غ [gh], che ha il punto.',
    ),
  ],
  [
    prac(
      'p1',
      'Leggi da destra a sinistra e scrivi la pronuncia: بَاب، بَيْت، قَلَم، شَمْس، كَلْب.',
      'بَاب [BAAB] porta, بَيْت [BAYT] casa, قَلَم [QA-lam] penna, شَمْس [SHAMS] sole, كَلْب [KALB] cane.',
    ),
    prac(
      'p2',
      'Metti l’articolo e leggi: قَمَر، شَمْس، بَيْت، نُور. Quali lettere sono solari?',
      'الْقَمَر [al-QA-mar], الشَّمْس [ash-SHAMS], الْبَيْت [al-BAYT], النُّور [an-NUUR]. Solari: ش e ن (la l non si sente, la lettera raddoppia); lunari: ق e ب.',
    ),
    prac(
      'p3',
      'Raggruppa per famiglia (stessa forma, puntini diversi): ب ج ث ح ت خ.',
      'ب ت ث (un punto sotto, due sopra, tre sopra) e ج ح خ (punto sotto, nessun punto, punto sopra).',
    ),
    prac(
      'p4',
      'Spiega la differenza tra حُبّ e هُوَ, poi tra قَلَم e كَلْب.',
      'حُبّ [ḤUBB] (amore) ha la ḥ soffiata forte, هُوَ [HU-wa] (lui) una h leggera. قَلَم [QA-lam] (penna) ha la q di gola, كَلْب [KALB] (cane) una k normale.',
    ),
    prac(
      'p5',
      'Leggi e traduci: مَدْرَسَة، سَيَّارَة، طَالِب، جَمِيل.',
      'مَدْرَسَة [MAD-ra-sa] scuola, سَيَّارَة [say-YAA-ra] macchina (yy doppia per la shadda), طَالِب [ṬAA-lib] studente (ṭ enfatica), جَمِيل [ja-MIIL] bello.',
    ),
  ],
)

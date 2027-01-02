// Backend Interview Lab, first extracted from its HTML prototype and edited by hand since: this file is the source.
// Italian study material; lesson/quiz/card text carries light HTML (../../engine/html.ts allowlist).
import type { CourseModule } from '../../engine/types'

export const modules: CourseModule[] = [
  {
    id: 'http',
    title: 'HTTP e REST',
    subtitle: 'Metodi, status code, CORS, cosa succede quando digiti un URL',
    notes: [
      'knowledge/programming/computer science/networking-fundamentals.md',
      'knowledge/programming/backend/openapi-fundamentals.md',
    ],
    notesTip: 'Rileggile prima di questo modulo.',
    lesson:
      '<p class="lead">Le domande di apertura sono quasi sempre qui. Le risposte devono essere brevi e precise.</p><h3>Cosa succede quando digiti un URL</h3><ul><li><b>DNS</b>: il nome diventa un indirizzo IP (cache del browser, del sistema, poi resolver).</li><li><b>TCP</b>: handshake a tre vie (SYN, SYN-ACK, ACK).</li><li><b>TLS</b>: certificato, scambio chiavi, canale cifrato.</li><li><b>HTTP</b>: il browser manda la richiesta; il server (load balancer, app, database, cache) risponde.</li><li><b>Rendering</b>: HTML, poi CSS e JS, poi le altre richieste.</li></ul><h3>Metodi</h3><div class="tblw"><table><tr><th>Metodo</th><th>Sicuro</th><th>Idempotente</th><th>Uso</th></tr><tr><td>GET</td><td>sì</td><td>sì</td><td>leggere</td></tr><tr><td>POST</td><td>no</td><td>no</td><td>creare, azioni</td></tr><tr><td>PUT</td><td>no</td><td>sì</td><td>sostituire tutta la risorsa</td></tr><tr><td>PATCH</td><td>no</td><td>dipende</td><td>modifica parziale</td></tr><tr><td>DELETE</td><td>no</td><td>sì</td><td>eliminare</td></tr></table></div><p>Idempotente: ripetere la stessa richiesta N volte lascia il sistema nello stesso stato di una sola volta. È ciò che rende sicuri i retry.</p><h3>Status code da conoscere a memoria</h3><div class="tblw"><table><tr><th>Codice</th><th>Significato</th></tr><tr><td>200 / 201 / 204</td><td>ok / creato (con <code>Location</code>) / ok senza corpo</td></tr><tr><td>301 / 302 / 304</td><td>redirect permanente / temporaneo / non modificato (cache)</td></tr><tr><td>400 / 422</td><td>richiesta malformata / valida nella forma ma non nel contenuto</td></tr><tr><td>401 / 403</td><td>non autenticato / autenticato ma non autorizzato</td></tr><tr><td>404 / 409 / 429</td><td>non trovato / conflitto di stato / troppe richieste</td></tr><tr><td>500 / 502 / 503 / 504</td><td>errore server / gateway ha ricevuto risposta errata / non disponibile / timeout del gateway</td></tr></table></div><h3>CORS</h3><p>È una regola applicata dal <b>browser</b>, non dal server. Il server dichiara con gli header <code>Access-Control-Allow-*</code> quali origini possono leggere la risposta. Per richieste non semplici il browser manda prima una <code>OPTIONS</code> (preflight). Curl e Postman non hanno CORS.</p><div class="say"><b>Come dirlo</b>Su 401 e 403: "401 significa che non so chi sei, 403 che so chi sei ma non puoi farlo."</div>',
    quiz: [
      {
        id: 'q1',
        q: 'Quale di questi metodi NON è idempotente?',
        options: ['PUT', 'DELETE', 'POST', 'GET'],
        answer: 2,
        explanation:
          'Due POST uguali di solito creano due risorse. PUT, DELETE e GET lasciano lo stesso stato anche se ripetuti.',
      },
      {
        id: 'q2',
        q: "L'utente ha un token valido ma prova ad aprire la risorsa di un altro utente. Quale codice?",
        options: [
          "401, perché l'utente non può aprire quella risorsa",
          '403, e non si può mai usare un altro codice',
          '404 o 403',
          '500, perché il server non sa gestire il caso',
        ],
        answer: 2,
        explanation:
          '403 è corretto. Molte API usano 404 per non rivelare che la risorsa esiste. Entrambe le scelte si difendono se le motivi.',
      },
      {
        id: 'q3',
        q: 'Chi applica la policy CORS?',
        options: ['Il server', 'Il browser', 'Il load balancer', 'Il DNS'],
        answer: 1,
        explanation:
          'Il browser blocca la lettura della risposta. Il server aggiunge solo gli header che lo permettono.',
      },
      {
        id: 'q4',
        q: 'Creazione riuscita di una risorsa: quale risposta è la più corretta?',
        options: [
          '200 con il solo testo "ok" nel corpo della risposta',
          '201 con header Location',
          '204, senza corpo e senza altre informazioni utili',
          '302, con un redirect verso la pagina della risorsa',
        ],
        answer: 1,
        explanation:
          '201 Created, con <code>Location</code> che punta alla nuova risorsa, di solito col corpo della risorsa.',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: "Cos'è l'idempotenza?",
        back: 'Ripetere la richiesta N volte dà lo stesso stato di una sola volta. Serve per i retry sicuri. GET, PUT, DELETE lo sono; POST no (senza Idempotency-Key).',
      },
      {
        id: 'c2',
        front: '409 vs 422',
        back: '409: conflitto con lo stato attuale (es. email già registrata, versione obsoleta). 422: il corpo è ben formato ma i dati non passano la validazione.',
      },
      {
        id: 'c3',
        front: 'ETag e 304',
        back: 'Il server manda un ETag (hash della risorsa). Il client lo rimanda in <code>If-None-Match</code>; se non è cambiata il server risponde 304 senza corpo.',
      },
      {
        id: 'c4',
        front: 'HTTP/1.1 vs HTTP/2',
        back: 'HTTP/2 fa multiplexing di più richieste su una connessione, comprime gli header e rimuove il blocco per richiesta. HTTP/3 usa QUIC su UDP.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: 'Cosa succede quando digito un URL nel browser e premo invio?',
        answer:
          'DNS, TCP, TLS, richiesta HTTP, passaggio da load balancer e app, eventuale cache e database, risposta, rendering. Poi scegli un punto e vai più in fondo (es. cosa fa il TLS) se ti chiedono dettaglio.',
      },
      {
        id: 'p2',
        question: 'Differenza tra PUT e PATCH. Quando useresti ciascuno?',
        answer:
          "PUT sostituisce l'intera risorsa ed è idempotente. PATCH modifica solo i campi inviati. Nelle API reali PATCH è più comune per gli aggiornamenti. Cita il rischio di PUT che azzera i campi omessi.",
      },
    ],
  },
  {
    id: 'api',
    title: 'Progettazione API',
    subtitle: 'Risorse, paginazione, errori, versioning, idempotenza',
    notes: [
      'knowledge/programming/backend/openapi-fundamentals.md',
      'knowledge/programming/backend/django/drf.md',
      'knowledge/programming/backend/grpc-patterns.md',
    ],
    notesTip: 'Hai già usato contratti OpenAPI: è una storia da raccontare.',
    lesson:
      '<p class="lead">Una buona API è prevedibile. L\'intervistatore vuole vedere che pensi a chi la consuma, e tu l\'hai fatto dal lato frontend.</p><h3>Regole di base</h3><ul><li>URL con sostantivi al plurale: <code>/orders</code>, <code>/orders/42/items</code>. Il verbo sta nel metodo HTTP.</li><li>Annidamento al massimo di un livello.</li><li>Filtri e ordinamento come query string: <code>?status=paid&amp;sort=-created_at</code>.</li><li>Valida l\'input al bordo; non esporre mai il modello del DB così com\'è (usa serializer o DTO).</li></ul><h3>Paginazione</h3><div class="tblw"><table><tr><th>Tipo</th><th>Pro</th><th>Contro</th></tr><tr><td>Offset/limit</td><td>semplice, si può saltare a pagina N</td><td>lento con offset grandi; duplicati o buchi se i dati cambiano</td></tr><tr><td>Cursor</td><td>stabile, veloce (usa un indice)</td><td>niente salto a pagina N</td></tr></table></div><h3>Errori coerenti</h3><pre><code>HTTP 422\n{\n  "type": "validation_error",\n  "title": "Dati non validi",\n  "detail": "email già in uso",\n  "errors": [{\n      "field": "email", "code": "taken"}]\n}</code></pre><h3>Versioning e compatibilità</h3><p>Aggiungere un campo opzionale è compatibile. Rimuovere o rinominare un campo, cambiare un tipo o rendere obbligatorio un campo sono breaking change: richiedono <code>/v2</code> o un periodo di deprecazione.</p><h3>Idempotency key e rate limit</h3><p>Per i POST sensibili (pagamenti) il client manda un header <code>Idempotency-Key</code>; il server salva la risposta e, se riceve di nuovo la chiave, restituisce quella. Il rate limit risponde 429 con <code>Retry-After</code>; l\'algoritmo classico è il token bucket.</p><div class="say"><b>Come dirlo</b>"Parto dalle risorse e dai casi d\'uso del client, poi decido paginazione, errori e versioning. Scrivo il contratto in OpenAPI prima del codice."</div>',
    quiz: [
      {
        id: 'q1',
        q: 'Perché la paginazione a cursore è meglio di offset su liste molto lunghe e che cambiano?',
        options: [
          'Permette di saltare direttamente a una pagina qualsiasi, per esempio la 500, senza scorrere le altre',
          'Ha costo costante e non salta o duplica elementi se arrivano nuovi dati',
          'Non richiede nessun indice sul database, perché usa un contatore lato server',
          "È l'unica forma di paginazione che lo standard REST consenta di usare",
        ],
        answer: 1,
        explanation:
          'Il cursore dice "dopo questo elemento" e usa un indice; l\'offset deve scartare N righe e si sposta se i dati cambiano.',
      },
      {
        id: 'q2',
        q: 'Quale è una breaking change?',
        options: [
          'Aggiungere un campo opzionale alla risposta',
          'Aggiungere un nuovo endpoint',
          'Rinominare un campo della risposta',
          'Aggiungere un valore a un filtro opzionale',
        ],
        answer: 2,
        explanation: 'Chi usa il vecchio nome smette di funzionare. Le aggiunte non rompono i client scritti bene.',
      },
      {
        id: 'q3',
        q: 'A cosa serve una Idempotency-Key?',
        options: [
          "Autenticare il client davanti al server dell'API, al posto del token di accesso",
          'Evitare che un retry di un POST crei due volte la stessa operazione',
          'Cifrare il corpo della richiesta mentre viaggia sulla rete tra client e server',
          'Limitare le richieste al minuto di un client',
        ],
        answer: 1,
        explanation: 'Il server riconosce la chiave già vista e restituisce la risposta salvata invece di rieseguire.',
      },
      {
        id: 'q4',
        q: 'Quale URL è più RESTful per leggere gli ordini di un utente?',
        options: ['GET /getOrders', 'POST /users/7/getOrders', 'GET /users/7/orders', 'GET /orders/user/7/all'],
        answer: 2,
        explanation:
          "Nell'URL vanno sostantivi al plurale che identificano le risorse, e il verbo sta nel metodo HTTP: GET <code>/users/7/orders</code> legge, mentre <code>getOrders</code> mette l'azione nel percorso.",
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'Token bucket',
        back: 'Un secchio si riempie di gettoni a ritmo costante; ogni richiesta ne consuma uno. Se è vuoto: 429. Permette piccoli picchi (burst) mantenendo la media.',
      },
      {
        id: 'c2',
        front: 'Perché non esporre il modello del DB?',
        back: 'Accoppia il contratto allo schema, rischia di far uscire campi interni e rende ogni migrazione una breaking change. Usa serializer o DTO.',
      },
      {
        id: 'c3',
        front: 'Contratto first',
        back: 'Scrivi prima la spec (OpenAPI), genera tipi e client, valida le risposte. Frontend e backend lavorano in parallelo.',
      },
      {
        id: 'c4',
        front: 'Filtro vs risorsa annidata',
        back: "Annidata (<code>/users/7/orders</code>) quando l'ordine esiste solo dentro l'utente; filtro (<code>/orders?user=7</code>) quando la risorsa ha vita propria.",
      },
    ],
    practice: [
      {
        id: 'p1',
        question: "Progetta l'API di un sistema di prenotazione di sale riunioni.",
        answer:
          'Risorse: rooms, bookings. Endpoint: GET /rooms?available_from&available_to, POST /bookings, GET/DELETE /bookings/{id}. Parla di: conflitto di orario (409), vincolo nel DB (exclusion constraint o unique), autorizzazione (solo chi ha prenotato cancella), paginazione, idempotency key sul POST.',
      },
      {
        id: 'p2',
        question: "Come fai evolvere un'API senza rompere i client esistenti?",
        answer:
          "Modifiche additive, deprecazione con header e data, versione solo quando serve, monitorare chi usa i campi vecchi, contract test. Cita l'esperienza lato frontend: sai cosa succede quando un campo sparisce.",
      },
    ],
  },
  {
    id: 'auth',
    title: 'Autenticazione e sicurezza',
    subtitle: 'Sessioni vs JWT, hashing, OAuth2, OWASP',
    notes: [
      'knowledge/programming/computer science/security/web-security.md',
      'knowledge/programming/backend/nextauth-jwt-periodic-revalidation.md',
      'knowledge/programming/backend/spicedb/',
      'knowledge/programming/backend/django/permissions.md',
    ],
    notesTip: 'Ottimo materiale per esempi reali.',
    lesson:
      '<p class="lead">Ti chiederanno quasi certamente "sessioni o JWT?" e "come ti difendi da SQL injection?".</p><h3>Authn vs authz</h3><p>Autenticazione: chi sei. Autorizzazione: cosa puoi fare. Sono due controlli distinti e il secondo va fatto su ogni richiesta, lato server.</p><h3>Sessioni vs JWT</h3><div class="tblw"><table><tr><th></th><th>Sessione (cookie)</th><th>JWT</th></tr><tr><td>Stato</td><td>sul server (DB/Redis)</td><td>nel token, firmato</td></tr><tr><td>Revoca</td><td>immediata (cancelli la sessione)</td><td>difficile: scade da sé; serve una blocklist</td></tr><tr><td>Scalare</td><td>serve store condiviso</td><td>nessuno store per validare</td></tr><tr><td>Rischi</td><td>CSRF (mitigato con SameSite)</td><td>furto del token se in localStorage (XSS)</td></tr></table></div><p>Pattern comune: access token breve (5-15 min) + refresh token lungo e revocabile, in un cookie <code>httpOnly</code>, <code>Secure</code>, <code>SameSite</code>.</p><h3>Password</h3><p>Mai in chiaro, mai SHA/MD5 semplici. Si usano algoritmi lenti con salt: <b>argon2</b>, <b>bcrypt</b>, scrypt. Il salt è unico per password e rende inutili le rainbow table.</p><h3>OAuth2 / OIDC</h3><p>OAuth2 delega l\'<b>autorizzazione</b> (accesso a risorse); OpenID Connect aggiunge l\'<b>identità</b>. Il flusso per app web e mobile è authorization code con PKCE. Il tuo backend non vede mai la password dell\'utente su Google.</p><h3>OWASP: le quattro da saper spiegare</h3><ul><li><b>SQL injection</b>: query parametrizzate o ORM, mai concatenare stringhe.</li><li><b>XSS</b>: escape dell\'output, Content-Security-Policy, cookie httpOnly.</li><li><b>CSRF</b>: SameSite, token anti-CSRF per richieste che cambiano stato.</li><li><b>IDOR / broken access control</b>: controllare che la risorsa appartenga all\'utente, non solo che sia loggato.</li></ul><pre><code># vulnerabile\ncur.execute(f"SELECT * FROM users WHERE email = \'{email}\'")\n# corretto\ncur.execute(\n    "SELECT * FROM users WHERE email = %s",\n    [email])</code></pre><div class="say"><b>Come dirlo</b>"Autenticare non basta: su ogni endpoint controllo anche che l\'oggetto richiesto appartenga all\'utente. È l\'errore di sicurezza più comune nelle API."</div>',
    quiz: [
      {
        id: 'q1',
        q: 'Come si difende al meglio da una SQL injection?',
        options: [
          "Rimuovere gli apici dall'input",
          'Query parametrizzate',
          'Nascondere i messaggi di errore',
          'Usare HTTPS',
        ],
        answer: 1,
        explanation: 'I parametri viaggiano separati dalla query e non vengono mai interpretati come SQL.',
      },
      {
        id: 'q2',
        q: 'Il vantaggio principale delle sessioni lato server rispetto a un JWT puro?',
        options: [
          'Sono più veloci da validare',
          'Si possono revocare subito',
          'Non servono cookie',
          'Non hanno rischi di sicurezza',
        ],
        answer: 1,
        explanation: "Cancelli la sessione e l'utente è fuori. Un JWT resta valido fino alla scadenza.",
      },
      {
        id: 'q3',
        q: "/orders/42 restituisce l'ordine di un altro utente a chi è loggato. Che vulnerabilità è?",
        options: [
          'XSS, cioè codice JavaScript iniettato in una pagina',
          "CSRF, cioè una richiesta forzata dal browser dell'utente",
          'IDOR (broken access control)',
          'Replay, cioè il riuso di una richiesta già intercettata',
        ],
        answer: 2,
        explanation:
          "Manca il controllo di proprietà sull'oggetto: l'utente è autenticato ma il server non verifica che quell'ordine sia suo, quindi cambiando l'id legge dati altrui.",
      },
      {
        id: 'q4',
        q: 'Come salvi le password?',
        options: [
          'SHA-256 con salt',
          'Cifrate con AES',
          'argon2 o bcrypt con salt',
          'In chiaro in una colonna protetta',
        ],
        answer: 2,
        explanation: 'Servono hash lenti e dedicati. SHA-256 è troppo veloce da attaccare a forza bruta.',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'OAuth2 vs OIDC',
        back: "OAuth2: delega di accesso a risorse (token di accesso). OIDC: strato sopra OAuth2 che dice chi è l'utente (ID token).",
      },
      {
        id: 'c2',
        front: 'PKCE',
        back: "Estensione dell'authorization code flow: il client manda un hash (challenge) all'inizio e il segreto (verifier) allo scambio del codice. Protegge client pubblici (SPA, mobile).",
      },
      {
        id: 'c3',
        front: 'RBAC vs ABAC vs ReBAC',
        back: 'Ruoli (admin, editor) / attributi (reparto, orario) / relazioni tra oggetti (Zanzibar, SpiceDB: "può modificare se è membro del team proprietario").',
      },
      {
        id: 'c4',
        front: 'Cookie flags',
        back: "<code>HttpOnly</code>: non leggibile da JS. <code>Secure</code>: solo HTTPS. <code>SameSite</code>: limita l'invio cross-site (difesa CSRF).",
      },
    ],
    practice: [
      {
        id: 'p1',
        question: "Sessioni o JWT per un'API con app mobile e web? Perché?",
        answer:
          "Dipende dai vincoli. Dì: sessioni se la revoca immediata conta e c'è uno store condiviso; JWT con scadenza breve + refresh revocabile se più servizi devono validare senza chiamare un'autorità centrale. Cita i rischi di ciascuno e dove salveresti il token.",
      },
      {
        id: 'p2',
        question: "Come proteggi l'endpoint GET /invoices/{id}?",
        answer:
          "Autenticazione, poi autorizzazione sull'oggetto (la fattura appartiene all'utente o alla sua organizzazione), filtra nella query (WHERE owner = user) invece di controllare dopo, rispondi 404 o 403, log degli accessi, rate limit.",
      },
    ],
  },
  {
    id: 'sql',
    title: 'SQL e indici',
    subtitle: 'JOIN, GROUP BY, window function, EXPLAIN',
    notes: [
      'knowledge/programming/backend/databases/sql-basics.md',
      'knowledge/programming/backend/databases/sql-advanced.md',
      'knowledge/programming/backend/databases/postgresql/indexing.md',
      'knowledge/programming/backend/databases/postgresql/query-optimization.md',
      'knowledge/programming/backend/databases/postgresql/psql-cli.md',
    ],
    notesTip: 'Sono la base di questo modulo.',
    lesson:
      '<p class="lead">È il modulo che pesa di più. Se scrivi SQL con sicurezza e sai leggere un EXPLAIN, parti avanti.</p><h3>Ordine logico di esecuzione</h3><p><code>FROM/JOIN</code> → <code>WHERE</code> → <code>GROUP BY</code> → <code>HAVING</code> → <code>SELECT</code> → <code>ORDER BY</code> → <code>LIMIT</code>. Per questo non puoi usare un alias del SELECT nel WHERE, e <code>HAVING</code> filtra dopo l\'aggregazione.</p><h3>JOIN</h3><ul><li><b>INNER</b>: solo le righe con corrispondenza.</li><li><b>LEFT</b>: tutte a sinistra, NULL a destra se manca. Un filtro sulla tabella destra nel <code>WHERE</code> lo trasforma di fatto in INNER: mettilo nell\'<code>ON</code>.</li><li><b>FULL</b>, <b>CROSS</b>, self-join.</li></ul><h3>NULL</h3><p><code>NULL = NULL</code> non è vero: usa <code>IS NULL</code>. <code>COUNT(*)</code> conta le righe, <code>COUNT(col)</code> salta i NULL.</p><h3>Window function e CTE</h3><pre><code>-- secondo stipendio più alto per reparto\nWITH ranked AS (\n  SELECT dept, name, salary,\n         DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS r\n  FROM employees\n)\nSELECT dept, name, salary FROM ranked\n  WHERE r = 2;</code></pre><p>Una window function calcola sulla finestra senza collassare le righe, a differenza di GROUP BY. Altre utili: <code>ROW_NUMBER</code>, <code>LAG/LEAD</code>, <code>SUM() OVER</code> (totali cumulativi).</p><h3>Indici</h3><ul><li>B-tree di default: uguaglianza, range, ordinamento.</li><li>Indice composto <code>(a, b)</code>: serve per filtri su <code>a</code> o su <code>a, b</code>, non su solo <code>b</code> (prefisso sinistro).</li><li>Un indice costa: rallenta le scritture e occupa spazio.</li><li><b>Non viene usato</b> se applichi una funzione alla colonna (<code>WHERE lower(email)=…</code>), con <code>LIKE \'%x\'</code>, con tipi diversi, o se la tabella è piccola.</li></ul><pre><code>EXPLAIN (ANALYZE, BUFFERS)\nSELECT * FROM orders WHERE customer_id = 7\n  ORDER BY created_at DESC LIMIT 20;\n-- cerca: Seq Scan vs Index Scan, rows\n-- stimate vs reali, tempo</code></pre><div class="say"><b>Come dirlo</b>"Prima misuro con EXPLAIN ANALYZE, poi decido: indice, riscrittura della query o cambio di schema. Non aggiungo indici a caso."</div>',
    quiz: [
      {
        id: 'q1',
        q: 'Differenza tra WHERE e HAVING?',
        options: [
          'Nessuna: sono sinonimi e cambia soltanto lo stile con cui si scrive la query',
          'WHERE filtra le righe prima del GROUP BY, HAVING filtra i gruppi dopo',
          'HAVING è più veloce perché lavora su un numero minore di righe',
          'WHERE non accetta le funzioni di aggregazione, mentre HAVING le accetta tutte',
        ],
        answer: 1,
        explanation: 'HAVING lavora sui risultati aggregati, per esempio <code>HAVING COUNT(*) &gt; 5</code>.',
      },
      {
        id: 'q2',
        q: 'Hai un indice su (country, city). Quale query NON lo sfrutta bene?',
        options: [
          "WHERE country = 'IT'",
          "WHERE country = 'IT' AND city = 'Trento'",
          "WHERE city = 'Trento'",
          "WHERE country = 'IT' ORDER BY city",
        ],
        answer: 2,
        explanation: "Senza il primo campo non si può usare il prefisso sinistro dell'indice.",
      },
      {
        id: 'q3',
        q: "<code>SELECT … FROM a LEFT JOIN b ON … WHERE b.status = 'x'</code> si comporta come:",
        options: ['Un LEFT JOIN normale', 'Un INNER JOIN', 'Un FULL JOIN', 'Un errore'],
        answer: 1,
        explanation:
          "Le righe senza corrispondenza hanno b.status NULL e il WHERE le scarta. Sposta il filtro nell'ON per tenerle.",
      },
      {
        id: 'q4',
        q: 'Una tabella ha 10 righe con 3 NULL in <code>phone</code>. Cosa restituisce <code>COUNT(phone)</code>?',
        options: ['10', '7', '3', '0'],
        answer: 1,
        explanation: '<code>COUNT(colonna)</code> ignora i NULL: 10 − 3 = 7. <code>COUNT(*)</code> darebbe 10.',
      },
      {
        id: 'q5',
        q: "Perché <code>WHERE lower(email) = 'a@b.it'</code> può essere lento con un indice su email?",
        options: [
          'Perché lower è deprecato nelle ultime versioni di Postgres',
          "L'indice è sul valore originale, non su lower(email)",
          'Perché email è testo e non numerico',
          "Non lo è: l'indice su email viene usato comunque dal planner",
        ],
        answer: 1,
        explanation: 'Serve un indice funzionale: <code>CREATE INDEX ON users (lower(email))</code>.',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'Window function vs <code>GROUP BY</code>',
        back: '<code>GROUP BY</code> riduce le righe a una per gruppo. La window function aggiunge un valore calcolato su una finestra mantenendo tutte le righe.',
      },
      {
        id: 'c2',
        front: 'Covering index',
        back: 'Indice che contiene tutte le colonne richieste dalla query: il DB non tocca la tabella (index-only scan). In Postgres: <code>INCLUDE</code>.',
      },
      {
        id: 'c3',
        front: 'Cardinalità e selettività',
        back: 'Un indice rende bene quando il filtro scarta quasi tutte le righe. Un indice su un booleano con 50/50 di solito è inutile.',
      },
      {
        id: 'c4',
        front: 'Cosa guardo in <code>EXPLAIN ANALYZE</code>',
        back: 'Tipo di scansione (Seq/Index), righe stimate vs reali (statistiche vecchie?), tempo per nodo, sort su disco, loop annidati con molte iterazioni.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question:
          "Scrivi una query che dia, per ogni cliente, il totale speso e l'ultimo ordine. Poi: come la rendi veloce con 50 milioni di righe?",
        answer:
          'JOIN o subquery con GROUP BY customer_id: SUM(total), MAX(created_at). Per la velocità: indice su orders(customer_id, created_at), eventualmente una tabella di riepilogo aggiornata, partizionamento per data, EXPLAIN ANALYZE per verificare.',
      },
      {
        id: 'p2',
        question: 'Una query che ieri era veloce oggi è lenta. Come procedi?',
        answer:
          'Riproduco con EXPLAIN ANALYZE, confronto stime e righe reali (statistiche: ANALYZE), controllo se è cambiato il volume o il piano, guardo lock e carico, poi indice o riscrittura. Evito di indovinare.',
      },
    ],
  },
  {
    id: 'tx',
    title: 'Transazioni e concorrenza',
    subtitle: 'ACID, isolation, lost update, deadlock',
    notes: [
      'knowledge/programming/backend/databases/postgresql/transactions-and-isolation.md',
      'knowledge/programming/backend/databases/postgresql/locking.md',
      'knowledge/programming/backend/databases/database-internals.md',
    ],
    notesTip: 'Rileggi la tabella delle anomalie.',
    lesson:
      '<p class="lead">Qui si distingue chi ha solo usato un ORM da chi capisce cosa succede sotto.</p><h3>ACID</h3><ul><li><b>Atomicity</b>: tutto o niente.</li><li><b>Consistency</b>: i vincoli restano veri.</li><li><b>Isolation</b>: le transazioni concorrenti non si vedono a metà.</li><li><b>Durability</b>: dopo il commit i dati sopravvivono a un crash (WAL).</li></ul><h3>Livelli di isolamento (Postgres)</h3><div class="tblw"><table><tr><th>Livello</th><th>Non-repeatable read</th><th>Phantom</th><th>Anomalia di serializzazione</th></tr><tr><td>Read Committed (default)</td><td>possibile</td><td>possibile</td><td>possibile</td></tr><tr><td>Repeatable Read</td><td>no</td><td>no (in PG)</td><td>possibile</td></tr><tr><td>Serializable</td><td>no</td><td>no</td><td>no</td></tr></table></div><p>Postgres usa <b>MVCC</b>: i lettori vedono uno snapshot e non bloccano chi scrive. Ai livelli alti una transazione può fallire con errore di serializzazione: l\'app deve ritentare.</p><h3>Lost update</h3><p>Due richieste leggono saldo = 100, entrambe scrivono 100 − 50. Il saldo finale è 50 invece di 0. Soluzioni:</p><pre><code>-- 1. operazione atomica nel DB\nUPDATE accounts SET balance = balance - 50\nWHERE id = 1 AND balance &gt;= 50;\n\n-- 2. lock pessimistico\nBEGIN;\nSELECT balance FROM accounts\n  WHERE id = 1 FOR UPDATE;\n-- ...calcoli...\nUPDATE accounts SET balance = ...\n  WHERE id = 1;\nCOMMIT;\n\n-- 3. lock ottimistico con versione\nUPDATE tickets SET qty = qty - 1, version = version + 1\n-- 0 righe toccate = conflitto, riprova\nWHERE id = 9 AND version = 4;</code></pre><h3>Deadlock</h3><p>A blocca la riga 1 e aspetta la 2; B blocca la 2 e aspetta la 1. Il DB ne uccide una. Prevenzione: prendere i lock sempre nello stesso ordine, transazioni brevi, retry.</p><div class="say"><b>Come dirlo</b>"Preferisco spostare la logica in un\'unica istruzione atomica nel DB. Se non si può, lock esplicito o versione, e ritento sul conflitto."</div>',
    quiz: [
      {
        id: 'q1',
        q: 'Livello di isolamento di default in PostgreSQL?',
        options: ['Read Uncommitted', 'Read Committed', 'Repeatable Read', 'Serializable'],
        answer: 1,
        explanation: 'Ogni istruzione vede uno snapshot nuovo. Read Uncommitted in PG si comporta come Read Committed.',
      },
      {
        id: 'q2',
        q: 'Il modo più semplice e robusto per evitare un lost update su un contatore?',
        options: [
          'Leggere e poi scrivere in due query',
          'UPDATE … SET n = n + 1',
          'Un sleep tra le due query',
          'Commit frequenti',
        ],
        answer: 1,
        explanation: "L'incremento atomico avviene nel DB sotto lock di riga.",
      },
      {
        id: 'q3',
        q: 'Cosa è un deadlock e come lo riduci?',
        options: [
          'Una query lenta che occupa la CPU; si risolve aggiungendo più RAM al server',
          'Due transazioni che si aspettano a vicenda; lock sempre nello stesso ordine',
          'Un indice mancante su una colonna filtrata; si risolve aggiungendolo alla tabella',
          'Un timeout di rete tra app e database; si risolve riprovando la richiesta',
        ],
        answer: 1,
        explanation: 'Ordine coerente dei lock, transazioni brevi, retry.',
      },
      {
        id: 'q4',
        q: 'Cosa significa MVCC?',
        options: [
          "Ogni transazione blocca l'intera tabella finché non ha fatto commit o rollback",
          'Più versioni delle righe, i lettori non bloccano gli scrittori',
          'Un tipo di indice che memorizza più versioni di ogni chiave della tabella',
          'Una replica multi-master in cui più nodi accettano le scritture in parallelo',
        ],
        answer: 1,
        explanation: 'Ogni transazione vede lo snapshot coerente dal suo inizio (o istruzione).',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'Phantom read',
        back: "Rileggendo con la stessa condizione compaiono righe nuove inserite da un'altra transazione committata.",
      },
      {
        id: 'c2',
        front: '<code>SELECT … FOR UPDATE</code>',
        back: 'Blocca le righe selezionate fino al commit. Altri <code>FOR UPDATE</code> aspettano. Con <code>SKIP LOCKED</code> si costruiscono code di lavoro nel DB.',
      },
      {
        id: 'c3',
        front: 'Lock ottimistico vs pessimistico',
        back: 'Pessimistico: blocco prima, sicuro con alta contesa. Ottimistico: controllo la versione al momento di scrivere, ottimo con bassa contesa.',
      },
      {
        id: 'c4',
        front: 'Perché le transazioni devono essere brevi',
        back: 'Tengono lock e snapshot aperti: bloccano gli altri, gonfiano la tabella (vacuum) e aumentano la probabilità di deadlock.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question:
          "Due utenti provano ad acquistare l'ultimo biglietto nello stesso istante. Cosa succede nel tuo sistema?",
        answer:
          'Mostra il problema (read-modify-write). Soluzione: UPDATE tickets SET stock = stock - 1 WHERE id=? AND stock > 0 e controlla le righe toccate; oppure FOR UPDATE; oppure vincolo CHECK (stock >= 0). Il secondo utente riceve 409. Aggiungi idempotency key per i doppi click.',
      },
      {
        id: 'p2',
        question: 'Spiega i livelli di isolamento con un esempio che hai vissuto o inventato.',
        answer:
          'Usa il saldo bancario: in Read Committed due SELECT nella stessa transazione possono dare valori diversi; in Repeatable Read no. Chiudi dicendo quale useresti di default e perché.',
      },
    ],
  },
  {
    id: 'data',
    title: 'Modellazione dati e migrazioni',
    subtitle: 'Normalizzazione, N+1, migrazioni senza downtime, SQL vs NoSQL',
    notes: [
      'knowledge/programming/backend/databases/database-design-normalization.md',
      'knowledge/programming/backend/databases/zero-downtime-migrations.md',
      'knowledge/programming/backend/databases/connection-pooling.md',
      'knowledge/programming/backend/databases/nosql-databases.md',
      'knowledge/programming/backend/django/models-orm.md',
    ],
    lesson:
      '<p class="lead">Mostra che pensi al modello prima che al codice, e che sai cambiare uno schema in produzione senza rompere niente.</p><h3>Normalizzazione in pratica</h3><ul><li><b>1NF</b>: valori atomici, niente liste in una colonna.</li><li><b>2NF</b>: ogni colonna dipende dall\'intera chiave.</li><li><b>3NF</b>: nessuna dipendenza tra colonne non chiave.</li><li>Si denormalizza di proposito per leggere più in fretta (contatori, riepiloghi), sapendo che poi si mantiene la coerenza a mano.</li></ul><h3>Vincoli: il DB è l\'ultima difesa</h3><p>PRIMARY KEY, FOREIGN KEY, UNIQUE, NOT NULL, CHECK. Un controllo solo nel codice dell\'app si rompe alla prima race condition.</p><h3>Il problema N+1</h3><p>Carichi 100 ordini (1 query) e per ognuno leggi il cliente (100 query). Con un ORM succede senza accorgersene.</p><pre><code># Django\n# JOIN per FK/OneToOne\norders = Order.objects.select_related("customer")\n# 2 query per molti-a-molti\norders = Order.objects.prefetch_related("items")</code></pre><h3>Migrazioni senza downtime: expand / contract</h3><ol><li><b>Expand</b>: aggiungi la colonna nuova, nullable, senza default pesanti.</li><li>Il codice scrive su entrambe; backfill a lotti.</li><li>Il codice legge la nuova.</li><li><b>Contract</b>: rimuovi la vecchia in un deploy successivo.</li></ol><p>Un <code>ALTER TABLE … ADD COLUMN … NOT NULL DEFAULT …</code> su una tabella enorme può bloccarla; <code>CREATE INDEX CONCURRENTLY</code> evita di bloccare le scritture.</p><h3>SQL o NoSQL?</h3><p>Default: relazionale (Postgres). NoSQL quando l\'accesso è per chiave a documenti, lo schema varia molto, o serve scalare le scritture in orizzontale. Va detto cosa si perde: join e transazioni multi-documento.</p><h3>Connection pooling</h3><p>Aprire connessioni al DB è costoso e Postgres ne regge poche centinaia. Si usa un pool nell\'app e, con molti worker, un proxy come PgBouncer.</p>',
    quiz: [
      {
        id: 'q1',
        q: 'Cosa è il problema N+1?',
        options: [
          'Un indice duplicato su una colonna che rallenta le scritture della tabella',
          'Una query per la lista più una query per ogni elemento',
          'N tabelle collegate tra loro da chiavi esterne in una catena di join',
          'Un errore di join che duplica le righe del risultato di una query',
        ],
        answer: 1,
        explanation:
          'Si risolve con join o caricamento anticipato (<code>select_related/prefetch_related</code>, include).',
      },
      {
        id: 'q2',
        q: 'Devi rinominare una colonna in una tabella molto usata, senza downtime. Come?',
        options: [
          "ALTER TABLE RENAME eseguito in orario notturno, quando c'è meno traffico sull'app",
          'Aggiungi la nuova, scrivi su entrambe, backfill, passa in lettura, poi rimuovi la vecchia',
          'Ricrei da zero la tabella con il nuovo nome e copi i dati a mano',
          "Fermi l'app per il tempo necessario a completare la migrazione dei dati",
        ],
        answer: 1,
        explanation: 'È il pattern expand/contract: ogni passo è compatibile con la versione di codice precedente.',
      },
      {
        id: 'q3',
        q: 'Quando ha senso denormalizzare?',
        options: [
          'Sempre, per semplicità dello schema e per accorciare tutte le query di lettura',
          'Quando le letture sono molto più frequenti e il join è il collo di bottiglia misurato',
          'Mai: una tabella normalizzata è sempre la scelta migliore in ogni situazione',
          'Quando si usa un ORM che nasconde i join e rende lo schema meno chiaro',
        ],
        answer: 1,
        explanation: 'Misura prima; poi accetta il costo di mantenere la coerenza.',
      },
      {
        id: 'q4',
        q: 'Perché serve un pool di connessioni?',
        options: [
          "Per cifrare il traffico tra l'applicazione e il database durante ogni richiesta",
          'Aprire connessioni è costoso e il DB ne supporta un numero limitato',
          'Per poter eseguire i join tra tabelle molto grandi senza esaurire la memoria',
          'Per migrare lo schema senza fermare il servizio',
        ],
        answer: 1,
        explanation: 'Il pool riusa un numero limitato di connessioni tra molte richieste.',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: '<code>select_related</code> vs <code>prefetch_related</code>',
        back: '<code>select_related</code>: JOIN in una query (FK, OneToOne). <code>prefetch_related</code>: query separata per relazione e unione in Python (molti-a-molti, relazioni inverse).',
      },
      {
        id: 'c2',
        front: 'Chiave surrogata vs naturale',
        back: 'Surrogata (id/uuid): stabile, nessun significato. Naturale (codice fiscale, email): può cambiare o avere duplicati. Di solito id surrogato + UNIQUE sulla naturale.',
      },
      {
        id: 'c3',
        front: 'Soft delete',
        back: 'Colonna <code>deleted_at</code> invece di DELETE. Pro: recupero, audit. Contro: ogni query deve filtrare, gli UNIQUE si complicano, dati personali restano (GDPR).',
      },
      {
        id: 'c4',
        front: '<code>CREATE INDEX CONCURRENTLY</code>',
        back: "Costruisce l'indice senza bloccare le scritture. Più lento, non si può usare in una transazione, può lasciare un indice invalido da ricreare.",
      },
    ],
    practice: [
      {
        id: 'p1',
        question: 'Modella il database di un e-commerce: utenti, prodotti, ordini, pagamenti.',
        answer:
          "users, products, orders, order_items (prezzo copiato al momento dell'acquisto), payments (stato, provider_id UNIQUE). Spiega FK, indici su orders(user_id, created_at), importi in centesimi (interi), stati con CHECK/enum, storico prezzi.",
      },
      {
        id: 'p2',
        question: 'La pagina elenco ordini fa 300 query. Come lo scopri e lo correggi?',
        answer:
          'Query log o debug toolbar/APM, riconosco il pattern ripetuto, uso select_related/prefetch_related o join, verifico il numero di query con un test, aggiungo paginazione.',
      },
    ],
  },
  {
    id: 'cache',
    title: 'Caching e Redis',
    subtitle: 'Cache-aside, invalidazione, stampede, strutture dati',
    notes: [
      'knowledge/programming/backend/redis/caching-patterns.md',
      'knowledge/programming/backend/redis/data-structures.md',
      'knowledge/programming/backend/redis/lua-scripting-atomic-ops.md',
      'knowledge/programming/backend/redis/pub-sub-and-streams.md',
      'knowledge/programming/computer science/system-design.md',
    ],
    lesson:
      '<p class="lead">"Come renderesti più veloce questo endpoint?" finisce quasi sempre qui.</p><h3>Strategie</h3><div class="tblw"><table><tr><th>Strategia</th><th>Come</th><th>Quando</th></tr><tr><td>Cache-aside</td><td>l\'app legge la cache, su miss legge il DB e la riempie</td><td>uso generale</td></tr><tr><td>Write-through</td><td>scrive cache e DB insieme</td><td>letture frequenti, coerenza forte</td></tr><tr><td>Write-behind</td><td>scrive in cache, il DB dopo in modo asincrono</td><td>molte scritture; rischio di perdita</td></tr></table></div><h3>Invalidazione</h3><p>È il problema difficile. Opzioni: TTL (semplice, dati leggermente vecchi), invalidazione su evento (cancelli la chiave alla scrittura), chiavi con versione. Scegli in base a quanta staleness è accettabile.</p><h3>Cache stampede</h3><p>Una chiave molto richiesta scade e mille richieste colpiscono insieme il DB. Rimedi: lock sulla ricostruzione (<code>SET key val NX EX 10</code>), TTL con jitter casuale, stale-while-revalidate, rinfresco anticipato.</p><h3>Redis: strutture e usi</h3><ul><li><b>String</b>: cache, contatori (<code>INCR</code> atomico).</li><li><b>Hash</b>: oggetti. <b>List</b>: code semplici. <b>Set</b>: unicità.</li><li><b>Sorted set</b>: classifiche, rate limit a finestra, scheduling.</li><li><b>Stream / Pub-Sub</b>: messaggistica.</li></ul><p>Redis esegue i comandi in un solo thread, quindi ogni comando è atomico. Eviction tipica: LRU quando la memoria è piena. Redis non è un database durevole se non configuri persistenza.</p><h3>Cache HTTP</h3><p><code>Cache-Control: max-age</code>, <code>ETag</code>, CDN davanti all\'app. Per contenuti pubblici è la cache più economica che esista.</p><div class="say"><b>Come dirlo</b>"Prima misuro dov\'è il tempo. Poi scelgo la cache col minor costo di invalidazione: HTTP/CDN, poi Redis, poi in-process."</div>',
    quiz: [
      {
        id: 'q1',
        q: 'Cosa è una cache stampede?',
        options: [
          'Una cache che si riempie del tutto e rifiuta di accettare nuovi inserimenti',
          'Molte richieste ricostruiscono insieme una chiave scaduta e sovraccaricano il DB',
          'Una cache corrotta da un errore di scrittura che restituisce dati sbagliati',
          "L'eviction LRU, che elimina le chiavi usate meno di recente per far spazio",
        ],
        answer: 1,
        explanation: 'Si evita con lock, jitter sul TTL o stale-while-revalidate.',
      },
      {
        id: 'q2',
        q: 'Quale struttura Redis per una classifica di punteggi?',
        options: [
          'String, che contiene un solo valore per chiave',
          "List, che mantiene l'ordine di inserimento",
          'Sorted set',
          'Hash, che raggruppa campi sotto una chiave',
        ],
        answer: 2,
        explanation: 'ZADD/ZRANGE danno ordine per punteggio in O(log n).',
      },
      {
        id: 'q3',
        q: 'Nel cache-aside, dopo un UPDATE sul DB cosa fai in genere?',
        options: ['Niente', 'Cancelli la chiave in cache', 'Scrivi la cache e il DB insieme sempre', 'Riavvii Redis'],
        answer: 1,
        explanation: 'La prossima lettura fa miss e ricarica il valore aggiornato.',
      },
      {
        id: 'q4',
        q: 'Cosa NON andrebbe messo in cache?',
        options: [
          'Dati letti molto spesso e cambiati soltanto di rado, come un catalogo prodotti',
          'Risultati costosi da calcolare a ogni richiesta, come un report aggregato',
          'Dati che devono essere sempre perfettamente aggiornati, come un saldo',
          'Pagine pubbliche uguali per tutti, come la home',
        ],
        answer: 2,
        explanation: 'Dove la staleness non è tollerabile la cache costa più di quanto rende.',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'Lock distribuito con Redis',
        back: '<code>SET lock:x token NX EX 10</code> e rilascio solo se il token coincide (script Lua). Limiti: se il lavoro supera il TTL il lock scade; per garanzie forti servono fencing token.',
      },
      {
        id: 'c2',
        front: 'LRU vs LFU',
        back: 'LRU: elimina il meno usato di recente. LFU: elimina il meno usato in frequenza. LRU è il default tipico.',
      },
      {
        id: 'c3',
        front: 'TTL con jitter',
        back: 'Aggiungi un offset casuale ai TTL così molte chiavi create insieme non scadono nello stesso istante.',
      },
      {
        id: 'c4',
        front: 'Cache negativa',
        back: 'Salvi anche "non esiste" per un tempo breve per evitare che richieste a chiavi inesistenti colpiscano sempre il DB.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: 'Un endpoint impiega 800 ms. Come lo analizzi e lo velocizzi?',
        answer:
          'Misuro (traccia/APM): DB, rete, serializzazione? Poi: indici o query migliori, N+1, paginazione, cache con invalidazione chiara, lavoro asincrono se possibile. Dichiara il target e come misuri il miglioramento.',
      },
      {
        id: 'p2',
        question: 'Implementeresti un rate limiter per IP. Con quale struttura?',
        answer:
          'Redis: contatore con INCR + EXPIRE per finestra fissa (semplice), sorted set per finestra scorrevole (più preciso), o token bucket con script Lua per atomicità. Ricorda il 429 e Retry-After.',
      },
    ],
  },
  {
    id: 'async',
    title: 'Code, job asincroni, affidabilità',
    subtitle: 'Celery, Kafka, retry, idempotenza, DLQ, outbox, webhook',
    notes: [
      'knowledge/programming/backend/celery/tasks.md',
      'knowledge/programming/backend/kafka-retry-dlq-sentry-throttle.md',
      'knowledge/programming/backend/chargebee/webhooks-events.md',
      'knowledge/programming/computer science/distributed-systems-patterns.md',
    ],
    notesTip: 'Hai già affrontato casi reali.',
    lesson:
      "<p class=\"lead\">Quando qualcosa può fallire o durare a lungo, esce dalla richiesta web. Le domande verteranno su cosa succede quando il job fallisce o viene eseguito due volte.</p><h3>Perché asincrono</h3><p>Email, report, import, chiamate a servizi esterni, webhook. La richiesta risponde subito (202 Accepted); un worker fa il lavoro in background.</p><h3>Architettura</h3><p><b>Producer</b> (l'app) → <b>broker</b> (Redis, RabbitMQ, Kafka) → <b>worker</b> (Celery e simili) → risultato o effetto collaterale.</p><h3>Consegna e idempotenza</h3><ul><li><b>At-most-once</b>: può perdere messaggi.</li><li><b>At-least-once</b> (la scelta tipica): può duplicare.</li><li><b>Exactly-once</b>: in pratica si ottiene con at-least-once + handler <b>idempotente</b>.</li></ul><pre><code>def handle_payment(event):\n    if Processed.objects.filter(event_id=event.id).exists():\n        # già visto\n        return\n    with transaction.atomic():\n        apply_payment(event)\n        Processed.objects.create(event_id=event.id)</code></pre><h3>Retry, backoff, DLQ</h3><p>Riprova con <b>exponential backoff + jitter</b> (1s, 2s, 4s… con casualità). Dopo N tentativi il messaggio va in una <b>dead-letter queue</b> per ispezione manuale. Non riprovare errori permanenti (dati invalidi).</p><h3>Outbox pattern</h3><p>Problema: salvi nel DB e poi pubblichi sul broker; se il processo muore in mezzo, hai uno stato senza evento. Soluzione: scrivi l'evento in una tabella <code>outbox</code> nella stessa transazione, e un processo separato lo pubblica.</p><h3>Ricevere webhook</h3><p>Verifica la firma, rispondi 2xx in fretta e accoda il lavoro, deduplica per id evento, aspettati eventi fuori ordine.</p><h3>Kafka in due righe</h3><p>Log distribuito diviso in partizioni; l'ordine è garantito solo dentro una partizione; i consumer di un gruppo si dividono le partizioni; l'offset segna il punto raggiunto.</p>",
    quiz: [
      {
        id: 'q1',
        q: 'Con consegna at-least-once, cosa deve garantire il consumer?',
        options: ['Di essere veloce', 'Di essere idempotente', 'Di usare una sola partizione', 'Di non fare retry'],
        answer: 1,
        explanation: "Lo stesso messaggio può arrivare due volte e l'effetto deve essere identico a una sola.",
      },
      {
        id: 'q2',
        q: 'A cosa serve una dead-letter queue?',
        options: [
          'Velocizzare la consegna dei messaggi ai consumer, saltando la coda principale',
          'Raccogliere i messaggi che falliscono dopo tutti i retry',
          'Cifrare il contenuto dei messaggi mentre restano nella coda del broker',
          'Ordinare i messaggi per priorità di consegna rispetto agli altri nella coda',
        ],
        answer: 1,
        explanation: 'Evita di bloccare la coda e permette di analizzare e rielaborare.',
      },
      {
        id: 'q3',
        q: "Perché l'outbox pattern?",
        options: [
          'Per risparmiare memoria sul broker eliminando le code',
          "Per rendere atomici il salvataggio dei dati e la pubblicazione dell'evento",
          'Per evitare completamente i retry dei consumer in caso di errore di rete',
          "Per usare meno worker nell'elaborazione dei task e ridurre i costi",
        ],
        answer: 1,
        explanation: "DB e broker non condividono una transazione; l'outbox usa quella del DB.",
      },
      {
        id: 'q4',
        q: 'Il tuo endpoint webhook impiega 20 s per elaborare. Cosa cambi?',
        options: [
          'Aumento il timeout',
          'Accodo il lavoro e rispondo subito 200',
          'Rispondo 500 e lascio che il provider riprovi',
          'Lo trasformo in una chiamata GET più semplice',
        ],
        answer: 1,
        explanation: 'I provider ritentano se non rispondi in pochi secondi; accoda e deduplica.',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'Exponential backoff + jitter',
        back: 'Attesa che raddoppia a ogni tentativo più una componente casuale. Evita che tutti i client ritentino insieme (thundering herd).',
      },
      {
        id: 'c2',
        front: 'Circuit breaker',
        back: "Dopo troppi errori verso un servizio smetti di chiamarlo per un po' (open), poi provi una richiesta (half-open). Protegge te e lui.",
      },
      {
        id: 'c3',
        front: 'Backpressure',
        back: 'Quando il consumer è più lento del producer: limita la coda, rallenta chi produce o scarta con criterio. Una coda infinita nasconde il problema.',
      },
      {
        id: 'c4',
        front: 'Task Celery e transazioni',
        back: 'Se accodi un task dentro una transazione, il worker può partire prima del commit. In Django usa <code>transaction.on_commit()</code>.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question:
          "Dopo la registrazione devi inviare un'email di benvenuto senza rallentare la risposta e senza duplicati. Come?",
        answer:
          "Salva l'utente, accoda il task dopo il commit (on_commit/outbox), risposta 201. Il worker è idempotente (flag welcome_sent o chiave univoca), retry con backoff, DLQ, monitoraggio dei fallimenti.",
      },
      {
        id: 'p2',
        question: 'Il provider di pagamenti manda lo stesso webhook tre volte. Che succede?',
        answer:
          'Deduplico per event id in una tabella con UNIQUE, elaboro in una transazione, rispondo 200 anche se già visto. Gestisco eventi fuori ordine controllando lo stato attuale.',
      },
    ],
  },
  {
    id: 'sys',
    title: 'Architettura e system design',
    subtitle: 'Scaling, load balancer, CAP, monolite vs microservizi',
    notes: [
      'knowledge/programming/computer science/system-design.md',
      'knowledge/programming/backend/databases/cap-theorem-distributed.md',
      'knowledge/programming/computer science/distributed-systems-patterns.md',
      'knowledge/programming/backend/databases/postgresql/partitioning-and-replication.md',
    ],
    lesson:
      '<p class="lead">Per un ruolo junior/mid la domanda è semplice: non cercano la soluzione perfetta, cercano un ragionamento ordinato.</p><h3>Metodo in sei passi</h3><ol><li><b>Requisiti</b>: funzionali e non (utenti, letture/scritture, latenza, disponibilità).</li><li><b>Stime</b>: richieste al secondo, dati al giorno.</li><li><b>API</b> principali.</li><li><b>Modello dati</b>.</li><li><b>Architettura</b> ad alto livello (client, LB, app, DB, cache, coda).</li><li><b>Colli di bottiglia</b> e compromessi.</li></ol><h3>Scalare</h3><ul><li><b>Verticale</b>: macchina più grande. Semplice, ha un tetto.</li><li><b>Orizzontale</b>: più istanze dietro un load balancer; richiede app <b>stateless</b> (sessioni in Redis/DB, non in memoria).</li><li><b>Read replica</b> per le letture (con replication lag); <b>sharding</b> per le scritture (scelta della chiave critica, query cross-shard difficili).</li></ul><h3>CAP e consistenza</h3><p>In presenza di una partizione di rete devi scegliere tra consistenza (C) e disponibilità (A). Sistemi CP rifiutano richieste per restare coerenti; sistemi AP rispondono con dati possibilmente vecchi. <b>Eventual consistency</b>: le repliche convergono col tempo.</p><h3>Monolite o microservizi</h3><p>Default sensato: <b>monolite modulare</b>. I microservizi portano deploy indipendenti e scalabilità per team, al prezzo di rete, osservabilità, consistenza distribuita e complessità operativa. Si spezza quando il dolore è misurabile.</p><h3>Esempio: accorciatore di URL</h3><pre><code>POST /links {url}      -&gt; {code}\nGET  /{code}           -&gt; 301/302 verso url\n\nDati: links(\n    code PK, url, created_at, owner_id)\ncode: base62 di un contatore o hash troncato (gestire collisioni)\nLetture &gt;&gt; scritture: cache Redis davanti al DB, CDN per i redirect\nAnalytics clic: evento su coda, aggregato in batch</code></pre>',
    quiz: [
      {
        id: 'q1',
        q: "Per scalare orizzontalmente un'app web, cosa deve essere vero?",
        options: [
          'Deve essere costruita con dei microservizi indipendenti',
          'Deve essere stateless (stato in store condivisi)',
          'Deve usare un database NoSQL per i dati condivisi',
          'Deve avere un solo database, senza repliche',
        ],
        answer: 1,
        explanation: 'Ogni istanza deve poter servire qualsiasi richiesta.',
      },
      {
        id: 'q2',
        q: 'Cosa sceglie un sistema AP durante una partizione di rete?',
        options: [
          'Rifiuta le richieste finché la rete non torna',
          'Risponde, magari con dati non aggiornati',
          'Si spegne per non servire dati sbagliati',
          'Blocca le scritture e accetta solo le letture',
        ],
        answer: 1,
        explanation: 'Disponibilità a scapito della consistenza immediata.',
      },
      {
        id: 'q3',
        q: 'Quale è il rischio principale di leggere da una read replica?',
        options: [
          'Costi maggiori per le istanze del database, che raddoppiano con ogni replica',
          'Replication lag: si può leggere un dato vecchio',
          'Perdita degli indici sulla replica, che non li riceve dal primario',
          'Deadlock tra le transazioni che girano sulle due copie dei dati',
        ],
        answer: 1,
        explanation:
          'Per esempio: scrivi un commento, ricarichi, e non lo vedi. Si risolve leggendo dal primario dopo una scrittura.',
      },
      {
        id: 'q4',
        q: 'Per un team piccolo e un prodotto nuovo, la scelta di default?',
        options: ['Dieci microservizi', 'Un monolite modulare', 'Serverless ovunque', 'Un servizio a tabella'],
        answer: 1,
        explanation: "Meno complessità operativa; si estrae un servizio quando c'è una ragione misurata.",
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'Quando shardare',
        back: 'Solo quando un singolo primario non regge più le scritture o i dati, dopo indici, cache, repliche e partizionamento. Scegli una chiave che distribuisca il carico ed eviti query cross-shard.',
      },
      {
        id: 'c2',
        front: 'Load balancer: algoritmi',
        back: 'Round robin, least connections, IP hash (stickiness), pesato. Con health check che esclude le istanze malate.',
      },
      {
        id: 'c3',
        front: 'Partizionamento vs sharding',
        back: 'Partizionamento: dividere una tabella in pezzi dentro lo stesso DB. Sharding: dividere i dati tra DB diversi.',
      },
      {
        id: 'c4',
        front: 'SLA, SLO, SLI',
        back: 'SLI: misura (es. % richieste sotto 300 ms). SLO: obiettivo interno (99,9%). SLA: promessa contrattuale con conseguenze.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: 'Progetta un accorciatore di URL che regga 10.000 letture al secondo.',
        answer:
          'Segui i sei passi. Punti chiave: letture molto più alte delle scritture, cache Redis e CDN, generazione del codice (base62 da contatore/ID distribuito), redirect 301 vs 302 (analytics), scadenza, abuso (rate limit), replica del DB.',
      },
      {
        id: 'p2',
        question: 'Progetta un sistema di notifiche (email, push, in-app).',
        answer:
          'API che accoda eventi; coda per canale; worker per provider; preferenze utente; retry e DLQ; deduplicazione/idempotenza; rate limit per utente; template; stato di consegna. Discuti ordine e consegna at-least-once.',
      },
    ],
  },
  {
    id: 'ops',
    title: 'Test, Docker, CI e osservabilità',
    subtitle: 'Piramide dei test, container, pipeline, log/metriche/tracce',
    notes: [
      'knowledge/programming/tooling/docker/',
      'knowledge/programming/tooling/gitlab-ci/',
      'knowledge/programming/tooling/opentelemetry/',
      'knowledge/programming/backend/otel-sentry-unified-tracing.md',
      'knowledge/programming/backend/python/testing.md',
      'knowledge/programming/backend/django/shell-testing.md',
    ],
    lesson:
      '<p class="lead">Cosa fa un backend developer quando il codice è scritto: testarlo, impacchettarlo, rilasciarlo, capire perché si rompe.</p><h3>Test</h3><ul><li><b>Unit</b>: veloci, isolano la logica.</li><li><b>Integration</b>: con DB reale (container), verificano che i pezzi parlino tra loro. Per un backend sono i più preziosi.</li><li><b>End-to-end</b>: pochi, sui percorsi critici.</li><li>Mock solo ai bordi (servizi esterni, orologio). Troppi mock testano il mock.</li><li>Factory/fixture per i dati; un test = un comportamento.</li></ul><h3>Docker</h3><ul><li><b>Image</b>: modello immutabile a layer. <b>Container</b>: istanza in esecuzione.</li><li>Ordina il Dockerfile dal meno al più mutevole per sfruttare la cache dei layer (prima le dipendenze, poi il codice).</li><li><b>Multi-stage build</b>: compili in un\'immagine, copi l\'artefatto in una piccola.</li><li>Dati persistenti nei <b>volumi</b>. <code>docker compose</code> per app + DB + Redis in locale.</li></ul><pre><code>FROM python:3.12-slim AS base\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY . .\nUSER nobody\nCMD [\n    "gunicorn", "app.wsgi", "-b",\n    "0.0.0.0:8000"]</code></pre><h3>CI/CD e configurazione</h3><p>Pipeline: lint → test → build immagine → deploy (staging, poi produzione). Config via <b>variabili d\'ambiente</b> (12-factor), mai segreti nel repository. Strategie di rilascio: rolling, blue/green, canary; feature flag per separare deploy e rilascio.</p><h3>Osservabilità</h3><ul><li><b>Log</b> strutturati (JSON) con request id.</li><li><b>Metriche</b>: RED = Rate, Errors, Duration (per servizio), USE per le risorse.</li><li><b>Tracce</b> distribuite (OpenTelemetry) per seguire una richiesta tra servizi.</li><li><b>Health check</b>: liveness (il processo vive) e readiness (può ricevere traffico).</li></ul>',
    quiz: [
      {
        id: 'q1',
        q: 'Differenza tra image e container?',
        options: [
          'Sono la stessa cosa con due nomi diversi, usati in contesti differenti',
          "L'image è il modello immutabile, il container è la sua istanza in esecuzione",
          "Il container è il modello immutabile, l'image è la sua istanza in esecuzione",
          "L'image contiene soltanto i dati dell'applicazione, senza il codice né le dipendenze",
        ],
        answer: 1,
        explanation: 'Da una stessa image puoi avviare molti container.',
      },
      {
        id: 'q2',
        q: 'Perché copiare requirements.txt e installare PRIMA di copiare il codice?',
        options: [
          'Per ragioni di sicurezza, così le dipendenze non si mescolano al codice',
          'Sfrutta la cache dei layer: le dipendenze cambiano meno del codice',
          "È obbligatorio: senza questo ordine Docker non riesce a costruire l'immagine",
          "Per ridurre il codice nell'immagine finale",
        ],
        answer: 1,
        explanation: 'Se il codice cambia ma le dipendenze no, Docker riusa il layer di install.',
      },
      {
        id: 'q3',
        q: 'Cosa misura il metodo RED?',
        options: [
          'Reliability, Efficiency, Dependability',
          'Rate, Errors, Duration',
          'Read, Edit, Delete',
          'Retry, Error, Drop',
        ],
        answer: 1,
        explanation: 'Richieste al secondo, errori, durata: la vista di base di un servizio.',
      },
      {
        id: 'q4',
        q: 'Il rischio di mockare ogni dipendenza, compreso il DB?',
        options: [
          'Test troppo lenti per poter girare a ogni commit nella pipeline',
          'I test passano ma non provano che il codice funzioni davvero col DB',
          'Una copertura del codice più alta del necessario, che costa manutenzione',
          'Nessuno: i mock rendono i test più affidabili perché eliminano ogni variabile',
        ],
        answer: 1,
        explanation: 'Meglio un DB reale in container per i test di integrazione.',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'Liveness vs readiness',
        back: 'Liveness: il processo è vivo, altrimenti riavvialo. Readiness: è pronto a ricevere traffico (DB raggiungibile, cache calda), altrimenti toglilo dal load balancer.',
      },
      {
        id: 'c2',
        front: 'Blue/green vs canary',
        back: 'Blue/green: due ambienti identici, sposti tutto il traffico in un colpo. Canary: sposti una piccola percentuale e guardi le metriche prima di allargare.',
      },
      {
        id: 'c3',
        front: '12-factor: config',
        back: "La configurazione sta nell'ambiente, non nel codice. Lo stesso artefatto va in staging e in produzione con variabili diverse.",
      },
      {
        id: 'c4',
        front: 'Rollback e migrazioni',
        back: 'Un rollback del codice deve funzionare con lo schema già migrato: per questo le migrazioni sono additive (expand/contract).',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: 'Come sai che un deploy è andato bene?',
        answer:
          'Health check e readiness, smoke test, dashboard RED prima/dopo, alert su error rate e latenza, canary o rollout graduale, un rollback pronto e testato.',
      },
      {
        id: 'p2',
        question: "In produzione c'è un bug che non riesci a riprodurre in locale. Come procedi?",
        answer:
          'Raccolgo evidenze: log con request id, tracce, metriche, versione. Formulo ipotesi, confronto dati e configurazione, aggiungo logging mirato, riproduco con gli stessi input in staging. Scrivo il test che fallisce prima del fix.',
      },
    ],
  },
  {
    id: 'algo',
    title: 'Algoritmi leggeri',
    subtitle: 'Big-O, hashmap, two pointers, sliding window, BFS',
    notes: [
      'knowledge/programming/computer science/algorithmic-interview-patterns.md',
      'knowledge/programming/computer science/big-o-notation.md',
      'knowledge/programming/computer science/data-structures-algorithms.md',
      'knowledge/programming/computer science/graph-algorithms.md',
    ],
    lesson:
      '<p class="lead">Non serve una preparazione da competizione. Serve riconoscere cinque schemi e spiegare la complessità.</p><h3>Complessità</h3><div class="tblw"><table><tr><th>Operazione</th><th>Costo</th></tr><tr><td>Accesso a un indice di array; lookup in dict/set</td><td>O(1) in media</td></tr><tr><td>Ricerca binaria</td><td>O(log n)</td></tr><tr><td>Scansione, filtro</td><td>O(n)</td></tr><tr><td>Ordinamento</td><td>O(n log n)</td></tr><tr><td>Doppio ciclo annidato</td><td>O(n²)</td></tr></table></div><h3>Gli schemi</h3><ul><li><b>Hashmap</b>: scambia memoria con tempo. Cerchi un complemento, conti occorrenze, deduplichi.</li><li><b>Due puntatori</b>: array ordinato, palindromi, partizioni.</li><li><b>Sliding window</b>: sottostringhe/sottoarray contigui, rate limiter a finestra.</li><li><b>Stack</b>: parentesi bilanciate, annidamenti.</li><li><b>BFS/DFS</b>: grafi, alberi, cammino minimo non pesato (BFS).</li></ul><h3>Esempio: two sum in O(n)</h3><pre><code>def two_sum(nums, target):\n    # valore -&gt; indice\n    seen = {}\n    for i, n in enumerate(nums):\n        if target - n in seen:\n            return [seen[target - n], i]\n        seen[n] = i\n    return None</code></pre><h3>Esempio: rate limiter a finestra scorrevole</h3><pre><code>from collections import deque\nimport time\n\nclass Limiter:\n    def __init__(self, limit, window):\n        self.limit, self.window, self.hits = limit, window, deque()\n\n    def allow(self):\n        now = time.monotonic()\n        while self.hits and now - self.hits[0] &gt; self.window:\n            self.hits.popleft()\n        if len(self.hits) &lt; self.limit:\n            self.hits.append(now)\n            return True\n        return False</code></pre><div class="say"><b>Come dirlo</b>"Parto dalla soluzione ovvia, dico la sua complessità, poi chiedo: posso scambiare memoria per tempo?"</div>',
    quiz: [
      {
        id: 'q1',
        q: 'Complessità di two-sum con hashmap?',
        options: [
          'O(n²) di tempo, perché si confronta ogni coppia',
          'O(n) tempo, O(n) spazio',
          'O(log n), perché la mappa dimezza la ricerca',
          'O(1), perché basta un solo accesso alla mappa',
        ],
        answer: 1,
        explanation: 'Un solo passaggio con lookup O(1); lo spazio per la mappa è O(n).',
      },
      {
        id: 'q2',
        q: 'Quale schema per "la sottostringa più lunga senza caratteri ripetuti"?',
        options: [
          "Ricerca binaria sull'array dei caratteri ordinati",
          'Sliding window con un set o una mappa',
          'DFS ricorsiva su tutte le sottostringhe possibili',
          'Ordinamento dei caratteri e confronto dei vicini',
        ],
        answer: 1,
        explanation: 'Allarghi a destra e restringi a sinistra quando trovi un duplicato.',
      },
      {
        id: 'q3',
        q: 'Cammino minimo in un grafo non pesato?',
        options: ['DFS', 'BFS', 'Ordinamento', 'Ricerca binaria'],
        answer: 1,
        explanation: 'BFS visita per livelli, quindi il primo arrivo è il più corto.',
      },
      {
        id: 'q4',
        q: 'Verificare se le parentesi sono bilanciate: struttura dati ideale?',
        options: ['Coda', 'Stack', 'Heap', 'Albero'],
        answer: 1,
        explanation: "Push all'apertura, pop alla chiusura corrispondente.",
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'Ordinare per risolvere',
        back: 'Ordinare costa O(n log n) ma spesso trasforma un problema O(n²) in due puntatori O(n). Chiediti: ordinando diventa facile?',
      },
      {
        id: 'c2',
        front: 'Heap / priority queue',
        back: 'Estrae il minimo (o massimo) in O(log n). Usalo per "i K più grandi", merge di liste ordinate, scheduling.',
      },
      {
        id: 'c3',
        front: 'Anagrammi',
        back: 'Raggruppa per chiave canonica: <code>tuple(sorted(word))</code> o conteggio delle lettere, in un dict di liste.',
      },
      {
        id: 'c4',
        front: 'Cosa dire se ti blocchi',
        back: 'Ripeti il problema, fai un esempio piccolo a mano, proponi la soluzione brute force, poi migliorala. Pensa ad alta voce.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: 'Raggruppa le parole che sono anagrammi tra loro.',
        answer:
          'dict con chiave la parola ordinata (o il conteggio delle lettere), valori liste. O(n·k log k). Discuti i casi limite: lista vuota, maiuscole, parole vuote.',
      },
      {
        id: 'p2',
        question: 'Dato un file di log enorme, trova i 10 IP più frequenti.',
        answer:
          'Se sta in memoria: Counter + heap (most_common). Se no: elaborazione a flusso, conteggi parziali per shard o file temporanei, poi merge. Dichiara le assunzioni su memoria e dimensione.',
      },
    ],
  },
  {
    id: 'node',
    title: 'Node.js e TypeScript',
    subtitle: 'Event loop, async, stream, tipi che spariscono a runtime',
    group: 'stack',
    notes: [
      'knowledge/programming/frontend/javascript/',
      'knowledge/programming/frontend/typescript/advanced-types.md',
      'knowledge/programming/frontend/typescript/zod.md',
      'knowledge/programming/computer science/patterns/bullmq-patterns.md',
      'knowledge/programming/backend/node-server-patterns.md',
      'knowledge/programming/tooling/nodejs-runtime-internals.md',
    ],
    notesTip: 'Sono la tua base più forte: qui devi saper spiegare il <i>perché</i>.',
    lesson:
      '<p class="lead">Con uno stack JS il colloquio parte dai fondamentali del linguaggio e dell\'event loop. Tu li usi già dal frontend; il lato server aggiunge I/O, processi e carico.</p><h3>Event loop</h3><p>Il tuo codice gira su <b>un solo thread</b>. L\'I/O viene delegato al sistema operativo o al thread pool di libuv (4 thread di default: fs, crypto, dns.lookup, zlib). Ordine di esecuzione:</p><ol><li>codice sincrono</li><li><code>process.nextTick</code></li><li>microtask (promise, <code>await</code>)</li><li>fasi del loop: timers → poll (I/O) → check (<code>setImmediate</code>)</li></ol><pre><code>console.log("A");\nsetTimeout(() =&gt; console.log("B"), 0);\nPromise.resolve().then(() =&gt; console.log("C"));\nprocess.nextTick(() =&gt; console.log("D"));\nconsole.log("E");\n// CommonJS: A E D C B</code></pre><h3>Non bloccare il loop</h3><p>Un lavoro CPU-bound (JSON.parse enorme, crypto sincrona, regex catastrofica, ciclo lungo) ferma <b>tutte</b> le richieste. Soluzioni: <code>worker_threads</code>, un processo o servizio separato, una coda di job, spezzare il lavoro. <code>cluster</code> o più repliche (pod) sfruttano più CPU ma non risolvono un handler bloccante. Lo si osserva misurando l\'event loop lag.</p><h3>Promise e async</h3><div class="tblw"><table><tr><th>API</th><th>Comportamento</th></tr><tr><td><code>Promise.all</code></td><td>fallisce subito al primo errore (fail-fast)</td></tr><tr><td><code>Promise.allSettled</code></td><td>aspetta tutte e riporta esito per ciascuna</td></tr><tr><td><code>Promise.race</code> / <code>any</code></td><td>la prima conclusa / la prima riuscita</td></tr></table></div><ul><li><code>array.forEach(async …)</code> <b>non aspetta</b>: usa <code>for…of</code> con await o <code>Promise.all(map)</code>.</li><li>Un <code>Promise.all</code> su 10.000 elementi satura DB e rete: limita la concorrenza (es. p-limit).</li><li>Una promise rifiutata e non gestita termina il processo (Node ≥ 15).</li></ul><h3>Stream e backpressure</h3><p>Per file e payload grandi non caricare tutto in memoria. Se <code>write()</code> restituisce <code>false</code> il consumatore è lento: aspetta l\'evento <code>drain</code>. <code>stream.pipeline</code> gestisce backpressure ed errori per te.</p><h3>Fondamentali JS che escono sempre</h3><ul><li>Closure, <code>this</code> (dipende da come chiami la funzione; le arrow lo ereditano), prototipi.</li><li><code>==</code> vs <code>===</code>; <code>var</code>/<code>let</code>/<code>const</code> e TDZ.</li><li>ESM (<code>import</code>) vs CommonJS (<code>require</code>).</li></ul><h3>TypeScript</h3><ul><li>Sistema di tipi <b>strutturale</b>. I tipi <b>spariscono a runtime</b>: l\'input di una richiesta va validato con JSON Schema, Zod o TypeBox, non solo tipizzato.</li><li><code>unknown</code> obbliga a controllare prima di usare il valore; <code>any</code> spegne il controllo.</li><li>Union discriminate e narrowing, generics, utility type (<code>Partial</code>, <code>Pick</code>, <code>Omit</code>, <code>Record</code>), <code>strict: true</code>.</li></ul><pre><code>type Result =\n  | { ok: true; data: User }\n  | { ok: false; error: string };\n\nfunction show(r: Result) {\n  // narrowing\n  if (r.ok) return r.data.name;\n  return r.error;\n}</code></pre>',
    quiz: [
      {
        id: 'q1',
        q: 'Output in CommonJS di: log A; setTimeout(B,0); Promise.then(C); nextTick(D); log E',
        options: ['A B C D E', 'A E C D B', 'A E D C B', 'A E B C D'],
        answer: 2,
        explanation: 'Prima il sincrono (A, E), poi <code>nextTick</code> (D), poi le microtask (C), poi il timer (B).',
      },
      {
        id: 'q2',
        q: 'Un endpoint fa un calcolo da 3 secondi sul thread principale. Cosa succede agli altri utenti?',
        options: [
          'Niente, perché Node è asincrono per natura e gestisce le richieste in parallelo',
          'Le loro richieste aspettano: il loop è bloccato',
          'Node crea in automatico un thread dedicato per ciascun utente connesso',
          'Il calcolo passa in background da solo e le richieste proseguono',
        ],
        answer: 1,
        explanation: "Solo l'I/O è non bloccante. Il codice JS sincrono occupa l'unico thread.",
      },
      {
        id: 'q3',
        q: '<code>await Promise.all([a(), b(), c()])</code> e <code>b()</code> rifiuta. Cosa succede?',
        options: [
          "Aspetta che tutte le promise finiscano e solo dopo lancia l'errore di b()",
          "Lancia subito l'errore; le altre continuano ma il loro risultato si perde",
          "Ignora l'errore di b() e restituisce comunque i risultati delle altre due",
          'Riprova automaticamente b() finché la promise non riesce a risolversi',
        ],
        answer: 1,
        explanation: 'Per avere tutti gli esiti usa <code>allSettled</code>.',
      },
      {
        id: 'q4',
        q: 'Perché <code>items.forEach(async (i) =&gt; await save(i))</code> è un bug?',
        options: [
          'forEach è deprecato nelle ultime versioni di JavaScript e va sostituito',
          'Non aspetta le promise: il codice dopo prosegue prima che finiscano',
          'Salva due volte ogni elemento della lista, uno per ogni chiamata annidata',
          'Blocca il loop degli eventi finché ogni salvataggio non è terminato',
        ],
        answer: 1,
        explanation: 'Usa <code>for…of</code> con await oppure <code>await Promise.all(items.map(save))</code>.',
      },
      {
        id: 'q5',
        q: 'Perché il body di una richiesta tipizzato in TypeScript va comunque validato?',
        options: [
          "Per velocità, perché una validazione esplicita accelera l'esecuzione del server",
          "I tipi non esistono a runtime: l'input reale può essere qualsiasi cosa",
          'Perché TypeScript lo richiede per poter compilare i gestori delle route',
          'Per ridurre la dimensione del bundle finale che viene distribuito',
        ],
        answer: 1,
        explanation: 'Il compilatore controlla il codice, non i dati che arrivano dalla rete.',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: '<code>nextTick</code> vs <code>setImmediate</code>',
        back: "<code>nextTick</code> esegue prima di qualsiasi altra cosa appena finito il codice corrente (può affamare il loop se ricorsivo). <code>setImmediate</code> esegue nella fase check, dopo l'I/O.",
      },
      {
        id: 'c2',
        front: '<code>worker_threads</code> vs cluster',
        back: '<code>worker_threads</code>: thread dentro un processo, per CPU-bound, con memoria condivisibile. cluster: più processi che condividono la porta, per usare più core con handler normali.',
      },
      {
        id: 'c3',
        front: 'unknown vs any',
        back: '<code>any</code> disattiva i controlli. <code>unknown</code> accetta tutto ma devi restringere il tipo (typeof, narrowing, parser) prima di usarlo.',
      },
      {
        id: 'c4',
        front: 'ESM vs CommonJS',
        back: 'ESM: <code>import/export</code>, statico, top-level await. CJS: <code>require/module.exports</code>, dinamico, sincrono. Mescolarli è fonte di errori di build.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: "Spiegami come funziona l'event loop di Node.",
        answer:
          "Un thread per il JS; I/O delegato a OS e thread pool; code in ordine: sincrono, nextTick, microtask, poi fasi (timers, poll, check). Chiudi con la conseguenza pratica: mai bloccare il loop. Fai l'esempio A E D C B.",
      },
      {
        id: 'p2',
        question:
          "L'API risponde bene, ma quando arriva una certa richiesta tutto si blocca per qualche secondo. Come indaghi?",
        answer:
          "Sospetto loop bloccato. Misuro l'event loop lag, profilo (--cpu-prof, clinic, flamegraph), cerco codice sincrono pesante (JSON, crypto, regex, cicli). Soluzione: worker thread, coda di job, paginazione o stream. Poi alert sul lag.",
      },
    ],
  },
  {
    id: 'fastify',
    title: 'Fastify',
    subtitle: 'Plugin, encapsulation, hook, schema, test con inject',
    group: 'stack',
    notes: [
      'knowledge/programming/computer science/patterns/trpc-patterns.md',
      'knowledge/programming/computer science/patterns/config-driven-ui.md',
      'knowledge/programming/backend/openapi-extension-tags.md',
      'knowledge/programming/backend/openapi-fundamentals.md',
      'knowledge/programming/backend/openapi-generated-schema-sync.md',
      'knowledge/programming/backend/openapi-reverse-doc-sync.md',
      'knowledge/programming/backend/openapi-swagger2-to-oas3-migration-pitfalls.md',
      'knowledge/programming/frontend/typescript/',
    ],
    notesTip: 'Confronta con come hai strutturato API in Express/Next.',
    lesson:
      '<p class="lead">Fastify è un framework web per Node pensato per velocità e struttura. Le domande tipiche: plugin, hook, validazione e differenza con Express.</p><h3>Una route con schema</h3><pre><code>import Fastify from "fastify";\nconst app = Fastify({ logger: true });\n\napp.get("/orders/:id", {\n  schema: {\n    params: { type: "object", required: ["id"],\n              properties: { id: {\n                  type: "string",\n                  format: "uuid"} } },\n    response: { 200: { type: "object",\n      properties: {\n          id: { type: "string" },\n          total: { type: "number" }} } }\n  }\n}, async (req, reply) =&gt; {\n  const order = await repo.find(req.params.id);\n  if (!order) return reply.code(404).send({ error: "not_found" });\n  return order;\n});\n\nawait app.listen({\n    port: 3000, host: "0.0.0.0"});</code></pre><ul><li>Lo <b>schema di input</b> è validato con Ajv (e fa coercizione dei tipi su query e params).</li><li>Lo <b>schema di risposta</b> serializza con fast-json-stringify: più veloce e <b>scarta i campi non dichiarati</b> (es. <code>password_hash</code>).</li><li>In container serve <code>host: "0.0.0.0"</code>: di default ascolta solo su localhost.</li><li>Con TypeBox o i type provider lo schema produce anche i tipi TypeScript.</li></ul><h3>Plugin ed encapsulation</h3><p>Ogni <code>app.register(plugin)</code> crea uno <b>scope</b> figlio. Decorator, hook e route aggiunti là dentro non sono visibili ai fratelli né al genitore. Per condividere (es. la connessione al DB) si avvolge il plugin con <code>fastify-plugin</code>, che rompe l\'encapsulation in modo esplicito.</p><pre><code>export default fp(async (app) =&gt; {\n  const pool = new Pool({ connectionString: process.env.DATABASE_URL });\n  app.decorate("db", pool);\n  app.addHook(\n      "onClose", async () =&gt; pool.end());\n});</code></pre><h3>Ciclo di vita e hook</h3><p><code>onRequest</code> → <code>preParsing</code> → <code>preValidation</code> → <code>preHandler</code> → handler → <code>preSerialization</code> → <code>onSend</code> → <code>onResponse</code>. L\'autenticazione sta di solito in <code>onRequest</code> (prima di leggere il body) o in <code>preHandler</code> (se serve il body già validato).</p><h3>Errori, log, test, shutdown</h3><ul><li>Un <code>throw</code> in un handler async va all\'error handler (<code>setErrorHandler</code>); non mescolare <code>reply.send()</code> e <code>return</code> di un valore.</li><li>Log JSON con pino già integrato, con id di richiesta.</li><li>Test senza aprire porte: <code>await app.inject({ method: "GET", url: "/orders/…" })</code>.</li><li>Alla <code>SIGTERM</code> chiama <code>app.close()</code>: smette di accettare, finisce le richieste in corso, chiude le connessioni (hook <code>onClose</code>).</li></ul><h3>Fastify vs Express</h3><p>Express è un catena di middleware senza validazione né schema; Fastify ha plugin con scope, validazione/serializzazione dichiarativa, log integrato e prestazioni migliori. Express ha più esempi in giro; Fastify scala meglio come struttura.</p>',
    quiz: [
      {
        id: 'q1',
        q: 'Cosa fa <code>fastify-plugin</code> attorno a un plugin?',
        options: [
          "Lo rende più veloce all'avvio del server, saltando i controlli iniziali",
          "Rompe l'encapsulation: decorator e hook diventano visibili al genitore e ai fratelli",
          'Lo carica in ritardo, solo quando arriva la prima richiesta a quella route',
          'Lo rende asincrono anche se il codice del plugin non lo era',
        ],
        answer: 1,
        explanation: 'Utile per risorse condivise come DB, auth, config.',
      },
      {
        id: 'q2',
        q: 'Perché definire lo schema di <b>risposta</b>?',
        options: [
          'È obbligatorio: Fastify rifiuta di registrare le route che non hanno uno schema',
          'Serializza più in fretta e rimuove i campi non dichiarati',
          "Serve a validare i dati in ingresso della richiesta prima di arrivare all'handler",
          'Serve solo per generare la documentazione OpenAPI delle route',
        ],
        answer: 1,
        explanation: 'Evita di far uscire campi interni per sbaglio e accelera la serializzazione.',
      },
      {
        id: 'q3',
        q: 'Il server in Docker non risponde da fuori. Probabile causa?',
        options: [
          'Manca il body parser per leggere le richieste',
          'Ascolta solo su 127.0.0.1: serve host "0.0.0.0"',
          'Fastify non gira dentro Docker',
          'Manca la configurazione di CORS sul server',
        ],
        answer: 1,
        explanation: "Dentro il container localhost è il container stesso, non raggiungibile dall'host.",
      },
      {
        id: 'q4',
        q: 'Come testi una route senza avviare il server?',
        options: [
          'supertest, che è obbligatorio per ogni test di route',
          '<code>app.inject()</code>',
          'curl lanciato dai test contro il server avviato',
          'Non si può: serve per forza un server in ascolto',
        ],
        answer: 1,
        explanation: 'inject simula la richiesta nel processo, veloce e senza porte.',
      },
      {
        id: 'q5',
        q: 'Dove controlli il token per evitare di leggere il body delle richieste non autorizzate?',
        options: ['onSend', 'preHandler', 'onRequest', 'onResponse'],
        answer: 2,
        explanation: '<code>onRequest</code> è il primo hook, prima del parsing del body.',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'decorate / <code>decorateRequest</code>',
        back: "Aggiungono proprietà all'istanza, alla request o alla reply (es. <code>app.db, req.user</code>) in modo dichiarato e ottimizzato da V8.",
      },
      {
        id: 'c2',
        front: 'Ajv e coercizione',
        back: 'La validazione converte i tipi di query e params ("5" → 5) secondo lo schema. Il body no di default, conviene essere espliciti.',
      },
      {
        id: 'c3',
        front: '<code>reply.send vs return</code>',
        back: 'In un handler async basta <code>return valore</code>. Se usi <code>reply.send</code> devi restituire <code>reply</code>. Mescolare i due genera errori o doppia risposta.',
      },
      {
        id: 'c4',
        front: 'Graceful shutdown',
        back: 'Su SIGTERM: smetti di accettare nuove connessioni, completa quelle in corso, chiudi DB e broker, esci. Con Kubernetes va fatto entro il grace period.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: 'Come struttureresti un servizio Fastify con DB, auth e più moduli (orders, users)?',
        answer:
          'Plugin infrastrutturali con fastify-plugin (config, db, auth) e plugin di dominio per modulo (route, schema, service, repository) registrati con prefix. Schemi condivisi con TypeBox. Hook di auth in onRequest. Test con inject.',
      },
      {
        id: 'p2',
        question: 'Perché scegliere Fastify invece di Express?',
        answer:
          'Validazione e serializzazione dichiarative con JSON Schema, plugin con scope, logger integrato, prestazioni migliori, tipi con type provider. Onestà: Express ha più esempi e librerie legacy; la scelta è anche di team.',
      },
    ],
  },
  {
    id: 'mongo',
    title: 'MongoDB (e Postgres)',
    subtitle: 'Modello a documenti, embed vs reference, indici ESR, aggregation',
    group: 'stack',
    notes: [
      'knowledge/programming/backend/databases/nosql-databases.md',
      'knowledge/programming/backend/databases/cap-theorem-distributed.md',
      'knowledge/programming/backend/databases/postgresql/',
      'knowledge/programming/backend/databases/prisma/',
    ],
    notesTip: 'Per Postgres il modulo SQL e quello su transazioni già bastano.',
    lesson:
      '<p class="lead">Usano sia Postgres sia Mongo, quindi il tema è <i>quando scegliere cosa</i>, più che sapere tutto di Mongo.</p><h3>Modello a documenti</h3><p>Documenti JSON (BSON) in collection, senza schema rigido (si può imporre con validation). Si modella <b>in base agli accessi</b>: ciò che si legge insieme si salva insieme.</p><div class="tblw"><table><tr><th>Scelta</th><th>Quando</th></tr><tr><td><b>Embed</b></td><td>dati letti insieme, relazione 1-a-pochi, array limitato</td></tr><tr><td><b>Reference</b></td><td>molti-a-molti, array che cresce senza limite, entità aggiornate in modo indipendente</td></tr></table></div><p>Un documento può pesare al massimo 16 MB: un array che cresce all\'infinito è un errore di modello. Non ci sono foreign key: l\'integrità sta nel codice.</p><h3>Indici</h3><ul><li>Gli indici composti seguono la regola <b>ESR</b>: prima i campi in <b>E</b>guaglianza, poi quelli di <b>S</b>ort, poi i <b>R</b>ange.</li><li>Indici TTL per scadenze automatiche, indici parziali, indici unici.</li><li>Verifica con <code>explain("executionStats")</code>: cerca <code>COLLSCAN</code> contro <code>IXSCAN</code> e il rapporto documenti esaminati/restituiti.</li></ul><h3>Aggregation pipeline</h3><pre><code>db.orders.aggregate([\n  // prima: usa l\'indice\n  { $match: {\n      status: "paid",\n      createdAt: { $gte: since }} },\n  { $group: {\n      _id: "$customerId",\n      total: { $sum: "$amount" }} },\n  { $sort: { total: -1 } },\n  { $limit: 10 }\n]);</code></pre><p><code>$match</code> e <code>$limit</code> il più presto possibile. <code>$lookup</code> è un join, ma costoso: se lo usi dappertutto forse il tuo modello è relazionale.</p><h3>Consistenza e transazioni</h3><ul><li>Le operazioni su <b>un singolo documento</b> sono atomiche (<code>$inc</code>, <code>findOneAndUpdate</code>).</li><li>Le transazioni multi-documento esistono (serve un replica set) ma costano: se le usi spesso, rivedi il modello.</li><li><b>Replica set</b>: un primario, secondari, failover automatico. <code>writeConcern: majority</code> per non perdere dati dopo un failover; <code>readPreference</code> secondary può dare dati vecchi.</li><li><b>Sharding</b>: la shard key decide la distribuzione; una scelta sbagliata (es. timestamp crescente) crea un hot spot.</li></ul><h3>Mongo o Postgres?</h3><div class="tblw"><table><tr><th>Postgres</th><th>Mongo</th></tr><tr><td>relazioni, vincoli, join, transazioni forti, report</td><td>documenti con forma variabile, accessi per chiave/aggregato, scalabilità orizzontale delle scritture</td></tr></table></div><p>Postgres ha anche <code>JSONB</code> con indici GIN: spesso basta per dati semistrutturati.</p>',
    quiz: [
      {
        id: 'q1',
        q: 'Indice per la query: <code>find({status:"paid", createdAt:{$gte:d}}).sort({amount:-1})</code>. Per la regola ESR l\'ordine è:',
        options: [
          'createdAt, status, amount',
          'status, amount, createdAt',
          'amount, status, createdAt',
          'status, createdAt, amount',
        ],
        answer: 1,
        explanation: 'Eguaglianza (status), Sort (amount), Range (<code>createdAt</code>).',
      },
      {
        id: 'q2',
        q: 'Un utente ha migliaia di commenti che crescono nel tempo. Come li modelli?',
        options: [
          "Un array embedded nel documento dell'utente, che cresce a ogni commento aggiunto",
          "Collection separata con riferimento all'utente",
          'Una sola stringa JSON con tutti i commenti, riscritta a ogni modifica',
          "Un documento per ogni giorno, sempre embedded dentro quello dell'utente",
        ],
        answer: 1,
        explanation: 'Un array illimitato rischia il tetto di 16 MB e riscritture pesanti.',
      },
      {
        id: 'q3',
        q: "Cosa rende atomica un'operazione in Mongo senza transazioni?",
        options: [
          'Niente: senza transazioni nessuna operazione è atomica',
          'Lavorare su un singolo documento',
          'Usare $lookup per unire le collection coinvolte',
          'Usare le sessioni di Mongo sul client',
        ],
        answer: 1,
        explanation: "Per questo conviene modellare in modo che l'operazione tocchi un solo documento.",
      },
      {
        id: 'q4',
        q: 'In <code>explain()</code> vedi COLLSCAN. Significa che:',
        options: [
          'Che la query usa un indice adatto al filtro',
          'Scorre tutta la collection',
          'Che la query è corretta e ottimizzata',
          'Che la query usa la cache del server',
        ],
        answer: 1,
        explanation: "Serve un indice adatto al filtro e all'ordinamento.",
      },
    ],
    cards: [
      {
        id: 'c1',
        front: '<code>writeConcern</code> majority',
        back: "La scrittura è confermata solo quando la maggioranza dei nodi l'ha ricevuta: sopravvive a un failover del primario.",
      },
      {
        id: 'c2',
        front: 'Hot shard',
        back: 'Una shard key monotona (timestamp, ObjectId) manda tutte le scritture sullo stesso shard. Meglio chiave con alta cardinalità o hashed.',
      },
      {
        id: 'c3',
        front: 'Schema validation',
        back: 'Mongo può imporre un JSON Schema su una collection. Dà guardrail senza perdere flessibilità; i dati vecchi non vengono riscritti.',
      },
      {
        id: 'c4',
        front: 'Change streams',
        back: 'Flusso di eventi sulle modifiche (insert, update). Utile per sincronizzare cache o read model; richiede un replica set.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: 'Nel nostro sistema usiamo sia Postgres sia Mongo. Come decideresti dove mettere un dato?',
        answer:
          "Parto dall'accesso e dalla coerenza: ordini, pagamenti, utenti con vincoli e transazioni in Postgres; documenti con forma variabile o letti sempre insieme (log di eventi, profili, cataloghi) in Mongo. Parlo del costo di mantenere due sistemi e di come li sincronizzo (eventi, outbox).",
      },
      {
        id: 'p2',
        question: 'Modella i commenti di un blog in Mongo.',
        answer:
          'Collection posts e comments (reference), con indice (postId, createdAt). Embed solo gli ultimi N per la pagina; contatore denormalizzato con $inc. Spiega perché non un array embedded illimitato e come paginare con cursore.',
      },
    ],
  },
  {
    id: 'rabbit',
    title: 'RabbitMQ',
    subtitle: 'Exchange, ack, prefetch, DLX, retry, confronto con Kafka',
    group: 'stack',
    notes: [
      'knowledge/programming/backend/kafka-retry-dlq-sentry-throttle.md',
      'knowledge/programming/computer science/patterns/bullmq-patterns.md',
      'knowledge/programming/backend/redis/pub-sub-and-streams.md',
    ],
    notesTip: 'I concetti di retry, DLQ e idempotenza sono gli stessi del modulo "Code e job asincroni".',
    lesson:
      '<p class="lead">RabbitMQ è un broker con routing flessibile. Le domande girano attorno a: come arriva il messaggio, cosa succede se il worker muore, come ritenti.</p><h3>Modello</h3><p><b>Producer</b> → <b>exchange</b> → (binding con routing key) → <b>queue</b> → <b>consumer</b>. Il producer parla con l\'exchange, mai direttamente con la coda.</p><div class="tblw"><table><tr><th>Exchange</th><th>Instrada</th></tr><tr><td>direct</td><td>routing key uguale al binding</td></tr><tr><td>fanout</td><td>a tutte le code collegate (broadcast)</td></tr><tr><td>topic</td><td>pattern: <code>orders.*.created</code>, <code>orders.#</code></td></tr><tr><td>headers</td><td>in base agli header</td></tr></table></div><h3>Affidabilità: la checklist</h3><ul><li>Coda <b>durable</b> e messaggi <b>persistent</b> (sopravvivono al riavvio del broker).</li><li><b>Publisher confirms</b>: il broker conferma di aver preso in carico il messaggio.</li><li><b>Ack manuale</b> dopo aver finito il lavoro. Se il consumer muore senza ack, il messaggio torna in coda.</li><li><b>Prefetch</b> (<code>basic.qos</code>): limita i messaggi non confermati per consumer; evita che uno ne accumuli troppi.</li><li>Consumer <b>idempotente</b>: la consegna è at-least-once.</li><li>Per l\'alta disponibilità, code <b>quorum</b> (replicate con Raft).</li></ul><pre><code>await ch.assertQueue("orders.created", {\n    durable: true,\n    deadLetterExchange: "orders.dlx"});\nch.prefetch(10);\nawait ch.consume("orders.created", async (msg) =&gt; {\n  if (!msg) return;\n  try {\n    await handle(JSON.parse(msg.content.toString()));\n    ch.ack(msg);\n  } catch (err) {\n    // requeue=false: va nel DLX\n    ch.nack(msg, false, false);\n  }\n});</code></pre><h3>Retry e dead-letter</h3><p>Un messaggio rifiutato (<code>nack</code> senza requeue), scaduto (TTL) o oltre il limite di coda va nel <b>dead letter exchange</b>. Retry con attesa: una coda di retry con <code>x-message-ttl</code> che, scaduto il tempo, rimanda il messaggio alla coda principale tramite DLX. Conta i tentativi dall\'header <code>x-death</code> e dopo N finisci in una coda "parking". Un <code>nack</code> con requeue immediato crea un loop infinito.</p><h3>Ordine e parallelismo</h3><p>Più consumer sulla stessa coda (<i>competing consumers</i>) distribuiscono il lavoro ma rompono l\'ordine. L\'ordine è garantito solo con un consumer e senza requeue.</p><h3>RabbitMQ vs Kafka (e Pub/Sub)</h3><div class="tblw"><table><tr><th></th><th>RabbitMQ</th><th>Kafka</th></tr><tr><td>Modello</td><td>broker che instrada e rimuove dopo l\'ack</td><td>log persistente, i consumer tengono l\'offset</td></tr><tr><td>Replay</td><td>no (salvo stream)</td><td>sì, entro la retention</td></tr><tr><td>Punti di forza</td><td>routing, task queue, priorità</td><td>throughput, event streaming</td></tr></table></div><p>Su GCP l\'equivalente gestito è Pub/Sub.</p>',
    quiz: [
      {
        id: 'q1',
        q: 'Il worker riceve un messaggio, ack automatico, poi crasha a metà lavoro. Cosa succede?',
        options: ['Il messaggio torna in coda', 'Il messaggio è perso', 'Va nel DLX', 'Il broker lo ripete'],
        answer: 1,
        explanation:
          'Con ack automatico il broker lo considera consegnato. Per non perdere lavoro serve ack manuale a fine elaborazione.',
      },
      {
        id: 'q2',
        q: 'A cosa serve il prefetch?',
        options: [
          'Precaricare la cache con i messaggi più frequenti',
          'Limitare i messaggi non confermati per consumer',
          'Ordinare i messaggi in base alla priorità',
          'Cifrare il canale di comunicazione con il broker',
        ],
        answer: 1,
        explanation: "Distribuisce meglio il lavoro e limita l'impatto di un consumer lento.",
      },
      {
        id: 'q3',
        q: 'Vuoi una copia di ogni evento a tre servizi diversi. Quale exchange?',
        options: ['direct con una chiave', 'fanout (o topic)', 'default exchange', 'Una coda sola con tre consumer'],
        answer: 1,
        explanation: 'Con una coda sola i consumer si dividerebbero i messaggi invece di riceverli tutti.',
      },
      {
        id: 'q4',
        q: '<code>nack</code> con requeue=true su un messaggio sempre invalido produce:',
        options: [
          'Un messaggio che finisce nel dead-letter exchange',
          'Un loop infinito di consegne',
          'Un errore del broker che chiude la connessione',
          'Un ack automatico che rimuove il messaggio',
        ],
        answer: 1,
        explanation: 'Ritorna subito in testa alla coda. Usa requeue=false e DLX con retry controllato.',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'Publisher confirms',
        back: 'Il broker conferma al producer che il messaggio è stato accolto (e persistito se richiesto). Senza, un crash può perdere il messaggio in volo.',
      },
      {
        id: 'c2',
        front: 'Quorum queue',
        back: 'Coda replicata con Raft, consigliata al posto delle vecchie mirrored queue per dati che non devono andare persi.',
      },
      {
        id: 'c3',
        front: 'Routing key in topic',
        back: '<code>*</code> sostituisce una parola, <code>#</code> zero o più. Es. <code>orders.#</code> riceve <code>orders.eu.created</code>.',
      },
      {
        id: 'c4',
        front: 'Poison message',
        back: 'Messaggio che fa fallire sempre il consumer. Si gestisce con limite di tentativi e DLX/parking, mai con requeue infinito.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: 'Progetta il flusso "ordine creato" → email, fatturazione, aggiornamento stock con RabbitMQ.',
        answer:
          'Exchange topic orders; code separate per servizio con binding orders.created; durable, persistent, publisher confirms; ack manuale; consumer idempotenti con event id; DLX + retry con TTL; outbox sul lato producer; monitoraggio di lunghezza coda e messaggi in DLQ.',
      },
      {
        id: 'p2',
        question: 'Il consumer è lento e le code crescono. Cosa fai?',
        answer:
          "Misuro (lunghezza coda, tempi, error rate). Scalo i consumer (competing consumers), regolo prefetch, ottimizzo l'handler, batch dove possibile. Valuto backpressure sul producer, TTL e limiti di coda, alert.",
      },
    ],
  },
  {
    id: 'k8s',
    title: 'Kubernetes e Helm',
    subtitle: 'Pod, Deployment, probe, risorse, chart, values, upgrade e rollback',
    group: 'stack',
    notes: ['knowledge/programming/tooling/docker/', 'knowledge/programming/tooling/gitlab-ci/'],
    notesTip: 'Servono per la parte di build. Qui serve costruire il modello mentale di Kubernetes da zero.',
    lesson:
      '<p class="lead">Non ti chiederanno di amministrare un cluster. Ti chiederanno di capire come gira il tuo servizio e come lo rilasci con Helm.</p><h3>Oggetti da conoscere</h3><div class="tblw"><table><tr><th>Oggetto</th><th>A cosa serve</th></tr><tr><td>Pod</td><td>unità minima: uno o più container che condividono rete e volumi</td></tr><tr><td>Deployment</td><td>mantiene N repliche di un Pod, gestisce rolling update e rollback</td></tr><tr><td>Service</td><td>IP/DNS stabile davanti ai Pod (ClusterIP, NodePort, LoadBalancer)</td></tr><tr><td>Ingress</td><td>routing HTTP(S) dall\'esterno ai Service</td></tr><tr><td>ConfigMap / Secret</td><td>configurazione / dati sensibili (il Secret è base64, non cifratura)</td></tr><tr><td>Job / CronJob</td><td>lavori una tantum o schedulati (es. migrazioni)</td></tr><tr><td>HPA</td><td>scala le repliche in base a CPU o metriche</td></tr></table></div><h3>Probe e risorse</h3><ul><li><b>Liveness</b>: se fallisce, il container viene riavviato.</li><li><b>Readiness</b>: se fallisce, il Pod esce dal Service (niente traffico) ma non viene riavviato.</li><li><b>Startup</b>: dà tempo alle app lente prima delle altre probe.</li><li><b>requests</b> (garanzia usata dallo scheduler) e <b>limits</b> (tetto). Superare il limite di memoria porta a <code>OOMKilled</code>; il limite di CPU causa throttling.</li></ul><h3>Shutdown con Node</h3><p>Kubernetes manda <code>SIGTERM</code> e dopo il <code>terminationGracePeriodSeconds</code> (30 s di default) un <code>SIGKILL</code>. Il servizio deve intercettare SIGTERM, smettere di accettare richieste e chiudere le connessioni. Con <code>CMD ["npm", "start"]</code> il segnale può non arrivare a Node: avvia <code>node</code> direttamente.</p><h3>Helm</h3><p>Helm è il package manager di Kubernetes. Un <b>chart</b> è una cartella di template più i valori di default.</p><pre><code>mychart/\n  # nome, versione del chart, appVersion\n  Chart.yaml\n  values.yaml       # valori di default\n  templates/        # YAML con template Go\n    deployment.yaml\n    service.yaml\n    _helpers.tpl\n\n# deployment.yaml (estratto)\nimage: "{{ .Values.image.repository }}:{{ .Values.image.tag }}"\nreplicas: {{ .Values.replicaCount }}</code></pre><ul><li>Un ambiente = un file di valori: <code>helm upgrade --install api ./mychart -f values-prod.yaml --set image.tag=1.4.2</code>.</li><li><code>helm template</code> renderizza lo YAML senza applicarlo; <code>helm lint</code> controlla il chart; <code>--dry-run</code> simula.</li><li><b>Release</b> e <b>revision</b>: <code>helm history</code>, <code>helm rollback api 3</code>.</li><li><code>--atomic</code> annulla l\'upgrade se non va a buon fine.</li><li>Hook (<code>pre-upgrade</code>) per eseguire un Job di migrazione prima del rilascio.</li><li>I segreti non si mettono in <code>values.yaml</code> nel repository: si usano Secret gestiti (es. Secret Manager, sealed/external secrets).</li></ul><h3>Rolling update</h3><p>Il Deployment sostituisce i Pod a gruppi (<code>maxSurge</code>, <code>maxUnavailable</code>). Con la readiness corretta non passa traffico ai nuovi Pod finché non sono pronti. Per questo le migrazioni devono essere compatibili con la versione vecchia e nuova del codice (expand/contract).</p>',
    quiz: [
      {
        id: 'q1',
        q: 'La readiness probe fallisce. Cosa fa Kubernetes?',
        options: [
          "Riavvia il container dell'app",
          'Toglie il Pod dal Service senza riavviarlo',
          'Elimina il Deployment e ne crea uno nuovo',
          'Niente: la probe è solo informativa',
        ],
        answer: 1,
        explanation:
          "È quello che serve per un'app che è viva ma non pronta (DB non raggiungibile, cache in caricamento).",
      },
      {
        id: 'q2',
        q: 'Un Pod muore con motivo <code>OOMKilled</code>. Cosa significa?',
        options: [
          'Ha usato troppa CPU rispetto al limite impostato',
          'Ha superato il limite di memoria',
          "L'immagine del container non è stata trovata",
          'Una probe di liveness o readiness è fallita',
        ],
        answer: 1,
        explanation: 'Controlla il limite, cerca leak o picchi, ma non alzare i limiti senza capire.',
      },
      {
        id: 'q3',
        q: "Che differenza c'è tra <code>helm template</code> e <code>helm install</code>?",
        options: [
          'Nessuna: sono due nomi per lo stesso comando, usati in contesti diversi',
          'template stampa lo YAML renderizzato senza toccare il cluster',
          'install stampa soltanto lo YAML renderizzato e non applica nulla al cluster',
          'template installa il chart in prova',
        ],
        answer: 1,
        explanation: 'È il primo strumento per capire cosa verrà applicato.',
      },
      {
        id: 'q4',
        q: 'Un upgrade Helm ha rotto il servizio. Come torni indietro?',
        options: [
          "Elimini il namespace e ripeti l'installazione da capo con i values salvati",
          '<code>helm rollback &lt;release&gt; &lt;revision&gt;</code>',
          'Ricrei il chart partendo dalla versione precedente e lo installi di nuovo',
          'Riavvii il nodo del servizio',
        ],
        answer: 1,
        explanation: 'Con <code>helm history</code> vedi le revisioni. Un rollback non annulla le migrazioni dati.',
      },
      {
        id: 'q5',
        q: 'Il Secret di Kubernetes è:',
        options: [
          'Cifrato di default con una chiave gestita dal cluster Kubernetes',
          'Codificato in base64; la cifratura va configurata o gestita fuori',
          'Una variabile pubblica che qualunque Pod del cluster può leggere liberamente',
          'Non modificabile dopo la creazione, quindi va ricreato a ogni cambio',
        ],
        answer: 1,
        explanation: "Base64 non è sicurezza. Limita l'accesso (RBAC) e usa un gestore di segreti.",
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'requests vs limits',
        back: 'requests: risorse garantite, usate per lo scheduling. limits: tetto massimo. Memoria oltre il limite → OOMKilled; CPU oltre → throttling.',
      },
      {
        id: 'c2',
        front: 'ClusterIP, NodePort, LoadBalancer',
        back: 'ClusterIP: interno al cluster. NodePort: porta su ogni nodo. LoadBalancer: IP esterno tramite il load balancer del cloud. Ingress sta sopra per il routing HTTP.',
      },
      {
        id: 'c3',
        front: '<code>values.yaml</code> e override',
        back: "Default nel chart; ambiente con <code>-f values-prod.yaml</code>; singoli valori con <code>--set</code>. Più file: vince l'ultimo.",
      },
      {
        id: 'c4',
        front: 'Perché immagini con tag fisso',
        back: '<code>latest</code> non dice cosa gira e rende i rollback incerti. Usa versione o digest, e lascia il tag al pipeline.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: 'Come rilasci una nuova versione del servizio con Helm in produzione senza downtime?',
        answer:
          "Immagine con tag immutabile dal CI; <code>helm upgrade --install --atomic</code> con values dell'ambiente; rolling update con readiness probe e maxUnavailable basso; migrazioni compatibili o Job pre-upgrade; monitoro RED; rollback con helm rollback. Segreti fuori dal repo.",
      },
      {
        id: 'p2',
        question: 'Il Pod va in CrashLoopBackOff. Come indaghi?',
        answer:
          "<code>kubectl describe pod</code> (eventi, exit code, OOM), <code>kubectl logs --previous</code>, configurazione e variabili d'ambiente, probe troppo aggressive, risorse, dipendenze (DB raggiungibile?). Poi correggo e verifico con un nuovo rollout.",
      },
    ],
  },
  {
    id: 'gcp',
    title: 'Google Cloud (GCP)',
    subtitle: 'Cloud Run, GKE, Cloud SQL, Pub/Sub, IAM, Secret Manager, osservabilità',
    group: 'stack',
    notes: ['knowledge/programming/tooling/gcp/'],
    notesTip: 'Da integrare con ciò che vedi in azienda: chiedi cosa usano davvero.',
    lesson:
      '<p class="lead">Non servono certificazioni. Serve conoscere i servizi principali e saper dire quale useresti e perché. Qui sotto trovi la mappa; verifica in azienda quali di questi usano.</p><h3>Dove gira il codice</h3><div class="tblw"><table><tr><th>Servizio</th><th>Quando</th></tr><tr><td>Cloud Run</td><td>container senza cluster da gestire; scala fino a zero; ottimo per API stateless</td></tr><tr><td>GKE</td><td>Kubernetes gestito; più controllo, più operazioni; è dove vive un chart Helm</td></tr><tr><td>Compute Engine</td><td>VM; quando serve controllo totale</td></tr><tr><td>Cloud Functions</td><td>funzioni a evento, piccole</td></tr></table></div><p>Dato che usano Helm, è probabile GKE (o un altro Kubernetes). Cloud Run non usa chart Helm.</p><h3>Dati e messaggi</h3><ul><li><b>Cloud SQL</b>: Postgres gestito (backup, replica, failover). Connessione sicura con Cloud SQL Auth Proxy o connettori; occhio al limite di connessioni e al pooling.</li><li><b>MongoDB</b>: di solito Atlas su GCP o auto-gestito; Firestore è un altro prodotto, non è Mongo.</li><li><b>Pub/Sub</b>: messaggistica gestita (equivalente concettuale a RabbitMQ/Kafka). RabbitMQ qui è spesso self-hosted su Kubernetes.</li><li><b>Memorystore</b>: Redis gestito. <b>Cloud Storage</b>: oggetti/file.</li></ul><h3>Sicurezza e segreti</h3><ul><li><b>IAM</b>: chi può fare cosa su quale risorsa. Principio del <b>minimo privilegio</b>.</li><li><b>Service account</b> per i workload, non chiavi JSON nel repository. Su GKE: <b>Workload Identity</b> collega un account Kubernetes a uno GCP.</li><li><b>Secret Manager</b> per password e chiavi.</li><li><b>VPC</b> e rete privata per DB e servizi interni; solo il load balancer è pubblico.</li></ul><h3>Build e osservabilità</h3><ul><li><b>Artifact Registry</b> per le immagini, <b>Cloud Build</b> (o GitLab CI) per la pipeline.</li><li><b>Cloud Logging</b> (log JSON in stdout), <b>Cloud Monitoring</b> (metriche e alert), <b>Cloud Trace</b>.</li></ul><div class="say"><b>Come dirlo</b>"Non conosco ancora i vostri progetti GCP in dettaglio, ma ragiono così: stateless su Kubernetes, dati su servizi gestiti in rete privata, accessi con service account a privilegi minimi e segreti in Secret Manager."</div>',
    quiz: [
      {
        id: 'q1',
        q: 'Un servizio nel cluster deve leggere un bucket. Come gli dai accesso nel modo più sicuro?',
        options: [
          'Una chiave JSON scaricata e salvata nel repository del progetto insieme al codice',
          'Service account con ruolo minimo, collegato via Workload Identity',
          "Un bucket pubblico, leggibile da chiunque conosca l'URL della risorsa",
          'Una password in chiaro nel values.yaml del chart',
        ],
        answer: 1,
        explanation: "Niente chiavi a lunga durata: l'identità arriva dalla piattaforma.",
      },
      {
        id: 'q2',
        q: 'Quale servizio è Postgres gestito su GCP?',
        options: ['Firestore', 'Cloud SQL', 'BigQuery', 'Pub/Sub'],
        answer: 1,
        explanation: 'Firestore è un database a documenti proprietario, non Mongo né Postgres.',
      },
      {
        id: 'q3',
        q: 'Dove metti la password del database?',
        options: [
          'Nel codice sorgente, in una costante ben nominata e facile da trovare',
          'In values.yaml, versionato su Git insieme al resto della configurazione',
          'In Secret Manager (o gestore di segreti), letta a runtime',
          'In un commento accanto alla configurazione, per non perderla di vista',
        ],
        answer: 2,
        explanation: 'I segreti non vivono nel repository.',
      },
      {
        id: 'q4',
        q: 'Perché un DB in rete privata (VPC)?',
        options: [
          'Perché costa meno di un database con un IP pubblico raggiungibile',
          'Riduce la superficie di attacco: non è raggiungibile da Internet',
          'Perché è sempre più veloce in ogni caso, qualunque sia il carico',
          'Perché serve a poter eseguire i backup automatici del database',
        ],
        answer: 1,
        explanation: 'Solo i servizi interni lo raggiungono.',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'Cloud Run vs GKE',
        back: 'Cloud Run: container serverless, poco da gestire, scala a zero. GKE: cluster Kubernetes, più flessibile (sidecar, job, stateful), più lavoro operativo.',
      },
      {
        id: 'c2',
        front: 'Workload Identity',
        back: 'Mappa un service account Kubernetes a un service account GCP, così i Pod ottengono credenziali temporanee senza chiavi.',
      },
      {
        id: 'c3',
        front: 'Pub/Sub vs RabbitMQ',
        back: 'Pub/Sub: gestito, scala automaticamente, at-least-once, replay entro retention. RabbitMQ: più routing e controllo, ma da gestire.',
      },
      {
        id: 'c4',
        front: 'Regioni e zone',
        back: "Una regione contiene più zone. Per l'alta disponibilità distribuisci su più zone; i costi di traffico tra regioni contano.",
      },
    ],
    practice: [
      {
        id: 'p1',
        question: "Dove faresti girare un'API Fastify con Postgres e RabbitMQ su GCP?",
        answer:
          'Container su GKE (visto che usano Helm) o Cloud Run se stateless e senza esigenze Kubernetes; Cloud SQL in rete privata; RabbitMQ gestito o in cluster; segreti in Secret Manager; identità con Workload Identity; log JSON su Cloud Logging; alert su error rate e latenza.',
      },
      {
        id: 'p2',
        question: "Come proteggi l'accesso al database in produzione?",
        answer:
          'Rete privata, utente applicativo con privilegi minimi, TLS, credenziali da Secret Manager e ruotate, IAM per chi accede, audit log, nessuna porta pubblica, backup e restore testati.',
      },
    ],
  },
  {
    id: 'proj',
    title: 'Mini-progetto',
    subtitle: 'Un servizio completo con lo stack di Open Move, da raccontare al colloquio',
    group: 'stack',
    notesTip:
      'Salva il codice in un repo personale e aggiungi una nota nel vault (<b>Work/What</b>) con le scelte fatte. È il tuo "ho costruito questo".',
    lesson:
      '<p class="lead">Un progetto piccolo e completo vale più di dieci letture. Dopo una settimana hai qualcosa di concreto da mostrare e da raccontare con i cinque beat.</p><h3>Cosa costruire: servizio ordini</h3><ul><li><b>API Fastify</b> in TypeScript: <code>POST /orders</code>, <code>GET /orders/:id</code>, schema con TypeBox, errori coerenti, auth a token.</li><li><b>Postgres</b>: tabelle <code>orders</code>, <code>order_items</code> e <code>outbox</code>; la creazione dell\'ordine e dell\'evento avviene nella stessa transazione.</li><li><b>RabbitMQ</b>: un publisher legge l\'outbox e pubblica <code>orders.created</code>; un worker consuma con ack manuale, retry e DLX.</li><li><b>Mongo</b>: il worker scrive un "read model" (ordine arricchito) usato da <code>GET /orders/:id/summary</code>; consumer idempotente.</li><li><b>Test</b>: <code>inject</code> per le route, DB reale in container.</li><li><b>Docker</b> multi-stage e <code>docker compose</code> con Postgres, Mongo, RabbitMQ.</li><li><b>Helm chart</b> con values per dev e prod, probe, risorse, Job di migrazione.</li><li><b>Extra</b>: log JSON con request id, endpoint <code>/health</code>, graceful shutdown.</li></ul><h3>Ordine di lavoro (una settimana)</h3><div class="tblw"><table><tr><th>Giorno</th><th>Cosa</th></tr><tr><td>1</td><td>Fastify + Postgres + test con inject</td></tr><tr><td>2</td><td>Transazione + outbox; vincoli e indici</td></tr><tr><td>3</td><td>RabbitMQ: publisher, consumer, ack, DLX</td></tr><tr><td>4</td><td>Mongo read model e idempotenza</td></tr><tr><td>5</td><td>Docker e compose</td></tr><tr><td>6</td><td>Helm chart, <code>helm template</code> e lint (anche su un cluster locale come kind o minikube)</td></tr><tr><td>7</td><td>README con decisioni e cosa taglieresti; prova a voce del racconto</td></tr></table></div><h3>Cosa dirai al colloquio</h3><ul><li>Perché Postgres per gli ordini e Mongo per il read model.</li><li>Cosa succede se il worker muore a metà, o se il messaggio arriva due volte.</li><li>Come fai un deploy senza downtime e un rollback.</li><li>Cosa cambieresti con più tempo (osservabilità, CI, sicurezza dei segreti).</li></ul>',
    quiz: [],
    cards: [
      {
        id: 'c1',
        front: "Perché l'outbox in questo progetto",
        back: "Salvare l'ordine e pubblicare l'evento non sono atomici. L'outbox mette l'evento nella stessa transazione del DB; un publisher lo manda poi a RabbitMQ.",
      },
      {
        id: 'c2',
        front: "Come eviti l'ordine duplicato nel read model",
        back: "Il consumer registra l'id evento (indice unico) o usa upsert con <code>_id</code> = id ordine, quindi rielaborare dà lo stesso risultato.",
      },
      {
        id: 'c3',
        front: 'Cosa sacrifichi con due database',
        back: 'Consistenza immediata: il read model è eventualmente consistente, e devi gestire il ritardo e i fallimenti di sincronizzazione.',
      },
      {
        id: 'c4',
        front: 'Come lo provi in locale',
        back: '<code>docker compose up</code> con i tre servizi, test di integrazione contro di essi, <code>helm template</code> e un cluster kind per il chart.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: 'Raccontami il progetto che hai costruito. Qual è stata la decisione più difficile?',
        answer:
          'Usa i cinque beat. Scegli la decisione outbox vs pubblicazione diretta, oppure la scelta del read model in Mongo. Spiega alternative, costi e cosa cambieresti.',
      },
      {
        id: 'p2',
        question: 'Come garantisci che nessun ordine si perda tra API, broker e worker?',
        answer:
          'Transazione con outbox, publisher confirms, code durable, messaggi persistent, ack manuale, DLX e retry, consumer idempotente, monitoraggio di code e DLQ, alert sulle code ferme.',
      },
    ],
  },
  {
    id: 'jsts',
    title: 'JavaScript e TypeScript a fondo',
    subtitle: 'Closure, this, event loop del browser, coercion, Promise, tipi avanzati',
    group: 'fe',
    notes: [
      'knowledge/programming/frontend/javascript/closures-scope.md',
      'knowledge/programming/frontend/javascript/async-promises.md',
      'knowledge/programming/frontend/javascript/javascript-gotchas.md',
      'knowledge/programming/frontend/javascript/iterators-generators.md',
      'knowledge/programming/frontend/javascript/sets-and-maps.md',
      'knowledge/programming/frontend/typescript/advanced-types.md',
      'knowledge/programming/frontend/typescript/zod.md',
    ],
    lesson:
      '<p class="lead">Anche se il colloquio non è profondo sul linguaggio, queste domande escono sempre come aperture. Le risposte devono durare trenta secondi e avere un esempio.</p>\n<h3>Closure</h3><p>Una funzione che ricorda le variabili dello scope in cui è stata creata, anche dopo che quello scope è finito. Serve per stato privato, factory, debounce, hook.</p>\n<pre><code>function counter() {\n  let n = 0;\n  // n sopravvive tra le chiamate\n  return () =&gt; ++n;\n}\nconst c = counter(); c(); c(); // 1, 2\n\n// 3 3 3\nfor (var i = 0; i &lt; 3; i++) setTimeout(() =&gt; console.log(i));\n// 0 1 2\nfor (let i = 0; i &lt; 3; i++) setTimeout(() =&gt; console.log(i));</code></pre>\n<p>Con <code>var</code> c\'è una sola variabile per tutto il ciclo; con <code>let</code> ogni iterazione ha la sua.</p>\n<h3>this: quattro regole in ordine</h3><ol><li><code>new F()</code>: <code>this</code> è l\'oggetto nuovo.</li><li><code>call / apply / bind</code>: <code>this</code> è quello passato.</li><li>Chiamata come metodo <code>obj.f()</code>: <code>this</code> è <code>obj</code>.</li><li>Altrimenti: <code>undefined</code> (strict) o l\'oggetto globale.</li></ol>\n<p>Le <b>arrow function</b> non hanno un loro <code>this</code>: prendono quello dello scope in cui sono scritte. Per questo sono ottime nelle callback e sbagliate come metodi di un oggetto.</p>\n<h3>Prototipi</h3><p>Ogni oggetto ha un link nascosto a un altro oggetto (il prototipo). Se una proprietà non c\'è, JS risale la catena. <code>class</code> è zucchero sintattico sui prototipi; i metodi stanno sul prototipo, non su ogni istanza.</p>\n<h3>Event loop nel browser</h3><p>Ordine: codice sincrono, poi <b>tutte</b> le microtask (promise, <code>queueMicrotask</code>), poi eventualmente il rendering, poi <b>una</b> macrotask (<code>setTimeout</code>, eventi, I/O). Le microtask passano davanti ai timer anche con ritardo 0.</p>\n<pre><code>console.log(1);\nsetTimeout(() =&gt; console.log(2), 0);\nPromise.resolve().then(() =&gt; console.log(3));\nconsole.log(4);\n// 1 4 3 2</code></pre>\n<p>Conseguenza pratica: un lavoro lungo sul main thread blocca input e rendering. Si spezza, si sposta in un Web Worker o si usa <code>requestIdleCallback</code>.</p>\n<h3>Coercion e confronti</h3><ul><li>Usa <code>===</code>. <code>null == undefined</code> è l\'unico <code>==</code> accettabile.</li><li><code>typeof null === "object"</code>, <code>NaN !== NaN</code> (usa <code>Number.isNaN</code>).</li><li><code>[10, 9, 1].sort()</code> ordina come stringhe: <code>[1, 10, 9]</code>. Serve <code>(a, b) =&gt; a - b</code>.</li><li>Valori falsy: <code>false, 0, "", null, undefined, NaN, 0n</code>. <code>[]</code> e <code>{}</code> sono truthy.</li></ul>\n<h3>Promise: combinatori</h3><div class="tblw"><table><tr><th>Metodo</th><th>Risolve quando</th><th>Rifiuta quando</th></tr><tr><td>all</td><td>tutte ok</td><td>la prima fallisce</td></tr><tr><td>allSettled</td><td>tutte finite (ok o no)</td><td>mai</td></tr><tr><td>race</td><td>la prima finisce</td><td>se la prima è un errore</td></tr><tr><td>any</td><td>la prima ok</td><td>tutte falliscono</td></tr></table></div>\n<p>Errore tipico: <code>await</code> dentro un <code>for</code> quando le richieste sono indipendenti. Sono sequenziali; con <code>Promise.all(items.map(...))</code> partono insieme.</p>\n<h3>TypeScript che si chiede davvero</h3><ul><li><b>unknown vs any</b>: <code>any</code> spegne il controllo; <code>unknown</code> obbliga a restringere il tipo prima dell\'uso. Le risposte API sono <code>unknown</code> finché non le validi (Zod).</li><li><b>Narrowing</b>: <code>typeof</code>, <code>in</code>, <code>instanceof</code>, controlli di uguaglianza, type guard <code>x is T</code>.</li><li><b>Discriminated union</b>: un campo letterale comune che permette di restringere. Ottimo per gli stati di una richiesta.</li><li><b>Generics</b>: tipi che dipendono da un parametro, con vincoli (<code>T extends { id: string }</code>).</li><li><b>Utility types</b>: <code>Partial, Required, Pick, Omit, Record, ReturnType, Awaited, NonNullable</code>.</li><li><b>as const</b> e <b>satisfies</b>: mantieni i letterali, controlla la forma senza allargare il tipo.</li><li>I tipi sono <b>cancellati a runtime</b>: non proteggono dai dati che arrivano dalla rete.</li></ul>\n<pre><code>type State&lt;T&gt; =\n  | { status: "loading" }\n  | { status: "error"; error: Error }\n  | { status: "ok"; data: T };\n\nfunction render(s: State&lt;User&gt;) {\n  switch (s.status) {\n    case "loading": return "...";\n    // qui s ha error\n    case "error":   return s.error.message;\n    // qui s ha data\n    case "ok":      return s.data.name;\n  }\n}</code></pre>\n<div class="say"><b>Come dirlo</b>"Preferisco unknown ad any e valido ai confini con Zod: i tipi spariscono a runtime, quindi il confine con la rete va controllato, non solo tipizzato."</div>',
    quiz: [
      {
        id: 'q1',
        q: 'Cosa stampa: for (var i=0;i<3;i++) setTimeout(()=>console.log(i))?',
        options: ['3 3 3', 'Niente', '0 1 2', '2 2 2'],
        answer: 0,
        explanation:
          'Una sola <code>i</code> condivisa: quando i timer partono il ciclo è finito e <code>i</code> vale 3. Con <code>let</code> sarebbe 0 1 2.',
      },
      {
        id: 'q2',
        q: 'Ordine di output: log 1; setTimeout(log 2, 0); Promise.then(log 3); log 4.',
        options: ['1 4 3 2', '1 2 3 4', '1 3 4 2', '1 4 2 3'],
        answer: 0,
        explanation: 'Prima il sincrono (1, 4), poi le microtask (3), poi la macrotask del timer (2).',
      },
      {
        id: 'q3',
        q: 'const o = { n: 1, f: () => this.n }; Cosa dà o.f()?',
        options: [
          'undefined (o un errore)',
          "1, perché this punta all'oggetto o",
          "o, cioè l'oggetto che contiene la funzione",
          'null, perché la funzione non ha un contesto',
        ],
        answer: 0,
        explanation:
          "L'arrow function non ha il suo <code>this</code>: usa quello dello scope esterno, non <code>o</code>. Qui non è <code>o.n</code>.",
      },
      {
        id: 'q4',
        q: 'Qual è il risultato di [10, 9, 1].sort()?',
        options: ['[10, 9, 1]', '[1, 9, 10]', '[1, 10, 9]', 'Errore'],
        answer: 2,
        explanation: 'Senza comparatore ordina come stringhe: "1" &lt; "10" &lt; "9".',
      },
      {
        id: 'q5',
        q: 'Hai tre richieste indipendenti e vuoi i risultati anche se una fallisce. Cosa usi?',
        options: [
          'Promise.race, che restituisce solo la prima che finisce',
          'Promise.all, che si ferma alla prima promise fallita',
          'await dentro un for, che esegue le richieste in serie',
          'Promise.allSettled',
        ],
        answer: 3,
        explanation:
          '<code>allSettled</code> non rifiuta mai e restituisce stato e valore/motivo di ciascuna. <code>all</code> si ferma alla prima fallita.',
      },
      {
        id: 'q6',
        q: 'Perché una risposta API tipizzata in TS può comunque rompersi a runtime?',
        options: [
          'I tipi sono cancellati in compilazione e non validano i dati reali',
          'I generics non funzionano con la funzione fetch e restituiscono sempre any',
          'TypeScript salta i controlli in produzione',
          "Succede soltanto per colpa dell'uso esplicito di any nel codice dell'app",
        ],
        answer: 0,
        explanation:
          'Il tipo è una promessa fatta dal programmatore. Per verificarla serve validazione a runtime (Zod, valibot) ai confini.',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: "Cos'è una closure?",
        back: 'Una funzione che mantiene accesso alle variabili del suo scope di creazione anche dopo la sua uscita. Esempio: <code>counter()</code>, debounce, hook di React (e il loro bug classico: stale closure).',
      },
      {
        id: 'c2',
        front: 'Come si decide this?',
        back: 'new, poi call/apply/bind, poi chiamata come metodo, altrimenti undefined/globale. Le arrow lo prendono dallo scope lessicale.',
      },
      {
        id: 'c3',
        front: 'Microtask vs macrotask',
        back: 'Microtask (promise, <code>queueMicrotask</code>) si svuotano tutte prima del rendering e prima della prossima macrotask (timer, eventi, I/O).',
      },
      {
        id: 'c4',
        front: 'unknown vs any',
        back: 'any disattiva i controlli. unknown accetta tutto ma obbliga a restringere prima di usarlo. Preferisci unknown ai confini.',
      },
      {
        id: 'c5',
        front: 'Discriminated union',
        back: 'Unione di oggetti con un campo letterale comune (status, type). Lo switch su quel campo restringe il tipo. Ideale per loading/error/ok.',
      },
      {
        id: 'c6',
        front: 'Utility types da sapere',
        back: 'Partial, Required, Pick, Omit, Record, ReturnType, Awaited, NonNullable. Esempio: Omit&lt;User, "password"&gt; per la risposta pubblica.',
      },
      {
        id: 'c7',
        front: 'Differenza tra == e ===',
        back: '== fa coercion, === no. Usa sempre === (eccezione: x == null per null o undefined).',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: "Spiegami l'event loop del browser con un esempio.",
        answer:
          "Un thread per il JS. Dopo il sincrono si svuotano le microtask (promise), poi il browser può renderizzare, poi una macrotask (timer, evento). Fai l'esempio 1 4 3 2 e chiudi con la conseguenza: non bloccare il main thread (task lunghi, Web Worker, spezzare il lavoro).",
      },
      {
        id: 'p2',
        question: "Cos'è una closure e dove la usi davvero?",
        answer:
          'Definizione in una frase, poi due usi concreti: debounce (il timer vive nella closure) e gli hook di React (ogni render ha le sue variabili, da cui lo stale closure nelle useEffect). Mostra che sai anche il bug.',
      },
      {
        id: 'p3',
        question: "Come tipizzi la risposta di un'API che non controlli?",
        answer:
          'La tratto come unknown, la valido con uno schema Zod ai confini e ricavo il tipo con z.infer. Così tipo e validazione non divergono. Aggiungi: lo stesso schema può servire anche al backend (se condividono il pacchetto).',
      },
    ],
  },
  {
    id: 'react',
    title: 'React a livello senior',
    subtitle: 'Render e commit, key, hook, useEffect, composizione, React 18/19',
    group: 'fe',
    notes: [
      'knowledge/programming/frontend/react/react-rendering-internals.md',
      'knowledge/programming/frontend/react/hooks.md',
      'knowledge/programming/frontend/react/performance.md',
      'knowledge/programming/frontend/react/error-boundaries-suspense.md',
      'knowledge/programming/frontend/react/react-refs-imperative-patterns.md',
      'knowledge/programming/frontend/component-api-design.md',
      'knowledge/programming/frontend/react/server-components.md',
    ],
    lesson:
      '<p class="lead">Il livello senior in React non è conoscere più hook, è sapere <b>quando un componente si ridisegna e perché</b>, e quando non serve un effetto.</p>\n<h3>Render e commit</h3><ol><li><b>Render</b>: React chiama le funzioni dei componenti e costruisce il nuovo albero di elementi. Deve essere puro e può essere interrotto.</li><li><b>Reconciliation</b>: confronta il nuovo albero con il vecchio (O(n): tipo diverso = rimonta, stessa posizione e stessa key = aggiorna).</li><li><b>Commit</b>: applica al DOM solo le differenze, poi esegue <code>useLayoutEffect</code> (prima del paint) e <code>useEffect</code> (dopo).</li></ol>\n<p>"Il componente si è ridisegnato" non significa "il DOM è cambiato".</p>\n<h3>Quando un componente si ridisegna</h3><ul><li>Il suo stato cambia (con un nuovo riferimento: un oggetto uguale ma nuovo conta come cambiamento).</li><li>Il <b>genitore</b> si ridisegna, anche se le props sono identiche (a meno di <code>React.memo</code>).</li><li>Un <b>context</b> che consuma cambia valore (tutti i consumer, anche se leggono una parte sola).</li></ul>\n<h3>Le key</h3><p>La key è l\'identità. Con indice come key, inserire in testa fa "scivolare" stato e focus sulla riga sbagliata. Cambiare la key di un componente è il modo corretto per <b>resettarlo</b> (es. form di un\'altra entità).</p>\n<h3>useEffect: la regola</h3><p>Un effetto serve per <b>sincronizzarsi con qualcosa fuori da React</b> (rete, DOM, timer, subscription). Non serve per derivare stato da altro stato né per rispondere a un click.</p>\n<pre><code>// Sbagliato: stato derivato in un effetto\n// (render in più, più bug)\nuseEffect(\n    () =&gt; setFull(first + " " + last),\n    [first, last]);\n// Giusto: calcolalo nel render\nconst full = first + " " + last;\n\n// Fetch con cleanup (race condition evitata)\nuseEffect(() =&gt; {\n  const ctrl = new AbortController();\n  fetch("/api/u/" + id, { signal: ctrl.signal }).then(r =&gt; r.json()).then(setUser);\n  return () =&gt; ctrl.abort();\n}, [id]);</code></pre>\n<ul><li><b>Stale closure</b>: l\'effetto vede lo stato del render in cui è nato. Soluzioni: dipendenze corrette, forma funzionale <code>setX(x =&gt; x + 1)</code>, ref.</li><li><b>Dipendenze</b>: un oggetto/array/funzione creato nel render è "nuovo" a ogni render. Stabilizza o sposta fuori.</li><li><b>StrictMode</b> in sviluppo esegue effetti due volte per scovare cleanup mancanti. Non è un bug.</li></ul>\n<h3>Memoizzazione: quando sì</h3><p>Prima misura (Profiler). <code>useMemo / useCallback / memo</code> servono se: il valore è dipendenza di un altro hook, viene passato a un figlio in <code>memo</code>, o il calcolo è davvero costoso. Spesso basta <b>spostare lo stato più in basso</b> o passare i figli come <code>children</code>.</p>\n<h3>Composizione e API dei componenti</h3><ul><li><b>children</b> e slot al posto di mille prop booleane.</li><li><b>Compound components</b> (<code>&lt;Tabs&gt;&lt;Tabs.List/&gt;</code>) con context interno.</li><li><b>Controlled vs uncontrolled</b>: il valore vive nel genitore (<code>value + onChange</code>) o nel DOM/componente (<code>defaultValue</code>, ref).</li><li><b>Custom hook</b> per riusare logica con stato, non per nascondere un effetto.</li></ul>\n<h3>React 18 e 19 in breve</h3><ul><li><code>useTransition / useDeferredValue</code>: aggiornamenti non urgenti, l\'input resta fluido.</li><li>Rendering concorrente e batching automatico.</li><li><b>Suspense</b> per attesa dichiarativa; <b>Error Boundary</b> per errori di render (non coprono eventi e codice async).</li><li>React 19: <code>use</code>, Actions e <code>useActionState</code>, <code>useOptimistic</code>, <code>ref</code> come prop. Citali solo se li hai provati.</li></ul>\n<div class="say"><b>Come dirlo</b>"Prima di aggiungere memo guardo il Profiler. Di solito il problema è dove vive lo stato, non la mancanza di memoizzazione."</div>',
    quiz: [
      {
        id: 'q1',
        q: 'Un componente padre si ridisegna. I figli con props identiche...',
        options: ['Si ridisegnano, salvo React.memo', 'Si rimontano', 'Non si ridisegnano mai', 'Solo se usano state'],
        answer: 0,
        explanation:
          'Per default il re-render scende a tutti i discendenti. <code>React.memo</code> lo interrompe se le props sono shallow-uguali.',
      },
      {
        id: 'q2',
        q: "Perché usare l'indice come key in una lista riordinabile è un problema?",
        options: [
          'React abbina i nodi per posizione: stato e focus finiscono sulla riga sbagliata',
          'È più lento perché React ricalcola da zero ogni elemento della lista',
          'Non compila: React richiede una key univoca e stabile per ogni elemento',
          'Duplica i nodi del DOM a ogni riordino della lista e li lascia nella pagina',
        ],
        answer: 0,
        explanation: "La key è l'identità. Con l'indice l'identità cambia quando cambia l'ordine.",
      },
      {
        id: 'q3',
        q: 'Dove va il calcolo di fullName = first + " " + last?',
        options: ['Direttamente nel render', 'In un context', 'In useMemo sempre', 'In un useEffect'],
        answer: 0,
        explanation:
          'Lo stato derivato si calcola durante il render. Un effetto aggiunge un render inutile e può mostrare un valore vecchio.',
      },
      {
        id: 'q4',
        q: "Come resetti tutto lo stato interno di un form quando cambia l'utente selezionato?",
        options: [
          'Cambi la key del componente',
          'Non si può',
          'useEffect che chiama setState per ogni campo',
          'Usi useMemo',
        ],
        answer: 0,
        explanation: "Una key diversa rimonta l'istanza e azzera lo stato interno.",
      },
      {
        id: 'q5',
        q: 'Un setInterval in useEffect con [] stampa sempre lo stesso count. Perché?',
        options: [
          "Manca la funzione di cleanup dell'effetto che ferma il setInterval",
          "È un bug noto di React nell'esecuzione degli effetti con array vuoto",
          "Stale closure: l'effetto ha catturato il count del primo render",
          "Il browser salta alcuni tick dell'intervallo",
        ],
        answer: 2,
        explanation: 'Soluzioni: forma funzionale <code>setCount(c =&gt; c + 1)</code>, dipendenze corrette o un ref.',
      },
      {
        id: 'q6',
        q: 'Un Error Boundary intercetta...',
        options: [
          'Errori durante il render dei figli',
          "Tutti gli errori dell'applicazione, di qualunque tipo",
          'Gli errori di una fetch asincrona nei componenti',
          'Gli errori sollevati dentro un gestore onClick',
        ],
        answer: 0,
        explanation:
          'Solo errori di render, lifecycle e costruttori dei discendenti. Eventi e codice async vanno in try/catch.',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'Render phase vs commit phase',
        back: "Render: puro, calcola l'albero, interrompibile. Commit: tocca il DOM, esegue layout effect poi effect, sincrono.",
      },
      {
        id: 'c2',
        front: 'Quando serve davvero <code>useEffect</code>?',
        back: 'Per sincronizzarsi con sistemi esterni: rete, DOM, timer, subscription. Non per stato derivato o gestori di eventi.',
      },
      {
        id: 'c3',
        front: '<code>useMemo/useCallback</code>: quando?',
        back: 'Dipendenza di un altro hook, prop per un figlio in memo, calcolo costoso misurato. Altrimenti è rumore.',
      },
      {
        id: 'c4',
        front: 'Controlled vs uncontrolled',
        back: "Controlled: valore nello stato React, value + <code>onChange</code>. Uncontrolled: lo tiene il DOM, lo leggi con ref o FormData. Per form grandi l'uncontrolled (react-hook-form) evita re-render a ogni tasto.",
      },
      {
        id: 'c5',
        front: 'Perché il context fa re-render',
        back: 'Ogni consumer si ridisegna quando cambia il value, anche se usa una parte sola. Dividi i context per frequenza di cambio e memoizza il value.',
      },
      {
        id: 'c6',
        front: '<code>useTransition</code>',
        back: "Segna un aggiornamento come non urgente: React può interromperlo per input più importanti. L'input resta reattivo mentre la lista pesante si aggiorna.",
      },
      {
        id: 'c7',
        front: '<code>useLayoutEffect</code> vs <code>useEffect</code>',
        back: 'Layout: sincrono dopo il DOM e prima del paint (misure, evitare flicker). Effect: dopo il paint, per tutto il resto.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: 'La lista della pagina è lenta quando scrivo in un campo di ricerca. Come indaghi?',
        answer:
          "Profiler per vedere cosa si ridisegna e quanto costa. Poi: sposta lo stato dell'input in un componente figlio, debounce o useDeferredValue sulla query, memo sulle righe con key stabili, virtualizzazione se le righe sono migliaia. Misura prima e dopo.",
      },
      {
        id: 'p2',
        question: 'Differenza tra stato locale, context, store e server state: come scegli?',
        answer:
          'Locale se serve a un componente. Context per valori stabili (tema, utente). Store (Zustand/Redux) per stato UI condiviso e frequente. Server state in TanStack Query, mai copiato in uno store. URL per filtri e paginazione condivisibili.',
      },
      {
        id: 'p3',
        question: 'Cosa è cambiato in React 18/19 che ti ha influenzato di più?',
        answer:
          'Scegli ciò che hai usato davvero: batching automatico e useTransition, Suspense, oppure Actions/useOptimistic. Se non li hai usati, dillo e spiega il problema che risolvono.',
      },
    ],
  },
  {
    id: 'state',
    title: 'Stato, dati dal server e form',
    subtitle: 'TanStack Query, store, URL come stato, form e validazione',
    group: 'fe',
    notes: [
      'knowledge/programming/frontend/react/tanstack-query/queries-mutations.md',
      'knowledge/programming/frontend/react/tanstack-query/optimistic-infinite-prefetch.md',
      'knowledge/programming/frontend/react/state-alternatives.md',
      'knowledge/programming/frontend/react/redux/',
      'knowledge/programming/frontend/react/forms.md',
      'knowledge/programming/frontend/javascript/offline-first-sync-engine.md',
    ],
    notesTip: 'In <b>state-alternatives</b>: Zustand, Jotai.',
    lesson:
      '<p class="lead">Metà dei bug frontend nasce dal mettere lo stato nel posto sbagliato. Qui hai una regola per ogni tipo di stato.</p>\n<h3>Quattro tipi di stato</h3><div class="tblw"><table><tr><th>Tipo</th><th>Dove</th><th>Esempio</th></tr><tr><td>Server state</td><td>TanStack Query (o SWR)</td><td>lista ordini, profilo</td></tr><tr><td>UI condivisa</td><td>Zustand / Context / Redux</td><td>sidebar, tema, modali</td></tr><tr><td>Locale</td><td>useState / useReducer</td><td>campo di input, toggle</td></tr><tr><td>URL</td><td>query string, router</td><td>filtri, pagina, ordinamento</td></tr></table></div>\n<h3>Server state: cosa risolve TanStack Query</h3><ul><li><b>Cache per queryKey</b>: la stessa chiave condivide i dati tra componenti.</li><li><b>staleTime</b>: per quanto i dati sono "freschi" (nessun refetch). <b>gcTime</b>: quanto resta in memoria senza osservatori.</li><li>Refetch su focus, riconnessione, mount; retry con backoff; deduplica delle richieste.</li><li><b>Mutation + invalidazione</b>: dopo una scrittura invalidi le chiavi coinvolte e i dati si aggiornano.</li><li><b>Optimistic update</b>: aggiorni la cache subito, salvi il vecchio valore, se la mutation fallisce fai rollback, a fine operazione invalidi.</li></ul>\n<pre><code>const { data, isPending, error } = useQuery({\n  queryKey: ["orders", { page, status }],\n  queryFn: () =&gt; api.getOrders({ page, status }),\n  staleTime: 30_000,\n});\n\nconst qc = useQueryClient();\nconst create = useMutation({\n  mutationFn: api.createOrder,\n  onSuccess: () =&gt; qc.invalidateQueries({ queryKey: ["orders"] }),\n});</code></pre>\n<h3>Store: quando</h3><p>Zustand per stato UI condiviso e frequente, con selettori (<code>useStore(s =&gt; s.count)</code>) così il componente si ridisegna solo per quel pezzo. Redux Toolkit se il team lo usa già, serve tracciabilità (devtools) o logica complessa. Context solo per valori stabili.</p>\n<h3>URL come stato</h3><p>Filtri, ordinamento, pagina e tab nell\'URL: link condivisibili, tasto indietro che funziona, refresh senza perdere nulla.</p>\n<h3>Form</h3><ul><li><b>react-hook-form</b> (uncontrolled, pochi re-render) + <b>Zod</b> come schema, lo stesso tipo per validazione e TypeScript.</li><li>Validazione sul client per l\'esperienza, sul server per la sicurezza. Mostra errori del server accanto ai campi.</li><li>Stati da gestire: loading, errore, disabilita il bottone durante l\'invio, evita doppio submit.</li><li>Accessibilità: label collegata, errore con <code>aria-describedby</code>, focus sul primo errore.</li></ul>\n<div class="say"><b>Come dirlo</b>"Non copio i dati del server in uno store: li lascio nella cache di TanStack Query, che sa già quando sono vecchi, quando rifare la fetch e come invalidarli."</div>',
    quiz: [
      {
        id: 'q1',
        q: "Dove metti la lista di ordini che arriva dall'API?",
        options: [
          "In un Context React condiviso da tutta l'app",
          'In uno store Redux globale con i suoi reducer',
          'In una cache di server state (TanStack Query)',
          'In localStorage, per ritrovarla al prossimo avvio',
        ],
        answer: 2,
        explanation:
          'I dati del server hanno problemi propri (staleness, deduplica, invalidazione, retry) che una libreria dedicata risolve.',
      },
      {
        id: 'q2',
        q: 'staleTime vs gcTime',
        options: [
          'staleTime: quanto i dati sono freschi; gcTime: quanto restano in memoria senza osservatori',
          'Sono sinonimi: due nomi diversi per la stessa opzione di configurazione',
          'gcTime è il timeout di rete oltre il quale la singola richiesta fallisce',
          'staleTime vale solo per le mutation e non ha effetto sulle query',
        ],
        answer: 0,
        explanation:
          'Con <code>staleTime</code> alto non fa refetch; <code>gcTime</code> decide quando la cache inattiva viene eliminata.',
      },
      {
        id: 'q3',
        q: 'Dopo una POST riuscita, come aggiorni la lista?',
        options: [
          'Cambio la key del componente per forzare il rimontaggio',
          "Ricarico l'intera pagina del browser dopo la risposta",
          'invalidateQueries sulla chiave della lista',
          'Scrivo il nuovo ordine a mano in uno stato globale',
        ],
        answer: 2,
        explanation: "L'invalidazione marca i dati come vecchi e rilancia la query attiva.",
      },
      {
        id: 'q4',
        q: 'Dove va il filtro "stato = pagato" di una tabella?',
        options: ['In una ref', 'useState nel componente', "Nell'URL (query string)", 'Nello store globale'],
        answer: 2,
        explanation: "Nell'URL è condivisibile, sopravvive al refresh e il tasto indietro funziona.",
      },
      {
        id: 'q5',
        q: 'Perché react-hook-form è comodo nei form grandi?',
        options: [
          'Valida i campi solo sul server e mai nel browser, per sicurezza',
          'Usa input uncontrolled: niente re-render a ogni tasto',
          "Funziona anche senza JavaScript attivo nel browser dell'utente",
          'Sostituisce del tutto una libreria di validazione come Zod o Yup',
        ],
        answer: 1,
        explanation: 'Registra i campi con ref e legge il valore quando serve, riducendo i render.',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'Optimistic update: i passi',
        back: '<code>onMutate</code>: cancella le query, salva lo snapshot, aggiorna la cache. <code>onError</code>: ripristina lo snapshot. <code>onSettled</code>: invalida per riallinearti al server.',
      },
      {
        id: 'c2',
        front: 'Perché non copiare server state in Redux',
        back: 'Duplichi la fonte di verità e riscrivi a mano cache, invalidazione, loading e retry. Meglio una libreria di server state.',
      },
      {
        id: 'c3',
        front: 'Selettori in Zustand',
        back: '<code>useStore</code>(s =&gt; s.campo) fa ridisegnare il componente solo se quel campo cambia. Senza selettore si ridisegna a ogni modifica.',
      },
      {
        id: 'c4',
        front: 'Zod: perché',
        back: "Una definizione sola per validare a runtime e ricavare il tipo (z.infer). Va usato ai confini: form, risposte API, variabili d'ambiente.",
      },
      {
        id: 'c5',
        front: 'Form accessibile',
        back: 'label <code>htmlFor</code>, errori legati con aria-describedby, aria-invalid, focus sul primo errore, messaggi chiari e non solo colore.',
      },
      {
        id: 'c6',
        front: 'Race condition nelle fetch',
        back: 'Due richieste in volo, risponde prima la vecchia. Soluzioni: AbortController nel cleanup, o una libreria che gestisce la <code>queryKey</code>.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question:
          'Progetta la gestione dello stato per una dashboard con filtri, tabella paginata e una modale di modifica.',
        answer:
          "Filtri e pagina nell'URL; tabella con useQuery sulla chiave [risorsa, filtri, pagina] con keepPreviousData; modale con stato locale o piccolo store; form con react-hook-form + Zod; la mutation invalida la chiave e, se serve, aggiorna in modo ottimistico.",
      },
      {
        id: 'p2',
        question: 'Come gestisci errori e caricamento in modo coerente?',
        answer:
          'Stati espliciti (pending, error, empty, success) per ogni vista, Suspense e Error Boundary per i livelli alti, messaggi che dicono cosa fare, retry, skeleton al posto di spinner a tutta pagina. Un punto solo per la gestione globale degli errori (401, rete).',
      },
      {
        id: 'p3',
        question: 'Quando sceglieresti Redux invece di Zustand?',
        answer:
          "Se il team lo usa già o l'app ha molta logica condivisa, bisogno di devtools e time travel, middleware, regole strette. Per stato UI piccolo e medio Zustand è più leggero. Il server state resta comunque a TanStack Query (o RTK Query).",
      },
    ],
  },
  {
    id: 'next',
    title: 'Rendering: CSR, SSR, SSG, RSC e Next.js',
    subtitle: "Dove e quando si produce l'HTML, hydration, streaming, cache",
    group: 'fe',
    notes: [
      'knowledge/programming/frontend/nextjs-app-router.md',
      'knowledge/programming/frontend/nextjs-streaming.md',
      'knowledge/programming/frontend/nextjs-server-actions.md',
      'knowledge/programming/frontend/nextjs15-migration.md',
      'knowledge/programming/frontend/react/server-components.md',
      'knowledge/programming/frontend/browser-rendering.md',
      'knowledge/programming/frontend/astro/',
    ],
    lesson:
      '<p class="lead">Non sai se Open Move usa Next. Impara comunque il ragionamento: dove si produce l\'HTML, quanto costa e chi paga.</p>\n<h3>Le strategie</h3><div class="tblw"><table><tr><th>Sigla</th><th>HTML prodotto</th><th>Pro</th><th>Contro</th></tr><tr><td>CSR</td><td>nel browser</td><td>semplice, hosting statico</td><td>primo paint lento, SEO debole</td></tr><tr><td>SSR</td><td>sul server a ogni richiesta</td><td>dati freschi, SEO</td><td>latenza e costo server</td></tr><tr><td>SSG</td><td>in build</td><td>velocissimo, CDN</td><td>dati vecchi fino al prossimo build</td></tr><tr><td>ISR</td><td>in build + rigenerato</td><td>statico ma aggiornabile</td><td>complessità della cache</td></tr></table></div>\n<h3>Hydration</h3><p>Il server manda HTML già pronto; il browser scarica il JS e lo "collega" agli elementi. Se l\'HTML del server e il primo render del client differiscono (data, <code>Math.random</code>, <code>window</code>), si ha un hydration mismatch. Il costo è il JS da eseguire prima che la pagina sia interattiva (INP).</p>\n<h3>Server Components (RSC)</h3><ul><li>Girano solo sul server: accedono a DB e segreti, <b>non spediscono JS</b> al client.</li><li>I <b>Client Components</b> (<code>"use client"</code>) servono per stato, effetti, eventi, API del browser.</li><li>Regola: server di default, client solo dove serve interattività, e il più in basso possibile nell\'albero.</li><li>I dati passano da server a client come props serializzabili (niente funzioni).</li></ul>\n<h3>Streaming e Suspense</h3><p>Il server invia subito la shell della pagina e il resto man mano che i dati sono pronti. L\'utente vede contenuto prima; ogni sezione lenta ha il suo fallback.</p>\n<h3>Server Actions e cache</h3><ul><li>Una funzione server chiamata da un form o da un evento, con validazione e autorizzazione <b>nella funzione</b> (è un endpoint pubblico).</li><li>La cache di Next ha livelli (richieste, rotte, router client) e cambia tra versioni: sapere che esiste e come si invalida (<code>revalidatePath / revalidateTag</code>) conta più dei dettagli.</li></ul>\n<h3>Come scegliere</h3><ul><li>Pagina pubblica che cambia poco: SSG o ISR.</li><li>Pagina personalizzata o con dati in tempo reale: SSR o CSR con API.</li><li>App dietro login (dashboard): CSR va bene, la SEO non conta.</li></ul>\n<div class="say"><b>Come dirlo</b>"Scelgo dove produrre l\'HTML in base a SEO, freschezza dei dati e costo: contenuti pubblici statici, dashboard in CSR, e Server Components per non spedire JS che non serve."</div>',
    quiz: [
      {
        id: 'q1',
        q: 'Quale strategia è la migliore per un blog che cambia una volta al giorno?',
        options: ['SSR a ogni richiesta', 'Server Actions', 'SSG o ISR', 'CSR'],
        answer: 2,
        explanation: 'Contenuto pubblico e poco dinamico: HTML statico dalla CDN, rigenerato quando serve.',
      },
      {
        id: 'q2',
        q: 'Cosa è un hydration mismatch?',
        options: [
          'Una query al database che risponde in modo lento e blocca il rendering',
          'Un errore CORS tra il server e il browser nelle chiamate alle API',
          'HTML del server diverso dal primo render del client',
          "Un bug del bundler che rompe l'idratazione dei componenti nel client",
        ],
        answer: 2,
        explanation:
          'Cause tipiche: date, numeri casuali, accesso a window o <code>localStorage</code> durante il render.',
      },
      {
        id: 'q3',
        q: 'Un Server Component può usare useState?',
        options: [
          "Solo se si usa l'hook use per leggere lo stato",
          'Sì, come in un normale componente React',
          'No: stato ed eventi richiedono un Client Component',
          'Solo in sviluppo, non in produzione',
        ],
        answer: 2,
        explanation: 'Gli hook di stato/effetto e i gestori di eventi stanno nei Client Components.',
      },
      {
        id: 'q4',
        q: 'Una Server Action...',
        options: [
          "Non può scrivere sul database dell'applicazione",
          'È privata: il codice sta sul server',
          'È un endpoint pubblico: va validata e autorizzata',
          'Sostituisce completamente il codice del client',
        ],
        answer: 2,
        explanation:
          'Chiunque può chiamarla con un POST costruito a mano: controlla input e permessi dentro la funzione.',
      },
      {
        id: 'q5',
        q: 'Quale vantaggio dà lo streaming?',
        options: [
          'Vedi la shell subito e le parti lente arrivano dopo',
          'Disattiva la cache per avere sempre dati freschi a ogni richiesta',
          "Riduce la quantità di codice da scrivere nelle pagine dell'app",
          "Elimina del tutto il JavaScript dal browser dell'utente finale",
        ],
        answer: 0,
        explanation: 'Migliora il tempo al primo contenuto senza aspettare la query più lenta.',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'CSR vs SSR in una frase',
        back: 'CSR: il browser costruisce la pagina dal JS. SSR: il server manda HTML pronto, poi il JS lo rende interattivo (hydration).',
      },
      {
        id: 'c2',
        front: "Cos'è hydration",
        back: "Attaccare gestori e stato React all'HTML generato dal server. Costa JS e tempo; in mezzo la pagina è visibile ma non interattiva.",
      },
      {
        id: 'c3',
        front: '"use client" cosa fa',
        back: 'Segna il confine: il file e ciò che importa vengono spediti al browser. Mettilo il più in basso possibile.',
      },
      {
        id: 'c4',
        front: 'ISR',
        back: 'Pagine statiche rigenerate in background dopo un intervallo o su richiesta (revalidate). Statico con dati non troppo vecchi.',
      },
      {
        id: 'c5',
        front: 'Quando CSR va bene',
        back: 'App dietro login, dashboard, strumenti interni: la SEO non conta e le pagine sono molto interattive.',
      },
      {
        id: 'c6',
        front: 'Astro vs Next in breve',
        back: 'Astro: contenuto statico, islands, poco JS. Next: app React complete con routing, dati e server integrati.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: 'Come scegli tra SSR, SSG e CSR per una nuova pagina?',
        answer:
          'Tre domande: serve SEO? Quanto cambia il dato e per chi? Quanto costa il server? Contenuto pubblico stabile: SSG/ISR. Personalizzato o in tempo reale: SSR o CSR. Dashboard dietro login: CSR. Cita un caso reale del tuo lavoro.',
      },
      {
        id: 'p2',
        question: 'Cosa sono i Server Components e perché li useresti?',
        answer:
          "Componenti che girano solo sul server, accedono ai dati senza API intermedia e non aggiungono JS al bundle. Li uso per contenuto e dati, e isolo l'interattività in piccoli Client Components. Cita il limite: niente stato né eventi.",
      },
      {
        id: 'p3',
        question: 'Hai notato un hydration error: come lo risolvi?',
        answer:
          'Trovo cosa differisce tra server e client (date, random, window, locale). Rendo deterministico il primo render, sposto il codice solo-browser in un effetto o dentro un componente caricato solo sul client.',
      },
    ],
  },
  {
    id: 'perf',
    title: 'Performance web',
    subtitle: 'Core Web Vitals, bundle, immagini, rendering, misure',
    group: 'fe',
    notes: [
      'knowledge/programming/frontend/core-web-vitals.md',
      'knowledge/programming/frontend/bundle-analysis.md',
      'knowledge/programming/frontend/devtools-profiling.md',
      'knowledge/programming/frontend/browser-rendering.md',
      'knowledge/programming/frontend/react/performance.md',
      'knowledge/programming/tooling/vite/',
    ],
    lesson:
      '<p class="lead">La regola d\'oro: misura prima di ottimizzare. L\'intervistatore vuole sentire un metodo, non una lista di trucchi.</p>\n<h3>Core Web Vitals</h3><div class="tblw"><table><tr><th>Metrica</th><th>Misura</th><th>Buono</th></tr><tr><td>LCP</td><td>quando appare l\'elemento principale</td><td>≤ 2,5 s</td></tr><tr><td>INP</td><td>reattività alle interazioni (ha sostituito FID)</td><td>≤ 200 ms</td></tr><tr><td>CLS</td><td>spostamenti di layout inattesi</td><td>≤ 0,1</td></tr></table></div>\n<h3>Metodo</h3><ol><li>Misura con Lighthouse e <b>dati reali</b> (RUM, Search Console, web-vitals).</li><li>Individua il collo di bottiglia: rete, JS, rendering, immagini.</li><li>Cambia una cosa, rimisura.</li></ol>\n<h3>LCP: cosa si fa</h3><ul><li>Immagine principale: formato moderno (AVIF/WebP), dimensioni corrette (<code>srcset / sizes</code>), <code>fetchpriority="high"</code>, niente lazy sull\'immagine above the fold.</li><li>Riduci TTFB (CDN, cache, SSR veloce), evita richieste a catena (waterfall).</li><li>Font: <code>font-display: swap</code>, preload dei font critici, sottoinsiemi.</li><li>CSS critico, niente script che blocca il render (<code>defer / async</code>).</li></ul>\n<h3>INP: cosa si fa</h3><ul><li>Spezza i task lunghi (&gt; 50 ms) con <code>scheduler.yield</code>/<code>setTimeout</code>/Web Worker.</li><li>Debounce su input, <code>useTransition</code> sugli aggiornamenti pesanti, liste virtualizzate.</li><li>Meno JS: ogni kilobyte va scaricato, parsato, eseguito.</li></ul>\n<h3>CLS: cosa si fa</h3><p>Riserva lo spazio: width/height o <code>aspect-ratio</code> per immagini e video, skeleton con altezza fissa, niente contenuti inseriti sopra quelli visibili, animazioni con <code>transform</code>.</p>\n<h3>Bundle e caricamento</h3><ul><li><b>Code splitting</b> per rotta (<code>lazy</code> + <code>import()</code>) e per componenti pesanti.</li><li><b>Tree shaking</b> (import ES nominali), niente librerie intere per una funzione (lodash → lodash-es o nativo).</li><li>Analizza il bundle (visualizer di Vite/webpack) e cerca duplicati.</li><li><b>Prefetch</b> delle rotte probabili, <code>preconnect</code> alle origini critiche.</li></ul>\n<h3>Rendering del browser</h3><p>Pipeline: JS → stile → layout → paint → composite. Cambiare <code>width</code> o <code>top</code> forza layout; <code>transform</code> e <code>opacity</code> restano sul compositor. Evita il <b>layout thrashing</b> (leggere e scrivere il DOM alternati in un ciclo).</p>\n<h3>Rete</h3><p>Cache HTTP (<code>Cache-Control</code>, ETag, file con hash nel nome e cache lunga), compressione Brotli, HTTP/2, CDN. Service worker per l\'offline.</p>\n<div class="say"><b>Come dirlo</b>"Parto dai dati reali, trovo la metrica peggiore, la collego a una causa (rete, JS, immagini) e cambio una cosa alla volta rimisurando."</div>',
    quiz: [
      {
        id: 'q1',
        q: 'Quale metrica ha sostituito FID?',
        options: ['TTFB', 'INP', 'LCP', 'CLS'],
        answer: 1,
        explanation: 'INP misura la reattività su tutte le interazioni della visita, non solo la prima.',
      },
      {
        id: 'q2',
        q: 'Quale animazione è più economica per il browser?',
        options: [
          "top e left, che spostano l'elemento nel layout",
          'margin, che sposta gli elementi vicini',
          'width, che ricalcola il layout della pagina',
          'transform',
        ],
        answer: 3,
        explanation:
          '<code>transform</code> e <code>opacity</code> possono restare sul compositor senza ricalcolare il layout.',
      },
      {
        id: 'q3',
        q: "L'immagine hero è sopra la piega. Cosa NON fai?",
        options: ['loading="lazy"', 'fetchpriority="high"', 'AVIF', 'Dimensioni esplicite'],
        answer: 0,
        explanation: "Il lazy loading ritarda proprio l'elemento che determina l'LCP.",
      },
      {
        id: 'q4',
        q: "Come eviti il CLS di un'immagine che carica tardi?",
        options: [
          'Riservi lo spazio con width/height o aspect-ratio',
          'Eviti di usare immagini nelle pagine importanti',
          'Imposti display:none finché non è pronta',
          'Usi più JavaScript per posizionare gli elementi',
        ],
        answer: 0,
        explanation: "Il browser calcola lo spazio prima che l'immagine arrivi.",
      },
      {
        id: 'q5',
        q: 'Cosa è un task lungo?',
        options: [
          'Un task sul main thread &gt; 50 ms che blocca input e rendering',
          'Un job che gira nel backend per molto tempo, per esempio una migrazione',
          'Un setTimeout in attesa nel browser',
          'Una richiesta di rete che risponde in modo lento a causa del server',
        ],
        answer: 0,
        explanation: 'Va spezzato o spostato in un worker: è la causa principale di un INP alto.',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'Soglie CWV',
        back: 'LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1 (al 75° percentile dei dati reali).',
      },
      {
        id: 'c2',
        front: 'Code splitting',
        back: 'Dividere il bundle per rotta o componente e caricare con <code>import()</code> dinamico. Riduce il JS iniziale.',
      },
      {
        id: 'c3',
        front: 'Layout thrashing',
        back: 'Alternare letture (<code>offsetHeight</code>) e scritture di stile in un ciclo: forza layout ripetuti. Raggruppa prima le letture, poi le scritture.',
      },
      {
        id: 'c4',
        front: 'Cache dei file statici',
        back: "Nome con hash del contenuto + Cache-Control: max-age lungo e immutable. L'HTML invece breve o con revalidation.",
      },
      {
        id: 'c5',
        front: 'Virtualizzazione',
        back: 'Renderizzare solo le righe visibili di una lista lunga (TanStack Virtual, react-window; FlashList su mobile).',
      },
      {
        id: 'c6',
        front: 'defer vs async',
        back: 'Entrambi non bloccano il parsing. defer: esegue in ordine dopo il parsing. async: esegue appena scaricato, ordine non garantito.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: 'Una pagina carica in 8 secondi. Come procedi?',
        answer:
          'Misuro: Lighthouse più dati reali; waterfall nel pannello Network e Performance. Individuo la causa: JS troppo grande, immagini, richieste a catena, TTFB. Intervengo in ordine di impatto (immagini e JS di solito) e rimisuro dopo ogni modifica.',
      },
      {
        id: 'p2',
        question: 'Come riduci la dimensione di un bundle JS?',
        answer:
          'Analizzo il bundle, spezzo per rotta, tolgo dipendenze pesanti o duplicate, tree shaking, import dinamici per cose rare, compressione Brotli, rimuovo codice morto (knip). Poi controllo che la dimensione non risalga con un budget in CI.',
      },
      {
        id: 'p3',
        question: 'Come garantisci che la performance non peggiori nel tempo?',
        answer:
          'Budget di bundle in CI, Lighthouse CI su pagine chiave, monitoraggio RUM (web-vitals) con alert, e revisione dei costi delle nuove dipendenze nelle PR.',
      },
    ],
  },
  {
    id: 'websec',
    title: 'Browser, rete e sicurezza lato client',
    subtitle: 'XSS, CSRF, cookie vs token, CORS, CSP, storage, fetch',
    group: 'fe',
    notes: [
      'knowledge/programming/frontend/frontend-security.md',
      'knowledge/programming/computer science/security/web-security.md',
      'knowledge/programming/frontend/javascript/browser-storage-and-auth.md',
      'knowledge/programming/backend/nextauth-jwt-periodic-revalidation.md',
      'knowledge/programming/frontend/iframe-postmessage-embedding.md',
    ],
    lesson:
      '<p class="lead">Questo modulo è il ponte tra frontend e backend: ciò che chiede chi cerca un full stack. Le risposte stanno in poche regole.</p>\n<h3>XSS</h3><p>Codice dell\'attaccante eseguito nella tua pagina, con i tuoi cookie e permessi. Tre tipi: <b>stored</b> (salvato nel DB), <b>reflected</b> (nell\'URL), <b>DOM-based</b> (il tuo JS lo inserisce).</p><ul><li>React fa l\'escape di default. Il rischio sta in <code>dangerouslySetInnerHTML</code>, <code>innerHTML</code>, <code>href="javascript:..."</code>, <code>eval</code>.</li><li>Se devi mostrare HTML di terzi: sanificalo con <b>DOMPurify</b>.</li><li>Difesa a strati: escape, sanificazione, <b>CSP</b>, cookie <code>HttpOnly</code>.</li></ul>\n<h3>CSRF</h3><p>Un altro sito fa partire una richiesta verso il tuo backend e il browser allega i cookie. Difese: cookie <code>SameSite=Lax/Strict</code>, token CSRF, controllo di <code>Origin</code>, header custom. Non esiste se l\'autenticazione è un header <code>Authorization</code> che il browser non allega da solo.</p>\n<h3>Dove tieni il token?</h3><div class="tblw"><table><tr><th>Posto</th><th>Pro</th><th>Contro</th></tr><tr><td>Cookie HttpOnly + Secure + SameSite</td><td>JS non lo legge: XSS non lo ruba</td><td>serve protezione CSRF</td></tr><tr><td>localStorage</td><td>semplice</td><td>qualsiasi XSS lo legge</td></tr><tr><td>Memoria + refresh in cookie HttpOnly</td><td>compromesso comune per SPA</td><td>più lavoro</td></tr></table></div>\n<p>Risposta senior: access token breve in memoria, refresh token in cookie HttpOnly, rotazione del refresh.</p>\n<h3>CORS dal lato client</h3><p>Il browser blocca la <b>lettura</b> della risposta cross-origin se il server non la permette. Richieste "non semplici" (metodo diverso da GET/POST semplice, header custom, JSON) fanno prima una <b>preflight OPTIONS</b>. Con <code>credentials: "include"</code> il server non può rispondere <code>Access-Control-Allow-Origin: *</code>. In sviluppo si evita con un proxy del dev server. CORS non protegge il server: protegge l\'utente.</p>\n<h3>CSP e altri header</h3><p><code>Content-Security-Policy</code> limita da dove si caricano script e risorse (nonce per gli inline). Poi <code>Strict-Transport-Security</code>, <code>X-Content-Type-Options: nosniff</code>, <code>Referrer-Policy</code>, <code>frame-ancestors</code> contro il clickjacking.</p>\n<h3>fetch: cose che si chiedono</h3><ul><li><code>fetch</code> <b>non rifiuta</b> per 404 o 500: controlla <code>res.ok</code>.</li><li>Annullare: <code>AbortController</code>. Timeout: <code>AbortSignal.timeout(ms)</code>.</li><li>Retry solo su richieste idempotenti, con backoff e jitter.</li><li>Un client API unico: base URL, token, gestione 401 (refresh e ripeti una volta), errori tipizzati.</li></ul>\n<h3>Altre cose da conoscere</h3><ul><li><b>Storage</b>: localStorage (sincrono, ~5 MB, stringhe), sessionStorage, IndexedDB (async, strutturato), Cache API/service worker.</li><li><b>postMessage</b> tra finestre/iframe: controlla sempre <code>event.origin</code>.</li><li><b>Validazione</b>: mai fidarsi del client. Ogni controllo di UI va ripetuto sul server.</li><li><b>Dipendenze</b>: <code>npm audit</code>, lockfile, attenzione al supply chain.</li></ul>\n<div class="say"><b>Come dirlo</b>"Il client non è un confine di sicurezza: tutto ciò che controllo nella UI lo ricontrollo sul server. Per i token preferisco cookie HttpOnly con SameSite e protezione CSRF."</div>',
    quiz: [
      {
        id: 'q1',
        q: 'Cosa protegge un cookie HttpOnly?',
        options: [
          'Dalla lettura del cookie da parte di JS (quindi da furto via XSS)',
          "Dall'intercettazione del traffico tra browser e server (attacco MITM)",
          'Dalle richieste forzate da altri siti (CSRF)',
          'Dalle regole CORS che il browser applica a ogni richiesta con cookie',
        ],
        answer: 0,
        explanation:
          'Contro CSRF serve SameSite o un token. HttpOnly impedisce a <code>document.cookie</code> di leggerlo.',
      },
      {
        id: 'q2',
        q: 'fetch("/api/x") riceve un 500. Cosa succede alla promise?',
        options: [
          'Lancia un TypeError nel codice che chiama fetch',
          'Viene rifiutata, e il catch riceve lo status 500',
          'Va in timeout dopo qualche secondo senza risposta',
          'Si risolve; res.ok è false',
        ],
        answer: 3,
        explanation: 'fetch rifiuta solo per errori di rete. Controlla <code>res.ok</code> o lo status.',
      },
      {
        id: 'q3',
        q: 'Chi applica la policy CORS?',
        options: [
          'Il DNS, quando risolve il nome del server',
          'Il server, rifiutando le richieste di altre origini',
          'Il browser',
          'Il proxy, che sta tra il browser e il server',
        ],
        answer: 2,
        explanation:
          'Il browser impedisce di leggere la risposta; il server aggiunge solo gli header che lo consentono. Curl non ha CORS.',
      },
      {
        id: 'q4',
        q: 'Con credentials: "include" il server può rispondere Access-Control-Allow-Origin: *?',
        options: [
          "No: serve l'origine esplicita",
          'Sì, ma solo se la richiesta usa il metodo GET',
          'Sì, ma solo se la connessione è in HTTPS',
          'Sì: il wildcard vale per ogni tipo di richiesta',
        ],
        answer: 0,
        explanation:
          "Con le credenziali il wildcard è vietato; il server deve restituire l'origine e <code>Allow-Credentials: true</code>.",
      },
      {
        id: 'q5',
        q: 'React è immune da XSS?',
        options: [
          'Sì, ma solo se nel progetto si usa TypeScript con le opzioni strette',
          'Sì, React fa escape di tutto',
          'No: dangerouslySetInnerHTML, href javascript:, librerie di terzi',
          'Solo nella build di produzione, non in quella di sviluppo con gli hot reload',
        ],
        answer: 2,
        explanation: 'Fa escape del testo, ma gli sink pericolosi restano.',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'XSS vs CSRF',
        back: "XSS: codice dell'attaccante gira nella tua pagina. CSRF: l'attaccante fa fare una richiesta all'utente autenticato da un altro sito.",
      },
      {
        id: 'c2',
        front: 'SameSite',
        back: 'Strict: il cookie non parte mai cross-site. Lax (default dei browser): parte solo su navigazioni top-level GET. None: sempre, richiede Secure.',
      },
      {
        id: 'c3',
        front: 'Preflight',
        back: 'Richiesta OPTIONS che il browser manda prima di una cross-origin non semplice, per chiedere al server se il metodo e gli header sono ammessi.',
      },
      {
        id: 'c4',
        front: 'Dove metto il token',
        back: 'Meglio cookie HttpOnly+Secure+SameSite. In alternativa access token in memoria e refresh in cookie HttpOnly. <code>localStorage</code> espone a XSS.',
      },
      {
        id: 'c5',
        front: 'Clickjacking',
        back: 'La tua pagina viene messa in un iframe invisibile. Difesa: <code>frame-ancestors</code> nella CSP o X-Frame-Options.',
      },
      {
        id: 'c6',
        front: 'Refresh token flow',
        back: 'Access token breve; su 401 il client chiede un nuovo access con il refresh (rotazione); se fallisce, logout. Una sola richiesta di refresh alla volta.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: "Come gestisci l'autenticazione in una SPA con un backend separato?",
        answer:
          'Login, access token breve in memoria, refresh token in cookie HttpOnly+Secure+SameSite con rotazione, CSRF protetto, client API che su 401 prova un refresh e ripete la richiesta una volta sola. Rotte protette sia nel client (UX) sia nel server (sicurezza).',
      },
      {
        id: 'p2',
        question: "Cos'è CORS e come lo risolvi quando il frontend non riesce a chiamare l'API?",
        answer:
          'È una policy del browser sulle risposte cross-origin. Si risolve sul server con gli header giusti (origini esplicite, metodi, credenziali), in dev con un proxy. Non con no-cors e non con * insieme alle credenziali.',
      },
      {
        id: 'p3',
        question: "Come difendi un'app React da XSS?",
        answer:
          'Niente innerHTML su dati non fidati, DOMPurify se serve HTML, validare e codificare in uscita, CSP con nonce, cookie HttpOnly, dipendenze controllate, e review dei punti con dangerouslySetInnerHTML.',
      },
    ],
  },
  {
    id: 'css',
    title: 'CSS, layout e accessibilità',
    subtitle: 'Flex, grid, responsive, specificità, a11y di base, design system',
    group: 'fe',
    notes: [
      'knowledge/programming/frontend/css-layout.md',
      'knowledge/programming/frontend/css-container-queries.md',
      'knowledge/programming/frontend/css-units.md',
      'knowledge/programming/frontend/accessibility.md',
      'knowledge/programming/frontend/accessibility-testing.md',
      'knowledge/programming/frontend/design-tokens.md',
      'knowledge/programming/frontend/design-system-distribution.md',
      'knowledge/programming/frontend/html/semantic-html-and-forms.md',
    ],
    lesson:
      "<p class=\"lead\">È il tuo terreno forte: usalo per dare l'impressione di profondità. Qui trovi le domande classiche e le risposte brevi.</p>\n<h3>Layout</h3><ul><li><b>Flexbox</b>: una dimensione (riga o colonna). <code>justify-content</code> sull'asse principale, <code>align-items</code> sull'incrociato, <code>gap</code>, <code>flex: 1 1 0</code>. Attenzione a <code>min-width: 0</code> per far restringere i figli.</li><li><b>Grid</b>: due dimensioni. <code>grid-template-columns: repeat(auto-fit, minmax(240px, 1fr))</code> è un layout responsive senza media query.</li><li><b>Container queries</b>: il componente si adatta al suo contenitore, non alla finestra.</li><li><b>Box model</b>: <code>box-sizing: border-box</code> ovunque. Margin collapsing solo in verticale.</li></ul>\n<h3>Specificità e cascata</h3><p>Ordine: !important, inline, id, classi/attributi/pseudo-classi, elementi. A parità vince la regola dichiarata dopo. Strumenti moderni: <code>@layer</code>, <code>:where()</code> (specificità zero), custom properties.</p>\n<h3>Unità</h3><p><code>rem</code> per testo e spaziature (rispetta le impostazioni dell'utente), <code>em</code> relativo al componente, <code>%</code> relativo al genitore, <code>vh/vw</code> (su mobile preferisci <code>dvh</code>), <code>clamp(min, ideale, max)</code> per tipografia fluida, <code>px</code> per bordi sottili.</p>\n<h3>Responsive</h3><p>Mobile first con <code>min-width</code>, meta viewport, immagini <code>srcset</code>, target touch di almeno 44 px, nessuna dipendenza da <code>hover</code>, safe-area su iPhone (<code>env(safe-area-inset-*)</code>).</p>\n<h3>Design system e token</h3><p>Token (colore, spazio, tipografia, raggi) come CSS variables; tema scuro con <code>prefers-color-scheme</code> e un attributo sul root. Componenti documentati (Storybook), varianti tramite props, accessibilità incorporata nei primitivi (Radix, React Aria).</p>\n<h3>Accessibilità: le basi che si chiedono</h3><ul><li><b>HTML semantico prima</b>: <code>button</code>, <code>a</code>, <code>nav</code>, <code>main</code>, <code>label</code>. Un <code>div onClick</code> non è focalizzabile né attivabile da tastiera.</li><li><b>ARIA</b> solo quando l'HTML non basta; il primo principio è non usarla male (meglio nessun ARIA che ARIA sbagliato).</li><li><b>Tastiera</b>: tutto raggiungibile con Tab, focus visibile, ordine logico, Esc chiude, frecce nei menu.</li><li><b>Modale</b>: sposta il focus dentro, intrappolalo, Esc chiude, ripristina il focus all'elemento che l'ha aperta (<code>dialog</code> nativo).</li><li><b>Contrasto</b> WCAG AA: 4,5:1 per il testo, 3:1 per il testo grande e le componenti UI.</li><li>Testi alternativi sulle immagini, stati non solo con il colore, <code>prefers-reduced-motion</code>.</li><li>Test: axe, Lighthouse, navigazione solo da tastiera, un lettore di schermo.</li></ul>\n<div class=\"say\"><b>Come dirlo</b>\"Parto dall'HTML semantico e dalla tastiera; ARIA lo aggiungo solo dove l'HTML non basta. Testo l'accessibilità con axe e provando senza mouse.\"</div>",
    quiz: [
      {
        id: 'q1',
        q: 'Quale layout usi per una galleria di card che va a capo da sola?',
        options: [
          'Grid con repeat(auto-fit, minmax(...))',
          'position: absolute su ogni card della galleria',
          'Tabelle HTML',
          'Flex con float per far andare a capo le card',
        ],
        answer: 0,
        explanation: 'Grid con auto-fit e minmax crea colonne responsive senza media query.',
      },
      {
        id: 'q2',
        q: 'Un figlio flex con testo lungo non si restringe. Cosa manca?',
        options: ['flex-wrap: nowrap', 'display: block', 'overflow: auto sul padre', 'min-width: 0 sul figlio'],
        answer: 3,
        explanation:
          'I flex item hanno <code>min-width: auto</code>: non scendono sotto il contenuto. <code>min-width: 0</code> lo consente.',
      },
      {
        id: 'q3',
        q: 'Come rendi cliccabile un elemento in modo accessibile?',
        options: ['span con role=button e basta', 'Un button (o un a se naviga)', 'div con onClick', 'img con alt'],
        answer: 1,
        explanation: 'Il button ha focus, tastiera (Invio, Spazio) e semantica gratis.',
      },
      {
        id: 'q4',
        q: 'Contrasto minimo WCAG AA per testo normale?',
        options: [
          "7:1, che è il livello AAA e non l'AA",
          '2:1, che è troppo basso per leggere bene',
          '4,5:1',
          '3:1, che vale solo per il testo grande',
        ],
        answer: 2,
        explanation: 'AA: 4,5:1 (testo normale), 3:1 (testo grande e componenti UI). AAA: 7:1.',
      },
      {
        id: 'q5',
        q: 'Quale unità per una tipografia fluida?',
        options: [
          "vh, che dipende solo dall'altezza della finestra",
          'px fissi, che non si adattano allo schermo',
          "pt, un'unità pensata per la stampa",
          'clamp() con rem e vw',
        ],
        answer: 3,
        explanation: '<code>clamp(1rem, 1rem + 1vw, 1.5rem)</code> cresce con la finestra entro limiti.',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'Flex vs Grid',
        back: 'Flex: una dimensione, contenuto che guida il layout. Grid: due dimensioni, layout che guida il contenuto. Si combinano.',
      },
      {
        id: 'c2',
        front: "Specificità: l'ordine",
        back: "!important &gt; inline &gt; id &gt; classe/attributo/pseudo-classe &gt; elemento. A parità, l'ultima regola. :<code>where()</code> ha specificità 0.",
      },
      {
        id: 'c3',
        front: 'Mobile first',
        back: 'Stili base per mobile, poi min-width per allargare. Meno override e meno CSS da scaricare sul telefono.',
      },
      {
        id: 'c4',
        front: 'Focus trap',
        back: "In una modale il Tab non deve uscire dal dialog. Alla chiusura il focus torna all'elemento che l'ha aperta. Il dialog nativo lo fa quasi tutto.",
      },
      {
        id: 'c5',
        front: 'aria-label vs label',
        back: 'Una label visibile collegata (<code>htmlFor</code>) è meglio. aria-label per controlli senza testo (icona). aria-labelledby per riusare un testo esistente.',
      },
      {
        id: 'c6',
        front: 'Stacking context',
        back: 'z-index vale solo nel contesto di impilamento (position + z-index, transform, opacity &lt; 1, ecc.). Un z-index enorme non esce dal suo contesto.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: 'Costruisci a voce un layout con header fisso, sidebar e contenuto scorrevole.',
        answer:
          'Grid sul contenitore (righe auto/1fr, colonne sidebar/1fr), header sticky o fisso, area contenuto con overflow auto e min-height 0. Su mobile la sidebar diventa drawer. Dichiara safe area, focus e navigazione da tastiera.',
      },
      {
        id: 'p2',
        question: 'Come rendi accessibile una modale o un menu a tendina?',
        answer:
          'dialog nativo o ruolo dialog con aria-modal, titolo collegato con aria-labelledby, focus iniziale dentro, trap, Esc chiude, ripristino del focus. Per il menu: pulsante con aria-expanded, frecce e Esc. Meglio usare un primitivo già testato (Radix, React Aria).',
      },
      {
        id: 'p3',
        question: 'Come strutturi un design system in un team?',
        answer:
          'Token come CSS variables, primitivi accessibili, componenti con API piccola e varianti, documentazione in Storybook, test visuali, versionamento e un pacchetto distribuito (monorepo o registry). Decidi chi lo mantiene e come si propongono modifiche.',
      },
    ],
  },
  {
    id: 'fetest',
    title: 'Test e tooling frontend',
    subtitle: 'Testing Library, Vitest/Jest, mock, Playwright, Vite, CI',
    group: 'fe',
    notes: [
      'knowledge/programming/tooling/testing/react-testing-library/queries-and-priorities.md',
      'knowledge/programming/tooling/testing/react-testing-library/async-and-waitfor.md',
      'knowledge/programming/tooling/testing/react-testing-library/user-interactions.md',
      'knowledge/programming/tooling/testing/react-testing-library/mocking-and-providers.md',
      'knowledge/programming/tooling/testing/jest-vitest/',
      'knowledge/programming/tooling/testing/playwright/how-to.md',
      'knowledge/programming/tooling/testing/playwright/fixtures-page-objects.md',
      'knowledge/programming/tooling/testing/playwright/routes-logic.md',
      'knowledge/programming/tooling/testing/testing-fundamentals.md',
      'knowledge/programming/tooling/testing/visual-regression-testing.md',
      'knowledge/programming/tooling/vite/',
      'knowledge/programming/frontend/storybook/',
    ],
    lesson:
      '<p class="lead">Dire "testo il comportamento, non l\'implementazione" è il segnale che cercano. Sotto ci sono gli strumenti e gli errori comuni.</p>\n<h3>La piramide, versione frontend</h3><div class="tblw"><table><tr><th>Livello</th><th>Strumento</th><th>Cosa prova</th></tr><tr><td>Unit</td><td>Vitest / Jest</td><td>funzioni pure, reducer, utility</td></tr><tr><td>Componente</td><td>Testing Library</td><td>cosa vede e fa l\'utente</td></tr><tr><td>Integrazione</td><td>Testing Library + MSW</td><td>componente + rete simulata</td></tr><tr><td>E2E</td><td>Playwright</td><td>flussi veri nel browser</td></tr><tr><td>Visivo</td><td>Playwright / Storybook</td><td>regressioni grafiche</td></tr></table></div>\n<h3>Testing Library: principi</h3><ul><li>Cerca gli elementi come un utente: <code>getByRole</code> (prima scelta), <code>getByLabelText</code>, <code>getByText</code>. <code>getByTestId</code> è l\'ultima risorsa.</li><li><code>userEvent</code> (simula sequenze reali) meglio di <code>fireEvent</code>.</li><li>Async: <code>findBy*</code> e <code>waitFor</code>, mai <code>sleep</code> fissi.</li><li>Non testare lo stato interno né i dettagli di implementazione: un refactor non deve rompere i test.</li></ul>\n<pre><code>test("mostra l\'errore se il login fallisce", async () =&gt; {\n  server.use(http.post("/api/login", () =&gt; new HttpResponse(null, { status: 401 })));\n  render(&lt;Login /&gt;);\n  await userEvent.type(\n      screen.getByLabelText(/email/i),\n      "a@b.it");\n  await userEvent.click(screen.getByRole(\n      "button", { name: /accedi/i }));\n  expect(await screen.findByRole("alert")).toHaveTextContent(/credenziali/i);\n});</code></pre>\n<h3>Mock</h3><p>Mocka ai <b>confini</b>: rete con <b>MSW</b> (intercetta le richieste vere), timer con fake timers, data con orologio finto. Evita di mockare i tuoi stessi moduli: i test diventano specchi dell\'implementazione.</p>\n<h3>Playwright</h3><ul><li>Auto-waiting, locator per ruolo, trace viewer, esecuzione parallela, più browser.</li><li>Test stabili: dati di test controllati, login riusato (storage state), niente <code>waitForTimeout</code>.</li><li>Page object o fixture per non ripetere i passaggi.</li><li>Pochi E2E sui flussi critici (login, checkout), il resto a livelli più bassi.</li></ul>\n<h3>Tooling e CI</h3><ul><li><b>Vite</b>: dev server con ESM nativo, build con Rollup, plugin, variabili <code>import.meta.env</code>.</li><li>ESLint + Prettier + <code>tsc --noEmit</code> in pre-commit e in CI.</li><li>Pipeline: install con cache, lint, typecheck, unit, build, E2E su preview, deploy.</li><li>Storybook per sviluppare e documentare i componenti.</li></ul>\n<div class="say"><b>Come dirlo</b>"Scrivo test che un refactor non rompe: cerco per ruolo come un utente, simulo la rete con MSW e tengo pochi E2E sui flussi critici."</div>',
    quiz: [
      {
        id: 'q1',
        q: 'Qual è la query preferita in Testing Library?',
        options: ['getByRole', 'querySelector', 'getById', 'getByClassName'],
        answer: 0,
        explanation:
          '<code>getByRole</code> rispecchia come utenti e tecnologie assistive vedono la pagina, ed è un test di accessibilità implicito.',
      },
      {
        id: 'q2',
        q: 'Come aspetti un elemento che appare dopo una fetch?',
        options: ['await screen.findBy...', 'Nessun modo', 'Un setTimeout fisso', 'Un ciclo while'],
        answer: 0,
        explanation: "<code>findBy</code> ritenta finché l'elemento compare o scade il timeout.",
      },
      {
        id: 'q3',
        q: 'Dove mocki di preferenza?',
        options: [
          'Ai confini (rete con MSW, timer, orologio)',
          'Dappertutto, per isolare ogni singola funzione',
          'Nei tuoi componenti interni, uno per uno',
          'In nessun posto: i test usano sempre il vero server',
        ],
        answer: 0,
        explanation:
          "I mock interni legano i test all'implementazione. Quelli ai confini rimangono validi dopo un refactor.",
      },
      {
        id: 'q4',
        q: 'Un test Playwright è instabile per attese a tempo fisso. Cosa fai?',
        options: [
          'Uso locator e asserzioni con auto-waiting',
          "Aumento il timeout dell'attesa fissa nel test",
          'Rilancio il test finché non passa per caso',
          'Elimino il test instabile dalla suite',
        ],
        answer: 0,
        explanation:
          'Playwright attende da solo lo stato giusto; i <code>waitForTimeout</code> sono la causa tipica di flakiness.',
      },
      {
        id: 'q5',
        q: 'Quanti E2E scrivi?',
        options: ['Nessuno', 'Tanti, sostituiscono gli unit', 'Pochi, sui flussi critici', 'Uno per componente'],
        answer: 2,
        explanation: 'Sono lenti e costosi: coprono i percorsi che non devono mai rompersi, il resto sta più in basso.',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'Testare il comportamento',
        back: "Verifica ciò che l'utente vede e fa, non stato interno o nomi di funzioni. Un refactor che non cambia il comportamento non deve rompere i test.",
      },
      {
        id: 'c2',
        front: 'MSW',
        back: 'Mock Service Worker: intercetta le richieste di rete a livello di rete, quindi il codice usa fetch vero. Stessi handler in test, Storybook e sviluppo.',
      },
      {
        id: 'c3',
        front: 'Flaky test: cause',
        back: 'Attese a tempo fisso, dati condivisi, ordine dei test, rete reale, animazioni. Cura: attese su condizioni, dati isolati, rete simulata.',
      },
      {
        id: 'c4',
        front: '<code>userEvent</code> vs <code>fireEvent</code>',
        back: '<code>userEvent</code> riproduce la sequenza reale (focus, tasti, click); <code>fireEvent</code> lancia un solo evento DOM.',
      },
      {
        id: 'c5',
        front: 'Coverage',
        back: "È un indicatore, non l'obiettivo. 100% con test che non asseriscono nulla non vale niente. Meglio coprire i percorsi critici.",
      },
      {
        id: 'c6',
        front: 'Test visivo',
        back: 'Confronta screenshot con una baseline. Utile per design system; stabilizza font, dati e animazioni.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: "Come testi un componente che carica dati da un'API?",
        answer:
          "Rendo il componente con i provider necessari (query client, router), simulo l'API con MSW, aspetto con findBy, verifico loading, successo ed errore, e il retry. Niente mock dell'hook interno.",
      },
      {
        id: 'p2',
        question: 'Come impedisci che i test E2E diventino instabili?',
        answer:
          'Dati di test isolati e stato noto, login riusato, locator per ruolo, attese automatiche, rete controllata dove serve, trace attiva sui fallimenti in CI e quarantena dei test flaky con un ticket.',
      },
      {
        id: 'p3',
        question: 'Cosa metti nella pipeline CI di un frontend?',
        answer:
          'Install con cache, lint, typecheck, unit e componente, build, E2E su una preview, controllo del bundle, deploy. Se manca tempo, parti dalla velocità: parallelizza e cache.',
      },
    ],
  },
  {
    id: 'fesd',
    title: 'System design frontend',
    subtitle: 'Autocomplete, feed infinito, form complessi, componenti da zero',
    group: 'fe',
    notes: [
      'knowledge/career/technical-interview-prep.md',
      'knowledge/programming/frontend/frontend-architecture.md',
      'knowledge/programming/frontend/component-api-design.md',
      'knowledge/programming/frontend/javascript/offline-first-sync-engine.md',
      'knowledge/programming/frontend/react/tanstack-query/optimistic-infinite-prefetch.md',
    ],
    notesTip: 'In <b>technical-interview-prep</b>: autocomplete sketch.',
    lesson:
      '<p class="lead">Si ragiona ad alta voce. Usa sempre lo stesso schema e fa meno paura.</p>\n<h3>Schema in sei punti (RADIO)</h3><ol><li><b>Requisiti</b>: funzionali, dispositivi, accessibilità, scala, offline.</li><li><b>Architettura</b>: componenti, responsabilità, dove vive lo stato.</li><li><b>Dati</b>: forma delle entità, cache, normalizzazione.</li><li><b>Interfaccia API</b>: endpoint, paginazione, errori.</li><li><b>Ottimizzazioni</b>: performance, rete, rendering.</li><li><b>Dettagli</b>: accessibilità, i18n, sicurezza, test.</li></ol>\n<h3>Esempio 1: autocomplete</h3><ul><li><b>Client</b>: input controllato, debounce 150-300 ms, <code>AbortController</code> per annullare la richiesta precedente, cache delle ultime query, gestione di loading/vuoto/errore, evidenzia il testo corrispondente.</li><li><b>Server</b>: indice per prefisso o servizio di ricerca, rate limit, risultati limitati.</li><li><b>A11y</b>: pattern combobox (<code>role="combobox"</code>, <code>aria-expanded</code>, <code>aria-activedescendant</code>), frecce, Invio, Esc.</li><li>Race condition: risposta vecchia che arriva dopo una nuova (si risolve con annullamento o confronto della query).</li></ul>\n<h3>Esempio 2: feed con scroll infinito</h3><ul><li><b>Paginazione a cursore</b> (non offset: i dati cambiano mentre scorri).</li><li><code>IntersectionObserver</code> su un sentinella in fondo; <code>useInfiniteQuery</code>.</li><li><b>Virtualizzazione</b> quando le righe sono molte; altezze variabili e posizione di scroll mantenuta.</li><li>Aggiornamenti ottimistici (like), nuovi elementi in cima senza far saltare lo scroll, stati vuoto/errore/fine lista.</li><li>A11y: un\'alternativa al solo scroll ("Carica altri") e annuncio dei nuovi contenuti.</li></ul>\n<h3>Esempio 3: form multi-step</h3><ul><li>Stato del wizard in un reducer o store, bozza salvata (localStorage/IndexedDB o server) per non perdere i dati.</li><li>Validazione per passo con schema Zod, errori accanto ai campi, riepilogo finale.</li><li>Invio idempotente (chiave) per evitare doppie creazioni, gestione offline e riprova.</li></ul>\n<h3>Esempio 4: componenti da costruire a mano</h3><p>Modale, tabs, accordion, carousel, tooltip, toast, tabella ordinabile. Per ognuno: struttura semantica, stato minimo, tastiera, focus, API del componente (controlled/uncontrolled), cleanup.</p>\n<h3>Cose da citare sempre</h3><ul><li>Cosa succede con rete lenta, offline, errore, lista vuota, dati enormi.</li><li>Dove sta la fonte di verità (server) e come ti riallinei.</li><li>Cosa lasceresti per dopo e perché.</li></ul>\n<div class="say"><b>Come dirlo</b>"Prima chiarisco requisiti e dispositivi, poi disegno componenti e dove vive lo stato, e solo dopo ottimizzo. Mi fermo sempre sui casi di errore, vuoto e rete lenta."</div>',
    quiz: [
      {
        id: 'q1',
        q: 'Perché in un feed infinito usi una paginazione a cursore?',
        options: [
          'Con offset, inserimenti e cancellazioni durante lo scroll causano duplicati o salti',
          'Riduce la quantità di CSS necessaria per mostrare la lista infinita',
          'Lo richiede il browser per far funzionare lo scroll infinito dei feed',
          'È più veloce da scrivere rispetto a una paginazione con offset',
        ],
        answer: 0,
        explanation:
          'Il cursore punta a una posizione stabile (ultimo id/timestamp) e non si sposta quando cambia la lista.',
      },
      {
        id: 'q2',
        q: 'Autocomplete: la risposta della query "ca" arriva dopo quella di "casa". Come eviti il flicker?',
        options: [
          "Annullo la richiesta precedente o scarto le risposte non corrispondenti all'input",
          "Uso un debounce ancora più lungo sull'input, così parte una sola richiesta",
          'Ignoro il problema, capita di rado e si risolve da solo con il tempo',
          'Salvo tutte le risposte in localStorage e le rileggo a ogni digitazione',
        ],
        answer: 0,
        explanation:
          'AbortController o un controllo sul valore corrente impediscono a una risposta vecchia di sovrascrivere la nuova.',
      },
      {
        id: 'q3',
        q: 'Come rilevi la fine della lista per caricare altro?',
        options: [
          'setInterval',
          'Evento scroll a ogni pixel',
          'IntersectionObserver su un sentinella',
          'Ricarico tutto',
        ],
        answer: 2,
        explanation: 'IntersectionObserver non pesa sul main thread come un listener di scroll non ottimizzato.',
      },
      {
        id: 'q4',
        q: 'Perché una chiave di idempotenza nel submit di un form?',
        options: [
          "Per evitare doppie creazioni se l'utente riprova o la rete cade",
          'Per migliorare la SEO delle pagine che contengono il form di creazione',
          'Per rendere più semplici i test automatici del form con i dati fissi',
          'Per far funzionare meglio il caching delle risposte del server sul client',
        ],
        answer: 0,
        explanation: 'Il server riconosce la stessa operazione ripetuta e risponde con lo stesso risultato.',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'Schema RADIO',
        back: 'Requisiti, Architettura, Dati, Interfaccia (API), Ottimizzazioni, e i dettagli (a11y, i18n, sicurezza).',
      },
      {
        id: 'c2',
        front: 'Debounce vs throttle',
        back: 'Debounce: esegue dopo che gli eventi si fermano (ricerca). Throttle: al massimo una volta ogni N ms (scroll, resize).',
      },
      {
        id: 'c3',
        front: 'Cursore vs offset',
        back: "Offset salta N righe (instabile con dati che cambiano, lento su tabelle grandi). Cursore riparte dall'ultimo elemento visto (stabile, veloce).",
      },
      {
        id: 'c4',
        front: 'Stati da gestire sempre',
        back: 'Caricamento, vuoto, errore (con retry), parziale, offline, lento, dati enormi.',
      },
      {
        id: 'c5',
        front: 'Normalizzare i dati',
        back: 'Entità per id in una mappa, liste di id. Un aggiornamento cambia un posto solo. TanStack Query lo fa per chiave; Redux con entity adapter.',
      },
      {
        id: 'c6',
        front: 'Optimistic UI',
        back: "Mostri l'esito atteso subito e fai rollback se il server rifiuta. Ottimo per like, toggle, riordino.",
      },
    ],
    practice: [
      {
        id: 'p1',
        question: 'Progetta un autocomplete per una ricerca di prodotti.',
        answer:
          'Requisiti, componente controllato con debounce, AbortController, cache per query, stati loading/vuoto/errore, pattern combobox accessibile con tastiera, ranking e highlight lato server. Cita le race condition e i limiti (rate limit, risultati max).',
      },
      {
        id: 'p2',
        question: 'Progetta la pagina di un feed con scroll infinito e like.',
        answer:
          'Cursore, useInfiniteQuery, IntersectionObserver, virtualizzazione se serve, like ottimistico con rollback, nuovi post senza far saltare lo scroll, stati vuoto/errore, alternativa accessibile "Carica altri".',
      },
      {
        id: 'p3',
        question: 'Come progetti un wizard di 5 passi con salvataggio della bozza?',
        answer:
          'Reducer con passi e dati, schema Zod per passo, bozza in IndexedDB o sul server con autosave debounced, ripresa dal punto in cui eri, invio finale idempotente, errori accanto ai campi, test del percorso con Playwright.',
      },
    ],
  },
  {
    id: 'projui',
    title: 'Mini-progetto: la UI (web e mobile)',
    subtitle: 'Un client React e una app Expo per il servizio ordini, da raccontare al colloquio',
    group: 'fe',
    notes: [
      'knowledge/programming/frontend/react/tanstack-query/',
      'knowledge/programming/tooling/testing/react-testing-library/',
      'knowledge/programming/tooling/testing/playwright/',
      'knowledge/programming/frontend/react-native/',
    ],
    notesTip:
      'Salva il codice in un repo personale e aggiungi una nota nel vault (<b>Work/What</b>) con le scelte. Riusa le note elencate qui.',
    lesson:
      '<p class="lead">Il mini-progetto backend (servizio ordini) diventa una storia completa se ha una faccia. Una UI web e una piccola app mobile che parlano con le stesse API ti permettono di raccontare "dal click al database".</p>\n<h3>Cosa costruire</h3><ul><li><b>Web (React + TypeScript + Vite)</b>: lista ordini con filtri nell\'URL, paginazione a cursore, dettaglio, creazione con react-hook-form + Zod, TanStack Query, stati vuoto/errore/caricamento, modalità scura, accessibilità di base.</li><li><b>Client API tipizzato</b>: tipi generati da OpenAPI (o schemi Zod condivisi), gestione 401 e retry con backoff.</li><li><b>Mobile (Expo + React Native)</b>: stessa lista e creazione ordine, navigazione con Expo Router, token in <code>expo-secure-store</code>, pull to refresh, FlashList, stato offline semplice.</li><li><b>Test</b>: Testing Library + MSW sul form, un E2E Playwright sul flusso "crea ordine".</li></ul>\n<h3>Ordine di lavoro (una settimana, dopo il backend)</h3><div class="tblw"><table><tr><th>Giorno</th><th>Cosa</th></tr><tr><td>1</td><td>Vite + React + client API + lista con TanStack Query</td></tr><tr><td>2</td><td>Form di creazione con Zod, errori del server, optimistic update</td></tr><tr><td>3</td><td>Test (Testing Library + MSW) e un E2E</td></tr><tr><td>4</td><td>Accessibilità, tema, performance (bundle, Lighthouse)</td></tr><tr><td>5</td><td>App Expo: login, lista, creazione</td></tr><tr><td>6</td><td>Offline di base, pull to refresh, test su dispositivo</td></tr><tr><td>7</td><td>README, schema dell\'architettura, prova a voce</td></tr></table></div>\n<h3>Cosa dirai al colloquio</h3><ul><li>Perché hai diviso stato server e stato UI, e cosa ti ha dato la cache.</li><li>Come hai gestito errori di rete, doppio invio e conflitti.</li><li>Cosa condividono web e mobile (tipi, client, schemi) e cosa no (navigazione, storage, componenti).</li><li>Cosa cambieresti con più tempo.</li></ul>',
    quiz: [],
    cards: [
      {
        id: 'c1',
        front: 'Cosa si condivide tra web e mobile',
        back: 'Tipi, schemi Zod, client API, logica di dominio e hook di dati. Non la UI né la navigazione né lo storage.',
      },
      {
        id: 'c2',
        front: 'Perché tipi generati da OpenAPI',
        back: 'Il contratto è la fonte di verità: il client e il server non divergono, e un cambio rompe la build invece della produzione.',
      },
      {
        id: 'c3',
        front: 'Dove salvi il token su mobile',
        back: 'Nel keychain/keystore tramite expo-secure-store, non in AsyncStorage (non cifrato).',
      },
      {
        id: 'c4',
        front: 'Come racconti il progetto',
        back: 'Cinque beat: contesto, problema, scelta con alternative, risultato, cosa cambieresti. Dal click al database in due minuti.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: 'Raccontami il progetto full stack che hai costruito.',
        answer:
          "Parti dal flusso: l'utente crea un ordine, la UI valida con Zod e invia con chiave di idempotenza, l'API Fastify scrive in Postgres con outbox, il worker aggiorna il read model in Mongo, la UI si riallinea con l'invalidazione. Scegli una decisione per lato e chiudi con cosa cambieresti.",
      },
      {
        id: 'p2',
        question: 'Come mantieni coerenti frontend e backend?',
        answer:
          'Contratto OpenAPI o schemi condivisi, tipi generati, test di contratto, versioning additivo, mock con MSW basati sullo stesso contratto, CI che fallisce se il contratto cambia in modo incompatibile.',
      },
    ],
  },
  {
    id: 'rn',
    title: 'React Native ed Expo',
    subtitle: 'Come funziona, differenze dal web, liste, navigazione, stile, performance',
    group: 'mob',
    notes: [
      'knowledge/programming/frontend/react-native/react-native_index.md',
      'knowledge/programming/frontend/react/',
    ],
    notesTip:
      'In <b>react-native_index</b>: architettura JSI/Fabric, Expo vs bare, navigazione, pitfall. Tutto <b>react/</b> qui vale quasi identico.',
    lesson:
      '<p class="lead">Se sai React, sai l\'80% di React Native. Il colloquio chiede cosa cambia: rendering nativo, stile, liste, navigazione e prestazioni.</p>\n<h3>Come funziona</h3><p>Scrivi componenti React in JavaScript/TypeScript. Il JS gira in un motore (<b>Hermes</b>) e descrive un albero di viste che viene mappato su <b>viste native vere</b> (UIView su iOS, android.view.View su Android). Non c\'è un DOM né un WebView.</p>\n<h3>Architettura: bridge vs nuova architettura</h3><ul><li><b>Vecchia</b>: JS e nativo comunicavano con messaggi JSON asincroni sul bridge. Collo di bottiglia su gesture e animazioni.</li><li><b>Nuova</b> (default dalle versioni recenti): <b>JSI</b> (JS tiene riferimenti diretti a oggetti nativi, chiamate sincrone possibili), <b>Fabric</b> (nuovo renderer) e <b>TurboModules</b> (moduli nativi caricati quando servono).</li></ul>\n<h3>Cosa cambia dal web</h3><div class="tblw"><table><tr><th>Web</th><th>React Native</th></tr><tr><td>div, span, p</td><td>View, Text (il testo va sempre in Text)</td></tr><tr><td>CSS</td><td>StyleSheet con oggetti JS, Flexbox (colonna di default), niente cascata</td></tr><tr><td>onClick</td><td>onPress (Pressable)</td></tr><tr><td>img</td><td>Image / expo-image</td></tr><tr><td>localStorage</td><td>AsyncStorage, MMKV, SecureStore</td></tr><tr><td>react-router</td><td>React Navigation o Expo Router</td></tr><tr><td>overflow scroll</td><td>ScrollView / FlatList</td></tr></table></div>\n<h3>Expo o bare?</h3><p>Parti da <b>Expo</b>: SDK con camera, notifiche, file system, sensori; <b>EAS Build</b> compila nel cloud, <b>EAS Update</b> invia aggiornamenti JS senza passare dallo store, <b>Expo Router</b> dà routing a file come Next.js. Con <code>prebuild</code> e dev client puoi usare moduli nativi custom. Il bare serve solo se Expo diventa un ostacolo.</p>\n<h3>Liste</h3><p>Mai <code>ScrollView</code> con migliaia di elementi (renderizza tutto). Usa <code>FlatList</code> o <b>FlashList</b>: virtualizzano. Regole: <code>keyExtractor</code> stabile, righe leggere e memoizzate, <code>getItemLayout</code> se le altezze sono fisse, niente funzioni inline pesanti nel render.</p>\n<h3>Navigazione</h3><p>Stack, tab, drawer. Parametri tipizzati, deep link configurati nella navigazione, stato di navigazione persistibile. Con Expo Router la struttura delle cartelle è la mappa delle rotte.</p>\n<h3>Prestazioni</h3><ul><li>Due thread che contano: <b>JS</b> e <b>UI</b>. Se il JS è occupato i tocchi e le animazioni JS si bloccano.</li><li><b>Reanimated</b> esegue le animazioni sul thread UI (worklet) senza passare dal JS.</li><li>Evita re-render inutili (stessi strumenti di React), immagini ridimensionate e in cache, Hermes con bytecode, <code>InteractionManager</code> per il lavoro dopo le transizioni.</li><li>Misura con il profiler di React DevTools, Flipper/RN DevTools e con test su un dispositivo reale e <b>lento</b> (non solo il simulatore).</li></ul>\n<h3>Differenze tra piattaforme</h3><p><code>Platform.select</code>, file <code>.ios.tsx / .android.tsx</code>, ombre diverse (shadow* su iOS, elevation su Android), tastiera (<code>KeyboardAvoidingView</code> con behavior diverso), safe area (<code>react-native-safe-area-context</code>), tasto indietro su Android, permessi.</p>\n<h3>Test</h3><p>Jest + React Native Testing Library per i componenti; <b>Maestro</b> o Detox per E2E sul dispositivo.</p>\n<div class="say"><b>Come dirlo</b>"React Native mi permette di riusare React, i tipi e la logica di dati. Il lavoro vero sta nelle differenze: liste, navigazione, prestazioni sul thread JS e comportamento per piattaforma."</div>',
    quiz: [
      {
        id: 'q1',
        q: 'In React Native, dove deve stare una stringa di testo?',
        options: ['Ovunque', 'Dentro un View', 'Dentro un Text', 'Dentro un div'],
        answer: 2,
        explanation: 'Una stringa fuori da <code>&lt;Text&gt;</code> genera un errore a runtime.',
      },
      {
        id: 'q2',
        q: 'Lista di 5.000 elementi: cosa usi?',
        options: ['FlatList o FlashList', 'WebView', 'Un for con View', 'ScrollView con map'],
        answer: 0,
        explanation: 'Le liste virtualizzate renderizzano solo gli elementi vicini alla finestra visibile.',
      },
      {
        id: 'q3',
        q: 'Cosa è JSI?',
        options: [
          "Un router per la navigazione tra le schermate dell'applicazione mobile e le sue pile",
          "Un bundler che impacchetta il codice JavaScript dell'app per la distribuzione",
          'Un linguaggio di programmazione che sostituisce JavaScript in React Native',
          'Un layer C++ che permette al JS di riferirsi direttamente a oggetti nativi, senza serializzare su un bridge',
        ],
        answer: 3,
        explanation:
          'JSI permette al JS di chiamare direttamente oggetti nativi, senza serializzare messaggi su un bridge: insieme a Fabric e TurboModules forma la nuova architettura.',
      },
      {
        id: 'q4',
        q: 'Dove salvi un token di autenticazione?',
        options: [
          "Un file di testo nella cartella dei documenti dell'app",
          'AsyncStorage, che salva i valori in chiaro',
          'expo-secure-store (keychain/keystore)',
          'Una variabile globale nel codice JavaScript',
        ],
        answer: 2,
        explanation: 'AsyncStorage non è cifrato. Il secure store usa keychain su iOS e keystore su Android.',
      },
      {
        id: 'q5',
        q: 'Perché usare Reanimated per le animazioni?',
        options: [
          "Sostituisce React come libreria con cui si descrive l'interfaccia",
          'È più bella da vedere delle animazioni standard della piattaforma',
          'Le anima sul thread UI, senza dipendere dal thread JS',
          'Non richiede il motore Hermes',
        ],
        answer: 2,
        explanation: "Un thread JS occupato non fa saltare i frame di un'animazione che vive sul thread UI.",
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'Differenza tra React Native e un WebView/Ionic',
        back: 'RN usa viste native vere comandate dal JS; Ionic/Cordova mostra una pagina web dentro un WebView.',
      },
      {
        id: 'c2',
        front: 'Expo: cosa dà',
        back: 'SDK di moduli, EAS Build (build nel cloud), EAS Update (aggiornamenti JS over the air), Expo Router (routing a file), dev client.',
      },
      {
        id: 'c3',
        front: 'FlatList vs FlashList',
        back: 'Entrambe virtualizzano. FlashList (Shopify) ricicla le celle come le liste native ed è spesso più fluida; richiede una stima della dimensione.',
      },
      {
        id: 'c4',
        front: 'Platform differences',
        back: 'Ombre, tastiera, safe area, tasto indietro Android, permessi e notifiche. Si gestiscono con Platform.select e file per piattaforma.',
      },
      {
        id: 'c5',
        front: "Che cos'è Hermes",
        back: 'Il motore JS di RN: precompila in bytecode, parte più in fretta, usa meno memoria.',
      },
      {
        id: 'c6',
        front: 'OTA update: limiti',
        back: "Puoi cambiare il JS e gli asset, non il codice nativo. Rispetta le regole degli store (nessun cambio sostanziale della funzione dell'app).",
      },
    ],
    practice: [
      {
        id: 'p1',
        question: 'Perché React Native e non due app native?',
        answer:
          'Un team, una codebase condivisa (logica, tipi, dati), tempi più rapidi, riuso delle competenze React. Costi: dipendenza da librerie, prestazioni da curare, accesso a funzioni native più nuove con ritardo. Va bene per app di prodotto/contenuti, meno per grafica pesante.',
      },
      {
        id: 'p2',
        question: 'Una lista in React Native va a scatti. Come procedi?',
        answer:
          'Verifico su un dispositivo reale, controllo se la lista è virtualizzata, keyExtractor stabile, righe memoizzate, immagini ridimensionate, nessuna funzione costosa nel render; valuto FlashList e di spostare animazioni su Reanimated. Misuro con il profiler.',
      },
      {
        id: 'p3',
        question: 'Come gestisci una funzione nativa che non esiste in Expo?',
        answer:
          'Cerco un modulo della community o un config plugin, uso un dev client con prebuild; se manca, scrivo un modulo nativo (Expo Modules API o TurboModule) per la parte minima. Documento e isolo il codice nativo.',
      },
    ],
  },
  {
    id: 'mobcore',
    title: 'Concetti mobile (qualsiasi framework)',
    subtitle: 'Ciclo di vita, offline, notifiche, deep link, release, store, sicurezza',
    group: 'mob',
    notes: [
      'knowledge/programming/frontend/javascript/offline-first-sync-engine.md',
      'knowledge/programming/frontend/javascript/indexeddb-offline-queue-ios-pwa.md',
      'knowledge/programming/computer science/patterns/local-first-schema-evolution.md',
      'knowledge/programming/frontend/error-monitoring.md',
    ],
    lesson:
      '<p class="lead">Queste domande non dipendono dal framework. Dimostrano che hai pensato a cosa significa avere codice sul telefono di un utente.</p>\n<h3>Ciclo di vita</h3><p>Un\'app può essere in <b>primo piano</b>, in <b>background</b> (sospesa dopo pochi secondi) o <b>terminata</b> dal sistema per liberare memoria. Salva lo stato importante presto, non fare lavoro lungo in background (esistono task limitati), ripristina la navigazione alla riapertura. In RN: <code>AppState</code>.</p>\n<h3>Permessi</h3><p>Chiedili <b>al momento del bisogno</b> con una spiegazione, non all\'avvio. Gestisci "negato" e "negato per sempre" (rimanda alle impostazioni). Chiedi il minimo necessario.</p>\n<h3>Notifiche push</h3><ul><li>Il tuo server invia a <b>APNs</b> (Apple) o <b>FCM</b> (Google) con un device token; il sistema consegna anche ad app chiusa.</li><li>Tipi: notifica visibile, silenziosa/di dati. Token da registrare e aggiornare lato server, cancellare al logout.</li><li>Gestisci il tocco sulla notifica con un deep link verso la schermata giusta.</li></ul>\n<h3>Deep link</h3><p><b>Universal Links</b> (iOS) e <b>App Links</b> (Android) aprono l\'app da un URL https; richiedono un file sul tuo dominio (<code>apple-app-site-association</code>, <code>assetlinks.json</code>). I vecchi schemi custom (<code>myapp://</code>) sono più semplici ma meno sicuri. Se l\'app non è installata, il link porta al sito o allo store.</p>\n<h3>Offline e sincronizzazione</h3><ul><li><b>Offline-first</b>: l\'app legge e scrive su un database locale (SQLite, WatermelonDB, MMKV) e sincronizza in background.</li><li><b>Coda in uscita</b> (outbox): ogni scrittura è salvata e inviata quando c\'è rete, con id univoci e idempotenza.</li><li><b>Conflitti</b>: last write wins con timestamp, merge per campo, CRDT nei casi complessi. Decidi dove vive la verità (il server).</li><li>Migrazioni dello schema locale: l\'utente ha versioni vecchie dell\'app e dati vecchi.</li></ul>\n<h3>Sicurezza</h3><p>Token in keychain/keystore, TLS e (se serve) certificate pinning, niente segreti nel bundle (si possono estrarre), biometria per le azioni sensibili, offuscamento come difesa debole, API con rate limit e controlli lato server.</p>\n<h3>Rilascio</h3><ul><li><b>Store</b>: App Store Connect e Google Play Console, revisione (Apple spesso 1-2 giorni, può rifiutare), versioni e numero di build, note di rilascio.</li><li><b>TestFlight</b> e test interni/chiusi su Google Play per beta.</li><li><b>Rollout graduale</b> (staged), flag remoti, <b>aggiornamento forzato</b> per versioni incompatibili con le API.</li><li>Compatibilità all\'indietro: il backend deve supportare le app vecchie, quindi versioning additivo delle API.</li><li>Crash e analytics: Sentry/Crashlytics, rilascio con source map.</li></ul>\n<h3>Nativo, cross-platform o PWA?</h3><div class="tblw"><table><tr><th>Scelta</th><th>Quando</th></tr><tr><td>Nativo (Swift/Kotlin)</td><td>massime prestazioni, funzioni di sistema nuove, grafica pesante</td></tr><tr><td>React Native / Flutter</td><td>app di prodotto, un team, una codebase</td></tr><tr><td>PWA</td><td>contenuti, nessuno store, funzioni di sistema limitate (su iOS ancora più limitate)</td></tr></table></div>\n<div class="say"><b>Come dirlo</b>"Sul mobile il codice vive nel telefono dell\'utente per mesi: pensare a compatibilità all\'indietro, aggiornamenti forzati e offline fa la differenza con il web."</div>',
    quiz: [
      {
        id: 'q1',
        q: 'Quando chiedi il permesso di accedere alla fotocamera?',
        options: [
          "Al momento in cui l'utente usa la funzione, con una spiegazione",
          "All'avvio dell'app, per averlo subito disponibile quando serve all'utente",
          'Dopo la registrazione, sempre e per tutti i permessi insieme',
          "Mai: l'app usa la fotocamera senza dover chiedere nulla all'utente",
        ],
        answer: 0,
        explanation: "Un permesso chiesto in contesto viene accettato più spesso e rispetta l'utente.",
      },
      {
        id: 'q2',
        q: "Chi consegna una push a un'app chiusa?",
        options: [
          'Il service worker, che gira anche ad app chiusa',
          'Il tuo server, con un socket sul telefono',
          'APNs (Apple) o FCM (Google), a cui il tuo server invia',
          'Il WebSocket rimasto aperto con il tuo server',
        ],
        answer: 2,
        explanation: 'Il tuo server parla con APNs/FCM usando il device token; il sistema operativo la consegna.',
      },
      {
        id: 'q3',
        q: 'Perché il backend deve restare compatibile con le app vecchie?',
        options: [
          "Per la SEO delle pagine web collegate all'applicazione mobile",
          'Per abitudine, anche se tecnicamente non sarebbe necessario farlo',
          "Lo richiede Apple per approvare ogni aggiornamento dell'app sullo store e la sua revisione",
          "Gli utenti non aggiornano subito e non puoi forzare l'update di tutti",
        ],
        answer: 3,
        explanation: 'Versioning additivo, deprecazioni lente e, per i casi estremi, aggiornamento forzato.',
      },
      {
        id: 'q4',
        q: "Cos'è una outbox lato app?",
        options: [
          "Una coda locale di scritture da inviare appena c'è rete",
          "Un tipo di notifica che arriva sul telefono dell'utente a intervalli",
          "Una cartella dove si salvano i file di log dell'applicazione",
          'Un database remoto sul server che sincronizza i dati con il client',
        ],
        answer: 0,
        explanation: 'Ogni scrittura viene salvata in locale con un id univoco e inviata in modo idempotente.',
      },
      {
        id: 'q5',
        q: 'Dove NON metti segreti API?',
        options: ["Nel bundle dell'app", 'In un secret manager', "In variabili d'ambiente del backend", 'Sul server'],
        answer: 0,
        explanation: "Il bundle si può decompilare: chiavi vere vanno sul server, l'app usa token per utente.",
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'Universal Links / App Links',
        back: "URL https che aprono l'app. Richiedono un file di associazione sul dominio (AASA, <code>assetlinks.json</code>). Fallback al sito se l'app manca.",
      },
      {
        id: 'c2',
        front: 'Forced update',
        back: "Il backend restituisce la versione minima supportata; l'app, se più vecchia, mostra una schermata che rimanda allo store.",
      },
      {
        id: 'c3',
        front: 'Staged rollout',
        back: 'Rilasci la versione al 5-10% degli utenti, osservi crash e metriche, poi allarghi o blocchi.',
      },
      {
        id: 'c4',
        front: 'Conflitti di sincronizzazione',
        back: 'Last write wins, merge per campo, o CRDT. Il server decide; il client mostra o risolve i casi dubbi.',
      },
      {
        id: 'c5',
        front: 'TestFlight',
        back: 'Distribuzione beta iOS (interni fino a 100, esterni fino a 10.000) con revisione leggera per i test esterni.',
      },
      {
        id: 'c6',
        front: 'Background su iOS',
        back: 'Pochi secondi dopo la chiusura; task di background limitati e decisi dal sistema. Per la sync usa notifiche silenziose o background fetch, senza fare affidamento sul timing.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: "Come progetti il funzionamento offline di un'app che crea ordini?",
        answer:
          'DB locale come fonte di lettura, coda di scritture con id univoci, invio in background con retry e backoff, idempotenza lato server, riallineamento con pull del server, conflitti decisi dal server, indicatore di stato (in sync / in attesa) e test con rete assente.',
      },
      {
        id: 'p2',
        question: 'Hai rilasciato una versione con un bug grave. Cosa fai?',
        answer:
          'Fermo il rollout graduale, se serve uso un flag remoto per disattivare la funzione, rilascio un hotfix (OTA se è solo JS, altrimenti nuova build con review accelerata), comunico, poi analizzo la causa e miglioro test e monitoraggio.',
      },
      {
        id: 'p3',
        question: 'Come gestisci un cambio di API che rompe le app già installate?',
        answer:
          'Non rompo: modifico in modo additivo, tengo la vecchia versione per un periodo, misuro quali app la usano, introduco la versione minima con aggiornamento forzato solo come ultima soluzione.',
      },
    ],
  },
  {
    id: 'flutter',
    title: 'Flutter e confronto con React Native',
    subtitle: 'Widget, rendering proprio, Dart per chi viene da JS, quando sceglierlo',
    group: 'mob',
    notes: [
      'knowledge/programming/frontend/flutter/flutter_index.md',
      'knowledge/programming/frontend/react-native/react-native_index.md',
    ],
    notesTip: 'Con la tabella di confronto e i pitfall.',
    lesson:
      '<p class="lead">Non devi saperlo programmare, devi saper spiegare in che cosa è diverso e quando lo sceglieresti.</p>\n<h3>Idea di base</h3><p>Flutter (Google, linguaggio <b>Dart</b>) <b>non usa componenti nativi</b>: ha un proprio motore (Impeller, prima Skia) che disegna ogni pixel. Il risultato è identico su iOS e Android; il prezzo è che l\'aspetto "nativo" va imitato (Material e Cupertino).</p>\n<h3>Livelli</h3><ul><li><b>Framework</b> (Dart): widget, gesture, animazioni.</li><li><b>Engine</b> (C++): rendering, layout del testo, I/O.</li><li><b>Embedder</b>: integrazione con la piattaforma.</li></ul>\n<h3>Widget</h3><p>Tutto è un widget, immutabile. <code>StatelessWidget</code> dipende solo dai parametri; <code>StatefulWidget</code> ha un oggetto <code>State</code> e usa <code>setState</code> per ridisegnare. Costruisci l\'interfaccia componendo widget (Column, Row, Stack, ListView). Usa costruttori <code>const</code> per saltare ricostruzioni.</p>\n<h3>Stato</h3><p>setState (locale), Provider, <b>Riverpod</b> (oggi il consenso per nuovi progetti), Bloc (team grandi, regole rigide).</p>\n<h3>Dart per chi viene da TypeScript</h3><ul><li>Tipizzato con null safety solida (<code>String?</code>, <code>!</code>, <code>required</code>).</li><li><code>Future</code> come Promise, <code>async/await</code> identico, <code>Stream</code> per sequenze di eventi.</li><li>Compilazione AOT in release, hot reload in sviluppo.</li></ul>\n<h3>Confronto</h3><div class="tblw"><table><tr><th></th><th>React Native</th><th>Flutter</th></tr><tr><td>Linguaggio</td><td>JS/TS</td><td>Dart</td></tr><tr><td>UI</td><td>viste native</td><td>disegnata dal motore</td></tr><tr><td>Riuso dal web</td><td>molto (React, librerie, team)</td><td>poco</td></tr><tr><td>Coerenza visiva</td><td>dipende dalla piattaforma</td><td>identica</td></tr><tr><td>Ecosistema</td><td>enorme (npm)</td><td>ampio (pub.dev)</td></tr><tr><td>Animazioni/grafica</td><td>buone (Reanimated, Skia)</td><td>ottime e nativamente integrate</td></tr></table></div>\n<div class="say"><b>Come dirlo</b>"Per un team React con TypeScript scelgo React Native per riuso e assunzioni. Flutter se la coerenza visiva e le animazioni sono centrali e il team può imparare Dart."</div>',
    quiz: [
      {
        id: 'q1',
        q: 'Cosa distingue Flutter da React Native?',
        options: [
          'Disegna la UI con un proprio motore invece di usare viste native',
          'Usa una WebView per mostrare le schermate come pagine web incorporate',
          'Non compila il codice, lo interpreta sempre a runtime sul dispositivo',
          'Usa solo JavaScript per la UI',
        ],
        answer: 0,
        explanation: 'Flutter non ha bridge né widget nativi: controlla il rendering.',
      },
      {
        id: 'q2',
        q: 'Quale linguaggio usa Flutter?',
        options: ['C#', 'TypeScript', 'Kotlin', 'Dart'],
        answer: 3,
        explanation: 'Dart: tipizzato, null safe, compilato AOT in release.',
      },
      {
        id: 'q3',
        q: 'A cosa serve il costruttore const di un widget?',
        options: [
          'Flutter salta la ricostruzione del sottoalbero costante',
          'Lo rende un widget nativo della piattaforma, con le sue viste',
          'Niente: è soltanto uno stile di scrittura del codice, senza effetti',
          'Abilita la gestione dello stato locale dentro il widget costante',
        ],
        answer: 0,
        explanation: "È l'equivalente concettuale di una memoizzazione per sottoalberi immutabili.",
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'StatelessWidget vs StatefulWidget',
        back: 'Stateless: dipende solo dai parametri. Stateful: ha un oggetto State e <code>setState</code> per ridisegnare.',
      },
      {
        id: 'c2',
        front: 'Riverpod in breve',
        back: 'Gestione dello stato senza dipendere dal BuildContext, con provider componibili e selezione fine per ridurre le ricostruzioni.',
      },
      {
        id: 'c3',
        front: 'Impeller',
        back: 'Il nuovo motore di rendering di Flutter che sostituisce Skia, con shader precompilati per evitare scatti al primo frame.',
      },
      {
        id: 'c4',
        front: 'Quando preferire Flutter',
        back: 'UI molto personalizzata e animata, coerenza identica sulle piattaforme, team disposto ad adottare Dart.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: "React Native o Flutter per un'app di prodotto, e perché?",
        answer:
          'Dipende dal team: con competenze React/TS scelgo RN (riuso di tipi, logica, persone); con requisiti di UI molto custom e coerenza assoluta valuto Flutter. Chiudi con criteri chiari e un prototipo di una settimana per decidere.',
      },
    ],
  },
  {
    id: 'live',
    title: 'Live coding: il metodo',
    subtitle: 'Come ragionare ad alta voce, i sei passi, cosa dire quando ti blocchi, i componenti classici',
    group: 'lg',
    notes: [
      'knowledge/career/technical-interview-prep.md',
      'knowledge/programming/computer science/algorithmic-interview-patterns.md',
      'knowledge/programming/computer science/big-o-notation.md',
      'knowledge/programming/computer science/data-structures-algorithms.md',
    ],
    notesTip: 'Siti per esercitarti: GreatFrontEnd, BFE.dev, JavaScript30.',
    lesson:
      '<p class="lead">In un colloquio meno profondo sul linguaggio, il live coding serve a vedere <b>come pensi</b>. Un metodo fisso ti toglie metà dell\'ansia.</p>\n<h3>I sei passi</h3><ol><li><b>Ripeti il problema</b> con parole tue e chiedi gli input: tipi, limiti, valori vuoti, duplicati, ordinati o no.</li><li><b>Un esempio piccolo</b> a mano (e un caso limite). Scrivilo in un commento.</li><li><b>Soluzione ingenua</b> detta a voce, con la sua complessità.</li><li><b>Migliora</b>: quale struttura dati toglie il lavoro ripetuto? (hashmap, due puntatori, finestra, stack).</li><li><b>Scrivi</b> in modo leggibile, nomi chiari, funzioni piccole. Spiega mentre scrivi.</li><li><b>Prova</b> con l\'esempio, poi i casi limite. Dì la complessità finale in tempo e spazio.</li></ol>\n<h3>Pattern da riconoscere</h3><div class="tblw"><table><tr><th>Indizio nel testo</th><th>Pattern</th></tr><tr><td>cerca un elemento/duplicato/coppia</td><td>hashmap o set</td></tr><tr><td>array ordinato, coppie</td><td>due puntatori, ricerca binaria</td></tr><tr><td>sottostringa/sottoarray contiguo</td><td>finestra scorrevole</td></tr><tr><td>parentesi, annidamento, "prossimo maggiore"</td><td>stack</td></tr><tr><td>livelli, cammino minimo non pesato</td><td>BFS con coda</td></tr><tr><td>tutte le combinazioni</td><td>backtracking</td></tr><tr><td>"quanti modi", ottimizzare con sottoproblemi</td><td>programmazione dinamica</td></tr></table></div>\n<h3>Quando ti blocchi</h3><ul><li>Dillo e riparti dall\'esempio piccolo: "provo a farlo a mano per vedere cosa ripeto".</li><li>Dai la soluzione ingenua: un codice che funziona vale più di uno perfetto incompleto.</li><li>Chiedi un indizio con calma. Si valuta come reagisci.</li><li>Non restare in silenzio più di venti secondi.</li></ul>\n<h3>Complessità: la tabella</h3><div class="tblw"><table><tr><th>Operazione</th><th>Costo</th></tr><tr><td>accesso a indice di array, Map/Set get/set</td><td>O(1) in media</td></tr><tr><td>ricerca in array non ordinato, filter, map</td><td>O(n)</td></tr><tr><td>sort</td><td>O(n log n)</td></tr><tr><td>ricerca binaria</td><td>O(log n)</td></tr><tr><td>due cicli annidati sullo stesso input</td><td>O(n²)</td></tr><tr><td>shift/unshift su array, spread in un ciclo</td><td>O(n) (attenzione: O(n²) nel ciclo)</td></tr></table></div>\n<h3>Componenti classici da costruire</h3><ul><li><b>Autocomplete</b>, <b>modale</b>, <b>tabs</b>, <b>accordion</b>, <b>carousel</b>, <b>toast</b>, <b>star rating</b>, <b>tabella ordinabile</b>, <b>todo list</b>, <b>timer/countdown</b>.</li><li>Scheletro da dire: struttura HTML semantica → stato minimo → eventi → tastiera e focus → stati vuoto/errore/caricamento → cleanup degli effetti.</li><li>Prima fai funzionare il caso base, poi accessibilità e rifiniture; dì cosa lasceresti per dopo.</li></ul>\n<h3>Cosa dire all\'inizio</h3><div class="say"><b>Apertura</b>"Mi faccio un esempio per essere sicuro di aver capito. Poi parto da una soluzione semplice e la miglioro se serve. Dimmi se preferisci che dia priorità alla leggibilità o alle prestazioni."</div>',
    quiz: [
      {
        id: 'q1',
        q: 'Cosa fai per primo in un problema di live coding?',
        options: [
          "Cerco subito l'algoritmo più efficiente",
          "Aspetto in silenzio che mi venga un'idea",
          'Ripeto il problema e chiedo input e casi limite',
          'Scrivo subito il codice della prima idea',
        ],
        answer: 2,
        explanation: 'Chiarire evita di risolvere il problema sbagliato e mostra metodo.',
      },
      {
        id: 'q2',
        q: 'Trovare una sottostringa contigua con un vincolo (lunghezza max, caratteri unici)...',
        options: [
          'Finestra scorrevole',
          'Backtracking, provando e annullando le scelte',
          'BFS, visitando i nodi per livelli',
          "Ordinamento dell'input e confronto dei vicini",
        ],
        answer: 0,
        explanation:
          'Una finestra con due indici che si espande e si restringe: un solo passaggio, quindi O(n), e ricorda cosa contiene con un set o una mappa.',
      },
      {
        id: 'q3',
        q: 'Verificare le parentesi bilanciate...',
        options: ['Una coda', 'Un sort', 'Uno stack', 'Una hashmap'],
        answer: 2,
        explanation: 'Apri = push, chiudi = pop e confronta: O(n).',
      },
      {
        id: 'q4',
        q: 'Complessità di usare shift() dentro un ciclo su un array di n elementi?',
        options: ['O(n²)', 'O(n)', 'O(n log n)', 'O(1)'],
        answer: 0,
        explanation: 'Ogni shift sposta tutti gli elementi: n volte O(n). Con indice o una coda vera è O(n).',
      },
      {
        id: 'q5',
        q: 'Sei bloccato a metà. Cosa fai?',
        options: [
          'Chiedo di poter finire il problema a casa e rimandarlo al giorno dopo',
          "Resto in silenzio finché non mi viene un'idea, per non sbagliare",
          "Torno all'esempio piccolo, lo dico a voce e propongo la soluzione ingenua",
          'Cambio problema con uno che so già risolvere e riparto da lì',
        ],
        answer: 2,
        explanation: "Si valuta il ragionamento e come gestisci l'incertezza.",
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'Sei passi del live coding',
        back: 'Ripeti, esempio, ingenua, migliora, scrivi, prova (con casi limite e complessità).',
      },
      {
        id: 'c2',
        front: 'Casi limite da provare sempre',
        back: 'Input vuoto, un solo elemento, duplicati, valori negativi o zero, tutti uguali, già ordinato, molto grande, null/undefined.',
      },
      {
        id: 'c3',
        front: 'Hashmap: il trucco',
        back: 'Scambia tempo con memoria: trasforma una ricerca O(n) in O(1) memorizzando ciò che hai già visto.',
      },
      {
        id: 'c4',
        front: 'Come dire la complessità',
        back: '"Tempo O(n) perché scorro una volta; spazio O(n) per la mappa nel caso peggiore."',
      },
      {
        id: 'c5',
        front: "Se non sai l'API",
        back: 'Dillo: "scrivo la logica, la firma esatta la verifico". Meglio che inventare.',
      },
      {
        id: 'c6',
        front: 'Componente da zero: ordine',
        back: 'HTML semantico, stato minimo, eventi, tastiera e focus, stati di errore e vuoto, cleanup.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: 'Ti chiedo di costruire un autocomplete in React in 30 minuti. Da dove parti?',
        answer:
          'Chiarisco: sorgente dei dati (array o API), limiti, accessibilità. Parto con input controllato e lista filtrata, poi debounce e AbortController se è API, tastiera (frecce, Invio, Esc), ruoli combobox, stati vuoto/errore. Dico cosa lascio fuori (virtualizzazione, cache).',
      },
      {
        id: 'p2',
        question: 'Come comunichi mentre scrivi codice?',
        answer:
          'Annuncio il piano prima, spiego le scelte in una frase, nomino i compromessi, controllo con l\'esempio, segnalo i dubbi. Niente monologo continuo: pause brevi per pensare, dette ad alta voce ("sto valutando se serve una mappa").',
      },
    ],
  },
  {
    id: 'code',
    title: 'Esercizi di codice (JS/TS)',
    subtitle: '20 problemi classici con soluzione e complessità: prima prova, poi confronta',
    group: 'lg',
    notes: [
      'knowledge/programming/frontend/javascript/async-promises.md',
      'knowledge/programming/frontend/javascript/sets-and-maps.md',
      'knowledge/programming/frontend/javascript/closures-scope.md',
      'knowledge/programming/computer science/algorithmic-interview-patterns.md',
    ],
    notesTip:
      'In <b>async-promises</b>: debounce, retry, timeout. Risolvi ognuno in un file tuo prima di guardare la traccia.',
    lesson:
      '<p class="lead">Venti esercizi in ordine di difficoltà. Metodo: leggi il testo, <b>scrivi la soluzione in un editor</b> con un timer di 15 minuti, poi apri la traccia e confronta. Nella scheda "Simulazione" spunta quelli che hai risolto davvero.</p>\n<h3>Gruppi</h3><ul><li><b>1-6</b>: utility JS che si chiedono sempre (debounce, throttle, memoize, deep clone, flatten, curry).</li><li><b>7-11</b>: async e Promise (Promise.all, pool, retry, event emitter, timeout).</li><li><b>12-18</b>: strutture dati e algoritmi leggeri (two sum, parentesi, anagrammi, intervalli, finestra, binaria, BFS).</li><li><b>19-20</b>: più strutturati (LRU cache, deep equal).</li></ul>\n<h3>Regole di allenamento</h3><ul><li>Parla ad alta voce mentre scrivi.</li><li>Prima l\'esempio e i casi limite, poi il codice.</li><li>Dopo la soluzione, scrivi tre test (console.log va bene).</li><li>Ripeti dopo tre giorni quelli che non ti sono usciti.</li></ul>',
    quiz: [
      {
        id: 'q1',
        q: 'Cosa stampa: console.log([1,2,3].map(parseInt))?',
        options: ['[1, NaN, NaN]', '[1, 2, 3]', 'Errore', '[NaN, NaN, NaN]'],
        answer: 0,
        explanation:
          'map passa (valore, indice, array): <code>parseInt("2", 1)</code> è NaN e <code>parseInt("3", 2)</code> è NaN.',
      },
      {
        id: 'q2',
        q: 'Quale struttura rende O(1) "ho già visto questo valore?"',
        options: ['Map', 'Linked list', 'Set', 'Array'],
        answer: 2,
        explanation: 'Un Set (o una Map) ha ricerca media O(1).',
      },
      {
        id: 'q3',
        q: 'Qual è il risultato di [..."ciao"].reverse().join("")?',
        options: ['Errore', '"ciao"', '"oaic"', 'undefined'],
        answer: 2,
        explanation: 'Spread trasforma la stringa in array di caratteri, reverse lo inverte e join lo ricompone.',
      },
      {
        id: 'q4',
        q: 'Perché Math.max(...arr) può fallire?',
        options: [
          'Con array enormi supera il limite degli argomenti della chiamata',
          'Con i numeri negativi, perché la funzione non li ordina in modo corretto',
          'Con le stringhe, che non si possono confrontare tra loro come i numeri',
          'Mai: funziona con qualunque array, di qualsiasi lunghezza e contenuto',
        ],
        answer: 0,
        explanation: 'Su array di centinaia di migliaia di elementi usa <code>reduce</code>.',
      },
    ],
    cards: [
      {
        id: 'c1',
        front: 'Promise.all a mano: idea',
        back: 'Ritorna una nuova Promise; conta le risolte, salva i risultati per indice (non per ordine di arrivo), rifiuta alla prima che fallisce.',
      },
      {
        id: 'c2',
        front: 'Memoize: attenzione',
        back: 'Serve una chiave dagli argomenti (JSON.stringify va bene per primitivi). Cache che cresce senza limite: pensa a una LRU.',
      },
      {
        id: 'c3',
        front: 'Deep clone',
        back: '<code>structuredClone</code> gestisce Date, Map, Set, cicli; <code>JSON.parse(JSON.stringify())</code> perde Date, undefined, funzioni.',
      },
      {
        id: 'c4',
        front: 'Debounce con leading',
        back: 'Opzione per eseguire subito alla prima chiamata e ignorare le successive per N ms.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: '1. Debounce: scrivi debounce(fn, ms).',
        answer:
          '<pre><code>function debounce(fn, ms) {\n  let timer;\n  return function (...args) {\n    clearTimeout(timer);\n    timer = setTimeout(\n        () => fn.apply(this, args), ms);\n  };\n}\n</code></pre><p>Closure sul timer, <code>this</code> e argomenti preservati. Estensioni: <code>cancel()</code>, <code>leading</code>.</p>',
      },
      {
        id: 'p2',
        question: '2. Throttle: scrivi throttle(fn, ms) che esegue al massimo una volta ogni ms.',
        answer:
          "<pre><code>function throttle(fn, ms) {\n  let last = 0;\n  return function (...args) {\n    const now = Date.now();\n    if (now - last >= ms) {\n      last = now;\n      return fn.apply(this, args);\n    }\n  };\n}\n</code></pre><p>Versione semplice (leading). Una versione completa aggiunge l'esecuzione finale con un timer.</p>",
      },
      {
        id: 'p3',
        question: '3. Memoize: scrivi memoize(fn) per funzioni con argomenti primitivi.',
        answer:
          '<pre><code>function memoize(fn) {\n  const cache = new Map();\n  return function (...args) {\n    const key = JSON.stringify(args);\n    if (cache.has(key)) return cache.get(key);\n    const result = fn.apply(this, args);\n    cache.set(key, result);\n    return result;\n  };\n}\n</code></pre><p>Usa <code>has</code> e non il valore, così funziona anche se il risultato è falsy. Limite: cache illimitata (vedi LRU, n. 19).</p>',
      },
      {
        id: 'p4',
        question: '4. Deep clone di oggetti e array (senza structuredClone).',
        answer:
          '<pre><code>function deepClone(\n    value, seen = new WeakMap()) {\n  if (value === null || typeof value !== "object") return value;\n  // cicli\n  if (seen.has(value)) return seen.get(value);\n  if (value instanceof Date) return new Date(value);\n  const copy = Array.isArray(value) ? [] : {};\n  seen.set(value, copy);\n  for (const key of Object.keys(value)) {\n    copy[key] = deepClone(value[key], seen);\n  }\n  return copy;\n}\n</code></pre><p>Tempo O(n) sui nodi. Dì che nella vita reale usi <code>structuredClone</code>, che gestisce anche Map, Set e cicli.</p>',
      },
      {
        id: 'p5',
        question: '5. Flatten: appiattisci un array annidato fino a una profondità data.',
        answer:
          '<pre><code>function flatten(arr, depth = Infinity) {\n  return arr.reduce((acc, item) =>\n    Array.isArray(item) &amp;&amp; depth > 0\n      ? acc.concat(flatten(item, depth - 1))\n      : acc.concat(item), []);\n}\n// flatten([1,[2,[3]]], 1) -> [1, 2, [3]]\n</code></pre><p>Equivale a <code>arr.flat(depth)</code>. Attenzione al costo di <code>concat</code> ripetuto: per input grandi usa un accumulatore con <code>push</code>.</p>',
      },
      {
        id: 'p6',
        question: '6. Curry: trasforma f(a, b, c) in f(a)(b)(c) (accetta anche chiamate parziali).',
        answer:
          '<pre><code>function curry(fn) {\n  return function curried(...args) {\n    if (args.length >= fn.length) return fn.apply(this, args);\n    return (...more) => curried.apply(this, [...args, ...more]);\n  };\n}\n// const add = curry((a, b, c) => a + b + c);\n// add(1)(2)(3) === add(1, 2)(3) === 6\n</code></pre><p>Si basa su <code>fn.length</code> (numero di parametri dichiarati).</p>',
      },
      {
        id: 'p7',
        question: '7. Promise.all a mano: promiseAll(promises).',
        answer:
          '<pre><code>function promiseAll(items) {\n  return new Promise((resolve, reject) => {\n    const results = new Array(items.length);\n    let done = 0;\n    if (items.length === 0) return resolve(results);\n    items.forEach((item, i) => {\n      Promise.resolve(item).then(value => {\n        // per indice, non per arrivo\n        results[i] = value;\n        if (++done === items.length) resolve(results);\n      }, reject);\n    });\n  });\n}\n</code></pre><p>Casi: array vuoto, valori non-promise (<code>Promise.resolve</code>), ordine preservato, rifiuto alla prima.</p>',
      },
      {
        id: 'p8',
        question: '8. Promise pool: esegui una lista di funzioni async con al massimo N in parallelo.',
        answer:
          '<pre><code>async function pool(tasks, limit) {\n  const results = new Array(tasks.length);\n  let next = 0;\n  async function worker() {\n    while (next &lt; tasks.length) {\n      const i = next++;\n      results[i] = await tasks[i]();\n    }\n  }\n  const workers = Array.from({ length: Math.min(limit, tasks.length) }, worker);\n  await Promise.all(workers);\n  return results;\n}\n</code></pre><p>N "worker" prendono il prossimo task libero. <code>next++</code> è sicuro perché JS è single thread. Uso reale: upload, scraping, chiamate a un\'API con rate limit.</p>',
      },
      {
        id: 'p9',
        question: '9. Retry con backoff: riprova una funzione async fino a n volte.',
        answer:
          '<pre><code>async function retry(\n    fn, { retries = 3, baseMs = 200 } = {}) {\n  let attempt = 0;\n  while (true) {\n    try {\n      return await fn();\n    } catch (err) {\n      if (attempt++ >= retries) throw err;\n      // backoff + jitter\n      const delay = baseMs * 2 ** attempt + Math.random() * 100;\n      await new Promise(r => setTimeout(r, delay));\n    }\n  }\n}\n</code></pre><p>Ritenta solo errori transitori (rete, 5xx, 429) e operazioni idempotenti. Jitter per evitare che tutti i client riprovino insieme.</p>',
      },
      {
        id: 'p10',
        question: '10. EventEmitter minimo: on, off, emit, once.',
        answer:
          "<pre><code>class Emitter {\n  #handlers = new Map();\n  on(event, fn) {\n    if (!this.#handlers.has(event)) this.#handlers.set(event, new Set());\n    this.#handlers.get(event).add(fn);\n    // restituisce l'unsubscribe\n    return () => this.off(event, fn);\n  }\n  off(event, fn) { this.#handlers.get(event)?.delete(fn); }\n  emit(event, ...args) {\n    this.#handlers.get(event)?.forEach(fn => fn(...args));\n  }\n  once(event, fn) {\n    const off = this.on(event, (...args) => { off(); fn(...args); });\n    return off;\n  }\n}\n</code></pre><p>Set evita doppioni. Discussione: ordine di esecuzione, errori in un handler, memory leak se non fai <code>off</code>.</p>",
      },
      {
        id: 'p11',
        question: '11. withTimeout(promise, ms): rifiuta se la promise non finisce entro ms.',
        answer:
          '<pre><code>function withTimeout(promise, ms) {\n  let timer;\n  const timeout = new Promise((_, reject) => {\n    timer = setTimeout(\n        () => reject(new Error("timeout")),\n        ms);\n  });\n  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));\n}\n</code></pre><p>Il timeout non annulla il lavoro sotto: per le fetch combina con <code>AbortController</code> (<code>AbortSignal.timeout(ms)</code>).</p>',
      },
      {
        id: 'p12',
        question: '12. Two sum: dato un array e un target, restituisci gli indici di due numeri che sommano al target.',
        answer:
          '<pre><code>function twoSum(nums, target) {\n  // valore -> indice\n  const seen = new Map();\n  for (let i = 0; i &lt; nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return null;\n}\n</code></pre><p>Ingenua O(n²) con due cicli; con la mappa O(n) tempo, O(n) spazio. Cattura i duplicati (3 + 3 = 6) perché controlla prima di inserire.</p>',
      },
      {
        id: 'p13',
        question: '13. Parentesi bilanciate: "()[]{}" valido, "(]" no.',
        answer:
          '<pre><code>function isBalanced(s) {\n  const pairs = {\n      ")": "(", "]": "[", "}": "{"};\n  const stack = [];\n  for (const ch of s) {\n    if (ch in pairs) {\n      if (stack.pop() !== pairs[ch]) return false;\n    } else if ("([{".includes(ch)) {\n      stack.push(ch);\n    }\n  }\n  return stack.length === 0;\n}\n</code></pre><p>O(n) tempo e spazio. Casi: stringa vuota, solo chiusure, parentesi non chiuse alla fine.</p>',
      },
      {
        id: 'p14',
        question: '14. Raggruppa gli anagrammi: ["eat","tea","tan","ate","nat","bat"].',
        answer:
          '<pre><code>function groupAnagrams(words) {\n  const groups = new Map();\n  for (const w of words) {\n    // chiave canonica\n    const key = [...w].sort().join("");\n    if (!groups.has(key)) groups.set(key, []);\n    groups.get(key).push(w);\n  }\n  return [...groups.values()];\n}\n</code></pre><p>O(n · k log k) con k la lunghezza media. Alternativa: chiave dal conteggio delle lettere, O(n · k).</p>',
      },
      {
        id: 'p15',
        question: '15. Unisci gli intervalli sovrapposti: [[1,3],[2,6],[8,10],[15,18]] → [[1,6],[8,10],[15,18]].',
        answer:
          "<pre><code>function mergeIntervals(intervals) {\n  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);\n  const out = [];\n  for (const [start, end] of sorted) {\n    const last = out[out.length - 1];\n    if (last &amp;&amp; start &lt;= last[1]) last[1] = Math.max(last[1], end);\n    else out.push([start, end]);\n  }\n  return out;\n}\n</code></pre><p>Ordina per inizio: O(n log n). Poi un passaggio. Attenzione: copia l'input prima di ordinarlo e usa <code>Math.max</code> per intervalli contenuti.</p>",
      },
      {
        id: 'p16',
        question: '16. Lunghezza della più lunga sottostringa senza caratteri ripetuti.',
        answer:
          '<pre><code>function longestUnique(s) {\n  const lastSeen = new Map();\n  let start = 0, best = 0;\n  for (let i = 0; i &lt; s.length; i++) {\n    const ch = s[i];\n    if (lastSeen.has(ch) &amp;&amp; lastSeen.get(ch) >= start) {\n      // sposta la finestra\n      start = lastSeen.get(ch) + 1;\n    }\n    lastSeen.set(ch, i);\n    best = Math.max(best, i - start + 1);\n  }\n  return best;\n}\n</code></pre><p>Finestra scorrevole: O(n). "abcabcbb" → 3.</p>',
      },
      {
        id: 'p17',
        question: "17. Ricerca binaria in un array ordinato: restituisci l'indice o -1.",
        answer:
          '<pre><code>function binarySearch(arr, target) {\n  let lo = 0, hi = arr.length - 1;\n  while (lo &lt;= hi) {\n    const mid = lo + Math.floor((hi - lo) / 2);\n    if (arr[mid] === target) return mid;\n    if (arr[mid] &lt; target) lo = mid + 1;\n    else hi = mid - 1;\n  }\n  return -1;\n}\n</code></pre><p>O(log n). Errori tipici: <code>lo &lt; hi</code> al posto di <code>&lt;=</code>, e cicli infiniti se non sposti i limiti di ±1.</p>',
      },
      {
        id: 'p18',
        question: '18. BFS: cammino minimo (numero di archi) tra due nodi in un grafo non pesato.',
        answer:
          '<pre><code>function shortestPath(graph, start, goal) {\n  const queue = [[start, 0]];\n  const visited = new Set([start]);\n  while (queue.length) {\n    // per grafi grandi usa un indice di\n    // testa\n    const [node, dist] = queue.shift();\n    if (node === goal) return dist;\n    for (const next of graph[node] ?? []) {\n      if (!visited.has(next)) {\n        visited.add(next);\n        queue.push([next, dist + 1]);\n      }\n    }\n  }\n  return -1;\n}\n</code></pre><p>O(V + E). Marca i visitati quando metti in coda, non quando togli. BFS dà il minimo solo se gli archi non hanno peso.</p>',
      },
      {
        id: 'p19',
        question: '19. LRU cache: get(key) e put(key, value) in O(1), con capienza massima.',
        answer:
          "<pre><code>class LRUCache {\n  constructor(capacity) {\n    this.capacity = capacity;\n    // l'ordine di inserimento è l'ordine di\n    // uso\n    this.map = new Map();\n  }\n  get(key) {\n    if (!this.map.has(key)) return undefined;\n    const value = this.map.get(key);\n    this.map.delete(key);\n    // lo sposta in fondo (più recente)\n    this.map.set(key, value);\n    return value;\n  }\n  put(key, value) {\n    if (this.map.has(key)) this.map.delete(key);\n    else if (this.map.size >= this.capacity) {\n      // il più vecchio\n      this.map.delete(this.map.keys().next().value);\n    }\n    this.map.set(key, value);\n  }\n}\n</code></pre><p>La Map di JS mantiene l'ordine di inserimento, quindi basta. Nelle altre lingue: hashmap + lista doppiamente concatenata. Dì entrambe.</p>",
      },
      {
        id: 'p20',
        question: '20. deepEqual(a, b) per primitivi, array e oggetti.',
        answer:
          '<pre><code>function deepEqual(a, b) {\n  if (Object.is(a, b)) return true;\n  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;\n  if (Array.isArray(a) !== Array.isArray(b)) return false;\n  const ka = Object.keys(a), kb = Object.keys(b);\n  if (ka.length !== kb.length) return false;\n  return ka.every(k => Object.hasOwn(b, k) &amp;&amp; deepEqual(a[k], b[k]));\n}\n</code></pre><p><code>Object.is</code> gestisce NaN e ±0. Cicli, Date, Map e Set sono estensioni: dichiaralo e dì cosa faresti.</p>',
      },
    ],
  },
  {
    id: 'story',
    title: 'Full stack in una storia',
    subtitle:
      'Come presentarti, come raccontare una funzionalità dal click al database, risposte alle domande difficili',
    group: 'lg',
    notes: [
      'knowledge/career/behavioral-interviews.md',
      'knowledge/career/technical-interview-prep.md',
      'knowledge/career/backend-interview-checklist.md',
      'Work/What/',
    ],
    notesTip: 'I progetti sono in <b>Work/What</b>.',
    lesson:
      '<p class="lead">Ti sei presentato come full stack. Ora devi rendere credibile quella frase: un profilo con un punto forte chiaro (il frontend) e un backend vero, con esempi.</p>\n<h3>La frase di apertura</h3><div class="say"><b>Prima versione</b>"Sono uno sviluppatore full stack con il baricentro sul frontend: React e TypeScript sono il mio punto forte. Negli ultimi anni ho lavorato anche sul backend e sulle API, e mi piace seguire una funzionalità dall\'interfaccia ai dati."</div>\n<p>Dire dove sei forte non ti indebolisce: rende credibile il resto. Evita di dichiararti "ugualmente forte" su tutto.</p>\n<h3>Una funzionalità end to end (schema)</h3><ol><li><b>UI</b>: form, validazione (Zod), stati di caricamento/errore, accessibilità.</li><li><b>Client</b>: chiamata tipizzata, cache, retry, idempotency key.</li><li><b>API</b>: validazione dello schema, autenticazione, autorizzazione, codici di stato coerenti.</li><li><b>Dati</b>: transazione, indici, vincoli, migrazione.</li><li><b>Asincrono</b>: evento in coda, consumer idempotente, retry/DLQ.</li><li><b>Operazioni</b>: log, metriche, deploy, rollback.</li></ol>\n<h3>Tre storie da preparare (dal tuo lavoro)</h3><ul><li><b>Una funzionalità dal click al DB</b> in cui hai toccato entrambi i lati (un progetto reale del tuo lavoro).</li><li><b>Un problema di prestazioni o di dati</b> (query lenta, cache, Elasticsearch, bundle troppo grande): cosa hai misurato, cosa hai cambiato, risultato.</li><li><b>Un disaccordo o un bug difficile</b>: fatti, alternative, come avete deciso, cosa hai imparato.</li></ul>\n<h3>Domande difficili</h3><ul><li><b>"Dove ti senti più debole?"</b> Uno vero e non fatale: backend in produzione a grande scala, con ciò che stai facendo (mini-progetto, lettura, side project).</li><li><b>"Preferisci frontend o backend?"</b> Onesto e collegato al ruolo: "il frontend è il mio punto forte; mi interessa capire i dati e le API per costruire interfacce migliori".</li><li><b>"Cosa sai di cosa facciamo?"</b> Prepara tre frasi sul prodotto (mobilità e biglietti), su chi lo usa e su un problema tecnico che immagini.</li><li><b>"Perché noi?"</b> Prodotto concreto, team piccolo, stack che conosci o vuoi crescere, persone incontrate.</li></ul>\n<h3>Domande da fare a loro (aggiornate)</h3><ul><li>Com\'è diviso il lavoro tra frontend, backend e app mobile? Chi lavora trasversalmente?</li><li>Qual è lo stack del frontend e dell\'app (React Native, nativo, altro)?</li><li>Come arrivate in produzione: review, test, rilasci, rollback?</li><li>Com\'è un tipico primo progetto per chi entra?</li><li>Che cosa serve per crescere da mid a senior qui?</li></ul>\n<h3>Dopo il colloquio</h3><p>Scrivi subito cosa ti hanno chiesto e dove hai esitato. Aggiungilo come flashcard nel modulo giusto: è il miglior materiale di studio.</p>',
    quiz: [],
    cards: [
      {
        id: 'c1',
        front: 'Frase di apertura',
        back: "Full stack con baricentro frontend (React/TS), backend e API nell'esperienza recente, voglia di seguire una funzionalità dall'interfaccia ai dati.",
      },
      {
        id: 'c2',
        front: 'Il tuo punto debole',
        back: 'Un limite vero e non fatale (backend a grande scala) e ciò che fai: mini-progetto, studio mirato, richieste di review.',
      },
      {
        id: 'c3',
        front: 'Funzionalità end to end',
        back: 'UI, client, API, dati, asincrono, operazioni. Sapere per ogni livello una decisione e un compromesso.',
      },
      {
        id: 'c4',
        front: 'Se non conosci una cosa',
        back: '"Non l\'ho usata in produzione. Immagino che funzioni così... e lo verificherei in questo modo." Un ragionamento onesto vale più di un\'invenzione.',
      },
      {
        id: 'c5',
        front: 'Dopo ogni colloquio',
        back: 'Scrivi le domande e dove hai esitato, trasforma in flashcard, studia quelle per prime.',
      },
    ],
    practice: [
      {
        id: 'p1',
        question: 'Parlami di te e del tuo profilo tecnico.',
        answer:
          'Novanta secondi: dove lavori e cosa fai, il punto forte (frontend React/TS), il backend che hai toccato, un progetto di cui vai fiero, cosa cerchi. Chiudi collegando il ruolo a ciò che hai detto.',
      },
      {
        id: 'p2',
        question: "Descrivi una funzionalità che hai costruito dall'interfaccia al database.",
        answer:
          'Scegli un esempio reale, usa i sei livelli (UI, client, API, dati, asincrono, operazioni) e per ognuno una decisione e il suo perché. Chiudi con cosa cambieresti.',
      },
      {
        id: 'p3',
        question: 'Dove ti vedi tra due anni?',
        answer:
          'Un obiettivo concreto legato al ruolo: crescere su tutto lo stack di prodotto, con responsabilità su una parte (la UI e la sua qualità), e contribuire alle scelte tecniche del team. Evita titoli e promesse vaghe.',
      },
    ],
  },
  {
    id: 'col',
    title: 'Il colloquio',
    subtitle: 'Storie dai tuoi progetti, perché full stack, domande da fare, piano di 14 giorni',
    notes: ['knowledge/career/technical-interview-prep.md', 'knowledge/career/behavioral-interviews.md'],
    notesTip:
      'Il tuo materiale reale: Atoka API (Django, Elasticsearch), Celery, Redis, SpiceDB, OpenTelemetry, test con pytest.',
    lesson:
      '<p class="lead">La parte tecnica vale solo se la racconti bene. Qui prepari le storie e la risposta più delicata: "perché il backend?".</p><h3>Struttura tipica</h3><p>Presentazione (5 min) → domande tecniche o live coding (30-40 min) → system design leggero → le tue domande (5-10 min).</p><h3>Raccontare un progetto (5 beat)</h3><ol><li><b>Contesto</b> in una frase.</li><li><b>Problema</b> e vincolo.</li><li><b>Scelta</b> e alternative scartate.</li><li><b>Risultato</b> con un numero se possibile.</li><li><b>Cosa cambieresti</b>. È il punto che dimostra maturità.</li></ol><h3>Tre storie da preparare, dal tuo lavoro</h3><ul><li>Una in cui hai <b>progettato o consumato un\'API</b> (contratto OpenAPI, problemi di versioning, errori).</li><li>Una sulle <b>prestazioni</b> (query lente, cache, Elasticsearch, N+1).</li><li>Una su un <b>bug difficile</b> o un incidente: cosa hai misurato, cosa hai imparato.</li></ul><div class="say"><b>Perché full stack?</b>"Il frontend è il mio punto forte, ma mi piace seguire una funzionalità dall\'interfaccia ai dati: conosco i bisogni di chi consuma le API e negli ultimi anni ho lavorato anche dietro (Django, Celery, Postgres, Node)." Poi mostra un esempio concreto del tuo vault. Vedi anche il modulo "Full stack in una storia".</div><h3>Se non conosci una cosa</h3><p>Dillo, poi ragiona: "Non l\'ho usato, ma immagino che… e lo verificherei così." Un ragionamento onesto vale più di un\'invenzione.</p><h3>Domande da fare a loro</h3><ul><li>Qual è lo stack e come si divide il lavoro tra frontend e backend?</li><li>Come fate code review, test e rilascio?</li><li>Com\'è il processo di on-call e gli incidenti?</li><li>Cosa farei nei primi tre mesi?</li><li>Come cresce una persona nel team?</li></ul><h3>Piano di 14 giorni (backend, frontend, mobile, logica)</h3><div class="tblw"><table><tr><th>Giorni</th><th>Cosa</th></tr><tr><td>1</td><td>HTTP, API, Auth (quiz + simulazione). Browser e sicurezza lato client</td></tr><tr><td>2</td><td>JavaScript/TypeScript a fondo + esercizi di codice 1-6</td></tr><tr><td>3</td><td>React a livello senior + stato e dati dal server</td></tr><tr><td>4</td><td>SQL e indici, transazioni (15 query a mano)</td></tr><tr><td>5</td><td>Rendering (CSR/SSR/RSC), performance web, CSS e accessibilità</td></tr><tr><td>6</td><td>Modellazione dati, cache, code asincrone; esercizi async 7-11</td></tr><tr><td>7</td><td>System design backend + system design frontend (un disegno su carta ciascuno)</td></tr><tr><td>8</td><td>Node/Fastify, Mongo, RabbitMQ (moduli dello stack)</td></tr><tr><td>9</td><td>Mobile: React Native, concetti mobile, confronto con Flutter</td></tr><tr><td>10</td><td>Test e tooling frontend, test/Docker/CI backend, Kubernetes e GCP</td></tr><tr><td>11</td><td>Live coding: metodo + esercizi 12-20, a voce alta con un timer</td></tr><tr><td>12</td><td>Mini-progetti: scegli la storia e il diagramma end to end</td></tr><tr><td>13</td><td>Le tre storie scritte e provate a voce; domande da fare a loro</td></tr><tr><td>14</td><td>Simulazione completa a voce alta, 45 minuti; riposo</td></tr></table></div>',
    quiz: [],
    cards: [
      {
        id: 'c1',
        front: 'Struttura di una storia',
        back: 'Contesto, problema, scelta (con alternative), risultato, cosa cambieresti. Due minuti, non dieci.',
      },
      {
        id: 'c2',
        front: 'Se ti chiedono un punto debole',
        back: 'Uno vero e non fatale, con ciò che stai facendo per migliorarlo. Per te: il backend in produzione a grande scala, e come lo stai colmando (mini-progetto, letture, review).',
      },
      {
        id: 'c3',
        front: 'Se ti blocchi in live coding',
        back: 'Ripeti il problema, fai un esempio piccolo, dai una soluzione brute force, poi migliora. Il silenzio è il vero errore.',
      },
      {
        id: 'c4',
        front: 'Prima del colloquio',
        back: "Leggi cosa fa l'azienda, il suo prodotto, le persone che incontri. Prepara 3 domande specifiche, non generiche.",
      },
    ],
    practice: [
      {
        id: 'p1',
        question: 'Ti sei presentato come full stack: dove sei più forte e dove meno?',
        answer:
          'Sii onesto e concreto: il frontend (React, TypeScript, UI) è il punto forte, con esempi. Sul backend dici cosa hai fatto davvero (API, Django, Celery, Postgres, Node) e cosa stai colmando (mini-progetto, scala in produzione). Mai "forte su tutto".',
      },
      {
        id: 'p2',
        question: 'Raccontami un progetto di cui vai fiero.',
        answer:
          'Usa i cinque beat. Scegli uno con una decisione tecnica interessante, non il più grande. Chiudi con cosa cambieresti.',
      },
      {
        id: 'p3',
        question: 'Raccontami un disaccordo tecnico con un collega.',
        answer:
          "Descrivi i fatti, le due posizioni, come avete deciso (dati, prototipo, ADR), il risultato e cosa hai imparato. Mostra rispetto per l'altra posizione.",
      },
    ],
  },
]

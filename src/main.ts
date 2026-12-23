import './style.css';
import { CATALOG, DB_SIZE } from './catalog.ts';
import {
  pirQuery,
  generateDatabase,
  formatSet,
  xorResponse,
  consistentTargets,
} from './pir.ts';
import {
  buildRobustSection,
  initRobustSection,
  retireRobustResult,
  setRobustTarget,
} from './robust-ui.ts';

// ---------- Database: generated once per session ----------
const DB: boolean[] = generateDatabase(DB_SIZE);

// ---------- State ----------
let selectedIndex: number | null = null;
let isRunning = false;
let pendingTimeouts: number[] = [];

// ---------- Build HTML ----------
document.querySelector<HTMLDivElement>('#app')!.innerHTML = buildHTML();

// ---------- Wire up interactions ----------
initThemeToggle();
initCatalogCards();
initQueryPanel();
initRobustSection(DB, () => selectedIndex);
initExhibitStrip();

// ================================================================
// HTML BUILDER
// ================================================================
function buildHTML(): string {
  return `
    ${buildHeader()}
    <nav class="exhibit-strip" aria-label="Exhibits">
      <ol role="list">
        <li><a class="exhibit-strip-item" href="#section-a"><span class="exhibit-strip-num" aria-hidden="true">01</span> What is IT-PIR?</a></li>
        <li><a class="exhibit-strip-item" href="#section-b"><span class="exhibit-strip-num" aria-hidden="true">02</span> Live Demo</a></li>
        <li><a class="exhibit-strip-item" href="#section-c"><span class="exhibit-strip-num" aria-hidden="true">03</span> Communication Cost</a></li>
        <li><a class="exhibit-strip-item" href="#section-d"><span class="exhibit-strip-num" aria-hidden="true">04</span> Librarian's Dilemma</a></li>
        <li><a class="exhibit-strip-item" href="#section-e"><span class="exhibit-strip-num" aria-hidden="true">05</span> Robust Shelf</a></li>
      </ol>
    </nav>
    <main id="main-content">
    ${buildSectionA()}
    <hr class="section-divider" />
    ${buildSectionB()}
    <hr class="section-divider" />
    ${buildSectionC()}
    <hr class="section-divider" />
    ${buildSectionD()}
    <hr class="section-divider" />
    ${buildRobustSection(DB_SIZE)}
    </main>
  `;
}

// ================================================================
// HEADER
// ================================================================
function buildHeader(): string {
  return `
    <div class="site-header" id="top">
      <button class="theme-toggle" id="theme-toggle" aria-label="Switch to light mode" title="Toggle theme">🌙</button>
      <header class="cl-hero">
        <div class="cl-hero-main">
          <h1 class="cl-hero-title">Oblivious Shelf</h1>
          <p class="cl-hero-sub">IT-PIR · Chor–Goldreich–Kushilevitz–Sudan 1995</p>
          <p class="cl-hero-desc">Fetch one bit of a library catalog record — its checked-out flag — by sending XOR-based queries to two non-colluding servers, watching each server stay blind to which book you requested.</p>
        </div>
        <aside class="cl-hero-why" aria-label="Why it matters">
          <span class="cl-hero-why-label">WHY IT MATTERS</span>
          <p class="cl-hero-why-text">What you read, search, or look up is sensitive metadata. Within its protocol assumptions, IT-PIR hides the requested index from either server without relying on a computational hardness assumption.</p>
        </aside>
      </header>
    </div>
  `;
}

// ================================================================
// SECTION A: What is IT-PIR?
// ================================================================
function buildSectionA(): string {
  return `
    <section class="demo-section" id="section-a" aria-labelledby="section-a-heading">
      <p class="section-label">Section A</p>
      <h2 id="section-a-heading">What is IT-PIR?</h2>

      <div class="subsection" id="section-a1">
        <h3>A1 — The Library Privacy Problem</h3>
        <p>
          Suppose a patron wants to retrieve one bit — the checked-out flag — for a book
          in a library catalog of 16 books.
          The simplest approach is to ask the server directly — but the server then learns
          exactly which book was requested and can record that lookup.
        </p>

        <div class="pir-visual">
          <p style="font-size:0.78rem;color:var(--text-muted);margin-bottom:0.75rem;text-align:center;">
            Single-server setup — the server learns which book you want
          </p>
          <div class="pir-diagram pir-diagram--single" role="img"
               aria-label="The patron asks a single library server for the book they selected. The server returns it, but now knows which book was wanted — a privacy leak.">
            <div class="pir-node patron">
              <div class="node-label">Patron</div>
              wants book <span class="ex-target" id="diag-single-target">#9</span>
            </div>
            <div class="pir-arrow danger">
              <span>Which book?</span>
              <div class="arrow-line"></div>
              <span style="font-size:0.65rem">query</span>
            </div>
            <div class="pir-node server" style="border-color:var(--error)">
              <div class="node-label">Library Server</div>
              📚 db[0..15]
              <div style="margin-top:0.35rem;font-size:0.7rem;color:var(--error)">
                ✗ I now know you<br>wanted book <span class="ex-target" id="diag-single-known">#9</span>
              </div>
            </div>
            <div class="pir-arrow danger" style="transform:scaleX(-1)">
              <span style="transform:scaleX(-1)">Here it is</span>
              <div class="arrow-line"></div>
              <span style="transform:scaleX(-1);font-size:0.65rem">response</span>
            </div>
          </div>
        </div>

        <p>
          This IT-PIR construction splits the query across two <em>non-colluding</em>
          servers, each holding identical copies of the database. The patron's query
          is constructed so that either server's protocol query is statistically
          independent of the requested index. That statement assumes uniform independent
          randomness and a server view limited to the protocol; it does not cover IP
          addresses, timing, patron identity, auxiliary logs, or server collusion.
        </p>

        <div class="pir-visual">
          <p style="font-size:0.78rem;color:var(--text-muted);margin-bottom:0.75rem;text-align:center;">
            IT-PIR setup — two non-colluding servers, neither learns the target
          </p>
          <div class="pir-diagram" role="img"
               aria-label="The patron sends set S to Server A and the set S symmetric-difference with the selected index to Server B. Each server sees only a random-looking set, so neither one learns which book was requested.">
            <div class="pir-node patron">
              <div class="node-label">Patron</div>
              wants book <span class="ex-target" id="diag-pir-target">#9</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:1rem">
              <div class="pir-arrow safe-a">
                <span>Query S</span>
                <div class="arrow-line"></div>
              </div>
              <div class="pir-arrow safe-b">
                <span>Query S△{<span class="ex-target" id="diag-pir-sd">9</span>}</span>
                <div class="arrow-line"></div>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:1rem">
              <div class="pir-node server-a">
                <div class="node-label">Server A</div>
                📚 db[0..15]
                <div style="margin-top:0.35rem;font-size:0.7rem;color:var(--success)">
                  ✓ Sees only S<br>(random-looking)
                </div>
              </div>
              <div class="pir-node server-b">
                <div class="node-label">Server B</div>
                📚 db[0..15]
                <div style="margin-top:0.35rem;font-size:0.7rem;color:var(--warning)">
                  ✓ Sees only S△{<span class="ex-target" id="diag-pir-sd-b">9</span>}<br>(random-looking)
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="subsection" id="section-a2">
        <h3>A2 — Why Two Servers?</h3>
        <p>
          With a <strong>single server</strong>, information-theoretic privacy is impossible
          if you download less than the full database. Any query that fetches fewer than
          <em>n</em> items must reveal something about which item you want — otherwise the
          server could not distinguish your query from one targeting a different item, and
          it would have to return every item. This is a fundamental lower bound established
          in Chor et al. (1995).
        </p>

        <div class="explainer-box">
          <strong>Lower bound:</strong> For a database of <em>n</em> bits, any 1-server PIR
          scheme achieving information-theoretic privacy requires the client to download the
          entire database: <em>Ω(n)</em> bits. No non-trivial 1-server IT-PIR exists.
        </div>

        <p>
          With <strong>two non-colluding servers</strong>, the lower bound is bypassed.
          The key insight: the patron can hide the target index <em>i</em> inside a random
          set <em>S</em>, so that each server's query looks uniformly random — carrying
          zero information about <em>i</em>.
        </p>

        <div class="explainer-box privacy">
          <strong>Two-server IT-PIR protocol guarantee:</strong> Each query is a uniformly
          random subset of <code>{0, …, n−1}</code>. The view is statistically independent
          of the target index <em>i</em>. Given one valid protocol query alone, a server
          cannot distinguish whether the target was book #2, #9, or any other entry.
        </div>
      </div>

      <div class="subsection" id="section-a3">
        <h3>A3 — The XOR Scheme (Chor et al. 1995)</h3>
        <p>
          The simplest and most elegant IT-PIR construction uses XOR over a boolean database.
          Each database entry is a single bit: <code>db[j] ∈ {0, 1}</code>. Here we use
          availability status (checked out = 1, available = 0), though the same arithmetic
          applies to any bit-level data.
        </p>

        <ol class="protocol-steps" aria-label="Protocol steps">
          <li class="protocol-step">
            <strong>Choose target index.</strong>
            The patron selects <span class="step-code">i ∈ {0, …, 15}</span> — the book
            they want to retrieve.
          </li>
          <li class="protocol-step">
            <strong>Generate random subset.</strong>
            The patron samples a uniformly random subset
            <span class="step-code">S ⊆ {0, …, 15}</span>
            using a cryptographically secure PRNG. Each element of
            <span class="step-code">{0,…,15}</span> is independently included with
            probability 1/2.
          </li>
          <li class="protocol-step">
            <strong>Query Server A.</strong>
            Send the set <span class="step-code">S</span> to Server A.
          </li>
          <li class="protocol-step">
            <strong>Query Server B.</strong>
            Send <span class="step-code">S △ {i}</span> (symmetric difference — toggle
            whether <em>i</em> is in the set) to Server B.
          </li>
          <li class="protocol-step">
            <strong>Server A responds.</strong>
            Server A computes and returns:
            <span class="step-code">r<sub>A</sub> = ⊕<sub>j∈S</sub> db[j]</span>
          </li>
          <li class="protocol-step">
            <strong>Server B responds.</strong>
            Server B computes and returns:
            <span class="step-code">r<sub>B</sub> = ⊕<sub>j∈S△{i}</sub> db[j]</span>
          </li>
          <li class="protocol-step">
            <strong>Patron recovers.</strong>
            <span class="step-code">r<sub>A</sub> ⊕ r<sub>B</sub> = db[i]</span>
          </li>
        </ol>

        <div class="explainer-box" style="margin-top:1.25rem">
          <strong>Why it works:</strong>
          <ul style="margin:0.5rem 0 0 1.2rem;line-height:1.8">
            <li>If <code>i ∈ S</code>: then <code>S △ {i} = S \ {i}</code>.
              Server A's XOR includes <code>db[i]</code>; Server B's does not.
              So <code>r<sub>A</sub> ⊕ r<sub>B</sub> = db[i]</code>. ✓</li>
            <li>If <code>i ∉ S</code>: then <code>S △ {i} = S ∪ {i}</code>.
              Server A's XOR does not include <code>db[i]</code>; Server B's does.
              So <code>r<sub>A</sub> ⊕ r<sub>B</sub> = db[i]</code>. ✓</li>
          </ul>
          In both cases, XOR-ing the two responses cancels all shared terms and isolates
          exactly <code>db[i]</code>.
        </div>

        <div class="explainer-box privacy" style="margin-top:0.75rem">
          <strong>Why it's private:</strong>
          Server A sees only <code>S</code>, which is uniformly random over all subsets
          of <code>{0,…,15}</code> — its distribution is independent of <em>i</em>.
          Server B sees only <code>S △ {i}</code>: toggling a fixed element in a uniformly
          random set again yields a uniformly random set, independent of which element was
          toggled. <em>Under the stated assumptions, each protocol query has zero mutual
          information with the target index.</em>
        </div>
      </div>
    </section>
  `;
}

// ================================================================
// SECTION B: Live PIR Query Demo
// ================================================================
function buildSectionB(): string {
  const catalogCards = CATALOG.map((entry) => {
    const avail = DB[entry.id];
    const badgeClass = avail ? 'checked-out' : 'available';
    const badgeText = avail ? 'Checked out' : 'Available';
    const safeTitle = escapeHtml(entry.title);
    const safeAuthor = escapeHtml(entry.author);
    const safeCall = escapeHtml(entry.callNumber);
    return `
      <div class="catalog-card" id="card-${entry.id}" data-index="${entry.id}" role="option"
           tabindex="${entry.id === 0 ? '0' : '-1'}"
           aria-selected="false">
        <!-- No aria-label, and the index is not aria-hidden. Both together are
             what makes the name match: axe 4.14 compares the accessible name
             against everything a SIGHTED user sees (label-content-name-mismatch,
             WCAG 2.5.3 Label in Name) while excluding aria-hidden content from
             the NAME. The card shows an index, title, author, call number and
             availability, and the old label named four of the five. Letting the
             content be the name keeps them identical by construction. -->
        <span class="card-index">#${entry.id}</span>
        <div class="card-title">${safeTitle}</div>
        <div class="card-author">${safeAuthor}</div>
        <div class="card-callnum">${safeCall}</div>
        <span class="availability-badge ${badgeClass}">${badgeText}</span>
      </div>
    `;
  }).join('');

  return `
    <section class="demo-section" id="section-b" aria-labelledby="section-b-heading">
      <p class="section-label">Section B</p>
      <h2 id="section-b-heading">Live PIR Query Demo</h2>
      <p>
        Select any book from the catalog, then click <strong>Generate Query</strong> to
        run the full 2-server XOR PIR protocol with real arithmetic. Each query uses a
        freshly sampled random subset S — click <strong>Run Again</strong> to draw another
        independent subset and retrieve the same bit. Random draws can occasionally repeat.
      </p>

      <div class="demo-layout">
        <!-- Left: catalog -->
        <div>
          <h3 id="catalog-label" style="margin-bottom:0.35rem;font-size:0.9rem">
            16-Book Catalog — choose a target
          </h3>
          <p class="hint" id="catalog-hint" style="margin-top:0">
            Click a book, or use arrow keys to move and <kbd>Enter</kbd> to select.
          </p>
          <div class="catalog-grid" id="catalog-grid" role="listbox"
               aria-labelledby="catalog-label" aria-describedby="catalog-hint">
            ${catalogCards}
          </div>
        </div>

        <!-- Right: query panel -->
        <div class="query-panel" id="query-panel">
          <h3>Query Walkthrough</h3>

          <div class="selected-display" id="selected-display">
            <div class="sel-none">No book selected — click a card on the left</div>
          </div>

          <div class="query-controls">
            <button class="btn btn-primary" id="btn-generate" disabled>Generate Query</button>
            <button class="btn" id="btn-again" disabled>Run Again</button>
          </div>

          <div class="walkthrough" id="walkthrough" role="group" aria-label="Step-by-step protocol walkthrough" aria-busy="false">
            <!-- Steps injected by JS -->
          </div>

          <div id="sr-status" class="sr-only" role="status" aria-live="polite"></div>

          <div class="server-views" id="server-views" style="display:none">
            <div class="server-view-box server-a">
              <div class="sv-label">Server A's View</div>
              <div class="sv-set" id="sv-a-set">—</div>
              <div class="sv-note" id="sv-a-note">Run a query — this line reports how many books remain consistent with Server A's view.</div>
            </div>
            <div class="server-view-box server-b">
              <div class="sv-label">Server B's View</div>
              <div class="sv-set" id="sv-b-set">—</div>
              <div class="sv-note" id="sv-b-note">Run a query — this line reports how many books remain consistent with Server B's view.</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

// ================================================================
// SECTION C: Communication Cost
// ================================================================
function buildSectionC(): string {
  return `
    <section class="demo-section" id="section-c" aria-labelledby="section-c-heading">
      <p class="section-label">Section C</p>
      <h2 id="section-c-heading">Communication Cost and Tradeoffs</h2>

      <div class="subsection">
        <h3>C1 — Communication Cost</h3>
        <p>
          For a database of <em>n</em> items, the communication complexity of each approach differs:
        </p>
        <ul style="margin:0.75rem 0 0.75rem 1.5rem;line-height:2">
          <li><strong>Naive (download everything):</strong> <code>O(n)</code> bits — trivially private but impractical.</li>
          <li><strong>Basic XOR scheme (the one this demo runs):</strong> Two queries each of size
            <code>O(n)</code> bits (the subsets), plus two 1-bit responses. Total: <code>O(n)</code> bits.
            Downloading every bit also hides which one the patron wanted.</li>
        </ul>
        <div class="explainer-box warning">
          <strong>Where the cost goes:</strong> the <code>O(n)</code> here is the price of the
          <em>simplest</em> 2-server construction, not of 2-server IT-PIR in general. Each
          query is an <em>n</em>-bit subset indicator. Counting both queries and both replies
          gives <strong>2n + 2 bits</strong> of protocol payload. With this catalog,
          that is <strong>${2 * DB_SIZE + 2} bits</strong>, compared with downloading the ${DB_SIZE}-bit database.
          Both costs grow linearly with the number of entries. These counts exclude network headers.
        </div>
        <p>
          The same paper does better. Chor, Goldreich, Kushilevitz and Sudan give a
          <strong>2-server</strong> scheme with <code>O(n<sup>1/3</sup>)</code> total
          communication, a <em>k</em>-server scheme with <code>O(n<sup>1/k</sup>)</code>, and a
          scheme for <code>⅓·log₂n + 1</code> servers with polylogarithmic communication.
          Ambainis (1997) improved the <em>k</em>-server case to
          <code>O(n<sup>1/(2k−1)</sup>)</code> by recursing on their 2-server scheme.
          Woodruff and Yekhanin (2005) gave a geometric construction matching
          <code>O(n<sup>1/3</sup>)</code> for 2 servers with far less online server work.
          Efremenko (2009), building on Yekhanin (2007), pushed 3-server communication to
          sub-polynomial using matching-vector codes. Dvir and Gopi later gave the first
          2-server scheme with sub-polynomial communication,
          <a href="https://arxiv.org/abs/1407.6692"><code>n<sup>O(√(log log n / log n))</sup></code></a>,
          improving the earlier 2-server <code>O(n<sup>1/3</sup>)</code> upper bound.
        </p>
        <p>
          Lower bounds remain the open end of the problem. Wehner and de Wolf's 2005
          result established <code>C ≥ (5 − o(1)) log₂ n</code>. A September 2026
          <strong>preprint</strong> by Keewoo Lee now proves
          <code>C ≥ (6 − o(1)) log₂ n</code> for information-theoretic 2-server PIR in
          its standard one-round, fixed-length model with perfect correctness and privacy.
          The gap is therefore between that newer general lower bound and Dvir–Gopi's
          sub-polynomial upper bound, not the older <code>O(n<sup>1/3</sup>)</code> bound. See
          <a href="https://arxiv.org/abs/quant-ph/0403140">Wehner and de Wolf's Theorem 10</a>
          for the earlier bound and
          <a href="https://eprint.iacr.org/2026/1959">Lee's Cryptology ePrint 2026/1959</a>
          for the preprint improvement.
        </p>
      </div>

      <div class="subsection">
        <h3>C2 — Number of Servers vs. Communication</h3>
        <div class="pir-table-wrap" role="region" tabindex="0" aria-label="PIR communication comparison">
          <table class="pir-table">
            <caption class="sr-only">Communication complexity by number of servers</caption>
            <thead>
              <tr>
                <th scope="col">Servers</th>
                <th scope="col">Scheme</th>
                <th scope="col">Communication</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>1</td>
                <td class="impossible">No non-trivial scheme exists</td>
                <td class="impossible"><code>n</code> bits — download everything</td>
              </tr>
              <tr class="highlight">
                <td>2</td>
                <td>Chor et al. 1995 — basic XOR (this demo)</td>
                <td><code>O(n)</code></td>
              </tr>
              <tr>
                <td>2</td>
                <td>Chor et al. 1995 — covering-codes construction</td>
                <td><code>O(n<sup>1/3</sup>)</code></td>
              </tr>
              <tr>
                <td>2</td>
                <td>Woodruff-Yekhanin 2005 — geometric</td>
                <td><code>O(n<sup>1/3</sup>)</code>, less server work</td>
              </tr>
              <tr>
                <td>2</td>
                <td>Dvir-Gopi — matching vectors and derivatives</td>
                <td><code>n<sup>O(√(log log n / log n))</sup></code></td>
              </tr>
              <tr>
                <td>k</td>
                <td>Ambainis 1997</td>
                <td><code>O(n<sup>1/(2k−1)</sup>)</code></td>
              </tr>
              <tr>
                <td>3</td>
                <td>Efremenko 2009 — matching-vector codes</td>
                <td>sub-polynomial</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="subsection">
        <h3>C3 — Computational PIR (CPIR)</h3>
        <p>
          Computational PIR (CPIR) achieves sub-linear communication with a
          <em>single</em> server by relying on computational hardness assumptions such as
          Learning With Errors (LWE) or the Decisional Diffie-Hellman (DDH) problem.
          A single CPIR server cannot distinguish queries targeting different indices — but
          only assuming it lacks the computational resources to break the underlying
          hardness assumption.
        </p>
        <p>
          IT-PIR requires <em>no computational hardness assumption</em>. Under the protocol's
          non-collusion, identical-database, and uniform-randomness assumptions, a server
          cannot infer the target from its query and response regardless of its computational
          power. That guarantee does not sanitize operational logs: patron identity, network
          addresses, timing, and other application events can still reveal sensitive facts,
          and combining both servers' queries reveals the target.
        </p>
        <p>
          CPIR is attractive when only a single server is available, but the security model
          is weaker: it is only as strong as the underlying hardness assumption holds.
        </p>
      </div>

      <div class="subsection">
        <h3>C4 — Research Systems and Prototypes</h3>
        <ul style="margin:0 0 0 1.5rem;line-height:2.2">
          <li>
            <strong><a href="https://encrypto.de/papers/DHS14.pdf">RAID-PIR (2014)</a>:</strong>
            A multi-server design combining pseudorandomly expanded queries with RAID-inspired
            striping, mirroring, and parity techniques to reduce storage and communication costs.
          </li>
          <li>
            <strong><a href="https://crysp.uwaterloo.ca/software/">Percy++</a>:</strong>
            An open-source C++ library from the University of Waterloo implementing
            information-theoretic and computational PIR protocols for research.
          </li>
          <li>
            <strong><a href="https://www.usenix.org/conference/usenixsecurity21/presentation/kogan">Checklist</a>:</strong>
            A two-server, offline/online PIR system for private blocklist lookups, evaluated
            with Safe Browsing data.
          </li>
        </ul>
      </div>
    </section>
  `;
}

// ================================================================
// SECTION D: The Librarian's Dilemma
// ================================================================
function buildSectionD(): string {
  return `
    <section class="demo-section" id="section-d" aria-labelledby="section-d-heading">
      <p class="section-label">Section D</p>
      <h2 id="section-d-heading">The Librarian's Dilemma</h2>

      <div class="subsection">
        <h3>D1 — The Legal Landscape</h3>
        <p>
          The USA PATRIOT Act (2001) amended two distinct authorities that are often
          conflated. Its <strong>Section 215</strong> amendments broadened the FISA
          business-records process in
          <a href="https://www.govinfo.gov/link/uscode/50/1861">50 U.S.C. § 1861</a>,
          under which the government applied to the Foreign Intelligence Surveillance Court.
          Those amendments expired on March 15, 2020 and were not reauthorized; the statute
          includes a grandfather rule for qualifying investigations concerning conduct before
          expiration. Describing the 2001 version as though it were current law is therefore
          inaccurate.
        </p>
        <p>
          <strong>Section 505</strong> separately expanded National Security Letter (NSL)
          authorities. One of those authorities,
          <a href="https://www.govinfo.gov/link/uscode/18/2709">18 U.S.C. § 2709</a>,
          remains codified and permits the FBI, under its statutory conditions, to demand
          specified subscriber and transactional information without first obtaining a court
          order. The 2005 Library Connection dispute was an NSL seeking subscriber information
          associated with an IP address during a 45-minute window — not a Section 215 order and
          not a demand for circulation records — as the librarians later
          <a href="https://www.govinfo.gov/content/pkg/CHRG-110shrg36642/pdf/CHRG-110shrg36642.pdf">testified to Congress</a>.
        </p>
        <p>
          Library-record confidentiality also varies by jurisdiction. The American Library
          Association maintains
          <a href="https://www.ala.org/advocacy/privacy/lawenforcement/inquiries">guidance for law-enforcement inquiries</a>
          and recommends legal review rather than treating a general summary as advice. This
          demo is not legal advice; a library responding to a current request should consult
          qualified counsel and current law.
        </p>
        <p>
          Cryptographic PIR can complement those protections, but only within its technical
          boundary. If either non-colluding server retains only its valid protocol query and
          response, that material alone does not identify the requested index. PIR does not
          erase patron identity, IP address, timing, application, or circulation logs, and
          disclosure or collusion that brings both query shares together reveals the target.
        </p>
      </div>

      <div class="subsection">
        <h3>D2 — Where IT-PIR Fits</h3>
        <div style="overflow-x:auto" role="region" tabindex="0" aria-label="Privacy approach comparison">
          <table class="comparison-table">
            <caption class="sr-only">Privacy approach comparison</caption>
            <thead>
              <tr>
                <th scope="col">Approach</th>
                <th scope="col">Privacy model</th>
                <th scope="col">Limits</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Legal protection</strong></td>
                <td>Policy-based</td>
                <td>Overridable by court order; relies on institutional compliance</td>
              </tr>
              <tr>
                <td><strong>Anonymization</strong></td>
                <td>Heuristic</td>
                <td>Subject to re-identification attacks; not formally proven</td>
              </tr>
              <tr>
                <td><strong>IT-PIR</strong></td>
                <td>Information-theoretic</td>
                <td>Requires genuinely non-colluding servers; this basic demo uses O(n) communication</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="subsection">
        <h3>D3 — Honest Limitations</h3>
        <ul class="limitations-list" aria-label="Honest limitations of IT-PIR">
          <li>
            <strong>Query only, not borrowing.</strong> IT-PIR protects the catalog lookup.
            It does not protect the physical act of borrowing a book, requesting an
            interlibrary loan, or checking out a physical item — those transactions leave
            records by necessity.
          </li>
          <li>
            <strong>Non-collusion is a real assumption.</strong> If both servers are operated
            by the same institution, share infrastructure, or are jointly subpoenaed, the
            guarantee collapses immediately. The scheme requires genuinely independent
            and adversarially separated servers.
          </li>
          <li>
            <strong>O(n) communication is expensive.</strong> For a catalog of one million
            entries, each query requires transmitting one million bits to each server.
            Practical deployment at scale requires systems engineering (e.g., RAID-PIR)
            beyond this basic scheme.
          </li>
          <li>
            <strong>Metadata is not protected.</strong> IT-PIR hides the queried index, not
            the fact that a query occurred, its timing, its frequency, the patron's IP
            address, or traffic patterns. Traffic analysis can correlate repeated queries
            from the same network over time.
          </li>
        </ul>
      </div>
    </section>
  `;
}

// ================================================================
// EXHIBIT STRIP
// ================================================================
/**
 * The exhibit strip is a jump menu: each link scrolls to its section, whose
 * scroll-margin-top clears the sticky top bar. While the page scrolls, the
 * link of the section being read carries aria-current="true", which the strip
 * underlines in the accent.
 */
function initExhibitStrip(): void {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('.exhibit-strip-item'));
  const targets = links.map((link) => document.getElementById((link.getAttribute('href') ?? '').slice(1)));
  if (links.length === 0 || targets.some((t) => !t)) return;
  const mark = (): void => {
    let current = 0;
    targets.forEach((t, i) => {
      if (t && t.getBoundingClientRect().top <= 120) current = i;
    });
    links.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  };
  mark();
  window.addEventListener('scroll', mark, { passive: true });
  window.addEventListener('resize', mark);
}

// ================================================================
// THEME TOGGLE
// ================================================================
function initThemeToggle(): void {
  const btn = document.getElementById('theme-toggle') as HTMLButtonElement;
  if (!btn) return;

  function applyTheme(theme: string): void {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#f5f0e8' : '#1a1714');
    if (theme === 'dark') {
      btn.textContent = '🌙';
      btn.setAttribute('aria-label', 'Switch to light mode');
    } else {
      btn.textContent = '☀️';
      btn.setAttribute('aria-label', 'Switch to dark mode');
    }
  }

  // Sync button with current theme (set by anti-flash script)
  const currentTheme = document.documentElement.getAttribute('data-theme') ?? 'dark';
  applyTheme(currentTheme);

  btn.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') ?? 'dark';
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });
}

// ================================================================
// CATALOG CARD INTERACTIONS
// ================================================================
function initCatalogCards(): void {
  const grid = document.getElementById('catalog-grid');
  if (!grid) return;

  const cards = Array.from(grid.querySelectorAll<HTMLElement>('.catalog-card'));
  if (cards.length === 0) return;

  // Roving-tabindex position (keyboard focus, distinct from the chosen target).
  let activeIdx = 0;

  function setRoving(i: number): void {
    activeIdx = Math.max(0, Math.min(cards.length - 1, i));
    cards.forEach((c, n) => {
      c.tabIndex = n === activeIdx ? 0 : -1;
    });
  }

  function moveTo(i: number): void {
    setRoving(i);
    cards[activeIdx].focus();
  }

  function selectCard(index: number): void {
    const targetChanged = selectedIndex !== index;
    selectedIndex = index;

    // Section A's two diagrams used to say "wants book #9" and "Query S△{9}"
    // as literals, while the live target is whatever the learner picked. Keep
    // them in step with the selection so the explanation and the run agree.
    syncDiagramTarget(index);

    // Update card highlights / selection state
    cards.forEach((card) => {
      const isSel = card.dataset.index === String(index);
      card.classList.toggle('selected', isSel);
      card.setAttribute('aria-selected', isSel ? 'true' : 'false');
    });

    // Update selected display
    const entry = CATALOG[index];
    const display = document.getElementById('selected-display');
    if (display) {
      display.innerHTML = `
        <div class="sel-info">
          <strong>#${index}</strong> — ${escapeHtml(entry.title)}
          <span style="color:var(--text-muted)"> by ${escapeHtml(entry.author)}</span>
          <code style="margin-left:0.5rem;font-size:0.75rem">${escapeHtml(entry.callNumber)}</code>
        </div>
      `;
    }

    // Enable buttons
    const btnGenerate = document.getElementById('btn-generate') as HTMLButtonElement;
    const btnAgain = document.getElementById('btn-again') as HTMLButtonElement;
    if (btnGenerate) btnGenerate.disabled = false;
    if (btnAgain) btnAgain.disabled = false;

    // Clear previous walkthrough
    clearWalkthrough();
    announce(`Selected book ${index}, ${entry.title}. Ready to query its availability.`);
    setRobustTarget(index);
    if (targetChanged) {
      retireRobustResult('The selected book changed.');
    }
  }

  grid.addEventListener('click', (e) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>('.catalog-card');
    if (!card) return;
    setRoving(cards.indexOf(card));
    const idx = parseInt(card.dataset.index ?? '-1', 10);
    if (idx >= 0) selectCard(idx);
  });

  grid.addEventListener('keydown', (e) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>('.catalog-card');
    if (!card) return;
    const cur = cards.indexOf(card);
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        e.preventDefault();
        moveTo(cur + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        e.preventDefault();
        moveTo(cur - 1);
        break;
      case 'Home':
        e.preventDefault();
        moveTo(0);
        break;
      case 'End':
        e.preventDefault();
        moveTo(cards.length - 1);
        break;
      case 'Enter':
      case ' ': {
        e.preventDefault();
        const idx = parseInt(card.dataset.index ?? '-1', 10);
        if (idx >= 0) selectCard(idx);
        break;
      }
    }
  });

  // Keep the roving tabindex in sync if focus reaches a card another way.
  grid.addEventListener('focusin', (e) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>('.catalog-card');
    if (!card) return;
    const idx = cards.indexOf(card);
    if (idx >= 0 && idx !== activeIdx) setRoving(idx);
  });
}

// ================================================================
// QUERY PANEL
// ================================================================
function initQueryPanel(): void {
  const btnGenerate = document.getElementById('btn-generate') as HTMLButtonElement;
  const btnAgain = document.getElementById('btn-again') as HTMLButtonElement;

  btnGenerate?.addEventListener('click', () => {
    if (selectedIndex !== null && !isRunning) runQuery(selectedIndex);
  });

  btnAgain?.addEventListener('click', () => {
    if (selectedIndex !== null && !isRunning) runQuery(selectedIndex);
  });
}

function clearWalkthrough(): void {
  // Cancel any pending step animations from a previous run
  pendingTimeouts.forEach((id) => clearTimeout(id));
  pendingTimeouts = [];
  // `finish()` rides on the LAST pending timeout, so cancelling them cancels it
  // too. Anything finish() would have reset has to be reset here, or an
  // interrupted run leaves the page permanently mid-run: `isRunning` stays true,
  // both buttons' `!isRunning` guard rejects every click, and the walkthrough
  // stays aria-busy="true" for a run that is never coming.
  isRunning = false;
  const wt = document.getElementById('walkthrough');
  if (wt) {
    wt.innerHTML = '';
    wt.setAttribute('aria-busy', 'false');
  }
  const sv = document.getElementById('server-views');
  if (sv) sv.style.display = 'none';
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function announce(message: string): void {
  const status = document.getElementById('sr-status');
  if (status) status.textContent = message;
}

function runQuery(targetIndex: number): void {
  // clearWalkthrough() resets isRunning, so claim the flag after it, not before.
  clearWalkthrough();
  isRunning = true;

  const result = pirQuery(DB, targetIndex);
  const entry = CATALOG[targetIndex];

  // Step bodies are pre-built trusted HTML; dynamic text is escaped inside each builder.
  const steps: Array<{ title: string; body: string; className?: string }> = [
    {
      title: 'Step 1 — Target selected',
      body: `You want book #${targetIndex} — “${escapeHtml(entry.title)}” by ${escapeHtml(entry.author)}`,
      className: 'result',
    },
    {
      title: 'Step 2 — Random subset S generated',
      body: `S = ${renderSet(result.subsetS)} <span class="muted">(|S| = ${result.subsetS.size})</span>`,
    },
    {
      title: 'Step 3 — Query to Server A',
      body: `Send set <span class="tag tag-a">S</span> = ${renderSet(result.subsetS)}`,
    },
    {
      title: 'Step 4 — Query to Server B',
      body:
        `Send <span class="tag tag-b">S △ {${targetIndex}}</span> = ${renderSet(result.subsetS2, targetIndex)}` +
        `<span class="muted"> — element ${targetIndex} toggled</span>`,
    },
    {
      // Steps 5 and 6 are the SERVERS' computations. They used to be rendered
      // with the target term highlighted, inside panels captioned "Server A
      // cannot distinguish which element of S is the target" — the page drew
      // the distinction it said was impossible. No target is passed now, so
      // there is no highlight to draw.
      title: 'Step 5 — Server A computes',
      body:
        renderXorChain(DB, result.subsetS) +
        `<div class="muted" style="margin-top:0.35rem">Nothing is highlighted here: this is Server A's view, and nothing in it marks the target.</div>`,
      className: 'xor-chain',
    },
    {
      title: 'Step 6 — Server B computes',
      body:
        renderXorChain(DB, result.subsetS2) +
        `<div class="muted" style="margin-top:0.35rem">Server B sees one term more, or one fewer, than A — but not which one.</div>`,
      className: 'xor-chain',
    },
    {
      title: `Step 7 — Patron recovers db[${targetIndex}]`,
      body: renderRecovery(result, targetIndex),
      className: 'result',
    },
    {
      title: 'Step 8 — Privacy proof',
      body: renderPrivacyProof(result, targetIndex),
      className: 'privacy-note',
    },
  ];

  const walkthrough = document.getElementById('walkthrough')!;
  walkthrough.setAttribute('aria-busy', 'true');
  announce(`Running PIR query for book ${targetIndex}, ${entry.title}.`);

  function makeStep(step: { title: string; body: string; className?: string }): HTMLDivElement {
    const div = document.createElement('div');
    div.className = `walk-step${step.className ? ' ' + step.className : ''}`;
    div.innerHTML = `
      <div class="step-title">${escapeHtml(step.title)}</div>
      <div class="step-body">${step.body}</div>
    `;
    return div;
  }

  function finish(): void {
    walkthrough.setAttribute('aria-busy', 'false');
    updateServerViews(result);
    isRunning = false;
    const label = result.recovered ? 'checked out' : 'available';
    announce(
      `Recovered db[${targetIndex}] = ${result.recovered ? 1 : 0}: ${entry.title} is ${label}. ` +
        `Within the modeled protocol, each server saw only a random-looking set and neither query identified the target.`
    );
  }

  // Reduced motion: render everything at once, no staggered animation.
  if (prefersReducedMotion()) {
    steps.forEach((step) => {
      const div = makeStep(step);
      div.classList.add('visible');
      walkthrough.appendChild(div);
    });
    finish();
    return;
  }

  steps.forEach((step, i) => {
    const tid = window.setTimeout(() => {
      const div = makeStep(step);
      walkthrough.appendChild(div);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => div.classList.add('visible'));
      });
      if (i === steps.length - 1) finish();
    }, i * 380);
    pendingTimeouts.push(tid);
  });
}

/**
 * Point Section A's explanatory diagrams at the book the learner actually
 * selected. They shipped with the literal 9 baked into five places while the
 * live target is `selectedIndex`, so a learner who picked #3 read an
 * explanation about a different book than the one they were about to fetch.
 */
function syncDiagramTarget(index: number): void {
  for (const id of ['diag-single-target', 'diag-single-known', 'diag-pir-target']) {
    const node = document.getElementById(id);
    if (node) node.textContent = `#${index}`;
  }
  for (const id of ['diag-pir-sd', 'diag-pir-sd-b']) {
    const node = document.getElementById(id);
    if (node) node.textContent = String(index);
  }
}

/** Render a set as highlighted HTML, optionally emphasizing the target element. */
function renderSet(s: Set<number>, target?: number): string {
  const sorted = [...s].sort((a, b) => a - b);
  if (sorted.length === 0) return '<span class="set">{ ∅ }</span>';
  const els = sorted
    .map((j) => {
      const isTarget = target !== undefined && j === target;
      return `<span class="set-el${isTarget ? ' set-el--target' : ''}">${j}</span>`;
    })
    .join('<span class="set-sep">, </span>');
  return `<span class="set">{ ${els} }</span>`;
}

/**
 * Render the XOR chain as HTML. `target` is optional and MUST be omitted for
 * anything drawn as a server's view — passing it highlights the term a server
 * provably cannot identify.
 */
function renderXorChain(db: boolean[], subset: Set<number>, target?: number): string {
  const sorted = [...subset].sort((a, b) => a - b);
  if (sorted.length === 0) return '<span class="muted">(empty set)</span> = <strong>0</strong>';
  const terms = sorted
    .map((j) => {
      const cls = target !== undefined && j === target ? ' xor-term--target' : '';
      return `<span class="xor-term${cls}">db[${j}]<span class="bit">(${db[j] ? '1' : '0'})</span></span>`;
    })
    .join('<span class="xor-op"> ⊕ </span>');
  const out = xorResponse(db, subset) ? '1' : '0';
  return `${terms} = <strong>${out}</strong>`;
}

function renderRecovery(result: ReturnType<typeof pirQuery>, idx: number): string {
  const ra = result.responseA ? '1' : '0';
  const rb = result.responseB ? '1' : '0';
  const rec = result.recovered ? '1' : '0';
  const direct = result.directBit ? '1' : '0';
  const label = result.recovered ? 'Checked out' : 'Available';
  const badgeClass = result.recovered ? 'checked-out' : 'available';
  // The "matches" verdict is read off result.correct, which pir.ts computed by
  // comparing the protocol output against db[i] read directly. It is not a
  // decoration: a broken protocol makes this line say "DOES NOT MATCH".
  const verdict = result.correct
    ? `matches db[${idx}] = <strong>${direct}</strong> read directly from the database`
    : `<strong>DOES NOT MATCH</strong> db[${idx}] = ${direct} read directly — the protocol is broken`;
  return (
    `<span class="recovery-eq">r<sub>A</sub>(${ra}) <span class="xor-op">⊕</span> ` +
    `r<sub>B</sub>(${rb}) = <strong>${rec}</strong></span>` +
    `<span class="result-badge ${badgeClass}">${label}</span>` +
    `<div class="muted" style="margin-top:0.4rem">Checked: ${verdict}.</div>` +
    `<div class="muted" style="margin-top:0.25rem">The patron reconstructed one database bit ` +
    `from two one-bit replies. This ${result.db.length}-entry round also sent two ` +
    `${result.db.length}-bit query masks: ${2 * result.db.length} query bits + 2 reply bits = ` +
    `${2 * result.db.length + 2} algebraic payload bits before transport overhead. ` +
    `The title, author and call number shown on this page come from the catalog copy already in your browser ` +
    `(<code>catalog.ts</code>) and were never requested from either server — the protocol retrieved ` +
    `<code>db[${idx}]</code>, the checked-out flag, and nothing else.</div>`
  );
}

function renderPrivacyProof(result: ReturnType<typeof pirQuery>, idx: number): string {
  const sStr = formatSet(result.subsetS);
  const s2Str = formatSet(result.subsetS2);
  const n = result.db.length;
  // Derived, not asserted: a valid A view is itself a possible draw for every
  // target; a valid B view toggled at any candidate is also a possible draw.
  // Survivors are the indices that server cannot rule out.
  const candA = consistentTargets(result.subsetS, n, 'A');
  const candB = consistentTargets(result.subsetS2, n, 'B');
  const verdict =
    candA.length === n && candB.length === n
      ? `Both anonymity sets are the whole catalog: neither server can rule out a single book.`
      : `<strong>Anonymity set smaller than the catalog</strong> — one of the servers can rule some books out. ` +
        `That should not happen with this scheme; if you are reading this, the query construction is leaking.`;
  return (
    `<strong>Server A</strong> saw S = <span class="set">${sStr}</span>. ` +
    `Candidate targets consistent with that valid protocol view: ` +
    `<strong>${candA.length} of ${n}</strong>.<br>` +
    `<strong>Server B</strong> saw S△{i} = <span class="set">${s2Str}</span>. ` +
    `Candidate targets consistent with that view: <strong>${candB.length} of ${n}</strong>.<br>` +
    `${verdict} The real target was #${idx} — a fact only you and this page's own bookkeeping hold; ` +
    `it never appears in either server's input.`
  );
}

function updateServerViews(result: ReturnType<typeof pirQuery>): void {
  const sv = document.getElementById('server-views')!;
  sv.style.display = 'grid';

  const svASet = document.getElementById('sv-a-set')!;
  const svBSet = document.getElementById('sv-b-set')!;

  svASet.textContent = `S = ${formatSet(result.subsetS)}`;
  svBSet.textContent = `S△{i} = ${formatSet(result.subsetS2)}`;

  // The two notes used to be fixed sentences asserting indistinguishability.
  // Print the measured anonymity set instead.
  const n = result.db.length;
  const candA = consistentTargets(result.subsetS, n, 'A');
  const candB = consistentTargets(result.subsetS2, n, 'B');
  const noteA = document.getElementById('sv-a-note');
  const noteB = document.getElementById('sv-b-note');
  if (noteA) {
    noteA.textContent =
      `${candA.length} of ${n} books are consistent with this view — checked candidate by candidate, ` +
      `so Server A can rule out ${n - candA.length}.`;
  }
  if (noteB) {
    noteB.textContent =
      `${candB.length} of ${n} books are consistent with this view — Server B can rule out ${n - candB.length}.`;
  }
}

// ================================================================
// UTILITY
// ================================================================
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
    .replace(/\n/g, '<br>');
}

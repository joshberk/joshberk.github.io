---
layout: default
scripts: [network-data, network, network-matrix, relationships, home]
---

{% comment %}
  Home. Styles are in _sass/_home.scss; the network is drawn by
  assets/js/network.js, network-matrix.js and home.js.
  Contact is through LinkedIn; no email address is published (removed 2026-12-29).
  XL-I2P CSET entry removed from the Now list 2026-10-26 after the
  CSET rejection (see Publications, Research, Resume).
  Now section Study 2 figures added 2026-12-16 (totals so far, in
  progress; collection window not named).
  2027 design: the Study 2 refresh replaces its one line in the Now list
  below. Keep that line and the "Updated" line in this exact form; they are
  styled by .now in _sass/_site.scss.
{% endcomment %}

<article>
  <canvas id="net" role="img" aria-label="Illustrative representation of an eepsite relationship graph"></canvas>
  {% include relationship-data.html %}
  <section class="hero">
    <div class="hero-t">
      <p class="kick">PhD Researcher · Threat Hunter</p>
      <h1>I map the <span class="hl">I2P darknet</span> and write up threat investigations, case by case.</h1>
      <p class="lead">I’m Joshua Berkoh, a PhD researcher at the University of Cincinnati and a former security engineering intern. I publish network-measurement research on anonymous overlays and CTI reports mapped to MITRE ATT&amp;CK.</p>
      <p class="acts"><a href="{{ '/research/' | relative_url }}" class="btn btn-p">Read the research</a><a href="{{ '/investigations/' | relative_url }}" class="btn">View investigations</a><a href="{{ '/resume/' | relative_url }}">Resume</a></p>
    </div>
    <div class="hero-n">
      <div class="field">
        {% include relationship-nodes.html tag="a" %}
        <noscript><img class="net-fallback" src="{{ '/assets/images/optimized/network-still.webp' | relative_url }}" alt="Illustrative representation of an eepsite relationship graph" width="1000" height="800"></noscript>
      </div>
      <div class="hero-c">
        <div class="net-ctl" role="group" aria-label="Illustrative graph view controls" hidden>
          <span class="net-seg">
            <button type="button" data-net-view="graph" aria-pressed="true">Graph</button>
            <button type="button" data-net-view="matrix" aria-pressed="false">Matrix</button>
          </span>
          <button type="button" class="net-act" data-net-pause hidden>Pause</button>
          <button type="button" class="net-act" data-net-reset hidden>Reset</button>
          <button type="button" class="net-act net-table-btn" data-net-table aria-label="Table: community densities" aria-expanded="false" aria-controls="matrixTableWrap" hidden><svg class="net-ico" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false"><path d="M2.5 5.5a1.5 1.5 0 0 1 1.5-1.5h12a1.5 1.5 0 0 1 1.5 1.5V8h-15z" fill="currentColor" opacity="0.22"/><rect x="2.5" y="4" width="15" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M2.5 8h15M2.5 12h15M7.5 8v8M12.5 8v8" fill="none" stroke="currentColor" stroke-width="1.4"/></svg><span class="net-lbl">Table</span></button>
        </div>
        <div id="matrixTableWrap" class="mat-wrap" hidden>
          <div class="mat-head">
            <p class="mat-title">Synthetic community densities</p>
            <button type="button" class="mat-close" data-net-table-close aria-label="Close community density table">Close</button>
          </div>
          <div class="tw"><table id="matrixTable"></table></div>
          <div class="mat-probe" role="group" aria-label="Inspect individual 20 by 20 matrix bins">
            <label>Row bin <select id="matBinRow"></select></label>
            <label>Column bin <select id="matBinCol"></select></label>
            <output id="matProbeOut" for="matBinRow matBinCol"></output>
          </div>
        </div>
        <p class="net-readout" id="netReadout" hidden></p>
        <p class="vh" id="netStatus" aria-live="polite"></p>
        <p class="cap">Illustrative representation of an eepsite relationship graph, not study data.</p>
        <p class="ev" aria-live="polite"></p>
        <div class="legend" role="group" aria-label="Documented relationships">
          <button type="button" class="c-i" data-show="investigations" aria-pressed="false"><i></i>Investigations</button>
          <button type="button" class="c-r" data-show="research" aria-pressed="false"><i></i>Research</button>
          <button type="button" class="c-p" data-show="publications" aria-pressed="false"><i></i>Publications</button>
          <button type="button" class="c-a" data-show="about" aria-pressed="false"><i></i>About</button>
        </div>
      </div>
    </div>
  </section>
  <dl class="stats">
    <div>
      <dt>2</dt>
      <dd>IEEE papers accepted in 2026 (iThings, Smart Data)</dd>
    </div>
    <div>
      <dt>1,400</dt>
      <dd>I2P eepsites crawled</dd>
    </div>
    <div>
      <dt>366,304</dt>
      <dd>hyperlinks mapped into a relationship graph</dd>
    </div>
    <div>
      <dt>Open data</dt>
      <dd>Validation dataset on <a href="https://doi.org/10.21227/rkan-zq07">IEEE DataPort</a></dd>
    </div>
  </dl>
  <div class="duo">
    <section class="feat">
      <p class="kick">Featured Research</p>
      <h2>Measuring the I2P hidden-service ecosystem</h2>
      <figure>
        {% include picture.html src="/assets/images/eepsite-graph-dark.png" webp="/assets/images/optimized/eepsite-graph-dark.webp" alt="Illustrative representation of an eepsite relationship graph" width="1672" height="940" %}
        <figcaption>Illustrative representation of an eepsite relationship graph, not study data.</figcaption>
      </figure>
      <p class="rd">A three-study, cross-layer measurement program using a directed multiplex graph framework. Study 1 is complete; Study 2 is underway.</p>
      <p><a href="{{ '/research/' | relative_url }}">Read about the research<span class="ar"> →</span></a></p>
    </section>
    <section class="cases">
      <p class="kick">Latest Investigations</p>
      <h2>Case files</h2>
      <ol>
        <li><a href="{{ '/investigations/flare-darkroom/initial-access-credential-exposure/' | relative_url }}"><strong>Inside Flare Darkroom</strong><span class="sub">Initial access brokers to cross-forum intel · 3-part series</span><span class="m">CASE-2026-001 · Aug 2026 · Simulated</span></a></li>
        <li><a href="{{ '/investigations/solvi-systems/' | relative_url }}"><strong>Solvi Systems</strong><span class="sub">ICS supply-chain intrusion · 8 ATT&amp;CK techniques</span><span class="m">CASE-2026-003 · Jun 2026 · Simulated</span></a></li>
        <li><a href="{{ '/investigations/inside-encryptodera/' | relative_url }}"><strong>Inside Encryptodera</strong><span class="sub">Insider threat to AD ransomware · 8 ATT&amp;CK techniques</span><span class="m">CASE-2026-002 · Jun 2026 · Simulated</span></a></li>
      </ol>
      <p><a href="{{ '/investigations/' | relative_url }}">All investigations<span class="ar"> →</span></a></p>
    </section>
  </div>
  <section class="areas">
    <div class="areas-h">
      <p class="kick">What I Do</p>
      <h2>Three areas, one method: collect, pivot, map, write it up.</h2>
    </div>
    <div class="band" aria-hidden="true"></div>
    <div class="three">
      <div data-hi="0" class="t0">
        <h3>Anonymity-network research</h3>
        <p>Measuring how I2P hidden services link, churn and cluster, using crawling and graph analysis that others can reproduce.</p>
        <p><a href="{{ '/research/' | relative_url }}">Research<span class="ar"> →</span></a></p>
      </div>
      <div data-hi="1" class="t1">
        <h3>Threat investigations &amp; CTI</h3>
        <p>Working intrusion scenarios end to end: scoping, IOC pivoting, timeline reconstruction and ATT&amp;CK mapping, written as finished reports.</p>
        <p><a href="{{ '/investigations/' | relative_url }}">Case files<span class="ar"> →</span></a></p>
      </div>
      <div data-hi="2" class="t2">
        <h3>Threat hunting &amp; detection</h3>
        <p>KQL and Splunk hunting from SOC work, and a detection-engineering study turning investigation findings into tested rules.</p>
        <p><a href="{{ '/about/' | relative_url }}">Background<span class="ar"> →</span></a></p>
      </div>
    </div>
  </section>
  <div class="who">
    <section class="me">
      <div class="me-p">
        {% include picture.html src="/assets/images/joshua_berkoh.jpg" webp="/assets/images/optimized/joshua_berkoh.webp" alt="Joshua Berkoh" class="photo" width="900" height="1350" %}
      </div>
      <div class="me-t">
        <h2>About me</h2>
        <p class="rd big">SOC analyst turned researcher. I started in incident triage, did security engineering, and now study how anonymous networks are structured.</p>
        <dl class="yrs">
          <div>
            <dt>2024 –</dt>
            <dd>PhD researcher, University of Cincinnati</dd>
          </div>
          <div>
            <dt>2023</dt>
            <dd>Security Engineer Intern</dd>
          </div>
          <div>
            <dt>2021 – 22</dt>
            <dd>SOC Analyst, Virtual Infosec Africa</dd>
          </div>
        </dl>
        <p><a href="{{ '/about/' | relative_url }}">More about me<span class="ar"> →</span></a></p>
      </div>
    </section>
    <section class="now">
        <div class="rd-section-head"><h3>Now</h3><span class="rd-muted">Updated Dec 2026</span></div>
        <ul class="rd-now">
          <li><span>I2P Study 2: eepsite churn and link-graph change<br><span class="rd-muted">Collecting now, so far: 35,360 eepsites tracked, 87,555 pages fetched, 2,342,736 hyperlinks mapped, 3,207,855 network observations</span></span><span class="rd-status">In progress</span></li>
          <li><span>Valdoria Votes, Part 2</span><span class="rd-status">Writing</span></li>
          <li><span>Practical Detection Engineering study</span><span class="rd-status">Studying</span></li>
        </ul>
    </section>
  </div>
  <section class="hire">
    <p class="kick">Hiring</p>
    <h2>Hiring for detection engineering, CTI, threat hunting or security research?</h2>
    <p class="rd big">I’m open to internships and full-time roles.</p>
    <p class="acts"><a href="https://linkedin.com/in/joshfiifi" rel="me" class="btn btn-p">LinkedIn</a></p>
  </section>
</article>

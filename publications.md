---
layout: default
title: "Publications & Technical Writing"
permalink: /publications/
scripts: [network-data, network, relationships, explorer]
---

{% comment %}
  Publications redesign (2026-10-26), designer layout in site colours.
  Open items: malware-lab month ([Month 2026] in the mock).
  XL-I2P CSET entry, Google Scholar / ORCID lines, and the DOI /
  BibTeX placeholder lines were removed 2026-10-26 (Scholar, ORCID,
  paper DOIs and BibTeX to be added when DJ Breezy supplies them).
  Paper titles follow the mock, except Chrono-GINE, which uses its full
  title (2026-12-14) to match the resume.
{% endcomment %}

<article>
  <header class="nh">
    <div class="nh-t">
      <p class="kick">Publications</p>
      <h1>Papers, data and writing</h1>
      <p class="rd big">Peer-reviewed work first, then the datasets and code behind it, then technical write-ups. Investigation reports have their own page.</p>
    </div>
    {% include network-banner.html community=2 %}
  </header>
  <div class="cat">
    <div>
      <section class="sec ">
        <div class="sec-h">
          <h2>Papers</h2>
          <p class="yy">2026</p>
        </div>
        <div class="sec-b">
          <ol class="cites">
            <li class="cite"><div class="cs">
                <span class="st st-published">Published</span></div>
              <div>
                <h3>Benchmarking Privacy Nudge Design Across 14 Digital Platforms: A Validated Instrument and Classroom Framework for Cybersecurity and IT Education</h3>
                <p>Conference paper · Third author · Nov 2026.</p>
              </div>
              <p class="ca"><a href="https://doi.org/10.1145/3857770.3858251" rel="noopener noreferrer">10.1145/3857770.3858251</a></p>
            </li>
            <li class="cite"><div class="cs">
                <span class="st st-accepted">Accepted</span></div>
              <div>
                <h3>A Behavioral Temporal Graph Neural Network Framework for Detecting Botnets</h3>
                <p>Conference paper · Second author · IEEE International Conference on Internet of Things (iThings), 2026.</p>
              </div>
            </li>
            <li class="cite"><div class="cs">
                <span class="st st-accepted">Accepted</span></div>
              <div>
                <h3>Chrono-GINE: A Chronological Edge-Aware Graph Isomorphism Network for Self-Supervised I2P Network Behavior Modeling</h3>
                <p>Conference paper · Last author · IEEE International Conference on Smart Data, 2026.</p>
              </div>
            </li>
          </ol>
        </div>
      </section>
      <section class="sec ">
        <div class="sec-h">
          <h2>Datasets &amp; code</h2>
        </div>
        <div class="sec-b">
          <ol class="cites">
            <li class="cite"><div class="cs"></div>
              <div>
                <h3>I2P crawler validation dataset</h3>
                <p>IEEE DataPort · Study 1 · 1,400 eepsites, 366,304 hyperlinks</p>
              </div>
              <p class="ca"><a href="https://doi.org/10.21227/rkan-zq07" rel="noopener noreferrer">10.21227/rkan-zq07</a></p>
            </li>
            <li class="cite"><div class="cs"></div>
              <div>
                <h3>I2P crawler and analysis code</h3>
                <p>GitHub · Study 2</p>
              </div>
              <p class="ca"><a href="https://github.com/joshberk" rel="me">github.com/joshberk</a></p>
            </li>
          </ol>
        </div>
      </section>
      <section class="sec ">
        <div class="sec-h">
          <h2>Technical writing</h2>
        </div>
        <div class="sec-b">
          <ol class="cites">
            <li class="cite"><div class="cs"></div>
              <div>
                <h3><a href="{{ '/research/malware-reversing-lab/' | relative_url }}">Building a malware reversing lab on Proxmox</a></h3>
                <p>Lab write-up · [Month 2026]</p>
              </div>
            </li>
            <li class="cite"><div class="cs"></div>
              <div>
                <h3><a href="{{ '/investigations/' | relative_url }}">Investigation reports</a></h3>
                <p>6 reports across 4 simulated cases · Jun – Aug 2026</p>
              </div>
              <p class="ca"><a href="{{ '/investigations/' | relative_url }}">Case files<span class="ar"> →</span></a></p>
            </li>
          </ol>
        </div>
      </section>
    </div>
    <aside>
      <section>
        <h3>At a glance</h3>
        <p class="sr"><span>Published papers</span><strong>1</strong></p>
        <p class="sr"><span>Accepted papers</span><strong>2</strong></p>
        <p class="sr"><span>Open datasets</span><strong>1</strong></p>
      </section>
      <section>
        <h3>Scholarly profiles</h3>
        <p><a href="https://doi.org/10.21227/rkan-zq07">IEEE DataPort</a></p>
      </section>
    </aside>
  </div>
  <section class="blk ex">
    <h2 class="vh">Documented relationships</h2>
    {% include relationship-explorer.html view="p" %}
  </section>
</article>

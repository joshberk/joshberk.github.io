---
layout: default
title: "Research"
permalink: /research/
manuscripts:
  - title: "A Behavioral Temporal Graph Neural Network Framework for Detecting Botnets"
    authorship: "Second author"
    status: "Accepted"
    venue: "IEEE iThings 2026"
  - title: "Chrono-GINE: A Chronological Edge-Aware Graph Isomorphism Network for Self-Supervised I2P Network Behavior Modeling"
    authorship: "Last author"
    status: "Accepted"
    venue: "2026 IEEE International Conference on Smart Data"
scripts: [network-data, network, relationships, explorer]
---

{% comment %}
  Research redesign (2026-10-26), designer layout in site colours.
  Open items: Study 2 expected completion, Study 3 planned start.
  XL-I2P CSET entries removed from the Study 1 card and Papers list
  2026-10-26 after the CSET rejection.
  Advisor, dates and Study 1 figures are as in the mock / current site.
{% endcomment %}

<article>
  <header class="nh">
    <div class="nh-t">
      <p class="kick">PhD Research · University of Cincinnati</p>
      <h1>Measuring the I2P hidden-service ecosystem</h1>
      <p class="rd big">How do I2P eepsites link to each other, how fast do they appear and disappear, and do the answers hold on Tor and Freenet? I answer these with application-layer crawling and a directed multiplex graph that joins network-layer and application-layer views of the same network.</p>
      <p class="by"><span>Advisor: Dr. Jacques Bou Abdo</span><span>2024 – present</span><span>Dissertation expected Apr 2028</span></p>
    </div>
    {% include network-banner.html community=0 %}
  </header>
  <section class="blk">
    <h2>Three studies</h2>
    <ol class="prog3">
      <li class="s0"><div class="stn" aria-hidden="true">
          <i style="--p:100"></i></div>
        <p class="sn"><b>Study 1</b><span class="st st-complete">Complete</span></p>
        <h3>Crawler coverage and resilience</h3>
        <p class="rd q">Can an application-layer crawler find and keep up with I2P hidden services, and how much does it miss?</p>
        <dl>
          <div>
            <dt>Crawled</dt>
            <dd><strong>1,400 eepsites</strong></dd>
          </div>
          <div>
            <dt>Extracted</dt>
            <dd><strong>366,304 hyperlinks</strong></dd>
          </div>
          <div>
            <dt>Data</dt>
            <dd><a href="https://doi.org/10.21227/rkan-zq07">IEEE DataPort, DOI</a></dd>
          </div>
        </dl>
      </li>
      <li class="s1"><div class="stn" aria-hidden="true">
          <i style="--p:45"></i></div>
        <p class="sn"><b>Study 2</b><span class="st st-in-progress">In progress</span></p>
        <h3>Eepsite churn and link-graph change</h3>
        <p class="rd q">How quickly do eepsites appear, vanish and rewire, and what does that say about the ecosystem’s stability?</p>
        <dl>
          <div>
            <dt>Code</dt>
            <dd><a href="https://github.com/joshberk/XL-I2P-Study2">GitHub repository</a></dd>
          </div>
          <div>
            <dt>Target</dt>
            <dd>[Expected completion]</dd>
          </div>
        </dl>
      </li>
      <li class="s2"><div class="stn" aria-hidden="true">
          <i style="--p:0"></i></div>
        <p class="sn"><b>Study 3</b><span class="st st-planned">Planned</span></p>
        <h3>Generalizing to Tor and Freenet</h3>
        <p class="rd q">Do the same collection methods and graph findings carry over to other anonymity networks?</p>
        <dl>
          <div>
            <dt>Start</dt>
            <dd>[Planned start]</dd>
          </div>
        </dl>
      </li>
    </ol>
  </section>
  <section class="blk ex">
    <h2 class="vh">Documented relationships</h2>
    {% include relationship-explorer.html view="r" %}
  </section>
  <figure class="plate">
    <div>
      {% include picture.html src="/assets/images/eepsite-graph-light.png" webp="/assets/images/optimized/eepsite-graph-light.webp" alt="Illustrative representation of an eepsite relationship graph, showing clusters, hubs, and isolated sites" width="1672" height="941" %}
    </div>
    <figcaption><strong>Fig. 01.</strong> This is an illustrative eepsite relationship graph, not Study 1 data. It shows clusters, hubs, and isolated sites in a hidden-service ecosystem.</figcaption>
  </figure>
  <section class="blk how">
    <h2>How the work is done</h2>
    <div class="how-g">
      <div class="how-l">
        <div>
          <h3>Collection</h3>
          <p class="rd">Application-layer crawling of eepsites, with coverage checked against a validation set.</p>
        </div>
        <div>
          <h3>Analysis</h3>
          <p class="rd">A directed multiplex graph joins application-layer hyperlinks with network-layer relationships between the same sites.</p>
        </div>
        <div>
          <h3>Reproducibility</h3>
          <p class="rd">Datasets go to IEEE DataPort and code to GitHub, so results can be checked and rerun.</p>
        </div>
      </div>
      <aside class="mnote">
        <p><strong>Research ethics.</strong> This work measures structure, not people. It does not identify or attribute real-world actors, and operational details that could aid abuse are left out of public write-ups.</p>
      </aside>
    </div>
  </section>
  <section class="blk">
    <h2>Papers from this work</h2>
    <ol class="cites">
      <li class="cite"><div class="cs">
          <span class="st st-accepted">Accepted</span></div>
        <div>
          <h3>Chrono-GINE: Chronological Edge-Aware GIN for I2P Behavior Modeling</h3>
          <p>IEEE Intl. Conf. on Smart Data 2026 · Last author</p>
        </div>
      </li>
      <li class="cite"><div class="cs">
          <span class="st st-accepted">Accepted</span></div>
        <div>
          <h3>A Behavioral Temporal Graph Neural Network Framework for Detecting Botnets</h3>
          <p>IEEE iThings 2026 · Second author</p>
        </div>
      </li>
    </ol>
    <p><a href="{{ '/publications/' | relative_url }}">All publications<span class="ar"> →</span></a></p>
  </section>
  <section class="blk lab">
    <div>
      <p class="kick">Lab Build</p>
      <h2>Building a malware reversing lab on Proxmox</h2>
      <p class="rd big">The isolated analysis environment behind the investigations, written up so others can build it.</p>
    </div>
    <p><a href="{{ '/research/malware-reversing-lab/' | relative_url }}" class="btn">Read the write-up</a></p>
  </section>
</article>

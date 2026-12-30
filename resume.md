---
layout: default
title: Resume
permalink: /resume/
description: "Resume of Joshua Offe Berkoh — cyber threat intelligence, threat investigations, threat hunting, and dark-web intelligence research, presented as a native, readable CV."
---

{% comment %}
  Resume redesign, implemented from the designer's PNG + HTML mockup.
  Layout, type scale, spacing, radii and structure follow the mockup;
  colours follow this site's own system (cream / paper / ink / brick-red
  accent via the --bg / --paper / --line / --accent tokens in style.scss),
  NOT the mockup's grey-green page or teal accent. The global site header
  and footer from default.html are reused, so the mockup's header is not
  duplicated here.
  Content follows the new design only (2026-10-26 clarification: if
  the new design does not include it, it is not included here):
  Email address removed 2026-12-29; no
  [co-authors] / [exact title] placeholders, no
  extra Study 2 bullet, and no Valdoria note beyond the design's two
  selected investigations. XL-I2P CSET entry removed 2026-10-26
  after the CSET rejection.
{% endcomment %}

<article>
  <header class="cvh">
    <p class="kick">Resume · Updated Oct 2026</p>
    <h1>Joshua Offe Berkoh</h1>
    <p class="rd xl">Cyber Threat Intelligence &amp; Threat Hunting · PhD Researcher, I2P Network Measurement</p>
    <p class="contacts"><span>Cincinnati, OH</span><a href="https://linkedin.com/in/joshfiifi" rel="me">linkedin.com/in/joshfiifi</a><a href="https://github.com/joshberk" rel="me">github.com/joshberk</a><a href="{{ '/' | relative_url }}">joshuaberkoh.engineer</a></p>
  </header>
  <div class="cvb">
    <section class="sec rs ">
      <div class="sec-h">
        <h2 id="rr-sum">Summary</h2>
      </div>
      <div class="sec-b">
        <p class="rd big">Cybersecurity professional and PhD researcher who measures the I2P anonymous network and publishes scenario-based threat investigations mapped to MITRE ATT&amp;CK. Background in SOC monitoring and incident triage, and in security engineering at Intuit. Two IEEE papers accepted in 2026.</p>
      </div>
    </section>
    <section class="sec rs ">
      <div class="sec-h">
        <h2 id="rr-exp">Experience</h2>
      </div>
      <div class="sec-b">
        <div class="job">
          <h3>PhD Researcher <span>· University of Cincinnati</span></h3>
          <p class="mm">2024 – Present</p>
          <ul>
            <li>Design and operate a Python-based collection and analysis framework for studying hidden services within the I2P anonymity network.</li>
            <li>Collect and structure application-layer observations from eepsite crawls and related network observations using MariaDB and reproducible pipelines.</li>
            <li>Analyze hidden-service connectivity, infrastructure relationships, and ecosystem behavior through graph-based workflows.</li>
            <li>Frame the work as dark-web intelligence research focused on infrastructure and ecosystem measurement, not real-world adversary attribution.</li>
          </ul>
        </div>
        <div class="job">
          <h3>Security Engineer Intern <span>· Intuit Inc., San Diego, CA</span></h3>
          <p class="mm">Jun – Sep 2023</p>
          <ul>
            <li>Consolidated security repositories into red-team toolsets, improving operational efficiency by 20%.</li>
            <li>Automated code-based compliance validation through Tox integration, reducing manual review effort by 30%.</li>
            <li>Resolved compliance-related security issues before deployment, contributing to remediation of 70% of identified vulnerabilities.</li>
            <li>Collaborated with cross-functional teams to improve security controls, deployment readiness, and control validation workflows.</li>
          </ul>
        </div>
        <div class="job">
          <h3>Adjunct Instructor <span>· University of Cincinnati</span></h3>
          <p class="mm">Jan – Apr 2023</p>
          <ul>
            <li>Delivered hands-on cybersecurity learning activities focused on practical security concepts, applied investigation, and problem solving.</li>
            <li>Improved student performance by 15% through applied exercises, structured feedback, and technical mentoring.</li>
          </ul>
        </div>
        <div class="job">
          <h3>Threat Analysis, Detection and Mitigation <span>· University of Cincinnati</span></h3>
          <p class="mm">Jan – Apr 2023</p>
          <ul>
            <li>Researched APT tactics, techniques, procedures, and defensive countermeasures.</li>
            <li>Applied behavioral analytics and threat intelligence concepts to support detection and mitigation planning.</li>
          </ul>
        </div>
        <div class="job">
          <h3>SOC Analyst <span>· Virtual Infosec Africa, Accra, Ghana</span></h3>
          <p class="mm">Oct 2021 – Jun 2022</p>
          <ul>
            <li>Monitored and analyzed network activity supporting a 95% intrusion detection rate for a major financial institution.</li>
            <li>Investigated security events and supported incident response activities, reducing response times by 30%.</li>
            <li>Assisted with deployment and operation of SOC security solutions that contributed to a 20% reduction in cybersecurity incidents.</li>
          </ul>
        </div>
      </div>
    </section>
    <section class="sec rs ">
      <div class="sec-h">
        <h2 id="rr-pub">Publications &amp; Data</h2>
      </div>
      <div class="sec-b">
        <ol class="cites">
          <li class="cite"><div class="cs">
              <span class="st st-published">Published</span></div>
            <p class="rd"><strong>Benchmarking Privacy Nudge Design Across 14 Digital Platforms: A Validated Instrument and Classroom Framework for Cybersecurity and IT Education.</strong> Conference paper, 2026. Third author. <a href="https://doi.org/10.1145/3857770.3858251">doi.org/10.1145/3857770.3858251</a></p>
          </li>
          <li class="cite"><div class="cs">
              <span class="st st-accepted">Accepted</span></div>
            <p class="rd"><strong>A Behavioral Temporal Graph Neural Network Framework for Detecting Botnets.</strong> <em>IEEE iThings</em>, 2026. Second author.</p>
          </li>
          <li class="cite"><div class="cs">
              <span class="st st-accepted">Accepted</span></div>
            <p class="rd"><strong>Chrono-GINE: A Chronological Edge-Aware Graph Isomorphism Network for Self-Supervised I2P Network Behavior Modeling.</strong> <em>IEEE Smart Data</em>, 2026. Last author.</p>
          </li>
          <li class="cite"><div class="cs">
              <span class="st st-dataset">Dataset</span></div>
            <p class="rd">I2P crawler validation dataset. <em>IEEE DataPort</em>. <a href="https://doi.org/10.21227/rkan-zq07">doi.org/10.21227/rkan-zq07</a></p>
          </li>
        </ol>
      </div>
    </section>
    <section class="sec rs ">
      <div class="sec-h">
        <h2 id="rr-inv">Selected Investigations</h2>
      </div>
      <div class="sec-b">
        <p>Simulated intrusion scenarios worked end to end on KC7 Cyber and written up as CTI reports. <a href="{{ '/investigations/' | relative_url }}">Full reports →</a></p>
        <div class="tw" tabindex="0" role="region" aria-label="Selected Investigations"><table class="rr-table">
          <thead>
          <tr>
          <th scope="col">Case</th>
          <th scope="col">Scenario</th>
          <th scope="col">Scope</th>
          <th scope="col" class="rr-num">ATT&amp;CK</th>
          </tr>
          </thead>
          <tbody>
          <tr>
          <td><a href="{{ '/investigations/solvi-systems/' | relative_url }}">Solvi Systems</a></td>
          <td>ICS supply-chain intrusion</td>
          <td class="rr-muted">470 C2 connections · 38 endpoints</td>
          <td class="rr-num">8</td>
          </tr>
          <tr>
          <td><a href="{{ '/investigations/inside-encryptodera/' | relative_url }}">Inside Encryptodera</a></td>
          <td>Insider threat, 27-day exfiltration</td>
          <td class="rr-muted">306 endpoints</td>
          <td class="rr-num">8</td>
          </tr>
          </tbody>
          </table></div>
      </div>
    </section>
    <section class="sec rs ">
      <div class="sec-h">
        <h2 id="rr-edu">Education</h2>
      </div>
      <div class="sec-b">
        <div class="g2">
          <div>
            <p><strong>PhD, Information Technology</strong></p>
            <p>University of Cincinnati · Cybersecurity</p>
            <p>Expected Spring 2028</p>
          </div>
          <div>
            <p><strong>MS, Information Technology</strong></p>
            <p>University of Cincinnati</p>
            <p>Aug 2024</p>
          </div>
        </div>
      </div>
    </section>
    <section class="sec rs ">
      <div class="sec-h">
        <h2 id="rr-skl">Skills</h2>
      </div>
      <div class="sec-b">
        <div class="g2">
          <div>
            <p><strong>Detection &amp; SIEM</strong></p>
            <p>Splunk, KQL, Azure Data Explorer</p>
          </div>
          <div>
            <p><strong>Network &amp; offensive</strong></p>
            <p>Wireshark, Burp Suite, Nmap, Metasploit, Nessus</p>
          </div>
          <div>
            <p><strong>Code &amp; data</strong></p>
            <p>Python, SQL, MariaDB, graph analysis</p>
          </div>
          <div>
            <p><strong>Platforms</strong></p>
            <p>Docker, Kali Linux, AWS</p>
          </div>
          <div>
            <p><strong>Methods</strong></p>
            <p>MITRE ATT&amp;CK mapping, OSINT, IOC pivoting, threat hunting</p>
          </div>
        </div>
      </div>
    </section>
    <section class="sec rs ">
      <div class="sec-h">
        <h2 id="rr-rec">Recognition</h2>
      </div>
      <div class="sec-b">
        <ul class="pl">
          <li>Bugcrowd Hall of Fame, 7 programs (2021)</li>
          <li>TraceLabs OSINT CTF player &amp; judge (2021–22)</li>
          <li>Hacker101, MetaCTF, AppSec challenges (2021–present)</li>
        </ul>
      </div>
    </section>
    <section class="sec rs ">
      <div class="sec-h">
        <h2 id="rr-com">Community</h2>
      </div>
      <div class="sec-b">
        <ul class="pl">
          <li>AWS Community Builder, Security</li>
          <li>OWASP Cincinnati, Bugbash mentor</li>
          <li>ISC2 examination developer</li>
        </ul>
      </div>
    </section>
    <section class="sec rs ">
      <div class="sec-h">
        <h2 id="rr-now">Currently learning</h2>
      </div>
      <div class="sec-b">
        <ul class="pl">
          <li>Practical Detection Engineering</li>
          <li>KC7 analyst modules</li>
        </ul>
      </div>
    </section>
  </div>
</article>

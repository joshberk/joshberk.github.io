---
layout: default
title: "About"
permalink: /about/
---

{% comment %}
  About & Contact redesign (2026-10-26), designer layout in site colours.
  This page now carries the contact panel too, matching the designer's
  "About and contact" page. The site's separate /contact/ page and its
  nav link were removed 2026-10-26; contact now lives on this page's
  panel below.
  Email joshuaberkoh19@gmail.com added 2026-10-26 from the INL resume PDF.
  Reply time "2 working days" kept from the mock with brackets removed
  2026-12-14; confirm it is accurate.
  Photo uses the site's existing /assets/images/joshua_berkoh.jpg.
{% endcomment %}

<article>
  <header class="abt">
    <div class="abt-p">
      {% include picture.html src="/assets/images/joshua_berkoh.jpg" webp="/assets/images/optimized/joshua_berkoh.webp" alt="Joshua Berkoh" class="photo" width="900" height="1350" %}
    </div>
    <div class="abt-t">
      <p class="kick">About</p>
      <h1>I’m Joshua Offe Berkoh.</h1>
      <p class="rd xl">I started in a SOC in Accra, triaging alerts and working incidents. That led to security engineering, and then to a PhD at the University of Cincinnati, where I measure how the I2P anonymous network is structured and how it changes.</p>
      <p class="rd big">Outside the dissertation I work intrusion scenarios end to end and write them up as CTI reports, so my research and my analyst work keep each other honest.</p>
      <p class="by"><span>Cincinnati, OH</span><span>Open to internships and full-time roles</span></p>
    </div>
  </header>
  <div class="cv2">
    <section>
      <h2>Path so far</h2>
      <ol class="chron">
        <li><span class="mm">Apr 2028</span><span><strong>PhD, Information Technology</strong> (expected) · University of Cincinnati</span></li>
        <li><span class="mm">2026</span><span><strong>Two IEEE papers accepted</strong> · iThings and Smart Data</span></li>
        <li><span class="mm">2024 – now</span><span><strong>PhD researcher</strong> · I2P hidden-service measurement, University of Cincinnati</span></li>
        <li><span class="mm">Aug 2024</span><span><strong>MS, Information Technology</strong> · University of Cincinnati</span></li>
        <li><span class="mm">2023</span><span><strong>Security Engineer Intern</strong> · San Diego</span></li>
        <li><span class="mm">2023</span><span><strong>Adjunct Instructor</strong> · University of Cincinnati</span></li>
        <li><span class="mm">2021 – 22</span><span><strong>SOC Analyst</strong> · Virtual Infosec Africa, Accra</span></li>
        <li><span class="mm">2021</span><span><strong>Bugcrowd Hall of Fame</strong> · 7 programs; TraceLabs OSINT CTF player, later judge</span></li>
      </ol>
      <p><a href="{{ '/resume/' | relative_url }}">Full resume<span class="ar"> →</span></a></p>
    </section>
    <section>
      <h2>Community</h2>
      <div class="com">
        <div>
          <h3>AWS Community Builder</h3>
          <p>Security category</p>
        </div>
        <div>
          <h3>OWASP Cincinnati</h3>
          <p>Bugbash mentor</p>
        </div>
        <div>
          <h3>ISC2</h3>
          <p>Examination developer</p>
        </div>
        <div>
          <h3>TraceLabs</h3>
          <p>OSINT CTF for missing persons</p>
        </div>
      </div>
    </section>
  </div>
  <section class="contact" id="contact">
    <div>
      <p class="kick">Contact</p>
      <h2>Let’s talk about detection engineering, threat hunting, CTI or security research roles.</h2>
      <p class="rd big">Email is the fastest way to reach me. I usually reply within 2 working days.</p>
      <p class="acts"><a href="mailto:joshuaberkoh19@gmail.com" class="btn btn-p">joshuaberkoh19@gmail.com</a><a href="https://linkedin.com/in/joshfiifi" rel="me" class="btn">LinkedIn</a><a href="https://github.com/joshberk" rel="me" class="btn">GitHub</a></p>
    </div>
    <div>
      <h3>Hiring? Start here</h3>
      <ul class="start">
        <li><a href="{{ '/research/' | relative_url }}">1. I2P research</a><span>Depth: a multi-year measurement program</span></li>
        <li><a href="{{ '/investigations/' | relative_url }}">2. Case files</a><span>Analyst work: pivots, timelines, ATT&amp;CK</span></li>
        <li><a href="{{ '/publications/' | relative_url }}">3. Publications</a><span>Peer-reviewed papers and open data</span></li>
        <li><a href="{{ '/resume/' | relative_url }}">4. Resume</a><span>Everything on one page</span></li>
      </ul>
    </div>
  </section>
</article>

---
layout: default
title: "Investigations"
permalink: /investigations/
redirect_from:
  - /blog/
  - /blog/index.html
scripts: [network-data, network, cases]
---

{% comment %}
  Case files. The list, filter counts and previews are generated from
  _data/cases.yml, _data/investigation_sources.yml and the reports themselves.
  Behaviour: assets/js/cases.js.
{% endcomment %}

<article>
  <header class="nh">
    <div class="nh-t">
      <p class="kick">Case Files</p>
      <h1>Threat investigations</h1>
      <p class="rd big">Intrusion scenarios from KC7 Cyber and Flare Darkroom, worked end to end and written up as finished CTI reports: scope, pivots, timeline, ATT&amp;CK mapping and findings.</p>
      <p class="by"><a href="https://kc7cyber.com/profile/dd63b85e" target="_blank" rel="noopener noreferrer">My KC7 profile<span class="ar"> →</span></a><a href="https://flare.io" target="_blank" rel="noopener noreferrer">Flare Darkroom<span class="ar"> →</span></a></p>
    </div>
    {% include network-banner.html community=1 %}
  </header>
  <div class="tools">
    <div class="filters" role="group" aria-label="Filter investigations by source" data-filter-group="source">
      <button type="button" value="all" aria-pressed="true">All sources · {{ site.data.cases | size }}</button>
      {%- for source in site.data.investigation_sources -%}
        {%- assign in_source = site.data.cases | where: "source", source.id -%}
        {%- if in_source.size > 0 -%}
        <button type="button" value="{{ source.id }}" aria-pressed="false">{{ source.name | escape }} · {{ in_source.size }}</button>
        {%- endif -%}
      {%- endfor %}
    </div>
    <p class="note">Every case is a simulated training environment, not a client incident. “ATT&amp;CK techniques” counts the distinct MITRE ATT&amp;CK techniques mapped in each report.</p>
  </div>
  <div id="investigation-list" class="desk5">
    {%- for case in site.data.cases -%}
    <article data-source="{{ case.source }}">
      <h2><button type="button" class="pk" aria-expanded="{% if forloop.first %}true{% else %}false{% endif %}" aria-controls="case-{{ forloop.index }}"><span class="mm">{{ case.id }} · {{ case.date }}</span><span class="pk-h">{{ case.title | escape }}</span><span class="pk-s">{{ case.sector | escape }}</span><span class="st st-{{ case.status_kind }}">{{ case.status | escape }}</span></button></h2>
      <div class="pane" id="case-{{ forloop.index }}">
        <p class="rd big">{{ case.summary | escape }}</p>
        <p class="tags">{% for tag in case.tags %}<span>{{ tag | escape }}</span>{% endfor %}</p>
        <p><a href="{{ case.url | relative_url }}" class="btn btn-p">{{ case.cta | escape }}<span class="ar"> →</span></a></p>
        {%- if case.parts -%}
        <ol class="parts">{% for part in case.parts %}<li><a href="{{ part.url | relative_url }}">{{ part.title | escape }}</a><span class="mm">{{ part.time }}</span></li>{% endfor %}</ol>
        {%- endif -%}
        {%- if case.preview -%}{%- include case-preview.html url=case.url -%}{%- endif -%}
      </div>
    </article>
    {%- endfor -%}
  </div>
</article>

# SPII 2A: Reference model for: Landscape of Open Science infrastructures

Feedback and issue tracker for SPII deliverable 2A, Landscape of Open Science infrastructures, part of the [SPII overview](https://surf-ori.github.io/spii-overview/).

Open an issue to propose a correction, flag a gap, or suggest an addition. See the [way of working](https://surf-ori.github.io/spii-overview/#way-of-working) for how a curator reviews issues and records the outcome (accepted, rejected, or already covered) directly on the issue.

## Research landscape taxonomy (draft 0.1)

[`taxonomy/research-landscape.jsonld`](taxonomy/research-landscape.jsonld) ([preview](https://surf-ori.github.io/spii-2a-landscape-researcher-journey/taxonomy/)) is the research landscape on which SPII maps infrastructures, as a SKOS taxonomy in JSON-LD:

- **MaLDReTH stages.** The 12 stages of the [MaLDReTH](https://www.rd-alliance.org/groups/mapping-the-landscape-of-digital-research-tools-ii-maldreth-ii/) research data lifecycle (RDA, 2024), notations M01–M12. Their definitions are verbatim from Deliverable 1 (CC BY 4.0). The collection `repeating-cycle` holds Collect, Process, Analyse and Store, which "may be a repeating cycle".
- **SPII additions.** Six activities beyond the data lifecycle that SPII's landscape already had (S1–S6), with SPII draft definitions.
- **GORC perspective.** Per concept, in `dct:audience`: researcher-facing and/or enabling.
  - These are the two categories of the Services & Tools element in the [GORC International Model v1.1](https://zenodo.org/records/14062994) (doi:10.15497/RDA00119): "Services and Tools for direct research tasks" and "Services and Tools that enable workflows and middleware". Each perspective concept carries its category in `spii:gorcCategory`.
  - The GORC/MaLDReTH task force uses the same split.
- **Icons.** Per concept, inline in `spii:iconSvg` (20 × 20, stroke in `currentColor`) and as a file in `taxonomy/icons/`.
- **Tool categories.** Per MaLDReTH stage, its tool categories as `skos:narrower` concepts (`cat-<PRISM id>`, notation e.g. M04.1), each with its description (`skos:definition`) and example tools (`skos:example`). They come from the PRISM API (MaLDReTH II), retrieved 2026-11-30: 32 categories, 72 tools; the raw data is in `taxonomy/prism-categories.json`. PRISM is live data, so refresh this file when PRISM changes.
- **Mapping.** A mapping from the twelve activities the SPII tools used before (`skos:exactMatch`, `broadMatch`, `narrowMatch`).

The [Principles Alignment Assessment Tool](https://surf-ori.github.io/spii-1b-principles-alignment-tool/) reads this file from GitHub Pages: a change here shows up in the tool. It uses each concept's `skos:prefLabel`, `skos:definition`, `skos:notation`, `dct:audience` and `spii:iconSvg`, and the collections `maldreth-lifecycle`, `beyond-the-data-lifecycle` and `repeating-cycle`. If you change an icon, change both `spii:iconSvg` and the file in `taxonomy/icons/`. Keep concept ids (the part after `#`) stable, because saved data refers to them.

# Poll metadata available from DR

Checked on 2026-11-30 using the repository's Nix shell. This is a live-source inspection of one poll, not a reconstruction of historical publication or revision availability.

## Publication and survey identity

The [DR poll-list endpoint](https://www.dr.dk/nyheder/politik/meningsmaalinger/api/opinionPollData) returns survey-level `id`, `validFromDate`, `DRPublishDate`, `DRGenerateDate`, `headline` and `isElection`. The existing adapter retains the display date but drops the survey ID and publication timestamp.

The [detail for survey 226](https://www.dr.dk/nyheder/politik/meningsmaalinger/api/opinionPollData?id=226) also contains those fields, a description and `surveyDataPoints`. Each data point has its own ID, `surveyId`, party ID, segment, percentage and mandates. Preserve the survey identity separately from party-row identity.

For this sample, the provider reports:

| Field | Value |
| --- | --- |
| `validFromDate` | `2026-10-07T22:00:00.000Z` |
| `DRPublishDate` | `2026-10-08T03:00:00.000Z` |
| `DRGenerateDate` | `2026-10-06T08:46:18.511Z` |

The first timestamp falls on October 8 in Europe/Copenhagen. Taking its UTC date prefix gives October 7. Convert timestamps to the chosen calendar zone before constructing daily batches. The generation timestamp is not interchangeable with publication or first-seen time.

## Fieldwork and the denominator

The detail description reports fieldwork from September 29 through October 6, 2026. It distinguishes 2,051 completed adult interviews from 1,654 respondents who stated a party choice. It also says the question covers ballot-eligible parties. These facts come from the [sample detail](https://www.dr.dk/nyheder/politik/meningsmaalinger/api/opinionPollData?id=226).

Store total interviews and the relevant party-choice count separately. Match a proportion's sample-size proxy to its denominator; neither count is automatically an effective independent sample size. Retain the raw description and parser version, because these facts are prose rather than structured fieldwork fields in this response.

Publication occurs two calendar days after fieldwork ends in this example. The poll also aggregates several fieldwork days. A release-day observation approximation therefore needs an actual lag experiment, not merely a timestamp column.

## Implications for the average

A metadata-preserving DR adapter can recover more than the current normalized rows contain. Preserve publication time and stable IDs, parse fieldwork and counts with explicit provenance, and add local first-seen times from ingestion onward. Audit other descriptions before treating this example's wording as a general parser contract.

Use a common, declared reporting universe. Do not invent a positive Other category outside a poll's ballot-eligible question universe. Include a residual category only when it represents a measured or documented part of the modeled composition. Quarantine incompatible universes until their relationship has an explicit observation model.

`DRPublishDate` is provider-reported publication metadata. Today's response does not prove what the endpoint contained at that historical instant. Reconstructed publication-based backtests remain distinct from operational first-seen replay and require a revision policy.

## Reproduce the inspection

From the repository root:

```sh
nix develop -c curl --fail --silent --show-error 'https://www.dr.dk/nyheder/politik/meningsmaalinger/api/opinionPollData' -o /tmp/dr-poll-list.json
nix develop -c curl --fail --silent --show-error 'https://www.dr.dk/nyheder/politik/meningsmaalinger/api/opinionPollData?id=226' -o /tmp/dr-poll-detail.json
```

The inspected response hashes, before any parsing, were:

- List SHA-256: `17dd66b2b16fec91f3c7d3ada8d433a84554e0b2eca72d56c2978b49593bb662`.
- Detail SHA-256: `4c89f565191311fe44e4b2a76b4a9ec1ec616f18da7dd86600122bb6add0923b`.

These hashes identify the inspected bytes. They do not make a mutable endpoint an archive.

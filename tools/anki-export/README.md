# Anki static export

Mathua can create an Anki text import file from the Exports section of Study
tools. The export kind is `anki_tsv` and the download filename is
`mathua-anki.tsv`.

The file has three tab-separated fields per row: front, back and tags. It uses
aggregate progress and static concept metadata only. It does not include lesson
prose, expected answers, attempt history, private model history or review
scheduling.

Generate it from Study tools → Exports → Request Anki TSV, or through
`POST /api/exports` with `{"kind":"anki_tsv"}` and download the completed
export. The Anki desktop app is not bundled with Mathua.

Import the file into Anki as text with tab separators. This is a one-way static
export. Anki scheduling does not sync back into Mathua. Mathua keeps FSRS-6
concept review, the two-miss remedial queue and the passive history log as the
source of truth.

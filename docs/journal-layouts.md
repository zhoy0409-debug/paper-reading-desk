# Cross-journal PDF validation

## Switching panels in 0.4.25

On the same Windows PC in Edge, we uploaded the 60-page reference version of PMID 42248891, opened every panel in Figures 1 through 4, then opened Figure 5. Its first image took 23.6 seconds to appear on 0.4.24 and 3.2 seconds on 0.4.25. The earlier version continued rasterizing panels after the reader left them. The new version checks the selection before rasterizing and skipped 61 obsolete requests during this run. These timings apply to this sequence on the test machine.

The journal PDF for PMID 42248891 stores `AÎ²` and `5Ã—FAD` in its metadata. The printed title uses `Aβ` and `5×FAD`. The reader accepts a decoding correction only when the full corrected title occurs on the first page. Both uploaded editions matched the printed title. We also exported Figures 4B and 5C from the journal edition and checked each slide's image, edited explanation, source page, and title in the PPTX.

## Windows update check for 0.4.24

We opened the same local address in two Edge tabs. After the server switched releases, the second tab still opened the cached 0.4.23 entry page. With the 0.4.24 server it opened the new page even when both files had the same modification time. Restarting preserves the original language and port. This release uses the same PDF reading bundle as the 0.4.23 upload audit below.

## Upload results for 0.4.23

The 48 PDFs from 38 journals contain 720 pages. With the same files uploaded through the browser, 0.4.22 stopped early on nine PDFs and indexed text on 665 pages. Version 0.4.23 reached all 720 pages. A separate 83-page layout test checked 2,340 consecutive records, two encodings of a two-column page, a sidebar headed References and a jump from section 2 to section 4. [Per-PDF comparison](journal-layouts-0.4.23.csv) · [File fingerprints and publisher sources](../tests/fixtures/journal-layouts.json)

Opening all 258 main figures from the sidebar revealed matching printed title openings and visible explanations. All 251 independently located images passed the page and crop checks, and all 245 independently located captions opened on the expected page. Across 257 figures, 500 extracted body passages cited the selected number and could be located and highlighted on their printed pages. The seaborn software paper has a caption for Figure 1 and no numbered reference to it in the body.

Both editions of PMID 42248891 contain seven main figures and 99 panels each. All 198 panel selections displayed a quotation from the respective figure caption. We also clicked one prespecified element per main figure in each edition and checked all 14 explanations. All 28 source links from the captions and body passages opened a matching highlighted line. In panel 3C of the early edition, the lettering cannot reliably distinguish two readings. The reader flags that label and shows the printed panel caption. [Artwork and caption pages in both editions](#pmid-42248891)

For a separate reading-order check, we selected three phrases down each column on one page of four journal PDFs. All 24 appeared in left-column-then-right-column order after upload. We also compared the images actually displayed for PMID 42248891 with independently rendered PDF pages. Each of the 14 displayed images matched its own figure most closely among the seven candidates in that edition.

## Upload results for 0.4.15

The corpus contains 46 public PDFs from 38 journals. It includes 35 papers in the initial set, nine additional papers from other issues or journals, and two controls with no numbered figures. It covers English, Portuguese, French and Chinese publications, including research articles, reviews, case reports, software papers, data articles and model descriptions. Both reader versions opened the same files through the web upload control. The audit selected each indexed main figure and opened **Read explanation**. [Per-paper results](journal-layouts-0.4.15.csv) · [Corpus and publisher sources](../tests/fixtures/journal-layouts.json)

| Check | 0.4.14 | 0.4.15 |
| --- | ---: | ---: |
| Main figure numbers found | 244/244 | 244/244 |
| Printed title openings matched | 244/244 | 244/244 |
| Visible reading matched the selected source | 244/244 | 244/244 |
| Caption page matched | 231/231 | 231/231 |
| Artwork page matched | 237/237 | 237/237 |
| Crop met both overlap thresholds | 216/237 | 237/237 |
| Repeated entries | 0 | 0 |
| Unexpected main figure numbers | 0 | 0 |

**How to read the counts.** The reference is the publisher's numbering of the main figures. Title and reading checks look for a distinctive opening from the source, normally its first 24 normalized letters or digits. The reading has to be visible after the click. Page and crop checks include only cases with an independent reference. A passing crop is on the correct page, covers at least 88% of the reference ink bounds, and has at least 49% of its area within those bounds. The audit revisited the 12 page fallbacks and nine crop mismatches from the previous release using the same references and thresholds.

**Body passages and map links.** The reader identified 446 body quotations for 238 figures. Each quotation cited the target figure, appeared in full on the stated page, and led to a highlighted PDF line. Passages citing several figures carry a shared-reference label.

- The reported Neuron paper opened Figure 3 on PDF page 6 and its caption on page 7. Figure 4 in the skeletal chemokine review opened the SDF-1/CXCR4 diagram on page 7. For both papers the test followed the caption, body passage, map objective and result back to a highlighted source line. [Neuron paper](https://pubmed.ncbi.nlm.nih.gov/40233748/) · [Skeletal chemokine review](https://doi.org/10.3389/fendo.2025.1667440)
- Two side-by-side charts from DenseNet and Stochastic Depth received 160 clicks at independent PDF coordinates. Each click checked the explanation for the selected axis, group name, legend entry or symbol at fit, zoom, edited crop and zoomed crop. The maximum edge offsets were 1.89 and 1.75 CSS pixels, respectively.

## PMID 42248891

The previous reader opened the correct artwork for two of seven figures in the 21-page journal PDF. Its 42-page scan also ended before the first legend in the 60-page early edition. In 0.4.19 we uploaded both publisher PDFs, selected each figure, opened its explanation and compared the displayed pixels against all seven publisher images. All 14 selections matched the correct image. All 42 body quotations in the two runs linked to the corresponding printed lines. [Publisher's article](https://www.nature.com/articles/s41467-026-74037-5) · [Early edition](https://www.nature.com/articles/s41467-026-74037-5_reference.pdf)

| PDF pages for Figures 1–7 | Journal PDF | Early PDF |
| --- | --- | --- |
| Artwork | 3, 5, 7, 8, 10, 11, 13 | 54, 55, 56, 57, 58, 59, 60 |
| Start of the caption | 4, 6, 7, 9, 10, 12, 14 | 47, 48, 49, 49, 50, 51, 52 |

Version 0.4.20 also opens the lettered panels inside these seven figures. In figure order the printed ranges are **A–V, A–K, A–H, A–O, A–M, A–K and A–S**, for 99 panels in each PDF. We opened all 198 close-ups and checked the displayed images. For each edition we also tested 99 printed letters and 107 points inside the artwork against independent publisher images. The early edition puts a banner across part of the first row. The reader can use the underlying PDF image to locate its letters and still display the publisher’s page. Figure 4J spans two rows beside smaller plots. We checked that its close-up includes the lower right micrograph and excludes the neighbouring panel letters.

## Examples

- A PeerJ forest study prints the number and title together without punctuation. All seven figures appeared in the index. [Paper](https://doi.org/10.7717/peerj.18176)
- A French paper lists its legends on page 9 and prints Figures 1–4 on pages 12, 13, 13 and 14. Selecting a figure opens its illustrated page. [Paper](https://doi.org/10.11604/pamj.2024.49.67.43551)
- A Chinese physics paper pairs Chinese and English captions on pages 6 and 7. Each figure receives one entry. [Paper](https://doi.org/10.7498/aps.73.20241026)

A four-page raster-only derivative of the software paper was checked separately for source-page access. It is excluded from the corpus counts. Scans support opening pages and manually selecting a region.

**Reproduce or extend the audit.** The manifest pins each public PDF by SHA-256 and records the publisher's figures, title openings and independent page or artwork locations. Add new layouts or failures there with their source references. The browser audit requires Node.js and Playwright; these are developer dependencies. The Pages release also runs small, deterministic layout regressions.

```sh
python scripts/fetch-layout-corpus.py PATH_TO_PDF_CACHE
node tests/journal-corpus.cjs https://zhoy0409-debug.github.io/paper-reading-desk/read/ PATH_TO_PDF_CACHE results.json
```

Append one or more corpus IDs to run a subset. Add `--strict` to return a failing exit code for any missed reference check. The default audit records all differences and fails on browser or input errors.

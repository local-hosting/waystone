# National provider coverage benchmarks

Reference rates for **national fixed broadband market share** (and related coverage) for key providers. Used for SAM/addressable context when we don’t have geography-specific penetration data.

**Data file:** `geo-pipeline/ingest/fcc/provider-benchmarks.json` (update periodically; sources in the file).

## Subscription vs coverage (internet, not stores)

- **Subscription (penetration):** “What share of *existing* fixed broadband *customers* in this geography are major-provider group?”  
  - **Source:** Form 477 / BDC **subscription** data (connections by tract and provider).  
  - **What we calculate:** `penetration-by-zip.json` — major-provider group % of subs per ZIP (and could add county from same tract data). Used for SAM (addressable = non–major-provider group).

- **Coverage (availability):** “Where does each provider *offer* internet service?” (homes passed, blocks served).  
  - **Source:** FCC National Broadband Map **availability** data (which providers offer service in which census blocks), not Form 477.  
  - **What we have today:** We do **not** have a pipeline that ingests NBM availability and outputs “Provider A coverage %” or “Provider E coverage %” by ZIP/county/DMA. So we **cannot** currently calculate geography-level **internet coverage** by provider.

**To calculate provider internet coverage (availability)** we would need: NBM availability downloads (by state or nationwide) → which providers serve which blocks → aggregate to ZIP/county/DMA (e.g. % of households in geography where Incumbent is available). That’s a separate pipeline from the subscription (penetration) sync.

**Summary — what we can calculate today (internet, not stores):**

| Metric | We have? | Source | Output |
|--------|----------|--------|--------|
| **Subscription share** (major-provider group % of subs) by ZIP | Yes | Form 477/BDC tract → `penetration-by-zip.json` | SAM, addressable share |
| **Subscription share by county** | Yes | Same tract data → `penetration-by-county.json` (county FIPS = tract first 5 digits) | Analytics, DMA rollups |
| **Coverage/availability** (where Incumbent/Provider E/etc. *offer* service) by geography | No | Would need NBM availability data | Would need new pipeline |

## Key providers (national share, ~2024)

| Provider | Est. national share | Subscribers / coverage | Notes |
|----------|---------------------|-------------------------|--------|
| **Provider A (incumbent cable)** | ~20% | ~30M subs, ~58M homes passed | Largest cable; 41 states. Post-Provider D merger share will rise. |
| **Provider B** | ~19% | ~23M subs | With Provider A, ~80% of cable broadband. |
| **Provider C** | ~22% | ~27M subs, ~17M fiber locations | Largest fiber footprint. |
| **Provider D** | ~6% | ~5.5M subs | Cable; Provider A–Provider D merger pending. **major-provider group combined ~26%.**
| **Provider E** | ~10% | ~12.3M subs, ~15M homes passed | Fiber in 9 states + DC. |
| **Provider F** | ~1.5% | ~1.6M locations | Fiber overbuilder. |
| **Provider G** | ~5% | ~5.7M fiber locations | Fiber in rural/suburban. |
| **Provider H (FWA)** | ~3% | — | Fixed wireless; fast growth. |

- **US fixed broadband households:** ~122M.
- **Cable** still ~62% of residential subscriptions; **fiber** ~25% of fixed connections and growing.
- **Addressable for non-incumbent, non–Provider D:** ~70–74% nationally (100% minus combined major-provider group ~26–30%). Use `SAM_ADDRESSABLE_PCT=74` in the IKEA report when no penetration-by-ZIP file exists.

## Sources

- IDC, US Consumer Fixed Broadband Market Shares 2024  
- Provider A / Provider B / Provider E investor relations  
- FCC BDC, Cartesian fiber builds (May 2025)  
- Fiber Broadband Association, North American FTTH 2025  
- Merger filings (Provider A–Provider D)

## State, DMA, and county level

**County-level data we have:**

- **`data/counties/all.json`** — County boundaries (GeoJSON) with **`fips`** (5-digit county FIPS) and **`dmaSlug`** (Nielsen DMA). Used for venue→DMA assignment and DMA boundary building.
- **`data/counties/migration.json`** — County-level **migration** (Census B07003): `fips`, `dmaSlug`, `migrationScore`, `pop`, `rate`, `inbound`. Used in opportunity scoring (mover signal).

**County-level provider subscription (we have it):**

- **`geo-pipeline/ingest/fcc/fixed/by-county/penetration.json`** — major-provider group subscription share per county (5-digit FIPS). Built by the same run as by-zip (`yarn sync:fcc-penetration` or `yarn sync:bdc-penetration`). Format: `{ [countyFips]: { majorProviderPct, addressablePct } }`. County FIPS = first 5 digits of tract FIPS.

**Who uses which provider where (full picture):**

- **`geo-pipeline/ingest/fcc/fixed/by-zip/provider-share.json`** — Share of fixed broadband connections by ISP per ZCTA: `{ [zcta5]: { incumbent, provider_d, provider_b, provider_c, provider_d, provider_e, provider_f, provider_g, other } }` (percentages). Built by the same sync; source is Form 477/BDC tract CSV with provider names.
- **`geo-pipeline/ingest/fcc/fixed/by-county/provider-share.json`** — Same by county (5-digit FIPS). Use for DMA rollups or county-level competitive view.

**Divides between fixed-line, satellite, and mobile:**

- **`geo-pipeline/ingest/fcc/fixed/by-zip/internet-type.json`** — Share of connections by internet type per ZCTA: `{ [zcta5]: { fixed, satellite, mobile } }` (percentages). Built by the same sync. If the tract CSV has a **technology/type** column, real splits are computed; otherwise all connections are treated as fixed (fixed=100). Mobile and satellite data in the BDC fixed subscription file may be limited; full mobile/satellite coverage may require separate FCC datasets (see `geo-pipeline/ingest/fcc/mobile/` and `geo-pipeline/ingest/fcc/satellite/` placeholders).
- **`geo-pipeline/ingest/fcc/fixed/by-county/internet-type.json`** — Same by county (5-digit FIPS).

**State- or DMA-level provider share:** No state/DMA benchmark files yet. Could be derived from penetration-by-ZIP (ZIP→state, ZIP→DMA from venue isochrones) or from NBM “By State” downloads.

## Use in reports

- **IKEA report:** When using the national benchmark for SAM, the footnote can cite “major-provider group ~26–30% (see `docs/provider-coverage-benchmarks.md`).”
- **Scripts:** Read `geo-pipeline/ingest/fcc/provider-benchmarks.json` if you need to display or compare provider shares in any generated report.

# ROSE-Nav

[Project website](https://kante2.github.io/ROSE_Nav/) · [Interim paper (PDF)](https://kante2.github.io/ROSE_Nav/assets/ROSE-Nav.pdf?v=interim-1) · [Explore ROSE-Nav Data](https://kante2.github.io/ROSE_Nav/rose-nav-data/) · [Dataset files](https://github.com/kante2/rose-nav-data)

A robot asked to find the bedside table closest to a window needs to see both objects and establish their spatial relationship. A viewpoint that reveals a large unexplored area can still leave one of them occluded.

ROSE-Nav combines exploration of unknown space with additional views of objects mentioned in the instruction. A room–viewpoint–object scene graph stores visual evidence, and each object’s observation history identifies sides that warrant another look. The planner uses room relevance to weight visible frontiers and object footprints, samples complementary viewpoints, and orders them into a route.

## Interim results

[Table 1](https://kante2.github.io/ROSE_Nav/#results) compares SysNav, Frontier, + Room, + Object and ROSE-Nav in two Unity homes. Each home has 10 queries per task. The table below gives ROSE-Nav’s mean and sample standard deviation across queries.

| Home | Q1 · Counting accuracy | Q2 · Object-finding success | Q3 · Instruction-following success |
| --- | ---: | ---: | ---: |
| Home Building 1 | 90.8 ± 21.7% | 89.0 ± 19.1% | 78.0 ± 28.6% |
| Home Building 2 | 96.0 ± 8.4% | 82.0 ± 33.3% | 92.0 ± 14.0% |

Section 5.2 describes five seeds per query (1,500 trials). The reported Table 1 values match the [public data at revision 26e1f4c](https://github.com/kante2/rose-nav-data/tree/26e1f4cc080b1b39ba095c3cc35d3a5e5c17531f) with 1,075 matched trials. The original queries used seeds 0–4 and the added queries used seeds 3 and 4. Use question weighting, Near success and height-aware coverage to reproduce the table.

## Parameter sensitivity

The [ROSE-Nav R2 study](https://kante2.github.io/ROSE_Nav/rose-nav-data/sensitivity.html) varies object weight, room weight, viewing history angle and grid resolution one at a time. It includes 240 separate trials across ten settings, 12 queries and seeds 3 and 4. The [object weight comparison](https://kante2.github.io/ROSE_Nav/rose-nav-data/sensitivity.html?factor=lambda) covers λ = 3, 5, 7 and 10. The [grid comparison](https://kante2.github.io/ROSE_Nav/rose-nav-data/sensitivity.html?factor=grid) reuses the original 24 baseline trials. These results are separate from Table 1 and the five-policy benchmark.

## Evaluation data

<!-- dataset:start -->

The [interactive dataset](https://kante2.github.io/ROSE_Nav/rose-nav-data/) covers 5 policies on 60 queries across 2 simulated homes. All 1,500 scored trials have matching queries and seeds across all 5 policies.

<!-- dataset:end -->

[Download CSV files](https://kante2.github.io/ROSE_Nav/rose-nav-data/#data) · [Compare policies](https://kante2.github.io/ROSE_Nav/rose-nav-data/#results) · [Replay trajectories](https://kante2.github.io/ROSE_Nav/rose-nav-data/#replay)

## Updating the data site

Publish the reviewed static files to [rose-nav-data/main](https://github.com/kante2/rose-nav-data). This project serves the same release at [the project data URL](https://kante2.github.io/ROSE_Nav/rose-nav-data/) through a Git submodule.

[Update ROSE-Nav Data](https://github.com/kante2/ROSE_Nav/actions/workflows/update-data.yml) checks for new releases every 15 minutes and on pushes to this project's `main`. Choose **Run workflow** on `main` to refresh immediately. The workflow validates the public CSV files against the interactive report, updates the submodule and public trial counts together, and requests a Pages build if needed. The paper’s results stay fixed when the dataset changes.

For a local checkout, run `git pull --ff-only` followed by `git submodule update --init --checkout`. Run `python3 .github/update_data.py` to check the totals for the pinned release.

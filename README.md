# ROSE-Nav

[Project website](https://kante2.github.io/ROSE_Nav/) · [Paper (PDF)](https://kante2.github.io/ROSE_Nav/assets/ROSE-Nav.pdf?v=20261224-eq24) · [Explore ROSE-Nav Data](https://kante2.github.io/ROSE_Nav/rose-nav-data/) · [Dataset files](https://github.com/kante2/rose-nav-data)

A robot asked to find the bedside table closest to a window needs to see both objects and establish their spatial relationship. A viewpoint that reveals a large unexplored area can still leave one of them occluded.

ROSE-Nav combines exploration of unknown space with additional views of objects mentioned in the instruction. A room–viewpoint–object scene graph stores visual evidence, and each object’s observation history identifies sides that warrant another look. The planner uses room relevance to weight visible frontiers and object footprints, samples complementary viewpoints, and orders them into a route.

## Results

[Table 1](https://kante2.github.io/ROSE_Nav/#results) compares SysNav, Frontier, + Room, + Object and ROSE-Nav in two Unity homes. Each policy ran the same 60 queries with five seeds per query, for 1,500 trials in total. The table gives ROSE-Nav’s mean and sample standard deviation across the ten queries for each task and home, after averaging over seeds.

| Home | Q1 · Counting accuracy | Q2 · Object-finding success | Q3 · Instruction-following success |
| --- | ---: | ---: | ---: |
| Home Building 1 | 88.0 ± 25.3% | 86.0 ± 16.5% | 80.0 ± 24.9% |
| Home Building 2 | 96.0 ± 8.4% | 82.0 ± 27.4% | 92.0 ± 14.0% |

ROSE-Nav scored higher than SysNav in five of six task–home comparisons. All six paired 95% bootstrap confidence intervals for the differences included zero ([Table 3](https://kante2.github.io/ROSE_Nav/assets/ROSE-Nav.pdf?v=20261224-eq24#page=9)).

To reproduce [Table 1](https://kante2.github.io/ROSE_Nav/assets/ROSE-Nav.pdf?v=20261224-eq24#page=7), use the [data for this paper](https://github.com/kante2/rose-nav-data/tree/c6139b6522c9d63a3227b1589c5bff5b9e23546e) with equal query weights, Near success and height-aware coverage. Appendix B describes the pilot screening and query selection.

## Parameter sensitivity

The [ROSE-Nav study](https://kante2.github.io/ROSE_Nav/rose-nav-data/sensitivity.html) varies object weight, room weight, viewing history angle and grid resolution one at a time. It includes 240 separate trials across ten settings, 12 queries and seeds 3 and 4. The [object weight comparison](https://kante2.github.io/ROSE_Nav/rose-nav-data/sensitivity.html?factor=lambda) covers λ = 3, 5, 7 and 10. The [grid comparison](https://kante2.github.io/ROSE_Nav/rose-nav-data/sensitivity.html?factor=grid) reuses the original 24 baseline trials. These results are separate from Table 1 and the five-policy benchmark.

## Evaluation data

<!-- dataset:start -->

The [interactive dataset](https://kante2.github.io/ROSE_Nav/rose-nav-data/) covers 5 policies on 60 queries across 2 simulated homes. All 1,500 scored trials have matching queries and seeds across all 5 policies.

<!-- dataset:end -->

[Download CSV files](https://kante2.github.io/ROSE_Nav/rose-nav-data/#data) · [Compare policies](https://kante2.github.io/ROSE_Nav/rose-nav-data/#results) · [Replay trajectories](https://kante2.github.io/ROSE_Nav/rose-nav-data/#replay)

## Updating the data site

Publish the reviewed static files to [rose-nav-data/main](https://github.com/kante2/rose-nav-data). This project serves the same release at [the project data URL](https://kante2.github.io/ROSE_Nav/rose-nav-data/) through a Git submodule.

[Update ROSE-Nav Data](https://github.com/kante2/ROSE_Nav/actions/workflows/update-data.yml) checks for new releases every 15 minutes and on pushes to this project's `main`. Choose **Run workflow** on `main` to refresh immediately. The workflow validates the public CSV files against the interactive report, updates the submodule and public trial counts together, and requests a Pages build if needed. The paper’s results stay fixed when the dataset changes.

For a local checkout, run `git pull --ff-only` followed by `git submodule update --init --checkout`. Run `python3 .github/update_data.py` to check the totals for the pinned release.

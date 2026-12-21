# ROSE_Nav

[Project website](https://kante2.github.io/ROSE_Nav/) · [Explore ROSE-Nav Data](https://kante2.github.io/ROSE_Nav/rose-nav-data/) · [Dataset files](https://github.com/kante2/rose-nav-data)

A robot asked to find the bedside table closest to a window needs to see both objects and establish their spatial relationship. A viewpoint that reveals a large unexplored area can still leave one of them occluded.

ROSE-Nav combines exploration of unknown space with additional views of objects mentioned in the instruction. A room–viewpoint–object scene graph stores visual evidence, and each object’s observation history identifies sides that warrant another look. The planner uses room relevance to weight visible frontiers and object footprints, samples complementary viewpoints, and orders them into a route.

## Evaluation data

<!-- dataset:start -->

The [interactive dataset](https://kante2.github.io/ROSE_Nav/rose-nav-data/) covers an extended evaluation of 5 policies on 60 queries across 2 simulated homes. It includes 1,090 scored trials, of which 1,075 share the same query and seed across all 5 policies.

<!-- dataset:end -->

The [project page](https://kante2.github.io/ROSE_Nav/#results) reports the earlier 30-query ablation study.

[Download CSV files](https://kante2.github.io/ROSE_Nav/rose-nav-data/#data) · [Compare policies](https://kante2.github.io/ROSE_Nav/rose-nav-data/#results) · [Replay trajectories](https://kante2.github.io/ROSE_Nav/rose-nav-data/#replay)

## Updating the data site

Publish the reviewed static files to [rose-nav-data/main](https://github.com/kante2/rose-nav-data). This project serves the same release at [the project data URL](https://kante2.github.io/ROSE_Nav/rose-nav-data/) through a Git submodule.

[Update ROSE-Nav Data](https://github.com/kante2/ROSE_Nav/actions/workflows/update-data.yml) checks for new releases every 15 minutes and on pushes to this project's `main`. Choose **Run workflow** on `main` to refresh immediately. The workflow validates the public CSV files against the interactive report, updates the submodule and extended evaluation counts together, and requests a Pages build if needed. The 30-query study stays fixed.

For a local checkout, run `git pull --ff-only` followed by `git submodule update --init --checkout`. Run `python3 .github/update_data.py` to check the totals for the pinned release.

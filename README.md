# ROSE_Nav

[Project website](https://kante2.github.io/ROSE_Nav/) · [Explore ROSE-Nav Data](https://kante2.github.io/ROSE_Nav/rose-nav-data/) · [Dataset files](./rose-nav-data/)

A robot asked to find the bedside table closest to a window needs to see both objects and establish their spatial relationship. A viewpoint that reveals a large unexplored area can still leave one of them occluded.

ROSE-Nav combines exploration of unknown space with additional views of objects mentioned in the instruction. A room–viewpoint–object scene graph stores visual evidence, and each object’s observation history identifies sides that warrant another look. The planner uses room relevance to weight visible frontiers and object footprints, samples complementary viewpoints, and orders them into a route.

## Evaluation data

The [interactive dataset](https://kante2.github.io/ROSE_Nav/rose-nav-data/) covers an extended evaluation of five policies on 58 queries across two simulated homes. It includes 1,084 scored trials, of which 1,065 share the same conditions across all five policies. The [project page](https://kante2.github.io/ROSE_Nav/#results) reports the earlier 30-query ablation study.

[Download CSV files](https://kante2.github.io/ROSE_Nav/rose-nav-data/#data) · [Compare policies](https://kante2.github.io/ROSE_Nav/rose-nav-data/#results) · [Replay trajectories](https://kante2.github.io/ROSE_Nav/rose-nav-data/#replay)

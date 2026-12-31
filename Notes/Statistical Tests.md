---
status: solid
created: 2025-10-27
modified: 2026-04-15
---
#Math 
[How to choose a statistical test](https://www.statsols.com/articles/types-of-statistical-tests)

## Quick Decision Tree
```mermaid
flowchart TD
  START["Compare Group Means"] --> G{"How many groups?"}
  G -->|"2 groups"| P2{"Same subjects (paired)?"}
  P2 -->|"Yes"| N2P{"Differences normal?"}
  N2P -->|"Yes"| PT["Paired t-test"]
  N2P -->|"No"| WX["Wilcoxon Signed-Rank"]
  P2 -->|"No"| N2U{"Groups normal?"}
  N2U -->|"No"| MW["Mann-Whitney U"]
  N2U -->|"Yes"| EV{"Equal variance?"}
  EV -->|"Yes"| UT["Unpaired Student t-test"]
  EV -->|"No"| WT["Welch's t-test"]
  G -->|"3+ groups"| P3{"Same subjects (repeated)?"}
  P3 -->|"Yes"| N3R{"Normal + sphericity?"}
  N3R -->|"Yes"| RMAN["Repeated-Measures ANOVA"]
  N3R -->|"No"| FR["Friedman Test"]
  P3 -->|"No"| N3I{"Groups normal?"}
  N3I -->|"Yes"| AN["One-Way ANOVA"]
  N3I -->|"No"| KW["Kruskal-Wallis Test"]
```

# Broader Categories
* [[Student t-test]]

A way to determine if groups are different from each other. More precisely, it's a way to test whether measurements between two or more groups indicate that their population means are significantly different

An n-way or n-factor statistical test compares n [[Independent Variable|independent variables]]
# Compare Means
Assume variances between groups are equal
## 2 Groups (e.g. Control vs. Drug)
### Same Subjects Measured Twice (Before and After)
#### Pairwise Differences Normal
(i.e. )
* [[Paired t-test]] (parametric)
#### Pairwise Differences Non-Normal
* [[Wilcoxon Matched Pairs Signed Rank Test]] (non-parametric)
### Each Subject Measured Once
#### Each Group Normal and Variances Equal
* [[Unpaired t-test]]
#### Each Group Normal But Variances Not Equal
* [[Welch's t-test]]
* [[Welch's t-test|Unpaired t-test with Welch's Correction]] (Parametric Test)
#### One or Both Groups Non-Normal
* [[Mann-Whitney Test]] (Nonparametric Test)
## >2 Groups (e.g. Drug A vs. Drug B vs Drug C)
### One Factor (Drug)
#### Each Subject Measured More Than Once
##### Pass Normality
###### Assume [[Sphericity]]
* [[ANOVA]] (Missing Data)
###### Don't Assume Sphericity
* [[ANOVA]] with [[Greenhouse–Geisser Correction]]
##### Reject Normality
* [[Friedman Test]] (Non-parametric Test)
#### Each Subject Measured Once
##### Pass Normality and Variances Equal
* [[ANOVA]]
##### Pass Normality But Variances Not Equal
* [[Welch's ANOVA]]
##### Pass Normality and Variances Equal
* [[Kruskal-Wallis Test]]
### Two Factors (Drug, Diet)
* Same as One Factor except if there's no normality (so you can't use a parametric method), then you have to consider a transformation. I.e. there's no non-parametric methods
### Three Factors (Drug, Diet, Time)
* Same as Two Factors
### Two Or More Groups
* [[ANOVA]]
## Discrete Dependent Variable
* [[Chi-Squared Test]]
# Relationship between X and Y
## Correlation (Strength of Relationship)
## Linear Regression (Slope)
## Multiple Regression
## Nonlinear Regression
# Categorical Data
# Survival Analysis
* [[Log-Rank Test]]
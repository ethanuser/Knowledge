---
aliases:
  - Shannon Entropy
status: solid
created: 2024-01-27
modified: 2026-04-15
---
#Math 
## $\displaystyle H(X)\equiv -\mathbb{E}[\log p(X)]$
* $\displaystyle H(X)$ is the entropy of a random variable $\displaystyle X$ and heuristically gives the average level of information/surprise/uncertainty of the variable's outcomes
* E.g. entropy of a [[Discrete Uniform Distribution|discrete uniform random variable]] $\displaystyle X\sim \text{Uniform(\{1,2,...,m\}})$:
	* $\displaystyle H(X)= -\sum_{x \in X}p(x)\log(p(x))=-\sum_{x = 1}^{m} \frac{1}{m}\log\left( \frac{1}{m} \right)=-\log\left( \frac{1}{m} \right)$
	* Increasing with respect to $\displaystyle m$
	* There is more uncertainty when there are more choices
## Topics
* [[Decision Tree]]
---
aliases:
  - Markov Process
  - Markov Model
status: draft
created: 2025-04-03
modified: 2026-04-15
---
#Computers 
A model that predicts the next state given only the current state (for a 1st-order Markov model)
## $\displaystyle \pi_{i}=P(X_{1}=i)$
* Called the initial probability
## $\displaystyle q_{ij}=P(X_{t+1}=i|X_{t}=j)$
* Called the transition probability
* The probability that the future state is $\displaystyle i$ given the current state is $\displaystyle j$
$$
\pi=\begin{bmatrix}
\pi_{1} \\
\vdots  \\
\pi_{K}
\end{bmatrix}
$$
$$
Q=\begin{bmatrix}
q_{11} & \ldots  & q_{1K}
\end{bmatrix}
$$

## $\displaystyle p_{t}(i)=P(X_{t}=i)=\sum_{j}p_{t-1}(j)q_{ij}$
## $\displaystyle \hat{\theta}_{ij} = \frac{N_{ij}}{\sum_{k} N_{ik}}$
### Time Complexity
# Training
* Viterbi Algorithm
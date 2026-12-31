---
aliases:
  - Gaussian Distribution
  - Normal Distributions
  - Gaussian Distributions
status: solid
created: 2023-10-06
modified: 2026-04-15
---
#Math
## $X \sim \mathcal{N}(\mu, \sigma^2)$
* $\mu \in \mathbb{R}, ~ \sigma^2 > 0$
* $f_X(x) = \frac{1}{\sigma\sqrt{2\pi}}e^{-\frac{1}{2}\left( \frac{x - \mu}{\sigma} \right)^{2}}, ~ x \in \mathbb{R}$
* $F_X(x) = \int_{-\infty}^x f_X(t)dt$
* $M_X(t) = e^{\mu t + \frac{1}{2}\sigma^2t^2}, ~ t \in \mathbb{R}$
* $\mathbb{E}[X] = \mu$
* $\text{var}(X) = \sigma^2$
For the standard normal distribution $Z = \frac{X - \mu}{\sigma} \sim \mathcal{N}(0, 1)$
* $f_Z(z) = \frac{1}{\sqrt{2\pi}}e^{-\frac{z^2}{2}}$
* $F_Z(z) = \Phi(z) = \int_{-\infty}^z f_Z(t)dt$
* $M_Z(t) = e^{\frac{1}{2}t^2}$
* $\mathbb{E}[Z] = 0$
* $\text{var}(Z) = \sigma_Z^2 = 1$
* $\Phi(-x) = 1 - \Phi(x)$

## Standard Normal PDF ($\mu = 0, \sigma = 1$)
```desmos-graph
left=-4; right=4; top=0.5; bottom=-0.05;
---
y=\frac{1}{\sqrt{2\pi}}e^{-x^2/2}
```

Table for $\phi(x)$
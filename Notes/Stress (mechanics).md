---
aliases:
  - Stress
status: solid
created: 2024-01-27
modified: 2026-04-23
---
#Physics 
## Topics
* [[Shear Stress]]
* [[Mohr's Circle]]
* [[Principal Stress]]
* [[Stress on Mesh]]
## $\displaystyle \sigma=\frac{F}{A}=E\varepsilon$
* Different from [[pressure]] in that the forces are internal to the object
* $\displaystyle F$ is the axial forcex
* $\displaystyle E$ is [[Young's Modulus]]
* $\displaystyle \varepsilon$ is [[strain]]
## $$
\sigma=\begin{bmatrix}
{\sigma}_{11} & \sigma_{12} & \sigma_{13} \\
\sigma_{21} & \sigma_{22} & \sigma_{23} \\
\sigma_{31} & \sigma_{32} & \sigma_{33}
\end{bmatrix}
$$
* From [this video](https://www.youtube.com/watch?v=NtTVEzZS3Bg)
* A rank 2 [[tensor]] in 3D
* Each column represents the [[traction]] experienced by face $\displaystyle j$ in direction $\displaystyle i$ for a given $\displaystyle \sigma_{ij}$ 
![[Assets/Images/Pasted image 20250224150537.png|600]]
* The matrix must be symmetric for rotational equilibrium to be preserved (i.e. no rotational acceleration)
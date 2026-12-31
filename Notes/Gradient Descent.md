---
status: solid
created: 2025-02-09
modified: 2026-04-15
---
#Math 
Takes small steps using first derivative information to arrive at a local minimum of a function. Similar to [[Newton's Method]] (which finds roots), except gradient descent converges slower if using constant step sizes
## $\displaystyle \theta^{t+1} \leftarrow \theta^{t}-\eta \frac{\partial f }{\partial \theta}$
* The new parameters for our ML model
* $\displaystyle \eta$ is the step size
* $\displaystyle f$ is the error function (we want to minimize error)
# Training
## Gradient Descent
* GradientDescent()
	* $\displaystyle \theta:=0$
	* For epoch $\displaystyle =1\ldots T$
		*  $\displaystyle \theta^{t+1} \leftarrow \theta^{t}-\eta \frac{\partial f }{\partial \theta}$
	* return $\displaystyle \theta$
### $\displaystyle O(nd)$
* Time complexity depends on the number of samples and dimensionality
## Stochastic Gradient Descent
* StochasticGradientDescent()
	* $\displaystyle \theta:=0$
	* For epoch $\displaystyle =1\ldots T$
		* For $\displaystyle (x,y)\in \mathcal{D}$
			*  $\displaystyle \theta^{t+1} \leftarrow \theta^{t}-\eta \nabla J_{(x,y)}(\theta)$
				* The gradient is calculated on just one datapoint
	* return $\displaystyle \theta$
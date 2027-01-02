# The standard error

This lesson develops The standard error in statistics. It brings together The precision of an estimate, The square root of the sample size and Comparing with the standard deviation and connects the key steps through worked examples and checks. Use the definitions and conditions in each section before working the practice problems.

## The precision of an estimate

The standard error is the standard deviation of the sample mean, and it measures how precisely the mean has been estimated rather than how spread out the data is. Across repeated samples of size $n$, the standard error is the typical distance between a sample mean and the true population mean (for two independent samples of equal size, the difference between their means has a larger standard deviation, $\sqrt{2}\,\sigma/\sqrt{n}$).

It is the number that appears in every confidence interval and test statistic about a mean, which is why it is worth separating from the standard deviation it is computed from.

## The square root of the sample size

The standard error of the mean is the population standard deviation divided by the square root of the sample size, $\sigma/\sqrt{n}$. Because $\sigma$ is usually unknown, we estimate the standard error with $s/\sqrt{n}$ using the sample standard deviation $s$. The division is by the square root rather than the count, so quadrupling the sample halves the error: precision improves with more data, but slowly.

That slow improvement is why a study that wants to double its precision needs four times the data, and why very large samples are expensive for small gains.

## Comparing with the standard deviation

The population standard deviation $\sigma$ describes the spread of individual observations and is fixed rather than changing as the sample grows (the sample standard deviation $s$ varies from sample to sample as an estimate of $\sigma$). The standard error describes the estimate of the mean and shrinks as the sample grows.

Confusing the two is the most common error in reading a reported result, and the units are the same, so the mistake is invisible without the distinction.

## Worked example

A sample of $n = 36$ has standard deviation $s = 12$. The standard error of the mean is

$$SE = \frac{12}{\sqrt{36}} = 2.$$

A rough $95\%$ interval is the estimate plus or minus about two standard errors, so a mean of 50 gives $(46, 54)$.

If the sample were four times larger, $n = 144$, the standard error would halve to $12/12 = 1$ and the interval would narrow to about $(48, 52)$. Quadrupling the sample is what doubling the precision costs.

The same data have a standard deviation of 12 regardless of the sample size. The standard deviation describes one observation; the standard error describes the estimate.

## Derivation

For independent observations with variance $\sigma^2$, the sample mean has

$$\operatorname{Var}(\bar{X}) = \frac{\sigma^2}{n}, \qquad SE(\bar{X}) = \frac{\sigma}{\sqrt{n}}.$$

The square root is what makes precision improve slowly: the standard error is proportional to $1/\sqrt{n}$, so a hundredfold reduction in error needs ten thousand times the data.

When $\sigma$ is unknown it is replaced by $s$, and the ratio $(\bar{X} - \mu)/(s/\sqrt{n})$ follows a t distribution rather than a normal one. For a proportion, the analogous result is $SE(\hat{p}) = \sqrt{\hat{p}(1-\hat{p})/n}$, obtained from the variance of a Bernoulli variable. For a nonlinear transformation of an estimate, the delta method gives $SE(g(\hat{\theta})) \approx |g'(\hat{\theta})|\,SE(\hat{\theta})$.

With sampling without replacement from a finite population, the variance is multiplied by $(N-n)/(N-1)$, which is close to one when the population is much larger than the sample. The bootstrap estimates the standard error by resampling when no formula is available, at the cost of relying on the sample as a stand-in for the population.

## Definition

The standard error is the standard deviation of the sample mean, and it measures how precisely the mean has been estimated rather than how spread out the data is.

### Common mistake

A common mistake when working with The standard error is to skip the step "Define the standard error" and treat the result as automatic. Work that step explicitly and check each condition before simplifying or evaluating the answer.

## Related concepts

This lesson builds on Sampling distributions and Calculate the mean and provides the foundation for The one-sample z statistic, Standard error of a proportion and Bootstrap confidence intervals.

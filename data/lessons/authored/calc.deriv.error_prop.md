# Error propagation with differentials

This lesson covers Error propagation with differentials in calc1, focusing on Differential error formula, Root-function errors and Reciprocal errors. Work through the definitions, worked examples and practice checks below.

This lesson covers two applications of tangent-line linearization. Newton's method uses a tangent line to locate a root, and differential error propagation uses a tangent line to estimate how an input measurement error changes an output.

### Example

For \(f(x) = x^{2} - 2\) starting at \(x_{0} = 1\): \(x_{1} = 1 - (1-2)/2 = 1.5\), then \(x_{2} = 1.5 - (2.25-2)/3 \approx 1.4167\), already close to \(\sqrt{2}\).

The method fails when \(f'(x_{n}) = 0\), when the guess is far from any root, or when iterates cycle instead of settling.

### Definition

For a function \(y = f(x)\) that is differentiable at \(x_{0}\), with input error \(\Delta x\) and output error \(\Delta y = f(x_{0}+\Delta x) - f(x_{0})\), the differential error formula is

\[\Delta y \approx f'(x_{0})\,\Delta x.\]

The signed output error has the sign of \(f'(x_{0})\Delta x\). Its absolute error estimate is

\[|\Delta y| \approx |f'(x_{0})|\,|\Delta x|.\]

The relative error form, valid when \(f(x_{0}) \neq 0\), is obtained by dividing by \(f(x_{0})\):

\[\frac{|\Delta y|}{|f(x_{0})|} \approx \left|\frac{x_{0}f'(x_{0})}{f(x_{0})}\right|\frac{|\Delta x|}{|x_{0}|}.\]

The factor \(\kappa = |x_{0}f'(x_{0})/f(x_{0})|\) is the condition number of evaluating \(f\) at \(x_{0}\). A large condition number magnifies relative input error.

### Differential error formula

For a power \(y = x^{n}\) with integer \(n \ge 1\), the derivative is \(f'(x) = nx^{n-1}\), so at a measured value \(x_{0}\)

\[\Delta y \approx n x_{0}^{n-1}\,\Delta x.\]

The exponent controls the size of the amplification. Doubling the measured value multiplies the amplification by \(2^{n-1}\), while doubling the exponent changes the amplification by a factor of \(x_{0}\).

**Example.** For \(y = x^{2}\) measured at \(x = 3 \pm 0.1\), \(f'(x) = 2x\), so \(f'(3) = 6\) and

\[\Delta y \approx 6(0.1) = 0.6.\]

The estimate is \(y = 9 \pm 0.6\). If the input error is negative, so \(x = 3 - 0.1\), the signed linear estimate is \(-0.6\).

### Root-function errors

For \(y = \sqrt{x}\) on \(x > 0\), the derivative is \(f'(x) = 1/(2\sqrt{x})\). At a measured value \(x_{0} > 0\),

\[\Delta y \approx \frac{1}{2\sqrt{x_{0}}}\,\Delta x.\]

The domain condition \(x_{0} > 0\) is essential. At \(x_{0} = 0\) the derivative is unbounded and the linear formula does not apply. More generally, for \(y = x^{1/m}\) with an integer \(m \ge 2\) and \(x > 0\), \(f'(x) = (1/m)x^{1/m-1}\).

**Example.** At \(x = 100 \pm 1\), \(\sqrt{100} = 10\) and \(f'(100) = 1/(2\sqrt{100}) = 1/20 = 0.05\). Thus

\[\Delta y \approx 0.05(1) = 0.05,\]

so \(\sqrt{x} \approx 10 \pm 0.05\). The exact values are \(\sqrt{101} \approx 10.049875\) and \(\sqrt{99} \approx 9.949874\), so each actual change in magnitude is within 0.0002 of 0.05.

### Reciprocal errors

For \(y = 1/x\) on \(x \neq 0\), the derivative is \(f'(x) = -1/x^{2}\). At a measured value \(x_{0} \neq 0\),

\[\Delta y \approx -\frac{1}{x_{0}^{2}}\,\Delta x,\qquad |\Delta y| \approx \frac{|\Delta x|}{x_{0}^{2}}.\]

The negative sign means that an increase in \(x\) decreases \(1/x\). The error magnitude is reported as a positive number.

**Example.** At \(x = 2 \pm 0.1\), \(f'(2) = -1/4 = -0.25\), so

\[\Delta y \approx -0.25(0.1) = -0.025.\]

The magnitude is 0.025, and \(1/x \approx 0.5 \pm 0.025\). The exact values \(1/2.1 \approx 0.476190\) and \(1/1.9 \approx 0.526316\) differ from 0.5 by about 0.023810 and 0.026316, on either side of the linear magnitude.

### Counterexample

The linear estimate is not exact, and it can vanish while the true error does not. For \(y = x^{2}\) at \(x = 0\) with input error \(e = 0.1\), \(f'(0) = 0\) predicts \(\Delta y = 0\), but the exact output error is \((0.1)^{2} = 0.01\). For \(x = 3\) and a large error \(e = 1\), the exact change is \((3+1)^{2} - 3^{2} = 7\), while the linear formula gives 6. The theorem below is therefore local: it needs a small error and a bound on the second derivative near the measured value.

### Common mistake

A frequent error is to substitute relative input error into the absolute formula. For \(y = x^{2}\) at \(x = 3 \pm 0.1\), the relative input error is \(0.1/3\), not 0.1. The relative output error is about \(2(0.1/3) \approx 6.67\%\), while the absolute output error is about 0.6 out of 9. Another error is to drop the sign of \(f'(x_{0})\) when the question asks for signed error, or to keep the sign when the question asks for error magnitude.

## Theorem (Error propagation through a derivative)

Let \(f\) be twice continuously differentiable on an open interval containing \(x_{0}\), and let \(e\) be an input error such that \(x_{0}+e\) lies in that interval. Then there is a point \(\xi\) between \(x_{0}\) and \(x_{0}+e\) such that

\[f(x_{0}+e) - f(x_{0}) = f'(x_{0})e + \frac{1}{2}f''(\xi)e^{2}.\]

If \(|f''(x)| \le M\) on the interval between \(x_{0}\) and \(x_{0}+e\), then

\[\left|f(x_{0}+e) - f(x_{0}) - f'(x_{0})e\right| \le \frac{M}{2}e^{2}.\]

Consequently \(\Delta y \approx f'(x_{0})\Delta x\) has absolute error at most \(Me^{2}/2\). When \(f(x_{0}) \neq 0\), the relative errors satisfy

\[\frac{|\Delta y|}{|f(x_{0})|} \approx \left|\frac{x_{0}f'(x_{0})}{f(x_{0})}\right|\frac{|e|}{|x_{0}|}.\]

## Proof

Taylor's theorem with Lagrange remainder on the interval between \(x_{0}\) and \(x_{0}+e\) gives

\[f(x_{0}+e) = f(x_{0}) + f'(x_{0})e + \frac{1}{2}f''(\xi)e^{2}\]

for some \(\xi\) between \(x_{0}\) and \(x_{0}+e\). Rearranging gives the stated expansion. Subtracting \(f'(x_{0})e\) from both sides, taking absolute values and using \(|f''(\xi)| \le M\) gives the remainder bound. When \(f(x_{0}) \neq 0\), divide the expansion by \(f(x_{0})\) and multiply the linear term by \(x_{0}/x_{0}\) to obtain the relative error form. The bound tends to zero as \(e \to 0\), which is why the linear estimate improves on smaller errors.

## Related concepts

This lesson builds on Differential of a function and applies them to Error propagation with differentials.

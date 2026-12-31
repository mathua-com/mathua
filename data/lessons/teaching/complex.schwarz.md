# Schwarz Lemma

**Schwarz lemma:** If $f$ is analytic on the unit disk $\mathbb D$ with $f(0)=0$ and $|f(z)| \le 1$, then $|f(z)| \le |z|$ and $|f'(0)| \le 1$. Equality at any nonzero point forces the rotation $f(z)=e^{i\theta}z$.

## Worked: strict inequality for z squared away from zero

Test $f(z)=z^2$ on $\mathbb D$:
1. Check hypotheses: $f$ is analytic, $f(0)=0$ and $|z^2| < 1$ on the disk.
2. Compare: $|f(z)|=|z|^2 < |z|$ for $0<|z|<1$. At zero both sides vanish.
3. Check the derivative: $|f'(0)|=0 < 1$.

Equality at zero is automatic because $f(0)=0$. Even $f(z)=z/2$ gives equality there without being a rotation.

## Worked: rotations attain the bound

Test $f(z)=e^{i\theta}z$ on $\mathbb D$:
1. Check hypotheses: analytic, $f(0)=0$, $|f(z)|=|z| \le 1$.
2. Compare: $|f(z)|=|z|$ exactly, at every point.
3. Check the derivative: $|f'(0)|=|e^{i\theta}|=1$.

So rotations are the extremal case: equality anywhere nonzero forces the map to be a rotation, with no other possibilities.

## Worked: bounding a shifted map via Schwarz-Pick

Bound $f(z)=(z-1/2)/(1-z/2)$ at $z=0$ using the invariant form:
1. Note $f$ is a disk automorphism with $f(1/2)=0$.
2. Apply Schwarz-Pick with $z_1=0$ and $z_2=1/2$: both sides reduce to $|f(0)| \le 1/2$.
3. Verify: $f(0)=-1/2$, saturating the bound.

So the invariant form $|f(z_1)-f(z_2)|/|1-\overline{f(z_2)}f(z_1)| \le |z_1-z_2|/|1-\bar{z_2}z_1|$ controls every analytic self-map of the disk, with automorphisms $(z-a)/(1-\bar{a}z)$ as the extremals.

## Theorem (Schwarz lemma)

Let $f : \mathbb{D} \to \mathbb{D}$ be analytic with $f(0) = 0$. Then $|f(z)| \le |z|$ for all $z \in \mathbb{D}$ and $|f'(0)| \le 1$. If $|f(z_0)|=|z_0|$ at a nonzero point $z_0\in\mathbb D$ or if $|f'(0)| = 1$, then $f(z) = cz$ with $|c| = 1$.

## Proof

Since $f(0)=0$, the function $g(z) = f(z)/z$ extends analytically to $\mathbb{D}$ with $g(0) = f'(0)$. For $|z| = r < 1$ we have $|g(z)| \le 1/r$. By the maximum modulus principle applied on the disc of radius $r$,
$$|g(z)| \le \frac{1}{r} \quad \text{for } |z| \le r .$$
Letting $r \to 1$ gives $|g(z)| \le 1$ on $\mathbb{D}$, that is $|f(z)| \le |z|$, and at $z=0$ this reads $|f'(0)| \le 1$.

For $z_0\ne 0$, the equality $|f(z_0)|=|z_0|$ gives $|g(z_0)|=1$. The condition $|f'(0)|=1$ gives $|g(0)|=1$. In either case $|g|$ attains its maximum inside the disc, so $g$ is constant of modulus 1 and $f(z)=cz$.

## Worked example

**Step 1.** Let $f(z) = z\cdot\dfrac{z + 1/2}{1 + \bar{a}z}$ with $a = 1/2$, that is
$$f(z) = z\,\frac{z + \tfrac12}{1 + \tfrac12 z}.$$
Then $f(0) = 0$ and the second factor is a Blaschke factor, of modulus 1 on $|z| = 1$.

**Step 2.** Compute the derivative at the origin. Writing $f = z B(z)$ with $B(0) = 1/2$,
$$f'(0) = B(0) + 0\cdot B'(0) = \frac12 .$$

**Step 3.** Evaluate the extension to the boundary at $z=i$:
$$|f(i)| = \left|i\cdot\frac{i + 0.5}{1 + 0.5i}\right| = \frac{|{-1} + 0.5i|}{|1+0.5i|} = \frac{\sqrt{1.25}}{\sqrt{1.25}} = 1 .$$
Here $|f(i)| = |i|$, but $i$ is not in the open disc. This equality does not force a rotation.

**Step 4.** Check an interior point, $z = 1/2$:
$$f\left(\tfrac12\right) = \tfrac12\cdot\frac{1}{1.25} = \frac{2}{5},\qquad \left|\frac25\right| < \left|\frac12\right| .$$

**Answer.** $|f'(0)| = 1/2 < 1$. In the open disc, $|f(z)| \le |z|$ with equality only at $z=0$. The extension also gives equality on the unit circle.

**Check.** Equality at a nonzero interior point would force a rotation. Every rotation has $|f'(0)|=1$, contrary to Step 2.

### Common mistake

Applying the lemma to a map that does not fix the origin, such as $f(z) = (z + 1/2)/(1 + z/2)$, which sends 0 to $1/2$. The hypothesis $f(0)=0$ is what makes $f(z)/z$ analytic.

## Related concepts

This lesson builds on Conformal mappings and applies them to Schwarz lemma.

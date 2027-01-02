# Pascal's triangle and binomial theorem

This lesson covers Pascal's triangle and binomial theorem in discrete math, focusing on Introduction, Pascal's triangle and Fundamental properties of the binomial coefficient. Work through the definitions, worked examples and practice checks below.

## Introduction

Given two non-negative natural numbers \(k\) and \(n\), the binomial coefficient denotes the number of ways to combine a specific number of elements \(k\) from a larger set of \(n\) elements, disregarding the selection order. It is denoted by the notation \(n\) choose \(k\), and its formula is:

\[ \binom{n}{k} = \begin{cases} \displaystyle\frac{n!}{k!\\,(n-k)!} & \text{if}\\,0 \leq k
 \leq n \\\\[6pt] 0 & \text{if}\,k > n \end{cases} \]

* \(n\) represents the number of elements in the set.
* \(k\) indicates the number of elements to be selected.
* \(n!\) and \((n-k)!\) are two factorials.

For example, to determine the value of the binomial coefficient \( \large{4 \choose 2} \), we count the number of pairs that can be formed from a set of four elements. Starting from a generic set \(P=(p,q,r,s)\), the number of subsets formed by two elements is six, and they are:

\[ (p,q) \quad (p,r) \quad (p,s) \quad (q,r) \quad (q,s) \quad (r,s) \]

Unlike permutations, where order matters, the pairs \((p,q)\) and \((q,p)\) describe the same selection and are counted once. The expression \( \frac{n!}{(n-k)!} \) counts the ordered selections of \(k\) elements from a set of \(n\): since order does not matter, each unordered subset is counted \(k!\) times, once per arrangement of its elements. Dividing by \(k!\) removes the double counting and yields:

\[ \binom{n}{k} = \frac{n!}{(n-k)!} \cdot \frac{1}{k!} = \frac{n!}{k!\\,(n-k)!} \]

> The binomial coefficient appears in the binomial theorem, where it gives the coefficients of each term in the expansion of \((a+b)^n\).

## Pascal's triangle

Pascal's triangle is a triangular arrangement of binomial coefficients, the coefficients that appear in the expansion of the binomial \((a+b)\) raised to a non-negative integer power \(n\). The first row contains only 1, and each number in the subsequent rows is the sum of the two numbers directly above it. The outermost elements of every row are always 1. Here are the first six rows:

\[
\begin{array}{c}
1  \\\\
1 \quad 1  \\\\
1 \quad 2 \quad 1  \\\\
1 \quad 3 \quad 3 \quad 1  \\\\
1 \quad 4 \quad 6 \quad 4 \quad 1  \\\\
1 \quad 5 \quad 10 \quad 10 \quad 5 \quad 1
\end{array}
\]


Each element in row \( n \) and column \( k \) corresponds to the binomial coefficient. For example, the number at \( n = 4, k = 2 \) is:

\[
\binom {4}{2} = \frac{4!}{2!(4 - 2)!} = \frac{4!}{2!2!} = \frac{24}{4} = 6
\]

And indeed, in the fourth row, the third number is 6.


Pascal's Triangle satisfies the recurrence relation which directly follows from the triangle's construction:

\[
\binom{n}{k} = \binom{n - 1}{k - 1} + \binom{n - 1}{k}
\]

## Fundamental properties of the binomial coefficient

The edge property of the binomial coefficient expresses a basic rule that appears along the borders of Pascal’s triangle. It states that the coefficients located at the two ends of each row are always equal to one:

\[
\binom{n}{0} = \binom{n}{n} = 1
\]

For any natural number \( n \), there is exactly one possible way to choose none of the available elements, and likewise only one way to choose all of them.


The symmetry property is observed when selecting a subset of \(k\) elements from a set of \(n\) elements, with the number of ways to do this always equal to the number of ways to select the remaining \(n-k\) elements. This symmetry is reflected in the equivalence:

\[ \binom{n}{k} = \binom{n}{n-k} \]

This principle of symmetric selection is not just a theoretical idea, but a practical tool used in various fields. It is particularly useful in probability theory, combinatorics, and statistics, where it helps in calculating probabilities, counting possibilities, and analyzing data.


The additive property of the binomial coefficient establishes a relationship between consecutive binomial coefficients. If we consider the binomial coefficients \( \large{n \choose k} \) and \( \large{{n \choose k+1}}\), then:

\[{n \choose k} + {n \choose k+1} = {n+1 \choose k+1} \]

This property is fundamental in practical applications, as it provides a way to quickly compute the value of the next binomial coefficient, knowing the previous ones. It relies on the definition of the binomial coefficient and its recursive relationship, which allows the expression of a binomial coefficient in terms of preceding binomial coefficients.


The recursive property describes how each binomial coefficient can be derived from those in the previous row of Pascal’s triangle. According to this relationship, every coefficient is obtained as the sum of the two elements positioned directly above it:

\[
\binom{n}{k} = \binom{n-1}{k-1} + \binom{n-1}{k}
\]

This rule provides a recursive definition for the binomial coefficient and explains the additive structure underlying Pascal’s triangle.

## Example 1

A research team is made up of 7 scientists and 8 engineers. In how many ways can we form a working group consisting of 3 scientists and 4 engineers? To form the group, we must independently select 3 scientists from 7 and 4 engineers from 8. Since the two selections are independent, the total number of possible combinations is given by:

\[
N = \binom{7}{3} \times \binom{8}{4}
\]

Now, compute each term:

\[
\binom{7}{3} = \frac{7 \times 6 \times 5}{3 \times 2 \times 1} = 35
\]

\[
\binom{8}{4} = \frac{8 \times 7 \times 6 \times 5}{4 \times 3 \times 2 \times 1} = 70
\]

Therefore, by combining the possible selections of scientists and engineers, we obtain:

\[
N = 35 \times 70 = 2450
\]

>This means that, based on our group of scientists and engineers, we can form 2,450 distinct working teams composed of 3 scientists and 4 engineers.

## Example 2

Let’s now consider the same situation described in Example 1, but with an additional condition: if 2 engineers have a disagreement and cannot be assigned to the same group, how many valid combinations can be formed? We already know that the total number of possible groups, without any restriction, is 2450.

Now, we must exclude the groups that include both of the two engineers who cannot work together. If both conflicting engineers are included in the same group, we have already chosen 2 specific engineers, so we only need to select the remaining 2 engineers from the other 6:

\[
\binom{6}{2}
\]

At the same time, we still need to select 3 scientists from the 7 available:

\[
\binom{7}{3}
\]

The number of invalid groups that contain both conflicting engineers is therefore:

\[
N_{\text{invalid}} = \binom{7}{3} \times \binom{6}{2}
\]

Substituting the values we have:

\[
\binom{7}{3} = 35 \qquad \binom{6}{2} = 15
\]

\[
N_{\text{invalid}} = 35 \times 15 = 525
\]

Finally, subtract these invalid cases from the total to find the number of valid combinations:

\[
N_{\text{valid}} = N_{\text{total}} - N_{\text{invalid}} = 2450 - 525 = 1925
\]

There are 1,925 valid combinations if the two conflicting engineers cannot be assigned to the same group.

## Theorem (the binomial coefficient counts subsets)

For integers $0\le k\le n$ the number of $k$-element subsets of an $n$-element set is
$$\binom{n}{k}=\frac{n!}{k!\,(n-k)!}.$$

## Proof

List the $k$-element subsets by first choosing an ordered sequence of $k$ distinct elements: there are $n(n-1)\cdots(n-k+1)=n!/(n-k)!$ such sequences. Every $k$-element subset arises from exactly $k!$ sequences, one per ordering of its elements. Dividing the count of sequences by the size of each class gives the stated formula.

## Worked example

**Step 1.** Count the 3-element subsets of $\{1,\dots,10\}$.

**Step 2.** Ordered selections: $10\cdot 9\cdot 8=720$.

**Step 3.** Each subset appears $3!=6$ times, so the number of subsets is $720/6=120$.

**Answer.** $\binom{10}{3}=120$.

**Check.** The formula gives $10!/(3!\,7!)=3628800/(6\cdot 5040)=120$.

### Common mistake

Using ordered selections and stopping there reports 720, which counts each committee once per seating order.

## Theorem (Pascal's rule)

For $1\le k\le n$, $\binom{n}{k}=\binom{n-1}{k-1}+\binom{n-1}{k}$.

## Definition

It is denoted by the notation \(n\) choose \(k\), and its formula is:.

## Related concepts

This lesson builds on Combinations and Special products: difference of squares and perfect squares and applies them to Pascal's triangle and binomial theorem.

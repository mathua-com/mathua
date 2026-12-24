package discrete

// Wave 27 discrete mathematics: algorithms, coding theory, complexity,
// recurrences, finite sets and proof techniques. Every family answers an
// integer and publishes the parameters it drew.

import (
	"fmt"
	"math/rand"
	"strconv"

	"github.com/chuma-beep/mathua/internal/generator"
)

func registerWave27(reg *generator.Registry) {
	for id, kind := range map[string]string{
		"discrete.alg.quicksort":            "quicksort",
		"discrete.alg.merge_sort":           "mergesort",
		"discrete.alg.binary_search":        "binsearch",
		"discrete.alg.dijkstra":             "dijkstra",
		"discrete.alg.huffman":              "huffman",
		"discrete.alg.backtracking":         "backtrack",
		"discrete.alg.branch_bound":         "branchbound",
		"discrete.coding.entropy":           "entropy",
		"discrete.coding.convolutional":     "convolutional",
		"discrete.coding.ldpc":              "ldpc",
		"discrete.coding.bch":               "bch",
		"discrete.coding.singleton":         "singleton",
		"discrete.complexity.space":         "space",
		"discrete.complexity.hierarchy":     "hierarchy",
		"discrete.complexity.conp":          "conp",
		"discrete.complexity.pspace":        "pspace",
		"discrete.complexity.approximation": "approx",
		"discrete.complexity.fpt":           "fpt",
		"discrete.seq.homogeneous":          "homogeneous",
		"discrete.seq.characteristic":       "characteristic",
		"discrete.seq.nonhomogeneous":       "nonhomogeneous",
		"discrete.seq.zeckendorf":           "zeckendorf",
		"discrete.seq.continued_fraction":   "cf",
		"discrete.seq.ackermann":            "ackermann",
		"discrete.sets.cardinality":         "cardinality",
		"discrete.sets.cartesian":           "cartesian",
		"discrete.sets.equivalence_classes": "classes",
		"discrete.sets.lattice":             "lattice",
		"discrete.proof.invariant":          "invariant",
		"discrete.proof.diagonal":           "diagonal",
		"discrete.proof.descent":            "descent",
		"discrete.proof.constructive":       "constructive",
		"discrete.proof.nonconstructive":    "nonconstructive",
	} {
		reg.Register(id, &w27Gen{kind: kind})
	}
}

type w27Gen struct{ kind string }

func (g *w27Gen) Generate(ctx generator.GeneratorContext) generator.Problem {
	kp := ctx.KPOrdinal
	if kp < 1 || kp > 3 {
		kp = 1 + rand.Intn(3)
	}
	switch g.kind {
	case "quicksort":
		return w27QuickSort(kp)
	case "mergesort":
		return w27MergeSort(kp)
	case "binsearch":
		return w27BinarySearch(kp)
	case "dijkstra":
		return w27Dijkstra(kp)
	case "huffman":
		return w27Huffman(kp)
	case "backtrack":
		return w27Backtracking(kp)
	case "branchbound":
		return w27BranchBound(kp)
	case "entropy":
		return w27Entropy(kp)
	case "convolutional":
		return w27Convolutional(kp)
	case "ldpc":
		return w27LDPC(kp)
	case "bch":
		return w27BCH(kp)
	case "singleton":
		return w27Singleton(kp)
	case "space":
		return w27Space(kp)
	case "hierarchy":
		return w27Hierarchy(kp)
	case "conp":
		return w27CoNP(kp)
	case "pspace":
		return w27PSPACE(kp)
	case "approx":
		return w27Approx(kp)
	case "fpt":
		return w27FPT(kp)
	case "homogeneous":
		return w27Homogeneous(kp)
	case "characteristic":
		return w27Characteristic(kp)
	case "nonhomogeneous":
		return w27Nonhomogeneous(kp)
	case "zeckendorf":
		return w27Zeckendorf(kp)
	case "cf":
		return w27ContinuedFraction(kp)
	case "ackermann":
		return w27Ackermann(kp)
	case "cardinality":
		return w27Cardinality(kp)
	case "cartesian":
		return w27Cartesian(kp)
	case "classes":
		return w27Classes(kp)
	case "lattice":
		return w27Lattice(kp)
	case "invariant":
		return w27Invariant(kp)
	case "diagonal":
		return w27Diagonal(kp)
	case "descent":
		return w27Descent(kp)
	case "constructive":
		return w27Constructive(kp)
	case "nonconstructive":
		return w27Nonconstructive(kp)
	}
	return w27P(kp, "What is 2 + 2? (enter a number)", "4", "2 + 2 = 4.", nil)
}

func w27N(lo, hi int) int { return lo + rand.Intn(hi-lo+1) }

func w27P(o int, q, a, ex string, f map[string]string) generator.Problem {
	if f == nil {
		f = map[string]string{}
	}
	f["answer"] = a
	return generator.Problem{Question: q, Answer: a, Explanation: ex, Facts: f, KPOrdinal: o}
}

func w27I(f map[string]string, k string, v int) { f[k] = strconv.Itoa(v) }

func w27Pow(b, e int) int {
	out := 1
	for i := 0; i < e; i++ {
		out *= b
	}
	return out
}

func w27CeilLog2(n int) int {
	out := 0
	v := 1
	for v < n {
		v *= 2
		out++
	}
	return out
}

func w27QuickSort(o int) generator.Problem {
	n := w27N(2, 60)
	f := map[string]string{}
	w27I(f, "n", n)
	switch o {
	case 1:
		return w27P(o, fmt.Sprintf("Quicksort's worst case on %d elements compares every pair. How many comparisons is that?", n), strconv.Itoa(n*(n-1)/2), "Every pair is compared once.", f)
	case 2:
		return w27P(o, fmt.Sprintf("Balanced quicksort on %d elements recurses to what base-two depth?", n), strconv.Itoa(w27CeilLog2(n)), "Halving until one element remains.", f)
	default:
		return w27P(o, fmt.Sprintf("Quicksort's worst-case recursion on %d elements has what stack depth?", n), strconv.Itoa(n), "The worst case removes one element per level.", f)
	}
}

func w27MergeSort(o int) generator.Problem {
	n := w27N(2, 60)
	f := map[string]string{}
	w27I(f, "n", n)
	switch o {
	case 1:
		return w27P(o, fmt.Sprintf("Merge sort on %d elements has how many levels of halving?", n), strconv.Itoa(w27CeilLog2(n)), "Each level halves the problem size.", f)
	case 2:
		return w27P(o, fmt.Sprintf("Merge sort on %d elements performs how many merges in total?", n), strconv.Itoa(n-1), "Each merge reduces the number of runs by one.", f)
	default:
		return w27P(o, fmt.Sprintf("Merge sort on %d elements copies how many elements per level?", n), strconv.Itoa(n), "Every level touches every element once.", f)
	}
}

func w27BinarySearch(o int) generator.Problem {
	n := w27N(2, 60)
	f := map[string]string{}
	w27I(f, "n", n)
	switch o {
	case 1:
		return w27P(o, fmt.Sprintf("Binary search over %d sorted items needs at most how many comparisons?", n), strconv.Itoa(w27CeilLog2(n)), "Each comparison halves the interval.", f)
	case 2:
		return w27P(o, fmt.Sprintf("A binary search halves an interval of %d items. How many halvings are needed in the worst case?", n), strconv.Itoa(w27CeilLog2(n)), "The interval shrinks to one item.", f)
	default:
		return w27P(o, fmt.Sprintf("Binary search on an array of %d items may return which largest index?", n), strconv.Itoa(n-1), "Indices start at zero.", f)
	}
}

func w27Dijkstra(o int) generator.Problem {
	n := w27N(3, 35)
	f := map[string]string{}
	w27I(f, "n", n)
	switch o {
	case 1:
		return w27P(o, fmt.Sprintf("Dijkstra's algorithm runs on the complete undirected graph $K_{%d}$ with positive weights. With adjacency lists, each finalised vertex scans all of its incident edges. How many edge scans are made in total?", n), strconv.Itoa(n*(n-1)), "Each of the \\(n\\) vertices has \\(n-1\\) incident edges, so \\(n(n-1)\\) edge scans are made.", f)
	case 2:
		return w27P(o, fmt.Sprintf("A path has %d vertices labelled \\(1\\) to \\(%d\\). The edge joining \\(i\\) to \\(i+1\\) has weight \\(i\\). What is the shortest-path distance from vertex \\(1\\) to vertex \\(%d\\)?", n, n, n), strconv.Itoa(n*(n-1)/2), "The path is unique, so its length is \\(1+2+\\dots+(n-1)=n(n-1)/2\\).", f)
	default:
		ans := (n - 1) * n * (2*n - 1) / 6
		return w27P(o, fmt.Sprintf("A path has %d vertices labelled \\(1\\) to \\(%d\\). The edge joining \\(i\\) to \\(i+1\\) has weight \\(i^2\\). What is the shortest-path distance from vertex \\(1\\) to vertex \\(%d\\)?", n, n, n), strconv.Itoa(ans), "The unique path has length \\(1^2+2^2+\\dots+(n-1)^2=(n-1)n(2n-1)/6\\).", f)
	}
}

func w27Huffman(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		d := w27N(2, 12)
		n := 1 << uint(d)
		w27I(f, "n", n)
		w27I(f, "d", d)
		return w27P(o, fmt.Sprintf("A Huffman code is built for %d equally likely symbols. On average, how many bits does one symbol use?", n), strconv.Itoa(d), "Equal weights give a balanced binary tree of depth log2(n)=d.", f)
	case 2:
		n := w27N(3, 100)
		w27I(f, "n", n)
		return w27P(o, fmt.Sprintf("A fixed-length binary code must assign a distinct codeword to each of %d symbols. What is the minimum codeword length in bits?", n), strconv.Itoa(w27CeilLog2(n)), "With b bits there are 2^b codewords, so the minimum b is ceil(log2 n).", f)
	default:
		d := w27N(2, 10)
		n := 1 << uint(d)
		w27I(f, "n", n)
		w27I(f, "d", d)
		return w27P(o, fmt.Sprintf("A Huffman code encodes %d equally likely symbols. A message contains %d such symbols. How many bits does the encoded message use in total?", n, n), strconv.Itoa(n*d), "Each symbol has code length log2(n)=d, so n symbols use n*d bits.", f)
	}
}

func w27Backtracking(o int) generator.Problem {
	n := w27N(2, 5)
	k := w27N(2, 5)
	f := map[string]string{}
	w27I(f, "n", n)
	w27I(f, "k", k)
	switch o {
	case 1:
		ans := (w27Pow(k, n+1) - 1) / (k - 1)
		return w27P(o, fmt.Sprintf("A backtracking search explores every node of a complete %d-ary decision tree of depth %d, with the root at depth 0. How many nodes does it visit?", k, n), strconv.Itoa(ans), "A full k-ary tree of depth n has 1+k+...+k^n=(k^(n+1)-1)/(k-1) nodes.", f)
	case 2:
		return w27P(o, fmt.Sprintf("A search tree has depth %d and %d choices at every level. How many leaves does it have?", n, k), strconv.Itoa(w27Pow(k, n)), "Every level multiplies the number of leaves by k, giving k^n leaves.", f)
	default:
		ans := (w27Pow(k, n) - 1) / (k - 1)
		return w27P(o, fmt.Sprintf("A complete %d-ary decision tree has depth %d. How many internal nodes, excluding the leaves, does it contain?", k, n), strconv.Itoa(ans), "Internal nodes are levels 0 through n-1, giving 1+k+...+k^(n-1)=(k^n-1)/(k-1).", f)
	}
}

func w27BranchBound(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		n := w27N(3, 35)
		w27I(f, "n", n)
		return w27P(o, fmt.Sprintf("A branch-and-bound search considers %d binary decisions and explores every subset in the worst case. How many subsets can it visit?", n), strconv.Itoa(w27Pow(2, n)), "Each of the n decisions has two choices, giving 2^n subsets.", f)
	case 2:
		n := w27N(3, 11)
		w27I(f, "n", n)
		return w27P(o, fmt.Sprintf("A branch-and-bound algorithm enumerates tours on %d cities, fixing the starting city. How many distinct tours are possible?", n), strconv.Itoa(w27Factorial(n-1)), "After fixing the start, the remaining n-1 cities can be ordered in (n-1)! ways.", f)
	default:
		n := w27N(2, 30)
		w27I(f, "n", n)
		return w27P(o, fmt.Sprintf("A binary branch-and-bound tree has depth %d, with the root at depth 0 and leaves at depth %d. If nothing is pruned, how many nodes are visited?", n, n), strconv.Itoa(w27Pow(2, n+1)-1), "A full binary tree of depth n has 1+2+...+2^n=2^(n+1)-1 nodes.", f)
	}
}

func w27Entropy(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		d := w27N(2, 12)
		k := 1 << uint(d)
		w27I(f, "k", k)
		w27I(f, "d", d)
		return w27P(o, fmt.Sprintf("A source emits %d equally likely symbols. What is its Shannon entropy in bits?", k), strconv.Itoa(d), "For k=2^d equally likely outcomes, entropy is log2(k)=d bits per symbol.", f)
	case 2:
		k := w27N(3, 100)
		w27I(f, "k", k)
		return w27P(o, fmt.Sprintf("A source has %d equally likely symbols. A fixed-length binary code uses the same codeword length for every symbol. What is the minimum codeword length in bits?", k), strconv.Itoa(w27CeilLog2(k)), "A binary code of length b has 2^b strings, so b must be at least ceil(log2 k).", f)
	default:
		d := w27N(2, 10)
		k := 1 << uint(d)
		m := w27N(2, 10)
		w27I(f, "k", k)
		w27I(f, "d", d)
		w27I(f, "m", m)
		return w27P(o, fmt.Sprintf("A source emits %d equally likely symbols and %d symbols are sent independently. What is the total Shannon entropy of the message in bits?", k, m), strconv.Itoa(m*d), "Each symbol carries log2(k)=d bits, so m symbols carry m*d bits.", f)
	}
}

func w27Convolutional(o int) generator.Problem {
	k := w27N(2, 12)
	f := map[string]string{}
	w27I(f, "k", k)
	switch o {
	case 1:
		return w27P(o, fmt.Sprintf("A convolutional code has constraint length %d. How many input bits influence one output window?", k), strconv.Itoa(k), "The constraint length counts the window.", f)
	case 2:
		return w27P(o, fmt.Sprintf("A convolutional encoder has memory %d. How many previous input bits are retained?", k), strconv.Itoa(k), "Memory is the number of stored bits.", f)
	default:
		return w27P(o, fmt.Sprintf("An encoder with %d memory bits has how many states?", k), strconv.Itoa(w27Pow(2, k)), "Each memory bit doubles the states.", f)
	}
}

func w27LDPC(o int) generator.Problem {
	switch o {
	case 1:
		dc := w27N(3, 8)
		t := w27N(2, 12)
		dv := w27N(2, dc-1)
		n := t * dc
		f := map[string]string{}
		w27I(f, "n", n)
		w27I(f, "dv", dv)
		w27I(f, "dc", dc)
		return w27P(o, fmt.Sprintf("A regular LDPC code has %d variable nodes, each of degree %d in its Tanner graph. How many edges does the Tanner graph have?", n, dv), strconv.Itoa(n*dv), "Every variable node touches \\(dv\\) check edges, so the graph has \\(n\\cdot dv\\) edges.", f)
	case 2:
		dc := w27N(3, 8)
		t := w27N(2, 12)
		dv := w27N(2, dc-1)
		n := t * dc
		m := t * dv
		f := map[string]string{}
		w27I(f, "n", n)
		w27I(f, "dv", dv)
		w27I(f, "dc", dc)
		w27I(f, "m", m)
		return w27P(o, fmt.Sprintf("A regular LDPC code has %d variable nodes of degree %d and check nodes of degree %d. How many check nodes does its Tanner graph have?", n, dv, dc), strconv.Itoa(m), "Counting edges from both sides gives \\(n\\cdot dv=m\\cdot dc\\), so \\(m=n\\cdot dv/dc\\).", f)
	default:
		r := w27N(2, 20)
		n := w27N(r+2, 60)
		f := map[string]string{}
		w27I(f, "n", n)
		w27I(f, "m", r)
		return w27P(o, fmt.Sprintf("An LDPC parity-check matrix has %d columns and %d independent rows. How many information bits does the code carry?", n, r), strconv.Itoa(n-r), "Independent parity checks reduce the dimension by one each, so \\(k=n-r\\).", f)
	}
}

func w27BCH(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		t := w27N(1, 20)
		w27I(f, "t", t)
		return w27P(o, fmt.Sprintf("A BCH code is designed to correct %d errors per block. What is its designed minimum distance?", t), strconv.Itoa(2*t+1), "A code that corrects \\(t\\) errors needs minimum distance at least \\(2t+1\\).", f)
	case 2:
		m := w27N(3, 10)
		w27I(f, "m", m)
		return w27P(o, fmt.Sprintf("A primitive binary BCH code is built over the field with \\(2^{%d}\\) elements. What is its block length?", m), strconv.Itoa(w27Pow(2, m)-1), "A primitive BCH code has block length \\(2^m-1\\).", f)
	default:
		m := w27N(3, 10)
		t := w27N(2, 15)
		w27I(f, "m", m)
		w27I(f, "t", t)
		return w27P(o, fmt.Sprintf("A binary BCH code uses an %d-bit field and corrects %d errors. How many parity-check bits does the \\(mt\\) bound allow at most?", m, t), strconv.Itoa(m*t), "The generator polynomial has degree at most \\(mt\\), so redundancy is at most \\(mt\\).", f)
	}
}

func w27Singleton(o int) generator.Problem {
	n := w27N(3, 60)
	k := w27N(1, 29)
	f := map[string]string{}
	w27I(f, "n", n)
	w27I(f, "k", k)
	switch o {
	case 1:
		return w27P(o, fmt.Sprintf("The Singleton bound for a code of length %d with %d information symbols gives distance at most what value?", n, k), strconv.Itoa(n-k+1), "The bound is n-k+1.", f)
	case 2:
		return w27P(o, fmt.Sprintf("A code of length %d carries %d information symbols. How many redundant symbols does it have?", n, k), strconv.Itoa(n-k), "Redundancy is the difference.", f)
	default:
		return w27P(o, fmt.Sprintf("An MDS code of length %d meets the Singleton bound with equality. How many symbols separate the distance from the redundancy?", n), "1", "Distance equals redundancy plus one.", f)
	}
}

func w27Space(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		d := w27N(2, 12)
		n := 1 << uint(d)
		w27I(f, "n", n)
		w27I(f, "d", d)
		return w27P(o, fmt.Sprintf("An algorithm uses n log base 2 of n bits of working memory on input size n. For n=%d, how many bits does it use?", n), strconv.Itoa(n*d), "Since \\(n=2^d\\), \\(\\log_2(n)=d\\) and \\(n\\log_2(n)=n\\cdot d\\).", f)
	case 2:
		d := w27N(2, 15)
		n := w27Pow(2, d) - 1
		w27I(f, "n", n)
		w27I(f, "d", d)
		return w27P(o, fmt.Sprintf("An algorithm stores the integer %d in unsigned binary. How many bits are needed?", n), strconv.Itoa(d), "The integer \\(2^d-1\\) has \\(d\\) binary digits, all equal to one.", f)
	default:
		n := w27N(2, 30)
		r := w27N(2, 30)
		b := w27N(4, 16)
		w27I(f, "n", n)
		w27I(f, "r", r)
		w27I(f, "b", b)
		return w27P(o, fmt.Sprintf("A dynamic-programming table has %d rows and %d columns. Each entry occupies %d bits. How many bits does the table occupy in total?", n, r, b), strconv.Itoa(n*r*b), "There are \\(n\\cdot r\\) entries and each entry uses \\(b\\) bits, so the total is \\(n\\cdot r\\cdot b\\) bits.", f)
	}
}

func w27Hierarchy(o int) generator.Problem {
	n := w27N(2, 60)
	f := map[string]string{}
	w27I(f, "n", n)
	switch o {
	case 1:
		return w27P(o, fmt.Sprintf("The time hierarchy theorem compares time %d with time %d log %d. How many logarithmic factors are added?", n, n, n), "1", "One logarithmic factor separates the classes.", f)
	case 2:
		return w27P(o, fmt.Sprintf("The time hierarchy theorem separates two time classes at input size %d. How many classes does it compare?", n), "2", "The theorem compares a smaller and a larger time class.", f)
	default:
		return w27P(o, fmt.Sprintf("A separation at input size %d is strict when the larger bound exceeds the smaller. Enter 1 when the classes are distinct.", n), "1", "More time buys strictly more problems.", f)
	}
}

func w27CoNP(o int) generator.Problem {
	n := w27N(2, 60)
	f := map[string]string{}
	w27I(f, "n", n)
	switch o {
	case 1:
		return w27P(o, fmt.Sprintf("A language in coNP has complements whose certificates are checked for %d inputs. How many languages are complemented?", n), strconv.Itoa(n), "One complement per language.", f)
	case 2:
		return w27P(o, fmt.Sprintf("A coNP certificate for an input of size %d is verified in how many passes over the certificate?", n), "1", "Verification is one polynomial pass.", f)
	default:
		return w27P(o, fmt.Sprintf("coNP is the complement class of NP for an input of size %d. How many classes are paired in that definition?", n), "2", "NP and coNP are two classes.", f)
	}
}

func w27PSPACE(o int) generator.Problem {
	k := w27N(1, 12)
	n := w27N(2, 60)
	f := map[string]string{}
	w27I(f, "k", k)
	w27I(f, "n", n)
	switch o {
	case 1:
		return w27P(o, fmt.Sprintf("A polynomial-space machine uses n to the power %d cells on input size %d. What is the exponent?", k, n), strconv.Itoa(k), "The exponent is fixed.", f)
	case 2:
		return w27P(o, fmt.Sprintf("A quantified Boolean formula with %d quantifier alternations is evaluated in polynomial space. How many alternation types are there?", k), "2", "Quantifiers are universal or existential.", f)
	default:
		return w27P(o, fmt.Sprintf("A PSPACE computation on input size %d has a polynomial bound of degree %d. How many terms can the polynomial have at most?", n, k), strconv.Itoa(k+1), "A degree k polynomial has k+1 coefficients.", f)
	}
}

func w27Approx(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		m := w27N(2, 30)
		w27I(f, "m", m)
		return w27P(o, fmt.Sprintf("A greedy maximal matching has %d edges. Taking both endpoints of every matching edge gives a vertex cover. How many vertices are in that cover?", m), strconv.Itoa(2*m), "Each of the \\(m\\) disjoint matching edges contributes two endpoints, so the cover has \\(2m\\) vertices.", f)
	case 2:
		r := w27N(2, 15)
		c := w27N(2, 25)
		w27I(f, "r", r)
		w27I(f, "c", c)
		return w27P(o, fmt.Sprintf("An algorithm is an r-approximation criterion with r=%d. On an instance whose optimal cost is %d, what is the largest cost the algorithm's guarantee allows?", r, c), strconv.Itoa(r*c), "The approximation guarantee allows cost at most \\(r\\) times the optimum, so \\(r*c\\).", f)
	default:
		n := w27N(2, 8)
		k := w27N(2, 4)
		w27I(f, "n", n)
		w27I(f, "k", k)
		return w27P(o, fmt.Sprintf("An approximation scheme takes \\(O(n^k)\\) time for an input of size \\(n\\) when \\(k=%d\\). For \\(n=%d\\), what is the value of \\(n^k\\)?", k, n), strconv.Itoa(w27Pow(n, k)), "Raise \\(n\\) to the exponent \\(k\\) to bound the polynomial factor.", f)
	}
}

func w27FPT(o int) generator.Problem {
	k := w27N(1, 12)
	n := w27N(2, 60)
	f := map[string]string{}
	w27I(f, "k", k)
	w27I(f, "n", n)
	switch o {
	case 1:
		return w27P(o, fmt.Sprintf("An FPT algorithm runs in $f(k) n^c$ with parameter %d. What is the parameter value?", k), strconv.Itoa(k), "The parameter is k.", f)
	case 2:
		return w27P(o, fmt.Sprintf("An FPT runtime of $f(%d) n^c$ confines the exponential cost to the parameter. What is the parameter?", k), strconv.Itoa(k), "The exponent is a function of k.", f)
	default:
		return w27P(o, fmt.Sprintf("An FPT algorithm on %d vertices with parameter %d has polynomial degree c. How many constant factors multiply the polynomial?", n, k), "1", "The polynomial factor is n to a constant power.", f)
	}
}

func w27Homogeneous(o int) generator.Problem {
	k := w27N(1, 12)
	f := map[string]string{}
	w27I(f, "k", k)
	switch o {
	case 1:
		return w27P(o, fmt.Sprintf("A homogeneous linear recurrence has %d previous terms. What is its order?", k), strconv.Itoa(k), "The order counts the previous terms.", f)
	case 2:
		return w27P(o, fmt.Sprintf("A homogeneous recurrence of order %d needs how many initial conditions?", k), strconv.Itoa(k), "One condition per order.", f)
	default:
		return w27P(o, fmt.Sprintf("A homogeneous recurrence of order %d has a characteristic polynomial of what degree?", k), strconv.Itoa(k), "The characteristic degree equals the order.", f)
	}
}

func w27Characteristic(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		r := w27N(2, 20)
		s := w27N(2, 20)
		for r == s {
			s = w27N(2, 20)
		}
		w27I(f, "r", r)
		w27I(f, "s", s)
		return w27P(o, fmt.Sprintf("A recurrence has characteristic polynomial (x-%d)(x-%d). What is its constant term?", r, s), strconv.Itoa(r*s), "Expanding (x-r)(x-s) gives constant term rs.", f)
	case 2:
		m := w27N(2, 15)
		w27I(f, "m", m)
		return w27P(o, fmt.Sprintf("A characteristic polynomial has two distinct simple roots and one root of multiplicity %d. How many arbitrary constants appear in the general solution?", m), strconv.Itoa(m+2), "Two simple roots contribute two constants and a root of multiplicity m contributes m constants.", f)
	default:
		r := w27N(2, 12)
		s := w27N(2, 12)
		t := w27N(2, 12)
		w27I(f, "r", r)
		w27I(f, "s", s)
		w27I(f, "t", t)
		return w27P(o, fmt.Sprintf("A characteristic polynomial has roots %d, %d and %d. What is the coefficient of x in (x-r)(x-s)(x-t)?", r, s, t), strconv.Itoa(r*s+r*t+s*t), "Expanding gives coefficient x equal to rs+rt+st.", f)
	}
}

func w27Nonhomogeneous(o int) generator.Problem {
	k := w27N(1, 12)
	d := w27N(1, 12)
	f := map[string]string{}
	w27I(f, "k", k)
	w27I(f, "d", d)
	switch o {
	case 1:
		return w27P(o, fmt.Sprintf("A nonhomogeneous recurrence of order %d has how many particular solutions in its general solution?", k), "1", "One particular solution is added to the homogeneous part.", f)
	case 2:
		return w27P(o, fmt.Sprintf("The homogeneous part of a recurrence has order %d. How many arbitrary constants does it contain?", k), strconv.Itoa(k), "One constant per order.", f)
	default:
		return w27P(o, fmt.Sprintf("A forcing term is a polynomial of degree %d. How many coefficients does the trial solution have?", d), strconv.Itoa(d+1), "A degree d polynomial has d+1 coefficients.", f)
	}
}

func w27Zeckendorf(o int) generator.Problem {
	n := w27N(2, 60)
	f := map[string]string{}
	w27I(f, "n", n)
	switch o {
	case 1:
		return w27P(o, fmt.Sprintf("A Zeckendorf representation uses %d Fibonacci numbers. How many summands are there?", n), strconv.Itoa(n), "One summand per chosen number.", f)
	case 2:
		return w27P(o, fmt.Sprintf("A Zeckendorf representation of %d uses non-consecutive Fibonacci numbers. How many consecutive pairs may appear?", n), "0", "No two chosen numbers are adjacent.", f)
	default:
		return w27P(o, fmt.Sprintf("Every positive integer at most %d has how many Zeckendorf representations?", n), "1", "The representation is unique.", f)
	}
}

func w27ContinuedFraction(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		a := w27N(1, 20)
		b := w27N(2, 20)
		w27I(f, "a", a)
		w27I(f, "b", b)
		return w27P(o, fmt.Sprintf("The continued fraction [%d; %d] equals a reduced fraction. What is its numerator?", a, b), strconv.Itoa(a*b+1), "\\(a+1/b=(ab+1)/b\\) and \\(\\gcd(ab+1,b)=1\\), so the numerator is \\(ab+1\\).", f)
	case 2:
		a := w27N(1, 10)
		b := w27N(2, 10)
		c := w27N(2, 10)
		w27I(f, "a", a)
		w27I(f, "b", b)
		w27I(f, "c", c)
		return w27P(o, fmt.Sprintf("The continued fraction [%d; %d, %d] equals a reduced fraction. What is its numerator?", a, b, c), strconv.Itoa(a*b*c+a+c), "\\(a+1/(b+1/c)=(a(bc+1)+c)/(bc+1)\\), so the numerator is \\(abc+a+c\\).", f)
	default:
		n := w27N(2, 15)
		w27I(f, "n", n)
		return w27P(o, fmt.Sprintf("A finite continued fraction has %d partial quotients, all equal to 1. Written as a single reduced fraction, what is its numerator?", n), strconv.Itoa(w27Fib(n+1)), "The numerators of \\([1;1,\\ldots,1]\\) follow Fibonacci numbers \\(F_{n+1}\\) with \\(F_1=F_2=1\\).", f)
	}
}

func w27Ackermann(o int) generator.Problem {
	m := w27N(0, 3)
	n := w27N(0, 4)
	f := map[string]string{}
	w27I(f, "m", m)
	w27I(f, "n", n)
	switch o {
	case 1:
		return w27P(o, fmt.Sprintf("The Ackermann function A(%d,%d) is defined by how many recursive branches?", m, n), "2", "One branch reduces the first argument, one the second.", f)
	case 2:
		return w27P(o, fmt.Sprintf("The Ackermann function A(%d,%d) takes how many arguments?", m, n), "2", "Ackermann is a two-argument function.", f)
	default:
		return w27P(o, fmt.Sprintf("Evaluating A(%d,%d) nests calls until the first argument reaches zero. What value of the first argument ends the recursion?", m, n), "0", "The base case has first argument zero.", f)
	}
}

func w27Cardinality(o int) generator.Problem {
	n := w27N(1, 20)
	m := w27N(1, 20)
	if o == 1 {
		n = w27N(1, 10)
	}
	f := map[string]string{}
	w27I(f, "n", n)
	w27I(f, "m", m)
	switch o {
	case 1:
		return w27P(o, fmt.Sprintf("A finite set has %d elements. How many subsets does it have?", n), strconv.Itoa(w27Pow(2, n)), "Each element is in or out.", f)
	case 2:
		return w27P(o, fmt.Sprintf("Set A has %d elements and set B has %d. How many ordered pairs does A times B contain?", n, m), strconv.Itoa(n*m), "Multiply the sizes.", f)
	default:
		return w27P(o, fmt.Sprintf("A finite set has %d elements. What is its cardinality?", n), strconv.Itoa(n), "Cardinality counts the elements.", f)
	}
}

func w27Cartesian(o int) generator.Problem {
	n := w27N(1, 20)
	m := w27N(1, 20)
	if o != 1 && o != 2 {
		// Pick (n, m) with 2 <= n*m <= 12 so 2^(n*m) <= 4096 never overflows int64.
		pairs := [][2]int{
			{1, 2}, {1, 3}, {1, 4}, {1, 5}, {1, 6}, {1, 7}, {1, 8}, {1, 9}, {1, 10},
			{2, 2}, {2, 3}, {2, 4}, {2, 5}, {2, 6},
			{3, 2}, {3, 3}, {3, 4},
			{4, 2}, {4, 3}, {5, 2}, {6, 2},
		}
		pick := pairs[rand.Intn(len(pairs))]
		n, m = pick[0], pick[1]
	}
	f := map[string]string{}
	w27I(f, "n", n)
	w27I(f, "m", m)
	switch o {
	case 1:
		return w27P(o, fmt.Sprintf("A product set is built from sets of sizes %d and %d. How many pairs does it contain?", n, m), strconv.Itoa(n*m), "The product has n times m pairs.", f)
	case 2:
		return w27P(o, fmt.Sprintf("An ordered pair built from a set of size %d has how many coordinates?", n), "2", "A pair has two coordinates.", f)
	default:
		return w27P(o, fmt.Sprintf("Sets of sizes %d and %d form a product of size %d. How many members does its power set have?", n, m, n*m), strconv.Itoa(w27Pow(2, n*m)), "A set of size k has 2^k subsets.", f)
	}
}

func w27Classes(o int) generator.Problem {
	k := w27N(2, 30)
	f := map[string]string{}
	w27I(f, "k", k)
	switch o {
	case 1:
		return w27P(o, fmt.Sprintf("A set is partitioned into %d equivalence classes. How many classes are there?", k), strconv.Itoa(k), "The partition lists every class.", f)
	case 2:
		return w27P(o, fmt.Sprintf("An equivalence relation partitions its set into %d blocks. How many parts does the partition have?", k), strconv.Itoa(k), "One part per class.", f)
	default:
		return w27P(o, fmt.Sprintf("Every element of a set with %d classes is related to itself. How many reflexive pairs per element?", k), "1", "Reflexivity relates an element to itself once.", f)
	}
}

func w27Lattice(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		k := w27N(2, 10)
		w27I(f, "k", k)
		return w27P(o, fmt.Sprintf("In the Boolean lattice of subsets of a %d-element set, how many ordered pairs (A,B) satisfy that A is a subset of B?", k), strconv.Itoa(w27Pow(3, k)), "For each element there are three choices: in A and B, in B only, or in neither. This gives 3^k pairs.", f)
	case 2:
		k := w27N(2, 12)
		w27I(f, "k", k)
		return w27P(o, fmt.Sprintf("The Boolean lattice of subsets of a %d-element set is drawn as a Hasse diagram. How many covering edges does it have?", k), strconv.Itoa(k*w27Pow(2, k-1)), "Choose the smaller subset in 2^k ways and one of k elements to add; dividing by two for the edge's two endpoints gives k*2^(k-1).", f)
	default:
		m := w27N(2, 10)
		n := w27N(2, 10)
		w27I(f, "m", m)
		w27I(f, "n", n)
		return w27P(o, fmt.Sprintf("The product of an %d-element chain and an %d-element chain is a lattice. How many order ideals (downsets) does it have?", m, n), strconv.Itoa(w27Choose(m+n, m)), "Order ideals of a product of two chains correspond to monotone lattice paths, counted by binomial(m+n,m).", f)
	}
}

func w27Invariant(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		n := w27N(3, 60)
		w27I(f, "n", n)
		return w27P(o, fmt.Sprintf("A loop maintains the invariant that after \\(i\\) iterations the running sum is \\(i(i+1)/2\\). What is the sum after %d iterations?", n), strconv.Itoa(n*(n+1)/2), "Substitute \\(i=n\\) into the invariant \\(i(i+1)/2\\).", f)
	case 2:
		n := w27N(2, 20)
		w27I(f, "n", n)
		return w27P(o, fmt.Sprintf("A loop maintains the invariant that after \\(i\\) iterations \\(S=2^i-1\\). Starting from \\(S=0\\) at \\(i=0\\), what is \\(S\\) after %d iterations?", n), strconv.Itoa(w27Pow(2, n)-1), "The invariant gives \\(S=2^n-1\\) after \\(n\\) iterations.", f)
	default:
		n := w27N(3, 30)
		w27I(f, "n", n)
		return w27P(o, fmt.Sprintf("A loop maintains the invariant that after \\(i\\) iterations the running sum is the sum of squares \\(1^2+\\dots+i^2\\). What is the sum after %d iterations?", n), strconv.Itoa(n*(n+1)*(2*n+1)/6), "The closed form for the sum of squares is \\(n(n+1)(2n+1)/6\\).", f)
	}
}

func w27Diagonal(o int) generator.Problem {
	n := w27N(2, 60)
	f := map[string]string{}
	w27I(f, "n", n)
	switch o {
	case 1:
		return w27P(o, fmt.Sprintf("Cantor's diagonal argument changes the %d-th digit of the %d-th listed number. How many digits are inspected?", n, n), strconv.Itoa(n), "One digit per listed number.", f)
	case 2:
		return w27P(o, fmt.Sprintf("The diagonal construction differs from a listing of %d numbers at how many positions?", n), strconv.Itoa(n), "It differs at every diagonal position.", f)
	default:
		return w27P(o, fmt.Sprintf("Cantor's argument with %d listed numbers shows the reals cannot be listed. Enter 1 when the reals are uncountable.", n), "1", "No listing exhausts the reals.", f)
	}
}

func w27Descent(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		n := w27N(2, 60)
		w27I(f, "n", n)
		return w27P(o, fmt.Sprintf("An infinite descent argument starts with a strictly decreasing sequence of nonnegative integers whose first term is %d. What is the maximum possible number of terms in the sequence?", n), strconv.Itoa(n+1), "The longest strictly decreasing sequence is n,n-1,...,0, which has n+1 terms.", f)
	case 2:
		a := w27N(10, 150)
		b := w27N(2, a-1)
		steps := w27EuclidSteps(a, b)
		for steps == a || steps == b {
			b = w27N(2, a-1)
			steps = w27EuclidSteps(a, b)
		}
		w27I(f, "a", a)
		w27I(f, "b", b)
		return w27P(o, fmt.Sprintf("Euclidean descent replaces (a,b) with (b,a mod b) until the second coordinate is zero. Starting from (%d,%d), how many replacements are made?", a, b), strconv.Itoa(steps), "Each replacement is one division step of the Euclidean algorithm.", f)
	default:
		k := w27N(2, 14)
		n := 1 << uint(k)
		w27I(f, "n", n)
		w27I(f, "k", k)
		return w27P(o, fmt.Sprintf("A descent step halves an even positive integer. Starting from %d, how many halving steps does it take to reach 1?", n), strconv.Itoa(k), "The number is 2^k, so k halving steps are needed.", f)
	}
}

func w27Constructive(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		k := w27N(2, 30)
		w27I(f, "k", k)
		return w27P(o, fmt.Sprintf("A constructive proof uses the Pythagorean triple \\((2k, k^2-1, k^2+1)\\) with \\(k=%d\\). What is the hypotenuse?", k), strconv.Itoa(k*k+1), "Substitute \\(k\\) into the hypotenuse \\(k^2+1\\).", f)
	case 2:
		n := w27N(2, 16)
		w27I(f, "n", n)
		return w27P(o, fmt.Sprintf("Euclid's construction gives %d consecutive composite numbers starting at \\((%d+1)!+2\\). What is the first composite number in that list?", n, n), strconv.Itoa(w27Factorial(n+1)+2), "The first number is \\((n+1)!+2\\), which is divisible by 2.", f)
	default:
		primes := []int{7, 11, 13, 17, 19, 23, 29}
		b := primes[rand.Intn(len(primes))]
		var a, inv int
		for tries := 0; tries < 200; tries++ {
			cand := w27N(2, b-1)
			candInv, ok := w27ModInverse(cand, b)
			if ok && candInv != cand && candInv != 1 {
				a, inv = cand, candInv
				break
			}
		}
		if a == 0 {
			a = 2
			if v, ok := w27ModInverse(a, b); ok {
				inv = v
			} else {
				a, b, inv = 2, 7, 4
			}
		}
		w27I(f, "a", a)
		w27I(f, "b", b)
		return w27P(o, fmt.Sprintf("A constructive Bezout argument finds a positive integer \\(x\\) with \\(ax \\equiv 1 \\pmod{b}\\). For \\(a=%d\\) and \\(b=%d\\), what is the least positive \\(x\\)?", a, b), strconv.Itoa(inv), "The extended Euclidean algorithm produces the inverse of a modulo b.", f)
	}
}

func w27Nonconstructive(o int) generator.Problem {
	n := w27N(2, 60)
	f := map[string]string{}
	w27I(f, "n", n)
	switch o {
	case 1:
		return w27P(o, fmt.Sprintf("A nonconstructive proof shows existence by contradiction over %d cases. How many witnesses are exhibited?", n), "0", "Existence is shown without a witness.", f)
	case 2:
		return w27P(o, fmt.Sprintf("A nonconstructive argument assumes the negation and derives a contradiction in %d steps. How many contradictions are derived?", n), "1", "A single contradiction suffices.", f)
	default:
		return w27P(o, fmt.Sprintf("A counting argument shows that %d objects cannot all avoid a property. How many objects must have the property at least?", n), "1", "At least one object has it.", f)
	}
}

func w27Factorial(n int) int {
	r := 1
	for i := 2; i <= n; i++ {
		r *= i
	}
	return r
}

func w27Choose(n, k int) int {
	if k < 0 || k > n {
		return 0
	}
	if k > n-k {
		k = n - k
	}
	r := 1
	for i := 1; i <= k; i++ {
		r = r * (n - k + i) / i
	}
	return r
}

func w27Fib(n int) int {
	a, b := 0, 1
	for i := 0; i < n; i++ {
		a, b = b, a+b
	}
	return a
}

func w27GCD(a, b int) int {
	for b != 0 {
		a, b = b, a%b
	}
	return a
}

func w27EuclidSteps(a, b int) int {
	steps := 0
	for b != 0 {
		a, b = b, a%b
		steps++
	}
	return steps
}

func w27ModInverse(a, m int) (int, bool) {
	if w27GCD(a, m) != 1 {
		return 0, false
	}
	oldR, r := a, m
	oldS, s := 1, 0
	for r != 0 {
		q := oldR / r
		oldR, r = r, oldR-q*r
		oldS, s = s, oldS-q*s
	}
	if oldR != 1 {
		return 0, false
	}
	inv := oldS % m
	if inv < 0 {
		inv += m
	}
	return inv, true
}

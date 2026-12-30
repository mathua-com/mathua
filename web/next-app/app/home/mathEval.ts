// Lightweight recursive-descent evaluator for landing-page algebraic equivalence
// checks. Accepts equivalent forms (commuted terms, parentheses, implicit
// multiplication, decimals, fractions and powers) without shipping a CAS runtime
// into the landing bundle.

const SAMPLE_POINTS = [-2.3, -1.1, -0.4, 0.7, 1.5, 2.9, 4.1]

type Token =
  | { kind: 'num'; value: number }
  | { kind: 'var' }
  | { kind: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { kind: 'lparen' }
  | { kind: 'rparen' }

function cleanExpression(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/·/g, '*')
    .replace(/÷/g, '/')
    .replace(/\*\*/g, '^')
    .replace(/^(?:f'\(x\)|dy\/dx|y'|det|x)\s*=\s*/i, '')
}

function tokenize(input: string): Token[] | null {
  const rawTokens: Token[] = []
  let i = 0
  while (i < input.length) {
    const ch = input[i]
    if (/\s/.test(ch)) {
      i++
      continue
    }
    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let end = i
      let dots = 0
      while (end < input.length && ((input[end] >= '0' && input[end] <= '9') || input[end] === '.')) {
        if (input[end] === '.') dots++
        end++
      }
      if (dots > 1) return null
      const num = Number(input.slice(i, end))
      if (!Number.isFinite(num)) return null
      rawTokens.push({ kind: 'num', value: num })
      i = end
      continue
    }
    if (ch === 'x') {
      rawTokens.push({ kind: 'var' })
      i++
      continue
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      rawTokens.push({ kind: 'op', value: ch })
      i++
      continue
    }
    if (ch === '(') {
      rawTokens.push({ kind: 'lparen' })
      i++
      continue
    }
    if (ch === ')') {
      rawTokens.push({ kind: 'rparen' })
      i++
      continue
    }
    return null
  }

  if (rawTokens.length === 0) return null

  const tokens: Token[] = []
  for (let idx = 0; idx < rawTokens.length; idx++) {
    const prev = tokens[tokens.length - 1]
    const curr = rawTokens[idx]
    const prevIsValue = prev && (prev.kind === 'num' || prev.kind === 'var' || prev.kind === 'rparen')
    const currStartsValue = curr.kind === 'var' || curr.kind === 'lparen' || curr.kind === 'num'
    if (prevIsValue && currStartsValue) {
      tokens.push({ kind: 'op', value: '*' })
    }
    tokens.push(curr)
  }
  return tokens
}

function evaluateTokens(tokens: Token[], x: number): number | null {
  let pos = 0

  function peek(): Token | undefined {
    return tokens[pos]
  }

  function parseAdd(): number | null {
    let left = parseMul()
    if (left === null) return null
    while (true) {
      const t = peek()
      if (t && t.kind === 'op' && (t.value === '+' || t.value === '-')) {
        pos++
        const right = parseMul()
        if (right === null) return null
        left = t.value === '+' ? left + right : left - right
      } else {
        break
      }
    }
    return left
  }

  function parseMul(): number | null {
    let left = parseUnary()
    if (left === null) return null
    while (true) {
      const t = peek()
      if (t && t.kind === 'op' && (t.value === '*' || t.value === '/')) {
        pos++
        const right = parseUnary()
        if (right === null) return null
        if (t.value === '/') {
          if (Math.abs(right) < 1e-12) return null
          left = left / right
        } else {
          left = left * right
        }
      } else {
        break
      }
    }
    return left
  }

  function parseUnary(): number | null {
    const t = peek()
    if (t && t.kind === 'op' && (t.value === '+' || t.value === '-')) {
      pos++
      const val = parseUnary()
      if (val === null) return null
      return t.value === '-' ? -val : val
    }
    return parsePow()
  }

  function parsePow(): number | null {
    const base = parseAtom()
    if (base === null) return null
    const t = peek()
    if (t && t.kind === 'op' && t.value === '^') {
      pos++
      const exp = parseUnary()
      if (exp === null) return null
      const res = Math.pow(base, exp)
      return Number.isFinite(res) ? res : null
    }
    return base
  }

  function parseAtom(): number | null {
    const t = peek()
    if (!t) return null
    if (t.kind === 'num') {
      pos++
      return t.value
    }
    if (t.kind === 'var') {
      pos++
      return x
    }
    if (t.kind === 'lparen') {
      pos++
      const inner = parseAdd()
      if (inner === null) return null
      const closing = peek()
      if (!closing || closing.kind !== 'rparen') return null
      pos++
      return inner
    }
    return null
  }

  const out = parseAdd()
  if (out === null || pos !== tokens.length || !Number.isFinite(out)) return null
  return out
}

export function evaluateExpression(
  raw: string,
  x: number,
  allowVariable = true,
): number | null {
  const cleaned = cleanExpression(raw)
  if (!cleaned) return null
  const tokens = tokenize(cleaned)
  if (!tokens) return null
  if (!allowVariable && tokens.some((t) => t.kind === 'var')) return null
  return evaluateTokens(tokens, x)
}

export function isEquivalentExpression(
  raw: string,
  expected: (x: number) => number,
  allowVariable = true,
): boolean {
  const cleaned = cleanExpression(raw)
  if (!cleaned) return false
  const tokens = tokenize(cleaned)
  if (!tokens) return false
  if (!allowVariable && tokens.some((t) => t.kind === 'var')) return false

  for (const x of SAMPLE_POINTS) {
    const actual = evaluateTokens(tokens, x)
    if (actual === null) return false
    const target = expected(x)
    if (Math.abs(actual - target) > 1e-6 * Math.max(1, Math.abs(target))) {
      return false
    }
  }
  return true
}

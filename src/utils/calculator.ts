/**
 * Safe arithmetic & scientific expression evaluator matching backend/python_api/ai/tools/calculator.py.
 * Uses a recursive-descent parser (no eval / Function) supporting +, -, *, /, //, %, ^, parentheses,
 * constants (pi, e, tau), and math functions (sqrt, sin, cos, tan, asin, acos, atan, log, log10, log2,
 * exp, floor, ceil, abs, round, min, max, factorial, gcd, pow).
 */

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
};

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) {
    throw new Error("Factorial requires an integer between 0 and 170");
  }
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

const FUNCTIONS: Record<string, (...args: number[]) => number> = {
  abs: (x) => Math.abs(x),
  round: (x, d = 0) => {
    const factor = 10 ** d;
    return Math.round(x * factor) / factor;
  },
  min: (...args) => Math.min(...args),
  max: (...args) => Math.max(...args),
  sum: (...args) => args.reduce((acc, v) => acc + v, 0),
  sqrt: (x) => Math.sqrt(x),
  sin: (x) => Math.sin(x),
  cos: (x) => Math.cos(x),
  tan: (x) => Math.tan(x),
  asin: (x) => Math.asin(x),
  acos: (x) => Math.acos(x),
  atan: (x) => Math.atan(x),
  log: (x) => Math.log(x),
  log10: (x) => Math.log10(x),
  log2: (x) => Math.log2(x),
  exp: (x) => Math.exp(x),
  floor: (x) => Math.floor(x),
  ceil: (x) => Math.ceil(x),
  factorial,
  gcd,
  pow: (a, b) => Math.pow(a, b),
};

type Token =
  | { type: "num"; value: number }
  | { type: "ident"; value: string }
  | { type: "op"; value: string }
  | { type: "paren"; value: "(" | ")" }
  | { type: "comma" };

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/\d|\./.test(ch)) {
      let numStr = "";
      while (i < expr.length && /[\d.]/.test(expr[i])) {
        numStr += expr[i++];
      }
      const val = Number(numStr);
      if (Number.isNaN(val)) throw new Error(`Invalid number: ${numStr}`);
      tokens.push({ type: "num", value: val });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let ident = "";
      while (i < expr.length && /[a-zA-Z0-9_]/.test(expr[i])) {
        ident += expr[i++];
      }
      tokens.push({ type: "ident", value: ident });
      continue;
    }
    if (ch === "(" || ch === ")") {
      tokens.push({ type: "paren", value: ch });
      i++;
      continue;
    }
    if (ch === ",") {
      tokens.push({ type: "comma" });
      i++;
      continue;
    }
    if (ch === "*" && expr[i + 1] === "*") {
      tokens.push({ type: "op", value: "**" });
      i += 2;
      continue;
    }
    if (ch === "/" && expr[i + 1] === "/") {
      tokens.push({ type: "op", value: "//" });
      i += 2;
      continue;
    }
    if ("+-*/%^".includes(ch)) {
      tokens.push({ type: "op", value: ch === "^" ? "**" : ch });
      i++;
      continue;
    }
    throw new Error(`Unsupported character '${ch}'`);
  }
  return tokens;
}

class Parser {
  private pos = 0;
  private tokens: Token[];
  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token | undefined {
    return this.tokens[this.pos++];
  }

  parse(): number {
    const val = this.parseAddSub();
    if (this.pos < this.tokens.length) {
      throw new Error("Unexpected trailing tokens");
    }
    return val;
  }

  private parseAddSub(): number {
    let left = this.parseMulDiv();
    while (true) {
      const t = this.peek();
      if (t?.type === "op" && (t.value === "+" || t.value === "-")) {
        this.consume();
        const right = this.parseMulDiv();
        left = t.value === "+" ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  private parseMulDiv(): number {
    let left = this.parseUnary();
    while (true) {
      const t = this.peek();
      if (t?.type === "op" && (t.value === "*" || t.value === "/" || t.value === "//" || t.value === "%")) {
        this.consume();
        const right = this.parseUnary();
        if (t.value === "*") left *= right;
        else if (t.value === "/") left /= right;
        else if (t.value === "//") left = Math.floor(left / right);
        else left %= right;
      } else {
        break;
      }
    }
    return left;
  }

  private parseUnary(): number {
    const t = this.peek();
    if (t?.type === "op" && (t.value === "+" || t.value === "-")) {
      this.consume();
      const v = this.parseUnary();
      return t.value === "-" ? -v : v;
    }
    return this.parsePower();
  }

  private parsePower(): number {
    const base = this.parsePrimary();
    const t = this.peek();
    if (t?.type === "op" && t.value === "**") {
      this.consume();
      const exp = this.parseUnary();
      return Math.pow(base, exp);
    }
    return base;
  }

  private parsePrimary(): number {
    const t = this.consume();
    if (!t) throw new Error("Unexpected end of expression");

    if (t.type === "num") return t.value;

    if (t.type === "paren" && t.value === "(") {
      const val = this.parseAddSub();
      const close = this.consume();
      if (close?.type !== "paren" || close.value !== ")") {
        throw new Error("Missing closing parenthesis");
      }
      return val;
    }

    if (t.type === "ident") {
      const next = this.peek();
      if (next?.type === "paren" && next.value === "(") {
        const fn = FUNCTIONS[t.value.toLowerCase()];
        if (!fn) throw new Error(`Unknown function '${t.value}'`);
        this.consume(); // '('
        const args: number[] = [];
        const maybeClose = this.peek();
        if (maybeClose?.type === "paren" && maybeClose.value === ")") {
          this.consume();
        } else {
          while (true) {
            args.push(this.parseAddSub());
            const sep = this.peek();
            if (sep?.type === "comma") {
              this.consume();
            } else if (sep?.type === "paren" && sep.value === ")") {
              this.consume();
              break;
            } else {
              throw new Error("Expected ',' or ')'");
            }
          }
        }
        return fn(...args);
      }
      if (t.value in CONSTANTS) {
        return CONSTANTS[t.value];
      }
      throw new Error(`Unknown identifier '${t.value}'`);
    }

    throw new Error("Unexpected token");
  }
}

export function extractMathExpression(message: string): string | null {
  let s = message.trim().replace(/[?.!\s]+$/, "");
  const prefixes = ["calculate", "compute", "what is", "what's", "eval", "calcule", "combien fait", "="];
  for (const prefix of prefixes) {
    if (s.toLowerCase().startsWith(prefix + " ")) {
      s = s.slice(prefix.length + 1).trim();
      break;
    }
  }
  if (!/^[\s\d.+\-*/(),%^a-zA-Z_]+$/.test(s)) return null;
  if (!/[+\-*/%^()]/.test(s)) return null;
  return s;
}

export function tryEvaluateMath(message: string): { expression: string; value: number; formatted: string } | null {
  const expr = extractMathExpression(message);
  if (!expr) return null;
  try {
    const tokens = tokenize(expr);
    const val = new Parser(tokens).parse();
    if (!Number.isFinite(val)) return null;
    const formatted = Number.isInteger(val) ? String(val) : Number(val.toPrecision(10)).toString();
    return { expression: expr, value: val, formatted };
  } catch {
    return null;
  }
}

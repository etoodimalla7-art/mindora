import { DocumentRecord } from "../types/mindora";

/**
 * Safe recursive-descent arithmetic evaluator (no eval/Function)
 * Supports: + - * / ^ % parentheses, sqrt(), sin(), cos(), tan(), log(), ln(), abs(), pi, e
 */
export function evaluateMathExpression(input: string): { ok: true; expression: string; result: number } | { ok: false } {
  const cleaned = input
    .replace(/calculate|compute|solve|evaluate|calcule|résous|what is|combien fait/gi, "")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .trim();

  // Only attempt evaluation when expression looks predominantly mathematical
  if (!cleaned || !/[\d]/.test(cleaned) || !/[+\-*/^%()]|sqrt|sin|cos|tan|log|ln|abs/i.test(cleaned)) {
    return { ok: false };
  }

  // Reject trailing prose sentences
  if (/[^0-9a-zA-Z+\-*/^%().\s]/.test(cleaned)) {
    return { ok: false };
  }

  type Token =
    | { type: "num"; value: number }
    | { type: "op"; value: string }
    | { type: "fn"; value: string }
    | { type: "lparen" }
    | { type: "rparen" };

  const tokens: Token[] = [];
  let i = 0;

  while (i < cleaned.length) {
    const ch = cleaned[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = "";
      while (i < cleaned.length && /[0-9.]/.test(cleaned[i])) {
        numStr += cleaned[i++];
      }
      const val = Number(numStr);
      if (Number.isNaN(val)) return { ok: false };
      tokens.push({ type: "num", value: val });
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      let ident = "";
      while (i < cleaned.length && /[a-zA-Z]/.test(cleaned[i])) {
        ident += cleaned[i++];
      }
      const lower = ident.toLowerCase();
      if (lower === "pi") {
        tokens.push({ type: "num", value: Math.PI });
      } else if (lower === "e") {
        tokens.push({ type: "num", value: Math.E });
      } else if (["sqrt", "sin", "cos", "tan", "log", "ln", "abs"].includes(lower)) {
        tokens.push({ type: "fn", value: lower });
      } else {
        return { ok: false };
      }
      continue;
    }
    if (ch === "(") {
      tokens.push({ type: "lparen" });
      i++;
      continue;
    }
    if (ch === ")") {
      tokens.push({ type: "rparen" });
      i++;
      continue;
    }
    if (["+", "-", "*", "/", "^", "%"].includes(ch)) {
      tokens.push({ type: "op", value: ch });
      i++;
      continue;
    }
    return { ok: false };
  }

  let pos = 0;

  function peek(): Token | undefined {
    return tokens[pos];
  }

  function consume(): Token {
    return tokens[pos++];
  }

  function parseExpression(): number {
    let left = parseTerm();
    while (peek()?.type === "op" && (peek() as { type: "op"; value: string }).value.match(/^[+-]$/)) {
      const op = (consume() as { type: "op"; value: string }).value;
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (peek()?.type === "op" && ["*", "/", "%"].includes((peek() as { type: "op"; value: string }).value)) {
      const op = (consume() as { type: "op"; value: string }).value;
      const right = parsePower();
      if (op === "*") left *= right;
      else if (op === "/") {
        if (right === 0) throw new Error("Division by zero");
        left /= right;
      } else left %= right;
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek()?.type === "op" && (peek() as { type: "op"; value: string }).value === "^") {
      consume();
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek()?.type === "op" && (peek() as { type: "op"; value: string }).value === "-") {
      consume();
      return -parseUnary();
    }
    if (peek()?.type === "op" && (peek() as { type: "op"; value: string }).value === "+") {
      consume();
      return parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const tok = peek();
    if (!tok) throw new Error("Unexpected end");
    if (tok.type === "num") {
      consume();
      return tok.value;
    }
    if (tok.type === "fn") {
      const fnName = (consume() as { type: "fn"; value: string }).value;
      if (peek()?.type !== "lparen") throw new Error("Expected (");
      consume();
      const arg = parseExpression();
      if (peek()?.type !== "rparen") throw new Error("Expected )");
      consume();
      switch (fnName) {
        case "sqrt":
          return Math.sqrt(arg);
        case "sin":
          return Math.sin(arg);
        case "cos":
          return Math.cos(arg);
        case "tan":
          return Math.tan(arg);
        case "log":
          return Math.log10(arg);
        case "ln":
          return Math.log(arg);
        case "abs":
          return Math.abs(arg);
        default:
          throw new Error("Unknown fn");
      }
    }
    if (tok.type === "lparen") {
      consume();
      const val = parseExpression();
      if (peek()?.type !== "rparen") throw new Error("Expected )");
      consume();
      return val;
    }
    throw new Error("Unexpected token");
  }

  try {
    const result = parseExpression();
    if (pos !== tokens.length || !Number.isFinite(result)) {
      return { ok: false };
    }
    return {
      ok: true,
      expression: cleaned,
      result: Math.round(result * 1_000_000) / 1_000_000,
    };
  } catch {
    return { ok: false };
  }
}

/**
 * Local Document RAG retrieval matching indexed student study documents
 */
export function retrieveRelevantDocs(
  query: string,
  subject: string,
  documents: DocumentRecord[],
  limit = 3
): DocumentRecord[] {
  const words = query
    .toLowerCase()
    .split(/[^a-z0-9àâéèêëîïôùûç]+/i)
    .filter((w) => w.length >= 3);

  const scored = documents
    .filter((d) => d.status === "INDEXED" || d.status === "APPROVED")
    .map((doc) => {
      let score = doc.subject.toLowerCase() === subject.toLowerCase() ? 3 : 0;
      const haystack = `${doc.title} ${doc.subject} ${doc.excerpt}`.toLowerCase();
      for (const w of words) {
        if (haystack.includes(w)) score += 2;
      }
      return { doc, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return scored.map((s) => s.doc);
}

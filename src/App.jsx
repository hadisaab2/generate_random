import React, { useMemo, useState } from "react";

/**
 * X-Range Expander (React, JS)
 *
 * Enter patterns like (one per line):
 *  - 26373704XXXX      => 263737040000 .. 263737049999 (10,000 numbers)
 *  - 961711125XX       => 96171112500  .. 96171112599  (100 numbers)
 *  - 2637370489XXX     => 2637370489000.. 2637370489999 (1,000 numbers)
 *
 * Rules:
 *  - Digits + trailing X's only (e.g., 26373704XXXX). No internal X's like 26X37X.
 *  - Generates the FULL series for each pattern.
 *  - Export all results to CSV (one row per number).
 *
 * Safety:
 *  - MAX_PER_PATTERN prevents accidental huge expansions that would freeze the browser.
 *    Increase/remove at your own risk.
 */

const MAX_PER_PATTERN = 1_000_000; // change or remove if you really want EVERYTHING

export default function App() {
  const [input, setInput] = useState(
    [
      "26373704XXXX",
      "961711125XX",
      "2637370489XXX",
    ].join("\n")
  );
  const [rows, setRows] = useState([]); // [{pattern, range, count, numbers: []}]
  const [errors, setErrors] = useState([]);
  const [warnings, setWarnings] = useState([]);

  const parsed = useMemo(() => parsePatterns(input, setErrors), [input]);

  function parsePatterns(text, setErrorsFn) {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const pats = [];
    const errs = [];
    const re = /^([0-9]+)(X+)$/i; // digits + trailing Xs
    const seen = new Set();

    for (const raw of lines) {
      const m = raw.match(re);
      if (!m) {
        errs.push(
          `Invalid pattern: "${raw}" (use digits followed only by Xs, e.g., 26373704XXXX)`
        );
        continue;
      }
      if (seen.has(raw)) continue; // dedupe identical lines
      seen.add(raw);

      const prefix = m[1];
      const xCount = m[2].length;
      const capacity = 10 ** xCount;
      const start = prefix + "0".repeat(xCount);
      const end = prefix + "9".repeat(xCount);
      pats.push({ raw, prefix, xCount, capacity, start, end });
    }
    setErrorsFn(errs);
    return pats;
  }

  function generateFull() {
    const out = [];
    const warns = [];
    for (const p of parsed) {
      if (p.capacity > MAX_PER_PATTERN) {
        warns.push(
          `Skipped "${p.raw}" — capacity ${p.capacity.toLocaleString()} exceeds cap (${MAX_PER_PATTERN.toLocaleString()}).`
        );
        continue;
      }
      // Expand full series
      const nums = new Array(p.capacity);
      for (let i = 0; i < p.capacity; i++) {
        nums[i] = p.prefix + String(i).padStart(p.xCount, "0");
      }
      out.push({
        pattern: p.raw,
        range: `${p.start} – ${p.end}`,
        count: nums.length,
        numbers: nums,
      });
    }
    setWarnings(warns);
    setRows(out);
  }

  function exportCSV() {
    if (!rows.length) return;
    const header = ["pattern", "range", "number"];
    const lines = [header.join(",")];
    rows.forEach((r) => {
      r.numbers.forEach((n) => {
        lines.push([escapeCSV(r.pattern), escapeCSV(r.range), `"${n}"`].join(","));
      });
    });
    const csv = lines.join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `xrange_full_${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function escapeCSV(s) {
    const str = String(s ?? "");
    if (/[",\n]/.test(str)) return '"' + str.replace(/"/g, '""') + '"';
    return str;
  }

  // Minimal inline styles (no frameworks)
  const styles = {
    wrap: { minHeight: "100vh", background: "#fafafa", color: "#111" },
    container: { maxWidth: 960, margin: "0 auto", padding: 24 },
    h1: { fontSize: 22, fontWeight: 600, marginBottom: 12 },
    small: { fontSize: 13, color: "#555", marginBottom: 16 },
    grid: { display: "grid", gridTemplateColumns: "1fr", gap: 16 },
    textarea: { width: "100%", border: "1px solid #ccc", borderRadius: 8, padding: 12, fontFamily: "monospace", fontSize: 13 },
    btn: { padding: "10px 14px", borderRadius: 8, border: 0, color: "#fff", cursor: "pointer" },
    btnBlue: { background: "#2563eb" },
    btnGreen: { background: "#059669" },
    btnGray: { background: "#9ca3af" },
    msgErr: { color: "#b91c1c", fontSize: 13 },
    msgWarn: { color: "#92400e", fontSize: 13 },
    card: { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, padding: 16, boxShadow: "0 1px 2px rgba(0,0,0,.04)" },
    code: { background: "#eee", padding: "0 4px", borderRadius: 4 },
    pre: { whiteSpace: "pre-wrap", fontSize: 12, lineHeight: "18px", maxHeight: 260, overflow: "auto", marginTop: 8 },
    topRow: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" },
    stat: { fontSize: 13, color: "#374151" },
  };

  const totalGenerated = rows.reduce((sum, r) => sum + r.count, 0);

  return (
    <div style={styles.wrap}>
      <div style={styles.container}>
        <h1 style={styles.h1}>X-Range Full Series Generator (React JS)</h1>
        <p style={styles.small}>
          Enter one pattern per line — digits followed by trailing <b>X</b> characters.
          Example: <code style={styles.code}>26373704XXXX</code> ⇒{" "}
          <code style={styles.code}>263737040000</code>..<code style={styles.code}>263737049999</code>.
          This generates the <b>entire</b> series for each pattern.
        </p>

        <div style={styles.grid}>
          <div>
            <label style={{ fontSize: 13, fontWeight: 600, display: "block", marginBottom: 6 }}>
              Patterns
            </label>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={8}
              style={styles.textarea}
              placeholder={"26373704XXXX\n961711125XX\n2637370489XXX"}
            />
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button onClick={generateFull} style={{ ...styles.btn, ...styles.btnBlue }}>
                Generate Full Series
              </button>
              <button
                onClick={exportCSV}
                disabled={!rows.length}
                style={{ ...styles.btn, ...(rows.length ? styles.btnGreen : styles.btnGray) }}
              >
                Export CSV
              </button>
            </div>
            {errors.length > 0 && (
              <div style={{ marginTop: 10 }}>
                {errors.map((e, i) => (
                  <div key={i} style={styles.msgErr}>• {e}</div>
                ))}
              </div>
            )}
            {warnings.length > 0 && (
              <div style={{ marginTop: 10 }}>
                {warnings.map((w, i) => (
                  <div key={i} style={styles.msgWarn}>• {w}</div>
                ))}
              </div>
            )}
          </div>
        </div>

        {rows.length > 0 && (
          <div style={{ marginTop: 24 }}>
            <div style={{ ...styles.stat, marginBottom: 8 }}>
              <b>Total generated:</b> {totalGenerated.toLocaleString()}
            </div>
            <div style={{ display: "grid", gap: 16 }}>
              {rows.map((r, idx) => (
                <div key={idx} style={styles.card}>
                  <div style={styles.topRow}>
                    <div style={styles.stat}>
                      <b>Pattern:</b> <code style={styles.code}>{r.pattern}</code>
                      <span style={{ margin: "0 8px" }}>•</span>
                      <b>Range:</b> <code style={styles.code}>{r.range}</code>
                      <span style={{ margin: "0 8px" }}>•</span>
                      <b>Count:</b> {r.count.toLocaleString()}
                    </div>
                    <CopyButton text={r.numbers.join("\n")} />
                  </div>
                  <pre style={styles.pre}>{r.numbers.join("\n")}</pre>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  async function onCopy() {
    try {
      await navigator.clipboard.writeText(text || "");
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      setCopied(false);
    }
  }
  const base = {
    padding: "6px 10px",
    borderRadius: 8,
    fontSize: 12,
    color: "#fff",
    background: "#111",
    cursor: "pointer",
  };
  return (
    <button onClick={onCopy} style={base} title="Copy all numbers">
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

"use client";

import { FormEvent, useCallback, useState } from "react";

type TableData = {
  title: string;
  headers: string[];
  rows: string[][];
};

type ExtractResult = {
  fileName: string;
  summary: string;
  tables: TableData[];
};

export default function HomePage() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [result, setResult] = useState<ExtractResult | null>(null);

  const pickFile = useCallback((next: File | null) => {
    if (next && !next.name.toLowerCase().endsWith(".pdf")) {
      setError("Seuls les fichiers PDF sont acceptés.");
      setFile(null);
      return;
    }
    setFile(next);
    setError(null);
    setResult(null);
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);

    if (!file) {
      setError("Choisissez un fichier PDF.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setLoading(true);
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Échec de l'extraction");
      }
      setResult(data as ExtractResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page">
      <div className="frame" aria-hidden="true" />

      <header className="hero">
        <p className="brand">Artisanat Maroc</p>
        <h1>Du PDF aux tableaux</h1>
        <p className="lede">
          Importez un document sur l&apos;artisanat marocain — zellige, tapis,
          poterie, cuir… ChatGPT structure les données pour vous.
        </p>
      </header>

      <form className="uploader" onSubmit={onSubmit}>
        <label
          className={`drop ${dragOver ? "over" : ""} ${file ? "has-file" : ""}`}
          htmlFor="pdf"
          onDragEnter={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            pickFile(e.dataTransfer.files?.[0] || null);
          }}
        >
          <span className="ornament" aria-hidden="true" />
          <span className="drop-icon" aria-hidden="true">
            <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
              <rect x="8" y="4" width="20" height="28" rx="2" stroke="currentColor" strokeWidth="1.5" />
              <path d="M12 12h12M12 17h12M12 22h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </span>
          <span className="drop-title">
            {file ? file.name : "Glissez votre PDF ici"}
          </span>
          <span className="drop-hint">
            {file
              ? `${(file.size / 1024).toFixed(0)} Ko · prêt à extraire`
              : "ou cliquez pour parcourir · artisanat du Maroc uniquement"}
          </span>
          <input
            id="pdf"
            type="file"
            accept="application/pdf,.pdf"
            onChange={(e) => pickFile(e.target.files?.[0] || null)}
          />
        </label>

        <div className="actions">
          <button type="submit" className="btn" disabled={loading || !file}>
            {loading ? (
              <>
                <span className="spinner" aria-hidden="true" />
                Extraction en cours…
              </>
            ) : (
              "Extraire les données"
            )}
          </button>
          {file && !loading && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => pickFile(null)}
            >
              Effacer
            </button>
          )}
        </div>
      </form>

      {error && (
        <p className={`banner ${error.includes("artisanat") ? "warn" : "error"}`} role="alert">
          {error}
        </p>
      )}

      {loading && (
        <div className="loading-panel" aria-live="polite">
          <div className="pulse-bar" />
          <p>Lecture du PDF et analyse artisanat…</p>
        </div>
      )}

      {result && (
        <section className="results">
          <div className="summary">
            <p className="eyebrow">Résultat</p>
            <h2>{result.fileName}</h2>
            {result.summary && <p className="summary-text">{result.summary}</p>}
            {result.tables.length === 0 && (
              <p className="summary-text">
                Document lié à l&apos;artisanat, mais aucune donnée tabulaire
                extraite.
              </p>
            )}
          </div>

          {result.tables.map((table, i) => (
            <article
              key={`${table.title}-${i}`}
              className="table-block"
              style={{ animationDelay: `${0.08 * (i + 1)}s` }}
            >
              <h3>{table.title || `Tableau ${i + 1}`}</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      {(table.headers || []).map((h, hi) => (
                        <th key={`${h}-${hi}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(table.rows || []).map((row, ri) => (
                      <tr key={ri}>
                        {row.map((cell, ci) => (
                          <td key={ci}>{cell || "—"}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          ))}
        </section>
      )}

      <style jsx>{`
        .page {
          position: relative;
          max-width: 880px;
          margin: 0 auto;
          padding: clamp(2.5rem, 6vw, 4.5rem) 1.25rem 5rem;
          isolation: isolate;
        }

        .frame {
          position: absolute;
          inset: 1.25rem;
          border: 1px solid var(--line);
          pointer-events: none;
          z-index: -1;
          opacity: 0.7;
        }

        @media (max-width: 640px) {
          .frame {
            inset: 0.5rem;
          }
        }

        .hero {
          margin-bottom: 2.25rem;
          animation: fadeUp 0.7s ease both;
        }

        .brand {
          font-family: var(--font-display), Georgia, serif;
          font-size: clamp(2.6rem, 8vw, 4.2rem);
          font-weight: 700;
          letter-spacing: -0.02em;
          line-height: 1.05;
          color: var(--teal-deep);
          margin-bottom: 0.85rem;
          background: linear-gradient(120deg, var(--teal-deep) 40%, var(--coral) 100%);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }

        h1 {
          font-family: var(--font-body), system-ui, sans-serif;
          font-size: clamp(1.05rem, 2.4vw, 1.25rem);
          font-weight: 500;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: var(--ink-soft);
          margin-bottom: 0.85rem;
        }

        .lede {
          color: var(--muted);
          max-width: 34rem;
          font-size: 1.05rem;
          font-weight: 300;
        }

        .uploader {
          display: flex;
          flex-direction: column;
          gap: 1.1rem;
          margin-bottom: 1.25rem;
          animation: fadeUp 0.7s ease 0.12s both;
        }

        .drop {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 0.4rem;
          padding: 2.4rem 1.5rem;
          border: 1.5px dashed rgba(13, 92, 86, 0.35);
          background:
            linear-gradient(145deg, rgba(250, 246, 240, 0.92), rgba(243, 235, 224, 0.85));
          cursor: pointer;
          transition:
            border-color 0.25s ease,
            transform 0.25s ease,
            box-shadow 0.25s ease,
            background 0.25s ease;
          overflow: hidden;
        }

        .drop::before {
          content: "";
          position: absolute;
          inset: 0;
          background: radial-gradient(
            circle at 50% 0%,
            rgba(212, 160, 23, 0.12),
            transparent 55%
          );
          opacity: 0;
          transition: opacity 0.3s ease;
          pointer-events: none;
        }

        .drop:hover,
        .drop.over {
          border-color: var(--teal);
          transform: translateY(-2px);
          box-shadow: var(--shadow);
        }

        .drop:hover::before,
        .drop.over::before {
          opacity: 1;
        }

        .drop.has-file {
          border-style: solid;
          border-color: var(--teal);
          background: var(--foam);
        }

        .ornament {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(
            90deg,
            var(--teal),
            var(--saffron),
            var(--coral),
            var(--teal)
          );
          background-size: 200% 100%;
          animation: shimmer 4s linear infinite;
        }

        .drop-icon {
          color: var(--teal);
          margin-bottom: 0.35rem;
          transition: transform 0.3s ease;
        }

        .drop:hover .drop-icon {
          transform: translateY(-3px);
        }

        .drop input {
          position: absolute;
          inset: 0;
          opacity: 0;
          cursor: pointer;
        }

        .drop-title {
          font-weight: 600;
          font-size: 1.05rem;
          color: var(--ink);
          position: relative;
        }

        .drop-hint {
          color: var(--muted);
          font-size: 0.9rem;
          position: relative;
        }

        .actions {
          display: flex;
          flex-wrap: wrap;
          gap: 0.75rem;
          align-items: center;
        }

        .btn {
          display: inline-flex;
          align-items: center;
          gap: 0.55rem;
          background: var(--teal);
          color: #faf6f0;
          border: none;
          padding: 0.85rem 1.5rem;
          font-weight: 600;
          letter-spacing: 0.02em;
          transition:
            background 0.2s ease,
            transform 0.15s ease,
            box-shadow 0.2s ease;
          box-shadow: 0 8px 24px rgba(13, 92, 86, 0.25);
        }

        .btn:hover:not(:disabled) {
          background: var(--teal-deep);
          transform: translateY(-1px);
        }

        .btn:active:not(:disabled) {
          transform: translateY(1px);
        }

        .btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
          box-shadow: none;
        }

        .btn-ghost {
          background: transparent;
          border: 1px solid var(--line);
          color: var(--muted);
          padding: 0.85rem 1.15rem;
          font-weight: 500;
          transition: color 0.2s ease, border-color 0.2s ease;
        }

        .btn-ghost:hover {
          color: var(--ink);
          border-color: var(--teal);
        }

        .spinner {
          width: 1rem;
          height: 1rem;
          border: 2px solid rgba(250, 246, 240, 0.35);
          border-top-color: #faf6f0;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }

        .banner {
          padding: 1rem 1.15rem;
          margin-bottom: 1.25rem;
          font-weight: 500;
          animation: fadeUp 0.35s ease both;
        }

        .banner.error {
          color: var(--err);
          background: var(--err-bg);
          border-left: 3px solid var(--err);
        }

        .banner.warn {
          color: #7a4a12;
          background: linear-gradient(90deg, #fbf3df, #f8e9c8);
          border-left: 3px solid var(--saffron);
        }

        .loading-panel {
          padding: 1.25rem 0 0.5rem;
          color: var(--muted);
          animation: fadeUp 0.4s ease both;
        }

        .pulse-bar {
          height: 3px;
          width: 100%;
          margin-bottom: 0.85rem;
          background: linear-gradient(
            90deg,
            transparent,
            var(--teal),
            var(--saffron),
            transparent
          );
          background-size: 200% 100%;
          animation: shimmer 1.4s linear infinite;
        }

        .results {
          display: flex;
          flex-direction: column;
          gap: 1.75rem;
          margin-top: 0.5rem;
        }

        .summary {
          animation: fadeUp 0.5s ease both;
          padding-top: 0.5rem;
          border-top: 1px solid var(--line);
        }

        .eyebrow {
          font-size: 0.75rem;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: var(--coral);
          font-weight: 600;
          margin-bottom: 0.35rem;
        }

        .summary h2 {
          font-family: var(--font-display), Georgia, serif;
          font-size: 1.55rem;
          font-weight: 700;
          color: var(--teal-deep);
          margin-bottom: 0.5rem;
          word-break: break-word;
        }

        .summary-text {
          color: var(--muted);
          max-width: 40rem;
        }

        .table-block {
          animation: fadeUp 0.55s ease both;
        }

        .table-block h3 {
          font-size: 1.05rem;
          font-weight: 600;
          margin-bottom: 0.7rem;
          color: var(--ink-soft);
          display: flex;
          align-items: center;
          gap: 0.55rem;
        }

        .table-block h3::before {
          content: "";
          width: 10px;
          height: 10px;
          background: var(--saffron);
          flex-shrink: 0;
        }

        .table-wrap {
          overflow-x: auto;
          background: var(--foam);
          border: 1px solid var(--line);
          box-shadow: var(--shadow);
        }

        :global(table th),
        :global(table td) {
          text-align: left;
          padding: 0.75rem 0.95rem;
          border-bottom: 1px solid var(--line);
          vertical-align: top;
          font-size: 0.92rem;
        }

        :global(table th) {
          background: linear-gradient(180deg, #e6f0ee, #d8e8e5);
          font-weight: 600;
          color: var(--teal-deep);
          white-space: nowrap;
          letter-spacing: 0.01em;
        }

        :global(table tbody tr:hover td) {
          background: rgba(212, 160, 23, 0.08);
        }

        :global(table tr:last-child td) {
          border-bottom: none;
        }

        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes shimmer {
          0% {
            background-position: 100% 0;
          }
          100% {
            background-position: -100% 0;
          }
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </main>
  );
}

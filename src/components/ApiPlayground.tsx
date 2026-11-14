"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

type EndpointId = "word" | "search" | "index" | "health" | "openapi";

interface Example {
  label: string;
  value: string;
}

interface Endpoint {
  id: EndpointId;
  label: string;
  method: "GET";
  /** Builds the path from the current inputs. */
  path: (input: string, limit: number, cursor: string | null) => string;
  inputLabel?: string;
  placeholder?: string;
  examples: Example[];
}

const ENDPOINTS: Endpoint[] = [
  {
    id: "word",
    label: "Kata",
    method: "GET",
    inputLabel: "slug",
    placeholder: "apotek",
    path: (input) => `/v1/words/${encodeURIComponent(input.trim().toLowerCase())}`,
    examples: [
      { label: "kata baku", value: "apotek" },
      { label: "tidak baku", value: "apotik" },
      { label: "serapan", value: "integritas" },
      { label: "frasa", value: "apotek hidup" },
      { label: "berimbuhan", value: "perapotekan" },
      { label: "tidak ada", value: "zzzz" },
    ],
  },
  {
    id: "search",
    label: "Pencarian",
    method: "GET",
    inputLabel: "q",
    placeholder: "intgritas",
    path: (input, limit, cursor) => {
      const params = new URLSearchParams({ q: input.trim(), limit: String(limit) });
      if (cursor) params.set("cursor", cursor);
      return `/v1/search?${params.toString()}`;
    },
    examples: [
      { label: "salah ketik", value: "intgritas" },
      { label: "awalan", value: "apot" },
      { label: "definisi", value: "rumah sakit" },
      { label: "tidak baku", value: "analisa" },
      { label: "satu huruf", value: "a" },
    ],
  },
  {
    id: "index",
    label: "Indeks",
    method: "GET",
    path: () => "/v1",
    examples: [],
  },
  {
    id: "health",
    label: "Health",
    method: "GET",
    path: () => "/health",
    examples: [],
  },
  {
    id: "openapi",
    label: "OpenAPI",
    method: "GET",
    path: () => "/v1/openapi.json",
    examples: [],
  },
];

interface Result {
  status: number;
  ms: number;
  bytes: number;
  url: string;
  body: string;
  headers: Array<[string, string]>;
  nextCursor: string | null;
  ok: boolean;
}

const HEADER_KEYS = ["cache-control", "etag", "ratelimit-remaining", "ratelimit-reset"];

export default function ApiPlayground() {
  const [endpointId, setEndpointId] = useState<EndpointId>("word");
  const [input, setInput] = useState("apotek");
  const [limit, setLimit] = useState(5);
  const [cursor, setCursor] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const endpoint = ENDPOINTS.find((item) => item.id === endpointId) ?? ENDPOINTS[0];
  const hasInput = Boolean(endpoint.inputLabel);

  const request = useCallback(async (path: string) => {
      setLoading(true);

      const started = performance.now();
      try {
        const res = await fetch(path, { headers: { Accept: "application/json" } });
        const text = await res.text();
        let body = text;
        let nextCursor: string | null = null;
        try {
          const parsed = JSON.parse(text);
          body = JSON.stringify(parsed, null, 2);
          nextCursor = parsed?.pagination?.nextCursor ?? null;
        } catch {
          body = text;
        }

        const headers: Array<[string, string]> = [];
        for (const key of HEADER_KEYS) {
          const headerValue = res.headers.get(key);
          if (headerValue) headers.push([key, headerValue]);
        }

        setResult({
          status: res.status,
          ms: Math.round(performance.now() - started),
          bytes: new Blob([text]).size,
          url: path,
          body,
          headers,
          nextCursor,
          ok: res.ok,
        });
      } catch {
        setResult({
          status: 0,
          ms: Math.round(performance.now() - started),
          bytes: 0,
          url: path,
          body: "Permintaan gagal. Periksa koneksi.",
          headers: [],
          nextCursor: null,
          ok: false,
        });
      } finally {
        setLoading(false);
      }
  }, []);

  const run = useCallback(
    (args?: { input?: string; cursor?: string | null }) => {
      const value = args?.input ?? input;
      const activeCursor = args?.cursor === undefined ? cursor : args.cursor;
      return request(endpoint.path(value, limit, activeCursor));
    },
    [cursor, endpoint, input, limit, request],
  );

  // Show a real response on first load.
  const bootstrapped = useRef(false);
  useEffect(() => {
    if (bootstrapped.current) return;
    bootstrapped.current = true;
    void run();
  }, [run]);

  const selectEndpoint = (next: Endpoint) => {
    setEndpointId(next.id);
    setCursor(null);
    setResult(null);
    setCopied(false);

    if (!next.inputLabel) {
      void request(next.path("", limit, null));
      return;
    }

    const nextInput = next.id === "word" ? "apotek" : "intgritas";
    setInput(nextInput);
    void request(next.path(nextInput, limit, null));
  };

  const useExample = (value: string) => {
    setInput(value);
    setCursor(null);
    void run({ input: value, cursor: null });
  };

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${result?.url ?? endpoint.path(input, limit, cursor)}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="api-playground">
      <div className="api-tabs" role="tablist" aria-label="Endpoint">
        {ENDPOINTS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={endpointId === item.id}
            className={endpointId === item.id ? "api-tab is-active" : "api-tab"}
            onClick={() => selectEndpoint(item)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <form
        className="api-playground-form"
        onSubmit={(event) => {
          event.preventDefault();
          setCursor(null);
          void run({ cursor: null });
        }}
      >
        <span className="api-route">
          <span className="api-method">{endpoint.method}</span>
          <code>{endpoint.path(hasInput ? input : "", limit, null).split("?")[0]}</code>
        </span>

        {hasInput && (
          <>
            <label className="sr-only" htmlFor="api-input">
              {endpoint.inputLabel}
            </label>
            <input
              id="api-input"
              className="api-input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={endpoint.placeholder}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
          </>
        )}

        {endpointId === "search" && (
          <label className="api-limit">
            <span>limit</span>
            <select value={limit} onChange={(event) => setLimit(Number(event.target.value))}>
              {[5, 10, 20, 50].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        )}

        <button type="submit" className="btn api-send" disabled={loading}>
          {loading ? "Mengirim…" : "Kirim"}
        </button>
      </form>

      {endpoint.examples.length > 0 && (
        <div className="api-examples">
          {endpoint.examples.map((example) => (
            <button
              key={example.value}
              type="button"
              className="chip chip-sm"
              onClick={() => useExample(example.value)}
            >
              {example.label}
            </button>
          ))}
        </div>
      )}

      <div className="api-result" aria-live="polite">
        {loading && !result && (
          <p className="api-placeholder">Mengirim permintaan…</p>
        )}

        {result && (
          <div className={loading ? "api-result-inner is-loading" : "api-result-inner"}>
            <div className="api-result-bar">
              <span className={result.ok ? "api-status ok" : "api-status bad"}>
                {result.status || "—"}
              </span>
              <code className="api-url">{result.url}</code>
              <span className="api-metrics">
                <span>{result.ms} ms</span>
                <span>{result.bytes.toLocaleString("id-ID")} B</span>
              </span>
              <button type="button" className="api-copy" onClick={() => void copyUrl()}>
                {copied ? "Tersalin" : "Salin URL"}
              </button>
            </div>

            {result.headers.length > 0 && (
              <dl className="api-headers">
                {result.headers.map(([key, value]) => (
                  <div key={key}>
                    <dt>{key}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            )}

            <pre className="api-code">
              <code>{result.body}</code>
            </pre>

            {result.nextCursor && (
              <button
                type="button"
                className="btn btn-outline api-next"
                onClick={() => {
                  setCursor(result.nextCursor);
                  void run({ cursor: result.nextCursor });
                }}
              >
                Halaman berikutnya
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

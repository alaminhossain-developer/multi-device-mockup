"use client";

import { useState } from "react";

export default function Home() {
  const [url, setUrl] = useState("");
  const [image, setImage] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const generateMockup = async () => {
    setLoading(true);
    setErr("");
    setImage("");

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to generate");
      }

      setImage(`data:image/png;base64,${data.imageBase64}`);
    } catch (e: any) {
      setErr(e.message || "Failed to generate");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#0b0b0b",
        color: "#fff",
        fontFamily: "Arial",
        padding: "60px 20px",
      }}
    >
      <div style={{ maxWidth: 900, margin: "0 auto", textAlign: "center" }}>
        <h1 style={{ fontSize: 26, marginBottom: 22 }}>
          Multi-Device Mockup Generator
        </h1>

        <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com"
            style={{
              width: 520,
              maxWidth: "70vw",
              padding: "12px 14px",
              borderRadius: 8,
              border: "1px solid #333",
              outline: "none",
              background: "#111",
              color: "#fff",
            }}
          />

          <button
            onClick={generateMockup}
            disabled={loading}
            style={{
              padding: "12px 18px",
              borderRadius: 8,
              border: "1px solid #333",
              background: "#fff",
              color: "#000",
              cursor: "pointer",
              fontWeight: 700,
            }}
          >
            {loading ? "Generating..." : "Generate"}
          </button>
        </div>

        {err && (
          <p style={{ color: "crimson", marginTop: 12, fontSize: 14 }}>
            {err}
          </p>
        )}

        {image && (
          <div style={{ marginTop: 30 }}>
            <img
              src={image}
              alt="mockup"
              style={{
                width: "100%",
                borderRadius: 12,
                border: "1px solid #222",
              }}
            />
            <a
              href={image}
              download="mockup.png"
              style={{
                display: "inline-block",
                marginTop: 12,
                color: "#fff",
                textDecoration: "underline",
              }}
            >
              Download PNG
            </a>
          </div>
        )}
      </div>
    </main>
  );
}
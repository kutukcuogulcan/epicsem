"use client";

// Kök layout çöktüğünde: stiller yüklenmemiş olabilir, bu yüzden düz HTML.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="tr">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
        <div style={{ textAlign: "center", padding: 16 }}>
          <h1 style={{ fontSize: 20 }}>Bir şeyler ters gitti</h1>
          <p style={{ color: "#666" }}>Sayfa yüklenemedi. Tekrar dene.</p>
          <button type="button" onClick={reset} style={{ padding: "8px 16px", cursor: "pointer" }}>Tekrar dene</button>
        </div>
      </body>
    </html>
  );
}

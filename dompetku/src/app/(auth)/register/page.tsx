"use client";

import { useState } from "react";
import { signUp } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { error: err } = await signUp.email({ name, email, password });
    if (err) {
      setError(err.message || "Registrasi gagal. Coba lagi.");
      setLoading(false);
    } else {
      router.push("/dashboard");
    }
  };

  const nb = {
    border: "2.5px solid #1a1a2e",
    shadow: "4px 4px 0 #1a1a2e",
    shadowSm: "2px 2px 0 #1a1a2e",
    r: 12,
  };

  return (
    <div style={{
      minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center",
      padding: 20, background: "#fffbeb",
    }}>
      <div style={{
        width: "100%", maxWidth: 380, background: "#fff",
        border: nb.border, borderRadius: 20, boxShadow: "6px 6px 0 #1a1a2e",
        padding: "32px 24px", textAlign: "center",
      }}>
        <div style={{ fontSize: 56, marginBottom: 8 }}>🎉</div>
        <h1 style={{ fontSize: 28, fontWeight: 900, marginBottom: 4 }}>Buat Akun</h1>
        <p style={{ fontSize: 14, color: "#78716c", fontWeight: 600, marginBottom: 24 }}>
          Mulai kelola keuanganmu
        </p>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ textAlign: "left" }}>
            <label style={{ fontSize: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.5 }}>
              Nama
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama lengkap"
              required
              style={{
                width: "100%", padding: "12px 14px", border: nb.border,
                borderRadius: nb.r, fontSize: 14, fontWeight: 600, outline: "none",
                marginTop: 6,
              }}
            />
          </div>

          <div style={{ textAlign: "left" }}>
            <label style={{ fontSize: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.5 }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@contoh.com"
              required
              style={{
                width: "100%", padding: "12px 14px", border: nb.border,
                borderRadius: nb.r, fontSize: 14, fontWeight: 600, outline: "none",
                marginTop: 6,
              }}
            />
          </div>

          <div style={{ textAlign: "left" }}>
            <label style={{ fontSize: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.5 }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min. 6 karakter"
              required
              minLength={6}
              style={{
                width: "100%", padding: "12px 14px", border: nb.border,
                borderRadius: nb.r, fontSize: 14, fontWeight: 600, outline: "none",
                marginTop: 6,
              }}
            />
          </div>

          {error && (
            <div style={{
              background: "#fca5a5", border: nb.border, borderRadius: nb.r,
              padding: "10px 14px", fontSize: 13, fontWeight: 700,
              boxShadow: nb.shadowSm,
            }}>
              ⚠️ {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="nb-press-sm"
            style={{
              width: "100%", padding: 14, background: "#6ee7b7",
              border: nb.border, borderRadius: nb.r, fontSize: 16,
              fontWeight: 900, boxShadow: nb.shadow, marginTop: 4,
              opacity: loading ? 0.6 : 1,
            }}
          >
            {loading ? "⏳ Mendaftar..." : "✨ Daftar Sekarang"}
          </button>
        </form>

        <p style={{ marginTop: 20, fontSize: 14, color: "#78716c", fontWeight: 600 }}>
          Sudah punya akun?{" "}
          <Link href="/login" style={{ color: "#1a1a2e", fontWeight: 900, textDecoration: "underline" }}>
            Masuk
          </Link>
        </p>
      </div>
    </div>
  );
}

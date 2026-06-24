# 💰 DompetKu v2 — Full-Stack Finance Tracker

Aplikasi pencatatan keuangan pribadi dengan **Next.js + PostgreSQL + Better Auth** dan desain **Neobrutalism**.

## 🛠 Tech Stack

- **Next.js 15** (App Router, Server Actions, Turbopack)
- **PostgreSQL** (database utama)
- **Prisma ORM** (database toolkit)
- **Better Auth** (autentikasi email/password)
- **Recharts** (chart & visualisasi)
- **Tailwind CSS v4** (styling)

## 🚀 Quick Setup

### 1. Clone & Install

```bash
cd dompetku
npm install
```

### 2. Siapkan PostgreSQL

Pastikan PostgreSQL sudah running. Buat database baru:

```sql
CREATE DATABASE dompetku;
```

### 3. Konfigurasi Environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/dompetku?schema=public"
BETTER_AUTH_SECRET="generate-dengan-openssl-rand-base64-32"
BETTER_AUTH_URL="http://localhost:3000"
```

Generate secret:
```bash
openssl rand -base64 32
```

### 4. Setup Database

```bash
npx prisma generate
npx prisma db push
```

### 5. Jalankan

```bash
npm run dev
```

Buka `http://localhost:3000`

## 📱 Install di HP

### Opsi A: PWA (Paling Gampang)

1. Deploy ke Vercel: `npx vercel --prod`
2. Buka URL di browser HP
3. **Android**: Menu (⋮) → "Install app"
4. **iPhone**: Share (↑) → "Add to Home Screen"

### Opsi B: Deploy Manual

```bash
npm run build
npm start
```

## ✨ Fitur

- 🔐 **Autentikasi** — Register & Login dengan email/password
- 💰 **Saldo Utama** — Total saldo dari semua sumber
- 📊 **Saldo Kategori** — Alokasi anggaran per kategori
- 📥 **Pemasukan** — Dari berbagai sumber (Gaji, Freelance, dll)
- 📤 **Pengeluaran** — Otomatis kurangin saldo kategori & utama
- 🔄 **Transfer** — Pindah alokasi antar kategori
- 📈 **Laporan** — Tren 6 bulan, pie chart, chart mingguan
- 👁️ **Hide/Show Saldo** — Privasi di tempat umum
- 🚪 **Logout** — Keluar dari akun

## 📁 Struktur Project

```
dompetku/
├── prisma/schema.prisma       # Database schema
├── src/
│   ├── app/
│   │   ├── layout.tsx         # Root layout
│   │   ├── page.tsx           # Redirect → /dashboard
│   │   ├── (auth)/
│   │   │   ├── login/         # Halaman login
│   │   │   └── register/      # Halaman register
│   │   ├── (app)/
│   │   │   └── dashboard/     # Halaman utama (server)
│   │   └── api/auth/          # Better Auth handler
│   ├── lib/
│   │   ├── auth.ts            # Auth server config
│   │   ├── auth-client.ts     # Auth client hooks
│   │   └── prisma.ts          # Prisma singleton
│   ├── actions/finance.ts     # Server Actions (CRUD)
│   ├── components/DompetKu.tsx # Main client component
│   └── middleware.ts          # Route protection
```

## 🔧 Prisma Commands

```bash
npx prisma studio      # GUI untuk lihat data
npx prisma db push     # Push schema ke database
npx prisma migrate dev # Create migration
npx prisma generate    # Generate client
```

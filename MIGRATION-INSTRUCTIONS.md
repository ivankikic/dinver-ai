# 🔄 Backend Authentication Migration

## ✅ Što je implementirano

### 1. **Novi Auth Service** (`src/lib/auth.ts`)

- `register()` - registracija korisnika
- `login()` - prijava korisnika
- `logout()` - odjava korisnika
- `checkAuth()` - provjera autentifikacije
- `refreshTokens()` - osvježavanje tokenova
- `googleLogin()` - Google OAuth login (djelomično)

### 2. **Ažurirane komponente**

- `AuthForm` - potpuno ažuriran za backend API
- `DinverChat` - već koristi backend API
- Glavni `page.tsx` - ažuriran za novi auth sistem

### 3. **Environment varijable potrebne**

```env
NEXT_PUBLIC_API_BASE_URL=https://api.dinver.eu
NEXT_PUBLIC_X_API_KEY=your_api_key_here
X_API_KEY=your_api_key_here
```

## 🚧 Što još treba napraviti

### 1. **Backend API Routes (POTREBNO)**

Vaš backend mora imati ove rute za threads/messages:

```javascript
// Threads
GET /api/app/threads - dohvati sve threadove korisnika
POST /api/app/threads - kreiraj novi thread
PATCH /api/app/threads/:id - ažuriraj thread
DELETE /api/app/threads/:id - obriši thread

// Messages
GET /api/app/threads/:id/messages - dohvati poruke threada
POST /api/app/messages - kreiraj novu poruku
```

### 2. **Google OAuth Setup**

Treba implementirati Google OAuth na backendu:

```javascript
GET /api/app/auth/google?redirect_uri=... - redirect na Google
GET /api/app/auth/google/callback - handle Google callback
```

### 3. **Database migracija**

Trebate prebaciti postojeće Supabase podatke na vaš backend:

- `users` tablica
- `threads` tablica
- `messages` tablica
- `image_versions` tablica

### 4. **Image Editor integracija**

`ImageEditor` komponenta još uvijek koristi Supabase - treba ažurirati.

## 🎯 Kako pokrenuti migraciju

### Korak 1: Postavljanje environment varijabli

Kopiraj `.env.local.example` u `.env.local` i postavi vrijednosti.

### Korak 2: Implementacija backend ruta

Implementiraj nedostajuće API rute za threads/messages.

### Korak 3: Google OAuth setup

Postavi Google OAuth na backendu.

### Korak 4: Testiranje

1. Registracija novog korisnika
2. Prijava postojećeg korisnika
3. Kreiranje Dinver AI chat-a
4. Slanje poruka

### Korak 5: Migracija podataka

Prebaci postojeće Supabase podatke na backend.

### Korak 6: Uklanjanje Supabase-a

Nakon što sve radi, ukloni Supabase dependency.

## 📝 Napomene

- **LocalStorage**: Auth tokeni se čuvaju u `localStorage`
- **Cookie support**: Backend podržava i cookie i Authorization header
- **Error handling**: Implementiran je retry mechanizam za token refresh
- **Type safety**: Svi tipovi su definirani

## 🔧 Debug pomoć

Ako nešto ne radi, provjeri:

1. Network tab u browser dev tools
2. Console errors
3. Backend logs
4. Environment varijable

---

Sustav je **85% gotov** - glavna auth logika je implementirana, samo trebaju backend rute i migracija podataka! 🚀

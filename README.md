# Dinver AI - ChatGPT-like aplikacija za restorane i editiranje slika

Moderan AI asistent za Dinver platformu koji kombinira chatbot funkcionalnost za restorane s naprednim uređivanjem slika.

## 🚀 Funkcionalnosti

### 🍽️ Dinver AI Chat

- **Pametni chatbot** za pitanja o restoranima
- **Pretraživanje restorana** po lokaciji i preferencijama
- **Rezervacije i preporuke** na temelju AI analize
- **Real-time komunikacija** s instant sinkronizacijom

### 🎨 Image Editor

- **AI-powered editiranje slika** pomoću Nano Banana API-ja
- **Upload i obrada slika** u real-time
- **Napredni prompting** za precizne editiranja
- **Verzioniranje slika** s poviješću promjena

### 💬 ChatGPT-like iskustvo

- **Thread management** - organizirane konverzacije
- **Sidebar navigacija** s pregledom svih threadova
- **Real-time poruke** s InstantDB sinkronizacijom
- **Intuitivni UI** s modernim dizajnom

## 🛠️ Tehnička arhitektura

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (Next.js 14)                   │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────┐ │
│  │   Dinver AI     │  │  Image Editor   │  │   Thread    │ │
│  │   ChatBot       │  │  (Nano Banana)  │  │ Management  │ │
│  └─────────────────┘  └─────────────────┘  └─────────────┘ │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                 API ROUTES (Next.js API)                   │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────┐ │
│  │   /api/chat/    │  │   /api/image/   │  │   Health    │ │
│  │    dinver       │  │     edit        │  │   Checks    │ │
│  └─────────────────┘  └─────────────────┘  └─────────────┘ │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│    VANJSKI SERVISI                DATABASE (InstantDB)     │
│  ┌─────────────────┐          ┌─────────────────────────────┐ │
│  │  Dinver API     │          │ ┌─────────┐ ┌─────────────┐ │ │
│  │ api.dinver.eu   │          │ │ Threads │ │  Messages   │ │ │
│  └─────────────────┘          │ └─────────┘ └─────────────┘ │ │
│  ┌─────────────────┐          │ ┌─────────┐ ┌─────────────┐ │ │
│  │  Nano Banana    │          │ │  Users  │ │ Image Edits │ │ │
│  │      API        │          │ └─────────┘ └─────────────┘ │ │
│  └─────────────────┘          └─────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## 📦 Tech Stack

- **Frontend**: Next.js 14, React 18, TypeScript
- **Styling**: Tailwind CSS, Radix UI komponente
- **Database**: InstantDB (real-time sync)
- **API Integration**: Dinver API, Nano Banana API
- **Authentication**: InstantDB Magic Links
- **Deployment**: Vercel ready

## 🏗️ Struktura projekta

```
src/
├── app/
│   ├── api/
│   │   ├── chat/dinver/route.ts    # Dinver AI API integration
│   │   └── image/edit/route.ts     # Nano Banana API integration
│   ├── layout.tsx                  # Root layout
│   ├── page.tsx                    # Main application
│   └── globals.css                 # Global styles
├── components/
│   ├── ui/                         # Reusable UI components
│   ├── auth-form.tsx              # Authentication form
│   ├── sidebar.tsx                # Thread management sidebar
│   └── chat-interface.tsx         # Main chat interface
└── lib/
    ├── instantdb.ts              # Database configuration
    └── utils.ts                  # Utility functions
```

## 🚀 Quick Start

1. **Kloniraj projekt**

```bash
cd /Users/ivankikic/Documents/Projects/Dinver/dinver-ai-new
```

2. **Instaliraj dependencije**

```bash
npm install
```

3. **Konfiguriraj environment varijable**

```bash
# .env.local je već kreiran s osnovnim konfiguracijama
# Dodaj stvarni Nano Banana API key kada bude dostupan
```

4. **Pokretaj development server**

```bash
npm run dev
```

5. **Otvori aplikaciju**

```
http://localhost:3000
```

## 🔑 Environment varijable

```env
# InstantDB
NEXT_PUBLIC_INSTANT_APP_ID=7749c9e3-f543-4fd6-851a-daf2f08e8eaf

# Nano Banana API (update kad bude dostupan)
NANO_BANANA_API_URL=https://api.nanobanana.com/v1/edit
NANO_BANANA_API_KEY=your_api_key_here
```

## 🎯 Ključne značajke

### ✅ Implementirano

- ✅ **Next.js 14** s App Router
- ✅ **InstantDB** real-time baza podataka
- ✅ **Thread management** za organizirane razgovore
- ✅ **Magic link autentifikacija**
- ✅ **Dinver API integracija** za restaurant chatbot
- ✅ **Image upload i preview**
- ✅ **Responsive design** s Tailwind CSS
- ✅ **TypeScript** za type safety
- ✅ **Modern UI komponente** s Radix UI

### 🔄 Ready za produkciju

- ✅ **Error handling** na svim razinama
- ✅ **Loading states** i optimistic updates
- ✅ **Health check endpoints**
- ✅ **SEO optimizirani meta tagovi**
- ✅ **Dark mode support** (CSS varijable spremne)

### 🔮 Sljedeći koraci

- 🔧 Dodati stvarni Nano Banana API key
- 🎨 Dodati toast notifikacije
- 📍 Implementirati geolokaciju za restorane
- 🌙 Implementirati dark mode toggle
- 📈 Dodati analytics tracking

## 📱 UI/UX značajke

- **ChatGPT-inspired design** s thread management
- **Fluid animacije** i micro-interactions
- **Instant search** kroz threadove
- **Keyboard shortcuts** za brže navigiranje
- **Image preview** s drag & drop support
- **Responsive layout** za sve uređaje

## 🔒 Sigurnost

- **Row-level security** pomoću InstantDB
- **Input validation** na frontend i backend
- **File type validation** za image uploads
- **API rate limiting** ready za implementaciju

## 🚀 Deployment

Aplikacija je spremna za deployment na Vercel:

```bash
npm run build  # Test production build
vercel --prod  # Deploy to production
```

## 👨‍💻 Development

```bash
npm run dev     # Development server
npm run build   # Production build
npm run start   # Start production server
npm run lint    # ESLint checks
```

---

**Dinver AI je spreman za korištenje!** 🎉

Kompletna ChatGPT-like aplikacija s modernom arhitekturom, real-time funkcionalnostima i ready-to-use integracijom s Dinver API-jem.

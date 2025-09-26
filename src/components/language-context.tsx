"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

type Language = "hr" | "en";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, ...args: string[]) => string;
}

const translations = {
  hr: {
    // Auth
    "auth.title": "Dinver AI",
    "auth.login.subtitle": "Prijavite se u svoj račun",
    "auth.register.subtitle": "Stvorite novi račun",
    "auth.email": "Email adresa",
    "auth.password": "Lozinka",
    "auth.confirmPassword": "Potvrdite lozinku",
    "auth.login": "Prijavi se",
    "auth.register": "Registriraj se",
    "auth.switchToRegister": "Nemate račun? Registrirajte se",
    "auth.switchToLogin": "Već imate račun? Prijavite se",
    "auth.loading.login": "Prijavljivanje...",
    "auth.loading.register": "Registriranje...",
    "auth.loading.google": "Povezivanje sa Google...",
    "auth.or": "ili",
    "auth.google": "Nastavi sa Google",
    "auth.success.login": "Uspješno ste se prijavili!",
    "auth.success.register": "Račun je uspješno kreiran!",
    "auth.error.invalidCredentials": "Neispravni email ili lozinka",
    "auth.error.userExists": "Korisnik s ovim emailom već postoji",
    "auth.error.emailRequired": "Email je obavezan",
    "auth.error.passwordRequired": "Lozinka je obavezna",
    "auth.error.passwordLength": "Lozinka mora imati najmanje 6 znakova",
    "auth.error.passwordsMatch": "Lozinke se moraju podudarati",
    "app.loading": "Učitavanje...",
    "app.refresh": "Osvježi",
    "auth.error.emailNotConfirmed":
      "Molimo potvrdite email adresu prije prijavljivanja",
    "auth.emailVerification": "Poslat ćemo vam email za potvrdu računa.",

    // Main App
    "app.welcome": "Dobrodošli u Dinver AI",
    "app.subtitle":
      "Vaš napredni AI asistent za restorane i kreativno uređivanje slika",
    "app.newChat": "Novi razgovor",
    "app.home": "Home",
    "app.settings": "Postavke",
    "app.logout": "Odjava",
    "app.error": "Dogodila se greška",

    // Settings
    "settings.title": "Postavke",
    "settings.account": "Račun",
    "settings.language": "Jezik",
    "settings.support": "Podrška",
    "settings.actions": "Radnje računa",
    "settings.supportText":
      "Trebate pomoć ili imate pitanja? Kontaktirajte naš tim za podršku:",
    "settings.signOut": "Odjavi se",

    // Credits system
    "credits.count": "{0} kredita",
    "credits.free": "Besplatno",
    "credits.cost": "1 kredit po upitu",
    "credits.insufficient": "Nemate dovoljno kredita",
    "credits.insufficientMessage":
      "Trebate 1 kredit za generiranje/uređivanje slika. Trenutno imate {0} kredita.",
    "credits.tryAgain": "Pokušajte ponovo",

    // Welcome screen with pricing
    "welcome.pricing.restaurant": "Pitanja o restoranima",
    "welcome.pricing.restaurantDescription": "Potpuno besplatno",
    "welcome.pricing.image": "Generiranje i uređivanje slika",
    "welcome.pricing.imageDescription": "1 kredit po operaciji",

    // Chat
    "chat.restaurant.title": "Dinver AI Asistent",
    "chat.restaurant.placeholder": "Pitajte me o restoranima na Dinveru...",
    "chat.restaurant.welcome": "Dobrodošli u Dinver AI",
    "chat.restaurant.description":
      "Pitajte me bilo što o restoranima, menijima, rezervacijama ili bilo čemu povezanom s Dinver platformom.",
    "chat.restaurant.action": "Pitaj o restoranima",

    "chat.image.title": "Image Generator",
    "chat.image.placeholder":
      "Opišite sliku koju želite generirati ili dodajte sliku za uređivanje...",
    "chat.image.welcome": "Dobrodošli u Image Generator",
    "chat.image.description":
      "Generirajte nove slike iz opisa ili dodajte sliku za uređivanje. Mogu kreirati bilo što što zamislite ili urediti postojeće slike.",
    "chat.image.action": "Uredi sliku",
    "chat.image.uploaded": "Slika upload-ana za uređivanje",

    // Image Editor
    "imageEditor.welcome.title": "Dobrodošli u Image Editor",
    "imageEditor.welcome.description":
      "Kreirajte nove slike ili upload-ajte postojeće za uređivanje s AI-om",
    "imageEditor.welcome.generate.title": "Generiraj sliku",
    "imageEditor.welcome.generate.description":
      "Opišite što želite i AI će kreirati sliku",
    "imageEditor.welcome.upload.title": "Upload sliku",
    "imageEditor.welcome.upload.description":
      "Dodajte svoju sliku za uređivanje",
    "imageEditor.welcome.inputPlaceholder":
      "Opišite sliku koju želite generirati...",
    "imageEditor.inputPlaceholder": "Opišite kako želite urediti sliku...",
    "imageEditor.versions.title": "Verzije",
    "imageEditor.uploading": "Upload-ujem sliku...",
    "imageEditor.errors.unableToCreate": "Nije moguće kreirati sliku",
    "imageEditor.errors.promptHelp":
      "AI ne može kreirati sliku na osnovu vašeg unosa. Pokušajte opisati nešto vizualno poput 'crveni auto', 'zalazak sunca nad planinama' ili 'slatka mačka sa šeširom'. Izbjegavajte pitanja, računanja ili apstraktne koncepte.",
    "imageEditor.errors.dimensionsTooLarge":
      "Slika je prevelika. Maksimalne dimenzije su 2048×2048 piksela.",
    "imageEditor.errors.imageTooLarge":
      "Slika je prevelika. Maksimalna veličina je 10MB.",
    "imageEditor.errors.unsupportedFormat":
      "Nepodržan format slike. Koristite JPEG, PNG, WebP ili GIF.",

    "chat.loading.restaurant": "Tražim informacije...",
    "chat.loading.image": "Obrađujem sliku...",
    "chat.loading.generating": "Generiram sliku...",
    "chat.typing": "Tipkam...",
    "chat.noConversations": "Nema razgovora",
    "chat.startConversation": "Pokrenite novi razgovor",
    "chat.delete": "Obriši",
    "chat.delete.confirm.title": "Obriši razgovor",
    "chat.delete.confirm.message":
      "Jeste li sigurni da želite obrisati ovaj razgovor? Ova akcija se ne može poništiti.",
    "chat.delete.confirm.cancel": "Odustani",
    "chat.delete.confirm.delete": "Obriši",

    // Dinver Chat Location
    "dinver.location.title": "Odaberite vašu lokaciju",
    "dinver.location.subtitle":
      "Odaberite lokaciju za preporuke restorana i informacije",
    "dinver.location.partnerCities": "Gradovi partnera",
    "dinver.location.quickOptions": "Brze opcije",
    "dinver.location.currentLocation": "Koristi trenutnu lokaciju",
    "dinver.location.customLocation": "Prilagođena lokacija",
    "dinver.location.setCustom": "Postaviti prilagođenu lokaciju",
    "dinver.location.loading": "Učitavam gradove partnera...",
    "dinver.location.error.failed": "Neuspješno dohvaćanje gradova partnera",
    "dinver.location.error.geolocation":
      "Geolokacija nije podržana u ovom pregledniku",
    "dinver.location.error.unableToGet": "Ne mogu dobiti vašu lokaciju",
    "dinver.location.error.validCoordinates":
      "Molimo unesite valjane koordinate",
    "dinver.location.error.noRestaurants":
      "U blizini ove lokacije nema Dinver restorana. Molimo odaberite drugu lokaciju.",
    "dinver.location.error.validationFailed":
      "Ne mogu provjeriti dostupnost restorana za ovu lokaciju. Molimo pokušajte ponovo.",
    "dinver.location.validating": "Provjeravam dostupnost restorana...",
    "dinver.location.restaurants": "restorana",
    "dinver.location.searchLocation": "Pretražite lokaciju",
    "dinver.location.searchPlaceholder": "Pretražite grad ili lokaciju...",
    "dinver.location.selectedLocation": "Odabrana lokacija:",
    "dinver.location.confirmChange": "Potvrdite promjenu lokacije",
    "dinver.location.confirmChangeDescription":
      "Jeste li sigurni da želite promijeniti lokaciju?",
    "dinver.location.cancel": "Odustani",
    "dinver.location.confirm": "Potvrdi",
    "dinver.chat.startChat": "Pokreni chat",

    // Dinver Chat Interface
    "dinver.chat.title": "Dinver AI Asistent",
    "dinver.chat.setLocation": "Postavite lokaciju za početak chat-a",
    "dinver.chat.welcome.title": "Dobrodošli u Dinver AI",
    "dinver.chat.welcome.description":
      "Pitajte me o restoranima, menijima ili bilo čemu povezanom s objedovanjem u",
    "dinver.chat.placeholder": "Pitajte me o restoranima u vašoj okolici...",
    "dinver.chat.thinking": "Razmišljam...",
    "dinver.chat.menuItems": "Stavke menija:",
    "dinver.chat.nearbyRestaurants": "Obližnji restorani:",
    "dinver.chat.distance": "km udaljen",
    "dinver.chat.error":
      "Žao mi je, dogodila se greška pri obradi vašeg zahtjeva. Molimo pokušajte ponovo.",
    "dinver.chat.changeLocation": "Promijeni lokaciju",
    "dinver.chat.loadingMessages": "Učitavam poruke...",
    "dinver.chat.loadingDescription":
      "Molimo pričekajte dok dohvaćam vaš razgovor.",
    "dinver.location.newLocation": "Nova lokacija:",

    // Thread types
    "thread.new.restaurant": "Novi Dinver razgovor",
    "thread.new.image": "Novi Image Editor",
    "thread.type.image": "Image Editor",

    // Credits Purchase
    "credits.purchase.title": "Kupi kredite",
    "credits.purchase.description":
      "Krediti se koriste za AI generiranje i uređivanje slika",
    "credits.purchase.starter": "Starter paket",
    "credits.purchase.popular": "Popularni paket",
    "credits.purchase.pro": "Pro paket",
    "credits.purchase.starterDesc": "Savršeno za početak",
    "credits.purchase.popularDesc": "Najbolja vrijednost",
    "credits.purchase.proDesc": "Za power korisnike",
    "credits.purchase.buy": "Kupi sada",
    "credits.purchase.continue": "Nastavi",
    "credits.purchase.unavailable": "Nedostupno",
    "credits.purchase.credits": "kredita",
    "credits.purchase.mostPopular": "Najpopularniji",

    // Time
    "time.now": "Upravo sada",
    "time.minuteAgo": "prije minutu",
    "time.minutesAgo": "prije {0} minuta",
    "time.hourAgo": "prije sat",
    "time.hoursAgo": "prije {0} sati",
    "time.dayAgo": "jučer",
    "time.daysAgo": "prije {0} dana",
  },
  en: {
    // Auth
    "auth.title": "Dinver AI",
    "auth.login.subtitle": "Sign in to your account",
    "auth.register.subtitle": "Create a new account",
    "auth.email": "Email address",
    "auth.password": "Password",
    "auth.confirmPassword": "Confirm password",
    "auth.login": "Sign in",
    "auth.register": "Sign up",
    "auth.switchToRegister": "Don't have an account? Sign up",
    "auth.switchToLogin": "Already have an account? Sign in",
    "auth.loading.login": "Signing in...",
    "auth.loading.register": "Signing up...",
    "auth.loading.google": "Connecting with Google...",
    "auth.or": "or",
    "auth.google": "Continue with Google",
    "auth.success.login": "Successfully signed in!",
    "auth.success.register": "Account created successfully!",
    "auth.error.invalidCredentials": "Invalid email or password",
    "auth.error.userExists": "User with this email already exists",
    "auth.error.emailRequired": "Email is required",
    "auth.error.passwordRequired": "Password is required",
    "auth.error.passwordLength": "Password must be at least 6 characters",
    "auth.error.passwordsMatch": "Passwords must match",
    "app.loading": "Loading...",
    "app.refresh": "Refresh",
    "auth.error.emailNotConfirmed":
      "Please confirm your email address before signing in",
    "auth.emailVerification":
      "We will send you an email to confirm your account.",

    // Main App
    "app.welcome": "Welcome to Dinver AI",
    "app.subtitle":
      "Your advanced AI assistant for restaurants and creative image editing",
    "app.newChat": "New chat",
    "app.home": "Home",
    "app.settings": "Settings",
    "app.logout": "Sign out",
    "app.error": "An error occurred",

    // Settings
    "settings.title": "Settings",
    "settings.account": "Account",
    "settings.language": "Language",
    "settings.support": "Support",
    "settings.actions": "Account Actions",
    "settings.supportText":
      "Need help or have questions? Contact our support team:",
    "settings.signOut": "Sign Out",

    // Credits system
    "credits.count": "{0} credits",
    "credits.free": "Free",
    "credits.cost": "1 credit per generation",
    "credits.insufficient": "Insufficient credits",
    "credits.insufficientMessage":
      "You need 1 credit to generate/edit images. You currently have {0} credits.",
    "credits.tryAgain": "Try again",

    // Welcome screen with pricing
    "welcome.pricing.restaurant": "Ask about restaurants",
    "welcome.pricing.restaurantDescription": "Completely free",
    "welcome.pricing.image": "Generate and edit images",
    "welcome.pricing.imageDescription": "1 credit per operation",

    // Chat
    "chat.restaurant.title": "Dinver AI Assistant",
    "chat.restaurant.placeholder": "Ask me about restaurants on Dinver...",
    "chat.restaurant.welcome": "Welcome to Dinver AI",
    "chat.restaurant.description":
      "Ask me anything about restaurants, menus, reservations, or anything related to the Dinver platform.",
    "chat.restaurant.action": "Ask about restaurants",

    "chat.image.title": "Image Generator",
    "chat.image.placeholder":
      "Describe the image you want to generate or add an image to edit...",
    "chat.image.welcome": "Welcome to Image Generator",
    "chat.image.description":
      "Generate new images from descriptions or add an image to edit. I can create anything you imagine or edit existing images.",
    "chat.image.action": "Edit image",
    "chat.image.uploaded": "Image uploaded for editing",

    // Image Editor
    "imageEditor.welcome.title": "Welcome to Image Editor",
    "imageEditor.welcome.description":
      "Create new images or upload existing ones for AI editing",
    "imageEditor.welcome.generate.title": "Generate image",
    "imageEditor.welcome.generate.description":
      "Describe what you want and AI will create it",
    "imageEditor.welcome.upload.title": "Upload image",
    "imageEditor.welcome.upload.description": "Add your image for editing",
    "imageEditor.welcome.inputPlaceholder":
      "Describe the image you want to generate...",
    "imageEditor.inputPlaceholder":
      "Describe how you want to edit the image...",
    "imageEditor.versions.title": "Versions",
    "imageEditor.uploading": "Uploading image...",
    "imageEditor.errors.unableToCreate": "Unable to create image",
    "imageEditor.errors.promptHelp":
      "AI couldn't create an image from your prompt. Try describing something visual like 'red car', 'sunset over mountains', or 'cute cat with hat'. Avoid questions, calculations, or abstract concepts.",

    "chat.loading.restaurant": "Searching for information...",
    "chat.loading.image": "Processing image...",
    "chat.loading.generating": "Generating image...",
    "chat.typing": "Typing...",
    "chat.noConversations": "No conversations",
    "chat.startConversation": "Start a new conversation",
    "chat.delete": "Delete",
    "chat.delete.confirm.title": "Delete conversation",
    "chat.delete.confirm.message":
      "Are you sure you want to delete this conversation? This action cannot be undone.",
    "chat.delete.confirm.cancel": "Cancel",
    "chat.delete.confirm.delete": "Delete",

    // Dinver Chat Location
    "dinver.location.title": "Select Your Location",
    "dinver.location.subtitle":
      "Choose your location to get restaurant recommendations and information",
    "dinver.location.partnerCities": "Partner Cities",
    "dinver.location.quickOptions": "Quick Options",
    "dinver.location.currentLocation": "Use Current Location",
    "dinver.location.customLocation": "Custom Location",
    "dinver.location.setCustom": "Set Custom Location",
    "dinver.location.loading": "Loading partner cities...",
    "dinver.location.error.failed": "Failed to load partner cities",
    "dinver.location.error.geolocation":
      "Geolocation is not supported by this browser",
    "dinver.location.error.unableToGet": "Unable to get your location",
    "dinver.location.error.validCoordinates": "Please enter valid coordinates",
    "dinver.location.error.noRestaurants":
      "There are no Dinver restaurants near this location. Please choose a different location.",
    "dinver.location.error.validationFailed":
      "Unable to check restaurant availability for this location. Please try again.",
    "dinver.location.validating": "Checking restaurant availability...",
    "dinver.location.restaurants": "restaurants",
    "dinver.location.searchLocation": "Search location",
    "dinver.location.searchPlaceholder": "Search for city or location...",
    "dinver.location.selectedLocation": "Selected location:",
    "dinver.location.confirmChange": "Confirm location change",
    "dinver.location.confirmChangeDescription":
      "Are you sure you want to change the location?",
    "dinver.location.cancel": "Cancel",
    "dinver.location.confirm": "Confirm",
    "dinver.chat.startChat": "Start chat",

    // Dinver Chat Interface
    "dinver.chat.title": "Dinver AI Assistant",
    "dinver.chat.setLocation": "Set your location to start chatting",
    "dinver.chat.welcome.title": "Welcome to Dinver AI",
    "dinver.chat.welcome.description":
      "Ask me about restaurants, menus, or anything related to dining in",
    "dinver.chat.placeholder": "Ask me about restaurants in your area...",
    "dinver.chat.thinking": "Thinking...",
    "dinver.chat.menuItems": "Menu Items:",
    "dinver.chat.nearbyRestaurants": "Nearby Restaurants:",
    "dinver.chat.distance": "km away",
    "dinver.chat.error":
      "Sorry, there was an error processing your request. Please try again.",
    "dinver.chat.changeLocation": "Change location",
    "dinver.chat.loadingMessages": "Loading messages...",
    "dinver.chat.loadingDescription":
      "Please wait while we fetch your conversation.",
    "dinver.location.newLocation": "New location:",

    // Thread types
    "thread.new.restaurant": "New Dinver conversation",
    "thread.new.image": "New Image Editor",
    "thread.type.image": "Image Editor",

    // Credits Purchase
    "credits.purchase.title": "Buy Credits",
    "credits.purchase.description":
      "Credits are used for AI image generation and editing",
    "credits.purchase.starter": "Starter Pack",
    "credits.purchase.popular": "Popular Pack",
    "credits.purchase.pro": "Pro Pack",
    "credits.purchase.starterDesc": "Perfect for getting started",
    "credits.purchase.popularDesc": "Best value",
    "credits.purchase.proDesc": "For power users",
    "credits.purchase.buy": "Buy Now",
    "credits.purchase.continue": "Continue",
    "credits.purchase.unavailable": "Unavailable",
    "credits.purchase.credits": "credits",
    "credits.purchase.mostPopular": "Most Popular",

    // Time
    "time.now": "Just now",
    "time.minuteAgo": "a minute ago",
    "time.minutesAgo": "{0} minutes ago",
    "time.hourAgo": "an hour ago",
    "time.hoursAgo": "{0} hours ago",
    "time.dayAgo": "yesterday",
    "time.daysAgo": "{0} days ago",
  },
};

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined
);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("dinver-language") as Language;
    if (saved && (saved === "hr" || saved === "en")) {
      setLanguageState(saved);
    }
    setIsLoaded(true);
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem("dinver-language", lang);
  };

  const t = (key: string, ...args: string[]): string => {
    try {
      const value = (translations[language] as any)?.[key];

      if (value && typeof value === "string") {
        // Replace {0}, {1}, etc. with provided arguments
        return args.reduce((text, arg, index) => {
          return text.replace(new RegExp(`\\{${index}\\}`, "g"), arg);
        }, value);
      }

      return key;
    } catch (error) {
      return key;
    }
  };

  // Don't render until language is loaded to prevent hydration mismatch
  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-gray-500">Loading...</div>
      </div>
    );
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}

import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date, t?: (key: string) => string) {
  const d = new Date(date);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const diffInMinutes = Math.floor(diff / (1000 * 60));
  const diffInHours = Math.floor(diff / (1000 * 60 * 60));
  const diffInDays = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (diffInMinutes < 1) return t ? t("time.now") : "Just now";
  if (diffInMinutes < 60)
    return t
      ? t("time.minutesAgo").replace("{0}", diffInMinutes.toString())
      : `${diffInMinutes} minutes ago`;
  if (diffInHours < 24)
    return t
      ? t("time.hoursAgo").replace("{0}", diffInHours.toString())
      : `${diffInHours} hours ago`;
  if (diffInDays < 7)
    return t
      ? t("time.daysAgo").replace("{0}", diffInDays.toString())
      : `${diffInDays} days ago`;

  return d.toLocaleDateString(t ? "hr-HR" : "en-US");
}

export function generateThreadTitle(message: string): string {
  // Generate a title from the first message
  const words = message.trim().split(" ").slice(0, 6);
  return words.join(" ") + (message.split(" ").length > 6 ? "..." : "");
}

export function validateImageFile(file: File): {
  valid: boolean;
  error?: string;
} {
  const maxSize = 10 * 1024 * 1024; // 10MB
  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];

  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: "Nepodržan format slike. Koristite JPEG, PNG, WebP ili GIF.",
    };
  }

  if (file.size > maxSize) {
    return {
      valid: false,
      error: "Slika je prevelika. Maksimalna veličina je 10MB.",
    };
  }

  return { valid: true };
}

export function validateImageDimensions(file: File): Promise<{
  valid: boolean;
  error?: string;
}> {
  const MAX_DIMENSIONS = {
    width: 2048,
    height: 2048,
  };

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      if (
        img.width > MAX_DIMENSIONS.width ||
        img.height > MAX_DIMENSIONS.height
      ) {
        resolve({
          valid: false,
          error: `Slika je prevelika. Maksimalne dimenzije su ${MAX_DIMENSIONS.width}x${MAX_DIMENSIONS.height} piksela. Vaša slika je ${img.width}x${img.height} piksela.`,
        });
      } else {
        resolve({ valid: true });
      }
    };
    img.onerror = () =>
      resolve({
        valid: false,
        error: "Ne mogu učitati sliku. Molimo pokušajte s drugom slikom.",
      });
    img.src = URL.createObjectURL(file);
  });
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + "...";
}

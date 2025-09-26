import { useState, useCallback } from "react";

export interface PlaceResult {
  place_id: string;
  formatted_address: string;
  name: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
}

export interface GooglePlacesHook {
  searchPlaces: (query: string) => Promise<PlaceResult[]>;
  isLoading: boolean;
  error: string | null;
}

export const useGooglePlaces = (): GooglePlacesHook => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const searchPlaces = useCallback(
    async (query: string): Promise<PlaceResult[]> => {
      if (!query.trim()) return [];

      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch(
          `/api/places/search?query=${encodeURIComponent(query)}`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch places");
        }

        const data = await response.json();

        if (data.error) {
          throw new Error(data.error);
        }

        return data.results || [];
      } catch (err: any) {
        console.error("Google Places API error:", err);
        setError(err.message);
        return [];
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  return {
    searchPlaces,
    isLoading,
    error,
  };
};

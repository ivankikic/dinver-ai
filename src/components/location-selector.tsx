"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { MapPin, Check, Loader2, Search, Navigation } from "lucide-react";
import { useLanguage } from "@/components/language-context";
import { useGooglePlaces, PlaceResult } from "../hooks/useGooglePlaces";

interface City {
  name: string;
  latitude: number;
  longitude: number;
  count: number;
}

interface CitiesResponse {
  cities: City[];
  total: number;
  totalRestaurants: number;
}

interface UserLocation {
  latitude: number;
  longitude: number;
  cityName: string;
  address?: string;
}

interface LocationSelectorProps {
  onLocationSelect: (location: UserLocation, isValid: boolean) => void;
  onStartChat?: () => void;
  selectedLocation: UserLocation | null;
  isChangingLocation?: boolean;
}

export function LocationSelector({
  onLocationSelect,
  onStartChat,
  selectedLocation,
  isChangingLocation = false,
}: LocationSelectorProps) {
  const { t } = useLanguage();
  const {
    searchPlaces,
    isLoading: placesLoading,
    error: placesError,
  } = useGooglePlaces();
  const [cities, setCities] = useState<City[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<PlaceResult[]>([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [isValidatingLocation, setIsValidatingLocation] = useState(false);
  const [locationValidationError, setLocationValidationError] =
    useState<string>("");
  const [isLocationValid, setIsLocationValid] = useState(true);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchPartnerCities();
  }, []);

  // Close search results when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        // Small delay to allow click on search result to register
        setTimeout(() => {
          setShowSearchResults(false);
        }, 100);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const fetchPartnerCities = async () => {
    try {
      setIsLoading(true);
      const apiKey = process.env.NEXT_PUBLIC_X_API_KEY || process.env.X_API_KEY;

      const response = await fetch(
        "https://api.dinver.eu/api/app/restaurants/cities",
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey || "",
          },
        }
      );

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data: CitiesResponse = await response.json();
      setCities(data.cities || []);
    } catch (error: any) {
      console.error("Error fetching cities:", error);
      setError(t("dinver.location.error.failed"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = async (query: string) => {
    if (query.length < 2) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(async () => {
      const results = await searchPlaces(query);
      setSearchResults(results);
      setShowSearchResults(true);
    }, 300);
  };

  const handleCitySelect = async (city: City) => {
    const location: UserLocation = {
      latitude: city.latitude,
      longitude: city.longitude,
      cityName: city.name,
      address: city.name,
    };

    const isValid = await validateLocation(location);
    setIsLocationValid(isValid);
    // Always call onLocationSelect, but pass validation status
    onLocationSelect(location, isValid);
    setError(""); // Clear error when selecting a city
  };

  const handlePlaceSelect = async (place: PlaceResult) => {
    const location: UserLocation = {
      latitude: place.geometry.location.lat,
      longitude: place.geometry.location.lng,
      cityName: place.name,
      address: place.formatted_address,
    };

    const isValid = await validateLocation(location);
    setIsLocationValid(isValid);
    // Always call onLocationSelect, but pass validation status
    onLocationSelect(location, isValid);
    setSearchQuery(place.name);
    setShowSearchResults(false);
    setSearchResults([]); // Clear search results
    setError(""); // Clear error when selecting a place
  };

  const getLocationDetails = async (latitude: number, longitude: number) => {
    try {
      const apiKey = process.env.NEXT_PUBLIC_GOOGLE_PLACES_API;
      if (!apiKey) {
        console.warn("Google Places API key not configured, using fallback");
        return {
          cityName: "Trenutna lokacija",
          address: "Trenutna lokacija",
        };
      }

      const response = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${apiKey}&language=hr`
      );

      if (!response.ok) {
        console.warn(`Geocoding API error: ${response.status}`);
        return {
          cityName: "Trenutna lokacija",
          address: "Trenutna lokacija",
        };
      }

      const data = await response.json();
      console.log("Geocoding response:", data);

      if (data.status !== "OK" || !data.results || data.results.length === 0) {
        console.warn("No location details found, using fallback");
        return {
          cityName: "Trenutna lokacija",
          address: "Trenutna lokacija",
        };
      }

      const result = data.results[0];
      const addressComponents = result.address_components;

      // Extract city name
      let cityName = "";
      for (const component of addressComponents) {
        if (
          component.types.includes("locality") ||
          component.types.includes("administrative_area_level_2") ||
          component.types.includes("administrative_area_level_1")
        ) {
          cityName = component.long_name;
          break;
        }
      }

      return {
        cityName: cityName || "Trenutna lokacija",
        address: result.formatted_address || "Trenutna lokacija",
      };
    } catch (error) {
      console.error("Error getting location details:", error);
      return {
        cityName: "Trenutna lokacija",
        address: "Trenutna lokacija",
      };
    }
  };

  const validateLocation = async (location: UserLocation): Promise<boolean> => {
    try {
      setIsValidatingLocation(true);
      setLocationValidationError("");

      const apiKey = process.env.NEXT_PUBLIC_X_API_KEY || process.env.X_API_KEY;
      if (!apiKey) {
        throw new Error("API key not configured");
      }

      const response = await fetch(
        `https://api.dinver.eu/api/app/restaurants/near-you?latitude=${location.latitude}&longitude=${location.longitude}`,
        {
          headers: {
            "x-api-key": apiKey,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to validate location");
      }

      const data = await response.json();
      const restaurants = data.restaurants || [];

      if (restaurants.length === 0) {
        setLocationValidationError(t("dinver.location.error.noRestaurants"));
        return false;
      }

      return true;
    } catch (error) {
      console.error("Location validation error:", error);
      setLocationValidationError(t("dinver.location.error.validationFailed"));
      return false;
    } finally {
      setIsValidatingLocation(false);
    }
  };

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError(t("dinver.location.error.geolocation"));
      return;
    }

    setIsGettingLocation(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          // Get city name and address using reverse geocoding
          const { cityName, address } = await getLocationDetails(
            position.coords.latitude,
            position.coords.longitude
          );

          const location: UserLocation = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            cityName: cityName || "Trenutna lokacija",
            address: address || "Trenutna lokacija",
          };

          const isValid = await validateLocation(location);
          setIsLocationValid(isValid);
          // Always call onLocationSelect, but pass validation status
          onLocationSelect(location, isValid);
        } catch (error) {
          console.error("Error getting location details:", error);
          // Fallback to basic location if reverse geocoding fails
          const location: UserLocation = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            cityName: "Trenutna lokacija",
            address: "Trenutna lokacija",
          };

          const isValid = await validateLocation(location);
          setIsLocationValid(isValid);
          onLocationSelect(location, isValid);
        } finally {
          setIsGettingLocation(false);
        }
      },
      (error) => {
        console.error("Geolocation error:", error);
        setError(t("dinver.location.error.unableToGet"));
        setIsGettingLocation(false);
      }
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-dinver-green mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">
            {t("dinver.location.loading")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto p-6">
          {/* Header */}
          <div className="text-center mb-6">
            <div className="w-12 h-12 bg-dinver-green rounded-full flex items-center justify-center mx-auto mb-3">
              <MapPin className="h-6 w-6 text-white" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              {t("dinver.location.title")}
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {t("dinver.location.subtitle")}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-lg">
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          {locationValidationError && (
            <div className="mb-4 p-3 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800/50 rounded-lg">
              <p className="text-sm text-orange-600 dark:text-orange-400">
                {locationValidationError}
              </p>
            </div>
          )}

          {isValidatingLocation && (
            <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/50 rounded-lg">
              <div className="flex items-center">
                <Loader2 className="h-4 w-4 animate-spin text-blue-600 dark:text-blue-400 mr-2" />
                <p className="text-sm text-blue-600 dark:text-blue-400">
                  {t("dinver.location.validating")}
                </p>
              </div>
            </div>
          )}

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Left Column - Search & Quick Options */}
            <div className="space-y-4">
              {/* Search */}
              <div>
                <h3 className="text-base font-medium text-gray-900 dark:text-white mb-3">
                  {t("dinver.location.searchLocation")}
                </h3>
                <div className="relative" ref={searchContainerRef}>
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder={t("dinver.location.searchPlaceholder")}
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      handleSearch(e.target.value);
                      if (e.target.value.trim().length > 0) {
                        setError(""); // Clear error when user starts typing
                      }
                    }}
                    onFocus={() => {
                      if (searchResults.length > 0) {
                        setShowSearchResults(true);
                      }
                    }}
                    className="w-full pl-10 pr-4 py-3 border-0 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 focus:bg-white dark:focus:bg-gray-700 focus:ring-2 focus:ring-dinver-green/20 transition-all duration-200"
                  />
                  {placesLoading && (
                    <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin text-gray-400" />
                  )}

                  {/* Search Results */}
                  {showSearchResults && searchResults.length > 0 && (
                    <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                      {searchResults.map((place) => (
                        <button
                          key={place.place_id}
                          onClick={() => handlePlaceSelect(place)}
                          className="w-full p-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 first:rounded-t-lg last:rounded-b-lg transition-colors duration-150"
                        >
                          <div className="font-medium text-sm text-gray-900 dark:text-white">
                            {place.name}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                            {place.formatted_address}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Options */}
              <div>
                <h3 className="text-base font-medium text-gray-900 dark:text-white mb-3">
                  {t("dinver.location.quickOptions")}
                </h3>
                <Button
                  onClick={getCurrentLocation}
                  variant="outline"
                  disabled={isGettingLocation}
                  className="w-full h-10 justify-start text-sm border border-gray-200 dark:border-gray-700 hover:border-dinver-green hover:bg-dinver-green/10 hover:text-dinver-green transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isGettingLocation ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Navigation className="h-4 w-4 mr-2" />
                  )}
                  {isGettingLocation
                    ? t("dinver.location.gettingLocation")
                    : t("dinver.location.currentLocation")}
                </Button>
              </div>
            </div>

            {/* Right Column - Partner Cities */}
            <div>
              <h3 className="text-base font-medium text-gray-900 dark:text-white mb-3">
                {t("dinver.location.partnerCities")} ({cities.length})
              </h3>
              <div className="space-y-2">
                {cities.map((city) => (
                  <button
                    key={city.name}
                    onClick={() => handleCitySelect(city)}
                    className={`w-full p-3 text-left rounded-lg border transition-colors ${
                      selectedLocation?.cityName === city.name
                        ? "border-dinver-green bg-dinver-green/10 text-dinver-green"
                        : "border-gray-200 dark:border-gray-700 hover:border-dinver-green hover:bg-gray-50 dark:hover:bg-gray-800"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-900 dark:text-white">
                          {city.name}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {city.count} {t("dinver.location.restaurants")}
                        </div>
                      </div>
                      {selectedLocation?.cityName === city.name && (
                        <Check className="h-5 w-5 text-dinver-green" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Selected Location & Start Chat */}
          {selectedLocation && (
            <div className="bg-gradient-to-r from-dinver-green/10 to-dinver-green/5 border border-dinver-green rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-dinver-green rounded-full flex items-center justify-center mr-2">
                    <MapPin className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <span className="font-medium text-dinver-green text-sm">
                      {isChangingLocation
                        ? t("dinver.location.newLocation")
                        : t("dinver.location.selectedLocation")}
                    </span>
                  </div>
                </div>
                <Check className="h-5 w-5 text-dinver-green" />
              </div>
              <div className="text-gray-900 dark:text-white mb-3">
                <div className="font-semibold text-lg">
                  {selectedLocation.cityName}
                </div>
                {selectedLocation.address &&
                  selectedLocation.address !== selectedLocation.cityName && (
                    <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      {selectedLocation.address}
                    </div>
                  )}
              </div>
              {!isChangingLocation && onStartChat && (
                <Button
                  onClick={onStartChat}
                  disabled={!selectedLocation || !isLocationValid}
                  className="w-full h-10 bg-dinver-green hover:bg-dinver-green/90 text-white font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {t("dinver.chat.startChat")}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

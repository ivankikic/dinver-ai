"use client";

import React, { useState, useRef, useEffect } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import {
  Send,
  User,
  Bot,
  MapPin,
  Settings,
  ArrowRight,
  Utensils,
} from "lucide-react";
// Remove the import since we'll use any type
import { cn, formatDate } from "@/lib/utils";
import { useLanguage } from "@/components/language-context";
import { LocationSelector } from "@/components/location-selector";

interface DinverMessage {
  id: string;
  content: string;
  role: "user" | "assistant";
  timestamp: string;
  dinverResponse?: any;
}

interface Location {
  latitude: number;
  longitude: number;
  cityName: string;
  address?: string;
}

interface DinverChatProps {
  user: any; // Backend user type
  onBack?: () => void;
  initialLocation?: Location | null;
  onUpdateLocation?: (location: Location) => void;
  onCreateThreadWithLocation?: (location: Location) => void;
  currentThread?: any; // Supabase thread
}

export function DinverChat({
  user,
  onBack,
  initialLocation,
  onUpdateLocation,
  onCreateThreadWithLocation,
  currentThread,
}: DinverChatProps) {
  const { t } = useLanguage();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<DinverMessage[]>([]);
  const [currentThreadId, setCurrentThreadId] = useState<string | null>(
    currentThread?.thread_id || null
  );
  const [userLocation, setUserLocation] = useState<Location | null>(
    initialLocation || null
  );
  const [showLocationSelector, setShowLocationSelector] = useState(
    !initialLocation
  );
  const [isLoading, setIsLoading] = useState(false);
  const [chatStarted, setChatStarted] = useState(false);
  const [pendingLocationChange, setPendingLocationChange] =
    useState<Location | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [typingText, setTypingText] = useState("");
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Load saved location from localStorage
  useEffect(() => {
    const savedLocation = localStorage.getItem("dinver-user-location");
    if (savedLocation) {
      try {
        setUserLocation(JSON.parse(savedLocation));
      } catch (error) {
        console.error("Error parsing saved location:", error);
      }
    }
  }, []);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector(
        "[data-radix-scroll-area-viewport]"
      );
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
      }
    }
  }, [messages]);

  // Load messages from backend when thread is selected
  useEffect(() => {
    if (currentThread?.thread_id && user) {
      // Reset messages when switching threads
      setMessages([]);
      setCurrentThreadId(currentThread.thread_id);
      loadMessagesFromBackend(currentThread.thread_id);
    }
  }, [currentThread?.thread_id, user]);

  const loadMessagesFromBackend = async (threadId: string) => {
    try {
      setIsLoadingMessages(true);
      const accessToken = localStorage.getItem("access_token");
      if (!accessToken) {
        console.error("No access token found");
        return;
      }

      const apiKey = process.env.NEXT_PUBLIC_X_API_KEY || process.env.X_API_KEY;
      const response = await fetch(
        `https://api.dinver.eu/api/app/ai/db/threads/${threadId}`,
        {
          headers: {
            "x-api-key": apiKey || "",
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to load messages: ${response.status}`);
      }

      const data = await response.json();
      const backendMessages = data.thread?.messages || [];

      // Convert backend messages to our format
      const convertedMessages: DinverMessage[] = backendMessages.map(
        (msg: any) => ({
          id: msg.id,
          content: msg.text,
          role: msg.role,
          timestamp: msg.createdAt,
          dinverResponse: msg.reply ? { reply: msg.reply } : undefined,
        })
      );

      setMessages(convertedMessages);

      // If we loaded messages, mark chat as started
      if (convertedMessages.length > 0) {
        setChatStarted(true);
      }

      // Scroll to bottom after loading messages
      setTimeout(() => {
        if (scrollAreaRef.current) {
          const scrollElement = scrollAreaRef.current.querySelector(
            "[data-radix-scroll-area-viewport]"
          );
          if (scrollElement) {
            scrollElement.scrollTop = scrollElement.scrollHeight;
          }
        }
      }, 100);
    } catch (error) {
      console.error("Error loading messages from backend:", error);
    } finally {
      setIsLoadingMessages(false);
    }
  };

  const updateSupabaseThreadWithBackendId = async (
    supabaseThreadId: string,
    backendThreadId: string
  ) => {
    try {
      const response = await fetch("/api/supabase", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          table: "threads",
          method: "update",
          data: { thread_id: backendThreadId },
          filters: [{ column: "id", operator: "eq", value: supabaseThreadId }],
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        console.error("Error updating Supabase thread:", result.error);
      }
    } catch (error) {
      console.error("Error updating Supabase thread:", error);
    }
  };

  const handleLocationSelect = async (location: Location, isValid: boolean) => {
    // Always set the location, regardless of validation
    if (chatStarted) {
      // If chat is started, show confirmation for location change
      setPendingLocationChange(location);
      setShowLocationSelector(false);
    } else {
      // If chat not started, set location immediately
      setUserLocation(location);
    }
  };

  const validateLocationInChat = async (
    location: Location
  ): Promise<boolean> => {
    try {
      const apiKey = process.env.NEXT_PUBLIC_X_API_KEY || process.env.X_API_KEY;
      if (!apiKey) {
        console.error("API key not configured");
        return false;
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
        console.error("Failed to validate location");
        return false;
      }

      const data = await response.json();
      const restaurants = data.restaurants || [];

      if (restaurants.length === 0) {
        alert(t("dinver.location.error.noRestaurants"));
        return false;
      }

      return true;
    } catch (error) {
      console.error("Location validation error:", error);
      alert(t("dinver.location.error.validationFailed"));
      return false;
    }
  };

  const handleStartChat = () => {
    if (userLocation) {
      setChatStarted(true);
      setShowLocationSelector(false);
      // Save to localStorage
      localStorage.setItem(
        "dinver-user-location",
        JSON.stringify(userLocation)
      );

      // If we don't have initialLocation, this is a new thread - create it
      if (!initialLocation && onCreateThreadWithLocation) {
        onCreateThreadWithLocation(userLocation);
      }
      // If we have initialLocation, update existing thread location
      else if (onUpdateLocation) {
        onUpdateLocation(userLocation);
      }
    }
  };

  const handleConfirmLocationChange = () => {
    if (pendingLocationChange) {
      setUserLocation(pendingLocationChange);
      if (onUpdateLocation) {
        onUpdateLocation(pendingLocationChange);
      }
      setPendingLocationChange(null);
    }
  };

  const handleCancelLocationChange = () => {
    setPendingLocationChange(null);
  };

  const typeText = (text: string, callback?: () => void) => {
    setIsTyping(true);
    setTypingText("");
    let index = 0;

    const typeInterval = setInterval(() => {
      if (index < text.length) {
        setTypingText(text.slice(0, index + 1));
        index++;
      } else {
        clearInterval(typeInterval);
        setIsTyping(false);
        if (callback) callback();
      }
    }, 20); // 20ms delay between characters
  };

  const sendMessage = async (messageContent: string) => {
    if (!messageContent.trim() || !userLocation) return;

    const userMessage: DinverMessage = {
      id: crypto.randomUUID(),
      content: messageContent.trim(),
      role: "user",
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const apiKey = process.env.NEXT_PUBLIC_X_API_KEY || process.env.X_API_KEY;
      const accessToken = localStorage.getItem("access_token");

      const requestBody: any = {
        message: messageContent.trim(),
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
      };

      // Add threadId if we have one
      if (currentThreadId) {
        requestBody.threadId = currentThreadId;
      }

      const headers: any = {
        "Content-Type": "application/json",
        "x-api-key": apiKey || "",
      };

      // Add Authorization header if we have access token
      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }

      const response = await fetch("https://api.dinver.eu/api/app/ai/chat", {
        method: "POST",
        headers,
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();

      // Set thread ID from first response and update Supabase
      if (data.threadId && !currentThreadId) {
        setCurrentThreadId(data.threadId);

        // Update Supabase thread with backend thread ID
        if (currentThread?.id) {
          updateSupabaseThreadWithBackendId(currentThread.id, data.threadId);
        }
      }

      const responseText =
        data.reply?.text || "Sorry, I couldn't process your request.";

      // Create a temporary message for typing effect
      const tempMessage: DinverMessage = {
        id: crypto.randomUUID(),
        content: "",
        role: "assistant",
        timestamp: new Date().toISOString(),
        dinverResponse: data,
      };

      setMessages((prev) => [...prev, tempMessage]);

      // Start typing effect
      typeText(responseText, () => {
        // Update the message with full text after typing is complete
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === tempMessage.id ? { ...msg, content: responseText } : msg
          )
        );
      });
    } catch (error: any) {
      console.error("Error sending message:", error);

      const errorMessage: DinverMessage = {
        id: crypto.randomUUID(),
        content: t("dinver.chat.error"),
        role: "assistant",
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const renderRestaurantInfo = (dinverResponse: any) => {
    if (!dinverResponse?.reply) return null;

    const { restaurants, items, restaurantName } = dinverResponse.reply;

    return (
      <div className="mt-4 space-y-4">
        {/* Restaurant Info */}
        {restaurantName && (
          <div className="p-3 bg-dinver-green/10 rounded-lg border border-dinver-green/20">
            <h4 className="font-medium text-dinver-green">{restaurantName}</h4>
          </div>
        )}

        {/* Menu Items */}
        {items && items.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-medium text-gray-900 dark:text-white">
              {t("dinver.chat.menuItems")}
            </h4>
            {items.map((item: any, index: number) => (
              <a
                key={index}
                href={`https://dinver.eu/restaurants/${
                  item.restaurantSlug || item.restaurantId
                }/menu`}
                target="_blank"
                rel="noopener noreferrer"
                className="block p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-dinver-green hover:shadow-lg transition-all duration-200 cursor-pointer group"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h5 className="font-semibold text-gray-900 dark:text-white group-hover:text-dinver-green transition-colors">
                      {item.name}
                    </h5>
                    {item.price && (
                      <p className="text-dinver-green font-semibold mt-2">
                        €{item.price}
                      </p>
                    )}
                  </div>
                  {item.thumbnailUrl && (
                    <img
                      src={item.thumbnailUrl}
                      alt={item.name}
                      className="w-16 h-16 object-cover rounded-lg ml-3 group-hover:scale-105 transition-transform"
                    />
                  )}
                </div>
              </a>
            ))}
          </div>
        )}

        {/* Restaurant List */}
        {restaurants && restaurants.length > 0 && (
          <div className="mt-4">
            <h4 className="font-medium text-gray-900 dark:text-white mb-4">
              {t("dinver.chat.nearbyRestaurants")}
            </h4>
            <div className="space-y-3">
              {restaurants.map((restaurant: any, index: number) => (
                <a
                  key={index}
                  href={`https://dinver.eu/restaurants/${
                    restaurant.slug || restaurant.id
                  }`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-dinver-green hover:shadow-lg transition-all duration-300 cursor-pointer group overflow-hidden"
                >
                  <div className="flex h-20 sm:h-28">
                    {/* Restaurant Image */}
                    {restaurant.thumbnailUrl ? (
                      <div className="relative w-20 h-20 sm:w-28 sm:h-28 flex-shrink-0 overflow-hidden">
                        <img
                          src={restaurant.thumbnailUrl}
                          alt={restaurant.name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent to-black/20" />
                      </div>
                    ) : (
                      <div className="w-20 h-20 sm:w-28 sm:h-28 flex-shrink-0 bg-gradient-to-br from-dinver-green/20 to-dinver-green/10 flex items-center justify-center">
                        <div className="w-6 h-6 sm:w-8 sm:h-8 bg-dinver-green/30 rounded-full flex items-center justify-center">
                          <Utensils className="h-3 w-3 sm:h-4 sm:w-4 text-dinver-green" />
                        </div>
                      </div>
                    )}

                    {/* Restaurant Info */}
                    <div className="flex-1 p-3 sm:p-4 flex flex-col justify-between">
                      <div>
                        <h5 className="font-bold text-gray-900 dark:text-white text-base sm:text-lg group-hover:text-dinver-green transition-colors leading-tight">
                          {restaurant.name}
                        </h5>
                        <p
                          className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1 overflow-hidden"
                          style={{
                            display: "-webkit-box",
                            WebkitLineClamp: 1,
                            WebkitBoxOrient: "vertical",
                          }}
                        >
                          {restaurant.address}, {restaurant.place}
                        </p>
                      </div>

                      <div className="flex items-center justify-between mt-2 sm:mt-3">
                        {restaurant.distance !== undefined && (
                          <div className="flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-dinver-green" />
                            <span className="text-xs sm:text-sm text-dinver-green font-semibold">
                              {restaurant.distance} km away
                            </span>
                          </div>
                        )}
                        <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 group-hover:text-dinver-green transition-colors">
                          <span className="hidden sm:inline">View Details</span>
                          <span className="sm:hidden">View</span>
                          <ArrowRight className="h-3 w-3 ml-1 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </div>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // Show location selector if no location is set
  if (!userLocation || showLocationSelector) {
    return (
      <LocationSelector
        onLocationSelect={handleLocationSelect}
        onStartChat={chatStarted ? undefined : handleStartChat}
        selectedLocation={userLocation}
        isChangingLocation={chatStarted}
      />
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-dinver-green/10 dark:bg-dinver-green/20">
              <Bot className="h-5 w-5 text-dinver-green" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                {t("dinver.chat.title")}
              </h2>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-dinver-green" />
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {userLocation.cityName}
                </p>
                {userLocation.address &&
                  userLocation.address !== userLocation.cityName && (
                    <span className="text-xs text-gray-500 dark:text-gray-500">
                      • {userLocation.address}
                    </span>
                  )}
              </div>
            </div>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowLocationSelector(true)}
          className="text-gray-600 dark:text-gray-400 hover:text-dinver-green"
        >
          <Settings className="h-4 w-4 mr-1" />
          {t("dinver.chat.changeLocation")}
        </Button>
      </div>

      {/* Messages */}
      <ScrollArea ref={scrollAreaRef} className="flex-1 p-4">
        <div className="space-y-4 max-w-4xl mx-auto">
          {isLoadingMessages ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-2 border-dinver-green border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                {t("dinver.chat.loadingMessages")}
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                {t("dinver.chat.loadingDescription")}
              </p>
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-8">
              <Bot className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                {t("dinver.chat.welcome.title")}
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                {t("dinver.chat.welcome.description")} {userLocation.cityName}!
              </p>
            </div>
          ) : null}

          {messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                "flex gap-3",
                message.role === "user" ? "justify-end" : "justify-start"
              )}
            >
              <div
                className={cn(
                  "flex gap-3 max-w-[80%]",
                  message.role === "user" ? "flex-row-reverse" : "flex-row"
                )}
              >
                <div
                  className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
                    message.role === "user"
                      ? "bg-dinver-green text-white"
                      : "bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300"
                  )}
                >
                  {message.role === "user" ? (
                    <User className="h-4 w-4" />
                  ) : (
                    <Bot className="h-4 w-4" />
                  )}
                </div>

                <div
                  className={cn(
                    "rounded-lg px-4 py-2",
                    message.role === "user"
                      ? "bg-dinver-green text-white"
                      : "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white"
                  )}
                >
                  <p className="whitespace-pre-wrap">
                    {message.role === "assistant" &&
                    isTyping &&
                    message.content === ""
                      ? typingText
                      : message.content}
                  </p>
                  {message.role === "assistant" &&
                    message.dinverResponse &&
                    !isTyping &&
                    renderRestaurantInfo(message.dinverResponse)}
                  <div className="text-xs opacity-70 mt-2">
                    {formatDate(message.timestamp)}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                <Bot className="h-4 w-4 text-gray-600 dark:text-gray-300" />
              </div>
              <div className="bg-gray-100 dark:bg-gray-800 rounded-lg px-4 py-2">
                <div className="flex justify-center">
                  <div className="flex space-x-1">
                    <div
                      className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: "0ms" }}
                    ></div>
                    <div
                      className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: "150ms" }}
                    ></div>
                    <div
                      className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: "300ms" }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="border-t border-gray-200 dark:border-gray-700 p-4">
        <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
          <div className="relative">
            <input
              ref={textareaRef as any}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder={t("dinver.chat.placeholder")}
              className="w-full px-4 py-3 pr-12 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-dinver-green focus:border-transparent text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
              disabled={isLoading}
            />
            <Button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0 bg-dinver-green hover:bg-dinver-green/90 disabled:opacity-50"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Send className="h-4 w-4 text-white" />
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

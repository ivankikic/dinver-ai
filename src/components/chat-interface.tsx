"use client";

import React, { useState, useRef, useEffect } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Send,
  Loader2,
  User,
  Bot,
  MapPin,
  Settings,
  Copy,
  X,
  Upload,
  Image as ImageIcon,
  Download,
} from "lucide-react";
import { Thread, Message } from "@/lib/supabase";
import { cn, formatDate, validateImageFile } from "@/lib/utils";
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
}

interface ChatInterfaceProps {
  user: any; // Backend user type
  thread: Thread | null;
  messages: Message[];
  onSendMessage: (
    content: string,
    imageFile?: File,
    message?: Message
  ) => Promise<void>;
  onBack?: () => void;
  onRenameThread?: (threadId: string, newTitle: string) => void;
  onCreateThread?: (
    type: "dinver-ai" | "image-edit"
  ) => Promise<string | null | undefined>;
  isLoading?: boolean;
}

export function ChatInterface({
  user,
  thread,
  messages,
  onSendMessage,
  onBack,
  onRenameThread,
  onCreateThread,
  isLoading = false,
}: ChatInterfaceProps) {
  const { t } = useLanguage();
  const [input, setInput] = useState("");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [fullscreenImageUrl, setFullscreenImageUrl] = useState<string | null>(
    null
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [uploadedImagePreview, setUploadedImagePreview] = useState<
    string | null
  >(null);
  const [isTyping, setIsTyping] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector(
        "[data-radix-scroll-area-viewport]"
      );
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
      }
    }
  }, [messages]);

  useEffect(() => {
    // Auto-resize textarea
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height =
        Math.min(textareaRef.current.scrollHeight, 120) + "px";
    }
  }, [input]);

  useEffect(() => {
    // Typing indicator
    if (input.trim()) {
      setIsTyping(true);
      const timer = setTimeout(() => setIsTyping(false), 1000);
      return () => clearTimeout(timer);
    } else {
      setIsTyping(false);
    }
  }, [input]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() && !selectedImage) return;
    if (isLoading) return;

    const content = input.trim();
    const imageFile = selectedImage;

    // If no thread exists, create one first
    if (!thread && onCreateThread) {
      const threadType = imageFile ? "image-edit" : "dinver-ai";
      await onCreateThread(threadType);
      // Wait a bit for thread to be created
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    // Reset form
    setInput("");
    setSelectedImage(null);
    setImagePreview(null);
    setUploadedImagePreview(null);

    // Determine if this is generation or editing
    if (thread && thread.type === "image-edit") {
      if (imageFile) {
        // Image editing - use existing onSendMessage
        await onSendMessage(content, imageFile);
      } else {
        // Image generation - call generate API directly
        await handleImageGeneration(content);
      }
    } else {
      // Regular chat
      await onSendMessage(content, imageFile || undefined);
    }
  };

  const handleImageGeneration = async (prompt: string) => {
    try {
      setIsGenerating(true);

      // Add user message first
      if (!thread) return;

      const userMessage: Message = {
        id: crypto.randomUUID(),
        content: prompt,
        role: "user" as const,
        created_at: new Date().toISOString(),
        thread_id: thread.id,
        user_id: user.id,
        metadata: {},
      };

      await onSendMessage(prompt, undefined, userMessage);

      const response = await fetch("/api/image/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate image");
      }

      const data = await response.json();

      // Create a message with the generated image
      if (!thread) return;

      const message: Message = {
        id: crypto.randomUUID(),
        content: `Generated image: ${prompt}`,
        image_url: data.image_url,
        role: "assistant" as const,
        created_at: new Date().toISOString(),
        thread_id: thread.id,
        user_id: user.id,
        metadata: data.metadata || {},
      };

      // Add assistant message to the conversation
      await onSendMessage(`Generated image: ${prompt}`, undefined, message);
    } catch (error) {
      console.error("Error generating image:", error);
      await onSendMessage(
        `Error generating image: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        undefined
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateImageFile(file);
    if (!validation.valid) {
      alert(validation.error);
      return;
    }

    setSelectedImage(file);

    // Create preview URL
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setImagePreview(result);
      setUploadedImagePreview(result);
    };
    reader.readAsDataURL(file);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const getPlaceholder = () => {
    if (thread && thread.type === "dinver-ai") {
      return t("chat.restaurant.placeholder");
    }
    return t("chat.image.placeholder");
  };

  const sortedMessages = [...messages].sort(
    (a, b) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-950">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "p-2 rounded-lg",
              thread && thread.type === "dinver-ai"
                ? "bg-dinver-green/10 dark:bg-dinver-green/20"
                : "bg-purple-100 dark:bg-purple-900/30"
            )}
          >
            {thread && thread.type === "dinver-ai" ? (
              <Bot className="h-5 w-5 text-dinver-green dark:text-dinver-green/80" />
            ) : (
              <ImageIcon className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            )}
          </div>
          <div>
            <h1 className="font-semibold text-gray-900 dark:text-white">
              {thread?.title}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {thread && thread.type === "dinver-ai"
                ? "Dinver AI Asistent"
                : "Image Generator"}
            </p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1" ref={scrollAreaRef}>
        <div className="px-4 py-6 space-y-4 max-w-4xl mx-auto">
          {sortedMessages.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-[320px] text-center px-4">
              {thread && thread.type === "dinver-ai" ? (
                // Restaurant AI Welcome
                <div className="max-w-2xl">
                  <div className="w-14 h-14 bg-gradient-to-br from-dinver-green to-dinver-green/80 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                    <Bot className="h-7 w-7 text-white" />
                  </div>
                  <h1 className="text-2xl md:text-3xl font-semibold text-gray-900 dark:text-white mb-3">
                    {t("chat.restaurant.welcome")}
                  </h1>
                  <p className="text-base md:text-lg text-gray-600 dark:text-gray-400 leading-relaxed">
                    {t("chat.restaurant.description")}
                  </p>
                </div>
              ) : (
                // Image Generator/Editor Welcome - minimal
                <div className="max-w-3xl w-full">
                  <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl">
                    <ImageIcon className="h-7 w-7 text-white" />
                  </div>

                  <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-3">
                    {t("chat.image.welcome")}
                  </h1>

                  <p className="text-base md:text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto leading-relaxed">
                    {t("chat.image.description")}
                  </p>
                </div>
              )}
            </div>
          ) : (
            sortedMessages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                isUser={message.role === "user"}
                user={user}
                onImageClick={(url) => setFullscreenImageUrl(url)}
              />
            ))
          )}

          {/* Uploaded Image Preview */}
          {uploadedImagePreview && (
            <div className="flex items-start gap-3 flex-row-reverse">
              <div className="flex-shrink-0 w-8 h-8 bg-dinver-green rounded-full flex items-center justify-center">
                <User className="h-4 w-4 text-white" />
              </div>
              <div className="max-w-[70%] rounded-2xl p-4 bg-dinver-green text-white">
                <div className="mb-3">
                  <img
                    src={uploadedImagePreview}
                    alt="Uploaded image"
                    className="max-h-60 w-auto rounded-lg cursor-zoom-in"
                    onClick={() => setFullscreenImageUrl(uploadedImagePreview)}
                  />
                </div>
                <div className="text-sm text-white/80">
                  {t("chat.image.uploaded")}
                </div>
              </div>
            </div>
          )}

          {/* Typing indicator */}
          {isTyping && !isLoading && !isGenerating && (
            <div className="flex items-start gap-3 flex-row-reverse">
              <div className="flex-shrink-0 w-8 h-8 bg-dinver-green rounded-full flex items-center justify-center">
                <User className="h-4 w-4 text-white" />
              </div>
              <div className="max-w-[70%] rounded-2xl p-4 bg-dinver-green text-white">
                <div className="flex items-center gap-2">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-white/60 rounded-full animate-bounce"></div>
                    <div
                      className="w-2 h-2 bg-white/60 rounded-full animate-bounce"
                      style={{ animationDelay: "0.1s" }}
                    ></div>
                    <div
                      className="w-2 h-2 bg-white/60 rounded-full animate-bounce"
                      style={{ animationDelay: "0.2s" }}
                    ></div>
                  </div>
                  <span className="text-sm text-white/80">
                    {t("chat.typing")}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Loading indicator */}
          {(isLoading || isGenerating) && (
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-8 h-8 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center">
                <Bot className="h-4 w-4 text-gray-600 dark:text-gray-300" />
              </div>
              <div className="bg-gray-100 dark:bg-gray-800 rounded-2xl p-4 max-w-[85%]">
                <div className="flex items-center gap-2">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div
                      className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: "0.1s" }}
                    ></div>
                    <div
                      className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: "0.2s" }}
                    ></div>
                  </div>
                  <span className="text-sm text-gray-600 dark:text-gray-300 ml-2">
                    {thread && thread.type === "dinver-ai"
                      ? t("chat.loading.restaurant")
                      : isGenerating
                      ? t("chat.loading.generating")
                      : t("chat.loading.image")}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input Area */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950">
        {/* Image Preview */}
        {selectedImage && imagePreview && (
          <div className="mb-4 relative inline-block">
            <img
              src={imagePreview}
              alt="Preview"
              className="w-14 h-14 object-cover rounded-lg border border-gray-200 dark:border-gray-700"
            />
            <Button
              variant="ghost"
              size="icon"
              className="absolute -top-2 -right-2 h-6 w-6 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full"
              onClick={() => {
                setSelectedImage(null);
                setImagePreview(null);
              }}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex gap-2">
          <div className="flex-1 relative rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 shadow-sm">
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={getPlaceholder()}
              className="min-h-[44px] max-h-32 resize-none pr-12 py-3 bg-transparent border-0 focus:ring-0 focus:outline-none focus:border-0 focus:ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0 text-sm text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
              rows={1}
            />

            {thread && thread.type === "image-edit" && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-2 top-1.5 h-8 w-8 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>

          <Button
            type="submit"
            disabled={
              isLoading || isGenerating || (!input.trim() && !selectedImage)
            }
            className={cn(
              "h-11 w-11 p-0 rounded-full",
              thread && thread.type === "dinver-ai"
                ? "bg-dinver-green hover:bg-dinver-green/90"
                : "bg-purple-600 hover:bg-purple-700"
            )}
          >
            {isLoading || isGenerating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4 text-white" />
            )}
          </Button>
        </form>
      </div>

      {/* Fullscreen Image Modal */}
      {fullscreenImageUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setFullscreenImageUrl(null)}
        >
          <img
            src={fullscreenImageUrl}
            alt="Fullscreen"
            className="max-w-full max-h-full rounded-lg"
          />
        </div>
      )}
    </div>
  );
}

interface MessageBubbleProps {
  message: Message;
  isUser: boolean;
  user: any; // Backend user type
  onImageClick: (url: string) => void;
}

function MessageBubble({
  message,
  isUser,
  user,
  onImageClick,
}: MessageBubbleProps) {
  const [imageLoading, setImageLoading] = useState(false);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    // TODO: Add toast notification
  };

  return (
    <div className={cn("flex items-start gap-3", isUser && "flex-row-reverse")}>
      {/* Avatar */}
      <div
        className={cn(
          "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium",
          isUser
            ? "bg-dinver-green text-white"
            : "bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300"
        )}
      >
        {isUser ? (
          user.name?.charAt(0).toUpperCase() ||
          user.email?.charAt(0).toUpperCase() ||
          "U"
        ) : (
          <Bot className="h-4 w-4" />
        )}
      </div>

      {/* Message Content */}
      <div
        className={cn(
          "rounded-2xl p-4",
          isUser
            ? "bg-dinver-green text-white max-w-[70%]"
            : "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white max-w-[85%]"
        )}
      >
        {/* Image */}
        {message.image_url && (
          <div className="mb-3">
            <img
              src={message.image_url}
              alt="Message image"
              className="max-h-60 w-auto rounded-lg cursor-zoom-in"
              onLoad={() => setImageLoading(false)}
              onLoadStart={() => setImageLoading(true)}
              onClick={() => onImageClick(message.image_url!)}
            />
            {imageLoading && (
              <div className="flex items-center justify-center h-32 bg-gray-200 dark:bg-gray-700 rounded-lg">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            )}
          </div>
        )}

        {/* Text Content */}
        {message.content && (
          <div className="whitespace-pre-wrap text-sm leading-relaxed">
            {message.content}
          </div>
        )}

        {/* Message Actions */}
        <div
          className={cn(
            "flex items-center gap-2 mt-2 text-xs",
            isUser ? "text-white/80" : "text-gray-500 dark:text-gray-400"
          )}
        >
          <span>{formatDate(message.created_at)}</span>
          {!isUser && message.content && (
            <Button
              variant="ghost"
              size="icon"
              className="h-4 w-4 p-0 hover:bg-gray-200 dark:hover:bg-gray-700"
              onClick={() => copyToClipboard(message.content)}
            >
              <Copy className="h-3 w-3" />
            </Button>
          )}
          {message.image_url && (
            <Button
              variant="ghost"
              size="icon"
              className="h-4 w-4 p-0 hover:bg-gray-200 dark:hover:bg-gray-700"
              onClick={() => {
                const link = document.createElement("a");
                link.href = message.image_url!;
                link.download = "image.png";
                link.click();
              }}
            >
              <Download className="h-3 w-3" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Upload,
  Image as ImageIcon,
  Loader2,
  Download,
  Wand2,
  Trash2,
} from "lucide-react";
import { Thread, Message, SupabaseUser } from "@/lib/supabase";
import { cn, validateImageFile, validateImageDimensions } from "@/lib/utils";
import { useLanguage } from "@/components/language-context";
import { supabase, supabaseQuery } from "@/lib/supabase";

interface ImageVersion {
  id: string;
  image_url: string;
  prompt: string;
  created_at: string;
  is_original?: boolean;
}

interface ImageEditorProps {
  user: any;
  supabaseUser?: SupabaseUser; // Add supabaseUser prop
  thread: Thread | null;
  onBack: () => void;
  onRenameThread: (threadId: string, newTitle: string) => void;
  onCreateThread?: (
    type: "dinver-ai" | "image-edit"
  ) => Promise<string | null | undefined>;
  onUpdateThread?: (threadId: string, updates: { updated_at?: string }) => void;
  onUpdateUserCredits?: (newCredits: number) => Promise<void> | void;
  getCachedImageVersions?: (threadId: string) => any[] | null;
  cacheImageVersions?: (threadId: string, versions: any[]) => void;
}

export function ImageEditor({
  user,
  supabaseUser,
  thread,
  onCreateThread,
  onUpdateThread,
  onUpdateUserCredits,
  getCachedImageVersions,
  cacheImageVersions,
}: ImageEditorProps) {
  const { t } = useLanguage();
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [versions, setVersions] = useState<ImageVersion[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(
    null
  );
  const [input, setInput] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [versionToDelete, setVersionToDelete] = useState<ImageVersion | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const currentVersion =
    versions.find((v) => v.id === selectedVersionId) || versions[0];

  const showError = (message: string) => {
    setErrorMessage(message);
  };

  const hideError = () => {
    setErrorMessage(null);
  };

  const handleDeleteVersion = (version: ImageVersion) => {
    setVersionToDelete(version);
    setShowDeleteModal(true);
  };

  const confirmDeleteVersion = async () => {
    if (!versionToDelete || !thread) return;

    try {
      // Delete from database
      const { error } = await supabase
        .from("image_versions")
        .delete()
        .eq("id", versionToDelete.id);

      if (error) {
        console.error("Error deleting version:", error);
        showError("Failed to delete version");
        return;
      }

      // Update local state
      const updatedVersions = versions.filter(
        (v) => v.id !== versionToDelete.id
      );
      setVersions(updatedVersions);

      // If deleted version was selected, select another one
      if (selectedVersionId === versionToDelete.id) {
        if (updatedVersions.length > 0) {
          setSelectedVersionId(updatedVersions[updatedVersions.length - 1].id);
        } else {
          setSelectedVersionId(null);
        }
      }

      // Update cache
      if (cacheImageVersions) {
        cacheImageVersions(thread.id, updatedVersions);
      }

      // Update thread timestamp
      const { error: threadError } = await supabase
        .from("threads")
        .update({
          updated_at: new Date().toISOString(),
        })
        .eq("id", thread.id);

      if (threadError) {
        console.error("Error updating thread timestamp:", threadError);
      } else {
        onUpdateThread?.(thread.id, {
          updated_at: new Date().toISOString(),
        });
      }
    } catch (error) {
      console.error("Error deleting version:", error);
      showError("Failed to delete version");
    } finally {
      setShowDeleteModal(false);
      setVersionToDelete(null);
    }
  };

  const cancelDeleteVersion = () => {
    setShowDeleteModal(false);
    setVersionToDelete(null);
  };

  useEffect(() => {
    // Auto-resize textarea
    if (inputRef.current) {
      // Auto-resize not needed for input field
    }
  }, [input]);

  useEffect(() => {
    // Load existing image versions when component mounts
    if (!thread) return;

    const loadData = async () => {
      setIsLoading(true);
      await loadImageVersions();
      setIsLoading(false);
    };
    loadData();
  }, [thread?.id]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // First validate file type and size
    const basicValidation = validateImageFile(file);
    if (!basicValidation.valid) {
      showError(basicValidation.error || "Please select a valid image file.");
      return;
    }

    // Then validate dimensions
    const dimensionValidation = await validateImageDimensions(file);
    if (!dimensionValidation.valid) {
      showError(dimensionValidation.error || "Image dimensions are too large.");
      return;
    }

    setIsUploading(true);
    setSelectedImage(file);

    try {
      // Create preview URL
      const reader = new FileReader();
      reader.onload = async (e) => {
        const result = e.target?.result as string;
        setImagePreview(result);

        let threadId: string | undefined = thread?.id;

        // If no thread exists, create one first
        if (!thread && onCreateThread) {
          const newThreadId = await onCreateThread("image-edit");
          if (!newThreadId) {
            throw new Error("Failed to create thread");
          }
          threadId = newThreadId;
        }

        // Add as original version
        const originalVersion: ImageVersion = {
          id: crypto.randomUUID(),
          image_url: result,
          prompt: "Original image",
          created_at: new Date().toISOString(),
          is_original: true,
        };

        setVersions([originalVersion]);
        setSelectedVersionId(originalVersion.id);

        // Save to database
        await saveImageVersion(originalVersion, threadId);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Error uploading image:", error);

      // Check if it's a credits error (though upload itself is free, future operations will need credits)
      showError(
        `We couldn't upload your image. ${
          error instanceof Error ? error.message : "Please try again."
        }`
      );
    } finally {
      setIsUploading(false);
    }
  };

  const saveImageVersion = async (version: ImageVersion, threadId?: string) => {
    const currentThreadId = threadId || thread?.id;
    if (!currentThreadId) return;

    try {
      // Use API route that bypasses RLS
      const { error } = await supabaseQuery("image_versions", "insert", [
        {
          id: version.id,
          thread_id: currentThreadId,
          user_id: supabaseUser?.id || user.id, // Use Supabase user ID if available
          image_url: version.image_url,
          prompt: version.prompt,
          is_original: version.is_original,
          version_number: versions.length + 1,
          metadata: {},
        },
      ]);

      if (error) {
        console.error("Error saving image version:", error);
        return;
      }

      // Update thread timestamp when a new version is added
      const { error: threadError } = await supabase
        .from("threads")
        .update({
          updated_at: new Date().toISOString(),
        })
        .eq("id", currentThreadId);

      if (threadError) {
        console.error("Error updating thread timestamp:", threadError);
      } else {
        // Update local state immediately
        onUpdateThread?.(currentThreadId, {
          updated_at: new Date().toISOString(),
        });
      }

      // Update cache with new version
      if (cacheImageVersions) {
        const updatedVersions = [...versions, version];
        cacheImageVersions(currentThreadId, updatedVersions);
      }
    } catch (error) {
      console.error("Error saving image version:", error);
    }
  };

  const loadImageVersions = async () => {
    if (!thread) return;

    // Check cache first
    if (getCachedImageVersions) {
      const cachedVersions = getCachedImageVersions(thread.id);
      if (cachedVersions) {
        setVersions(cachedVersions);
        if (cachedVersions.length > 0) {
          setSelectedVersionId(cachedVersions[cachedVersions.length - 1].id);
        }
        return;
      }
    }

    // Only show loading if we need to fetch from database
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("image_versions")
        .select("*")
        .eq("thread_id", thread.id)
        .order("created_at", { ascending: true });

      if (error) {
        console.error("Error loading image versions:", error);
        return;
      }

      if (data && data.length > 0) {
        const loadedVersions: ImageVersion[] = data.map((row) => ({
          id: row.id,
          image_url: row.image_url,
          prompt: row.prompt,
          is_original: row.is_original,
          created_at: row.created_at,
        }));

        setVersions(loadedVersions);
        // Select the last (most recent) version instead of the first
        setSelectedVersionId(loadedVersions[loadedVersions.length - 1].id);

        // Cache the versions
        if (cacheImageVersions) {
          cacheImageVersions(thread.id, loadedVersions);
        }
      }
    } catch (error) {
      console.error("Error loading image versions:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerate = async (prompt: string) => {
    if (!prompt.trim()) return;

    setIsProcessing(true);
    hideError(); // Clear any previous errors

    try {
      const response = await fetch("/api/image/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: prompt.trim(),
          userId: user.id,
          userEmail: user.email,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();

        // Special handling for when Gemini can't create image from prompt
        if (errorData.noCreditsDeducted) {
          const customError = new Error(
            errorData.message || errorData.error || "Failed to generate image"
          );
          (customError as any).isPromptError = true;
          throw customError;
        }

        throw new Error(errorData.error || "Failed to generate image");
      }

      const data = await response.json();

      let threadId: string | undefined = thread?.id;

      // If no thread exists, create one first
      if (!thread && onCreateThread) {
        const newThreadId = await onCreateThread("image-edit");
        if (!newThreadId) {
          throw new Error("Failed to create thread");
        }
        threadId = newThreadId;
      }

      const newVersion: ImageVersion = {
        id: crypto.randomUUID(),
        image_url: data.image_url,
        prompt: prompt.trim(),
        is_original: true,
        created_at: new Date().toISOString(),
      };

      setVersions([newVersion]);
      setSelectedVersionId(newVersion.id);

      // Save to database
      await saveImageVersion(newVersion, threadId);

      // Update cache
      if (cacheImageVersions && threadId) {
        cacheImageVersions(threadId, [newVersion]);
      }

      // Update user credits if returned from API
      if (data.user && data.user.credits !== undefined) {
        onUpdateUserCredits?.(data.user.credits);
      }

      // Clear input after successful generation
      setInput("");
    } catch (error) {
      console.error("Error generating image:", error);

      // Check if it's a credits error
      if (
        error instanceof Error &&
        error.message.includes("Insufficient credits")
      ) {
        showError(
          t("credits.insufficientMessage", user.credits?.toString() || "0") ||
            `You need 1 credit to generate/edit images. You currently have ${
              user.credits || 0
            } credits.`
        );
      } else {
        // Check if it's a "can't create image" error
        const isPromptError = (error as any)?.isPromptError;

        if (isPromptError) {
          showError(
            t("imageEditor.errors.promptHelp") ||
              "AI ne može kreirati sliku na osnovu vašeg unosa. Pokušajte opisati nešto vizuelno poput 'crveni auto', 'zalazak sunca nad planinama' ili 'slatka mačka sa šeširom'. Izbegavajte pitanja, računice ili apstraktne koncepte."
          );
        } else {
          const errorMessage =
            error instanceof Error ? error.message : "Please try again.";
          showError(`We couldn't generate your image. ${errorMessage}`);
        }
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleEdit = async (prompt: string, retryCount = 0) => {
    if (!prompt.trim() || !currentVersion || !thread) return;

    setIsProcessing(true);
    hideError(); // Clear any previous errors

    try {
      // Convert current version image to File for editing
      const response = await fetch(currentVersion.image_url);
      const blob = await response.blob();
      const file = new File([blob], "image.png", { type: blob.type });

      const formData = new FormData();
      formData.append("prompt", prompt.trim());
      formData.append("image", file);
      formData.append("userId", user.id);
      formData.append("userEmail", user.email || "");

      const editResponse = await fetch("/api/image/edit", {
        method: "POST",
        body: formData,
      });

      if (!editResponse.ok) {
        let errorMessage = "Failed to edit image";
        try {
          const errorData = await editResponse.json();
          errorMessage = errorData.error || errorMessage;
        } catch (e) {
          errorMessage = `HTTP ${editResponse.status}: ${editResponse.statusText}`;
        }

        // Retry for 5xx errors or rate limiting
        if (
          (editResponse.status >= 500 || editResponse.status === 429) &&
          retryCount < 2
        ) {
          console.log(`Retrying edit request (attempt ${retryCount + 1})...`);
          await new Promise((resolve) =>
            setTimeout(resolve, 1000 * (retryCount + 1))
          ); // Exponential backoff
          return handleEdit(prompt, retryCount + 1);
        }

        throw new Error(errorMessage);
      }

      const data = await editResponse.json();

      if (!data.edited_image_url) {
        // Retry for empty response
        if (retryCount < 2) {
          console.log(
            `Retrying edit request due to empty response (attempt ${
              retryCount + 1
            })...`
          );
          await new Promise((resolve) =>
            setTimeout(resolve, 1000 * (retryCount + 1))
          );
          return handleEdit(prompt, retryCount + 1);
        }
        throw new Error(
          "No edited image generated - API returned empty result"
        );
      }

      const newVersion: ImageVersion = {
        id: crypto.randomUUID(),
        image_url: data.edited_image_url,
        prompt: prompt.trim(),
        created_at: new Date().toISOString(),
      };

      setVersions((prev) => [...prev, newVersion]);
      setSelectedVersionId(newVersion.id);
      setInput("");

      // Save to database
      await saveImageVersion(newVersion);

      // Update cache
      if (cacheImageVersions && thread) {
        const updatedVersions = [...versions, newVersion];
        cacheImageVersions(thread.id, updatedVersions);
      }

      // Update user credits if returned from API
      if (data.user && data.user.credits !== undefined) {
        onUpdateUserCredits?.(data.user.credits);
      }
    } catch (error) {
      console.error("Error editing image:", error);

      // Check if it's a credits error
      if (
        error instanceof Error &&
        error.message.includes("Insufficient credits")
      ) {
        showError(
          t("credits.insufficientMessage", user.credits?.toString() || "0") ||
            `You need 1 credit to generate/edit images. You currently have ${
              user.credits || 0
            } credits.`
        );
      } else {
        const isRetryable = retryCount < 2;
        showError(
          `We couldn't edit your image. ${
            error instanceof Error ? error.message : "Please try again."
          }${retryCount > 0 ? ` (after ${retryCount + 1} attempts)` : ""}`
        );
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    if (!thread) {
      handleGenerate(input);
    } else {
      handleEdit(input);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  // If no thread, show welcome screen
  if (!thread) {
    return (
      <div className="flex flex-col h-full bg-white dark:bg-gray-950">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
                <ImageIcon className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <h1 className="font-semibold text-gray-900 dark:text-white">
                  {t("imageEditor.welcome.title")}
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {t("imageEditor.welcome.description")}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Welcome Content */}
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="max-w-2xl w-full text-center">
            {/* Upload box */}
            <div className="max-w-lg mx-auto mb-8">
              <div
                onClick={() => !isUploading && fileInputRef.current?.click()}
                className={`w-full px-6 py-12 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-2xl transition-colors group ${
                  isUploading
                    ? "cursor-not-allowed opacity-50"
                    : "hover:border-purple-400 dark:hover:border-purple-500 hover:bg-purple-50 dark:hover:bg-purple-900/20 cursor-pointer"
                }`}
              >
                <div className="flex flex-col items-center justify-center gap-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl flex items-center justify-center group-hover:scale-105 transition-transform">
                    {isUploading ? (
                      <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Upload className="h-8 w-8 text-white" />
                    )}
                  </div>
                  <div className="text-center">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                      {isUploading
                        ? t("app.loading")
                        : t("imageEditor.welcome.upload.title")}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {isUploading
                        ? t("imageEditor.uploading")
                        : t("imageEditor.welcome.upload.description")}
                    </p>
                    {!isUploading && (
                      <div className="mt-3 text-xs text-gray-500 dark:text-gray-400 space-y-1">
                        <p>• Max 10MB</p>
                        <p>• Max 2048×2048 px</p>
                        <p>• JPEG, PNG, WebP, GIF</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Generate input */}
            <div className="max-w-lg mx-auto">
              <div className="text-center mb-4">
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  or
                </span>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (input.trim()) {
                    handleGenerate(input.trim());
                  }
                }}
                className="relative"
              >
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={t("imageEditor.welcome.inputPlaceholder")}
                  className="w-full px-4 py-3 pr-12 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                />
                <Button
                  type="submit"
                  disabled={!input.trim() || isProcessing}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0 bg-purple-600 hover:bg-purple-700 disabled:opacity-50"
                >
                  {isProcessing ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Wand2 className="h-4 w-4 text-white" />
                  )}
                </Button>
              </form>

              {/* Error message box for welcome screen */}
              {errorMessage && (
                <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <div className="flex items-start gap-2">
                    <svg
                      className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                      />
                    </svg>
                    <div className="flex-1">
                      <p className="text-sm text-red-700 dark:text-red-300 leading-relaxed">
                        {errorMessage}
                      </p>
                    </div>
                    <button
                      onClick={hideError}
                      className="text-red-400 hover:text-red-600 dark:hover:text-red-200"
                    >
                      <svg
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>
    );
  }

  // Loading screen for image versions
  if (isLoading) {
    return (
      <div className="flex flex-col h-full bg-white dark:bg-gray-950">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
                <ImageIcon className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <h1 className="font-semibold text-gray-900 dark:text-white">
                  {thread?.title}
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {t("thread.type.image")}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Loading Content */}
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-dinver-green" />
            <p className="text-gray-600 dark:text-gray-400">
              {t("app.loading")}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-950">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
              <ImageIcon className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h1 className="font-semibold text-gray-900 dark:text-white">
                {thread.title}
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {t("thread.type.image")}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Editor - Scrollable */}
      <div className="flex-1 flex flex-col overflow-y-auto">
        {/* Main Image */}
        <div className="flex items-center justify-center p-6 bg-gray-50 dark:bg-gray-900 min-h-[60vh]">
          {currentVersion && (
            <div className="max-w-2xl w-full">
              <div className="relative group">
                <img
                  src={currentVersion.image_url}
                  alt={currentVersion.prompt}
                  className="w-full h-auto max-h-[60vh] object-contain rounded-2xl cursor-zoom-in"
                  onClick={() => {
                    // Open fullscreen modal
                    const modal = document.createElement("div");
                    modal.className =
                      "fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4";
                    modal.onclick = () => modal.remove();

                    const img = document.createElement("img");
                    img.src = currentVersion.image_url;
                    img.className = "max-w-full max-h-full rounded-lg";
                    img.onclick = (e) => e.stopPropagation();

                    modal.appendChild(img);
                    document.body.appendChild(modal);
                  }}
                />
                <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="flex gap-2">
                    <Button
                      size="icon"
                      variant="secondary"
                      className="h-8 w-8"
                      onClick={() => {
                        const link = document.createElement("a");
                        link.href = currentVersion.image_url;
                        link.download = `image-${currentVersion.id}.png`;
                        link.click();
                      }}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Prompt display - above input */}
        {currentVersion && currentVersion.prompt && (
          <div className="px-6 py-2">
            <div className="max-w-2xl mx-auto">
              <p className="text-sm text-gray-500 dark:text-gray-400 italic text-center leading-relaxed">
                "{currentVersion.prompt}"
              </p>
            </div>
          </div>
        )}

        {/* Input */}
        <div className="px-6 py-2 bg-white dark:bg-gray-950">
          <form onSubmit={handleSubmit} className="max-w-2xl mx-auto">
            <div className="relative rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 shadow-sm">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={t("imageEditor.inputPlaceholder")}
                className="w-full pr-12 py-4 pl-4 bg-transparent border-0 focus:ring-0 focus:outline-none focus:border-0 focus:ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0 text-sm text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
              />
              <Button
                type="submit"
                disabled={!input.trim() || isProcessing}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0 rounded-full bg-purple-600 hover:bg-purple-700"
              >
                {isProcessing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Wand2 className="h-4 w-4 text-white" />
                )}
              </Button>
            </div>
          </form>

          {/* Error message box */}
          {errorMessage && (
            <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <div className="flex items-start gap-2">
                <svg
                  className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                  />
                </svg>
                <div className="flex-1">
                  <p className="text-sm text-red-700 dark:text-red-300 leading-relaxed">
                    {errorMessage}
                  </p>
                </div>
                <button
                  onClick={hideError}
                  className="text-red-400 hover:text-red-600 dark:hover:text-red-200"
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Versions - Fixed at bottom, no scroll */}
        {versions.length > 1 && (
          <div className="border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950">
            <div className="p-4">
              <div className="max-w-2xl mx-auto">
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  {t("imageEditor.versions.title")}
                </h3>
                <div className="flex gap-3 overflow-x-auto scrollbar-thin pb-2">
                  {versions
                    .slice()
                    .reverse()
                    .map((version, index) => (
                      <div
                        key={version.id}
                        className={cn(
                          "w-16 h-16 flex-shrink-0 rounded-lg overflow-visible cursor-pointer border-2 transition-all relative group",
                          selectedVersionId === version.id
                            ? "border-purple-500 ring-2 ring-purple-200 dark:ring-purple-800"
                            : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                        )}
                        onClick={() => setSelectedVersionId(version.id)}
                      >
                        <img
                          src={version.image_url}
                          alt={version.prompt}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute bottom-0 right-0 bg-purple-500 text-white text-xs px-1.5 py-0.5 rounded-tl">
                          {version.is_original
                            ? "O"
                            : versions.length - 1 - index}
                        </div>
                        {/* Delete button - only show on hover and if more than 1 version */}
                        {versions.length > 1 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteVersion(version);
                            }}
                            className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg z-10"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="bg-white dark:bg-gray-900 rounded-2xl p-8 w-full max-w-md mx-4 border border-gray-200 dark:border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-red-500 rounded-xl flex items-center justify-center">
                <Trash2 className="h-5 w-5 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                Delete Version
              </h3>
            </div>

            <div className="space-y-4" onClick={(e) => e.stopPropagation()}>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                Are you sure you want to delete this image version? This action
                cannot be undone.
              </p>

              <div
                className="flex justify-end gap-3 pt-2"
                onClick={(e) => e.stopPropagation()}
              >
                <Button
                  variant="outline"
                  onClick={cancelDeleteVersion}
                  className="px-6 py-2.5 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 bg-transparent hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200 hover:border-gray-300 dark:hover:border-gray-600 rounded-xl transition-all duration-200 font-medium"
                >
                  Cancel
                </Button>
                <Button
                  onClick={confirmDeleteVersion}
                  className="px-6 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl font-medium"
                >
                  Delete
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

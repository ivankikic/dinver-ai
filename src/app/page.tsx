"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import { Sidebar } from "@/components/sidebar";
import { ChatInterface } from "@/components/chat-interface";
import { DinverChat } from "@/components/dinver-chat";
import { ImageEditor } from "@/components/image-editor";
import { AuthForm } from "@/components/auth-form";
import { WelcomeScreen } from "@/components/welcome-screen";
import { Settings } from "@/components/settings";
import { useLanguage } from "@/components/language-context";
import { authService } from "@/lib/auth";
import {
  supabaseQuery,
  getSupabaseUserByBackendId,
  SupabaseUser,
  Thread,
  Message,
  generateId,
} from "@/lib/supabase";
import { Loader2, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";

// User type for our auth system
interface User {
  id: string;
  email: string;
  name: string;
  firstName: string;
  lastName: string;
  credits: number;
  created_at: string;
  updated_at: string;
}

function HomePageContent() {
  const { t } = useLanguage();
  const [currentThread, setCurrentThread] = useState<Thread | null>(null);
  const [user, setUser] = useState<User | null>(null); // Backend user
  const [supabaseUser, setSupabaseUser] = useState<SupabaseUser | null>(null); // Supabase user
  const [threads, setThreads] = useState<Thread[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [imageVersions, setImageVersions] = useState<{
    [threadId: string]: any[];
  }>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showWelcome, setShowWelcome] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const processedUserRef = useRef<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [pendingThreadType, setPendingThreadType] = useState<
    "dinver-ai" | "image-edit" | null
  >(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [threadToDelete, setThreadToDelete] = useState<Thread | null>(null);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [threadToRename, setThreadToRename] = useState<Thread | null>(null);
  const [newThreadTitle, setNewThreadTitle] = useState("");

  // Message and image cache
  const [messagesCache, setMessagesCache] = useState<
    Map<string, { messages: Message[]; timestamp: number }>
  >(new Map());
  const [imageVersionsCache, setImageVersionsCache] = useState<
    Map<string, { versions: any[]; timestamp: number }>
  >(new Map());

  const ensureSupabaseUser = useCallback(async () => {
    if (!user) return null;

    try {
      // First, try to find existing Supabase user by backend_user_id
      let existingSupabaseUser = await getSupabaseUserByBackendId(user.id);

      if (existingSupabaseUser) {
        setSupabaseUser(existingSupabaseUser);

        // Update backend user with Supabase credits
        setUser((prev) =>
          prev ? { ...prev, credits: existingSupabaseUser.credits } : null
        );

        // Update localStorage
        const userProfile = localStorage.getItem("user_profile");
        if (userProfile) {
          const profile = JSON.parse(userProfile);
          profile.credits = existingSupabaseUser.credits;
          localStorage.setItem("user_profile", JSON.stringify(profile));
        }

        return existingSupabaseUser;
      }

      // If not found, create new Supabase user
      console.log("Creating new Supabase user for backend user:", user.id);
      const newSupabaseUser = {
        id: generateId(), // Generate new Supabase UUID
        backend_user_id: user.id, // Store backend UUID
        email: user.email,
        name: user.name,
        credits: 2, // Default credits
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data: createdUsers, error: createError } = await supabaseQuery(
        "users",
        "insert",
        [newSupabaseUser]
      );

      if (createError) {
        console.error("Error creating Supabase user:", createError);
        return null;
      }

      const createdUser =
        createdUsers && createdUsers.length > 0 ? createdUsers[0] : null;
      console.log("Successfully created Supabase user:", createdUser);

      if (createdUser) {
        setSupabaseUser(createdUser);

        // Update backend user with Supabase credits
        setUser((prev) =>
          prev ? { ...prev, credits: createdUser.credits } : null
        );

        // Update localStorage
        const userProfile = localStorage.getItem("user_profile");
        if (userProfile) {
          const profile = JSON.parse(userProfile);
          profile.credits = createdUser.credits;
          localStorage.setItem("user_profile", JSON.stringify(profile));
        }

        return createdUser;
      }

      return null;
    } catch (error) {
      console.error("Error ensuring Supabase user:", error);
      return null;
    }
  }, [user]);

  const loadUserData = useCallback(async () => {
    if (!user || !supabaseUser) {
      return;
    }

    try {
      // Load threads from Supabase using API route with Supabase user ID
      const { data: threadsData, error: threadsError } = await supabaseQuery(
        "threads",
        "select",
        "*",
        [
          { column: "user_id", operator: "eq", value: supabaseUser.id },
          { column: "is_archived", operator: "eq", value: false },
          {
            column: "updated_at",
            operator: "order",
            value: { ascending: false },
          },
        ]
      );

      if (threadsError) throw threadsError;
      setThreads(threadsData || []);

      // Load messages for all threads
      if (threadsData && threadsData.length > 0) {
        const threadIds = threadsData.map((t: any) => t.id);
        const { data: messagesData, error: messagesError } =
          await supabaseQuery("messages", "select", "*", [
            { column: "thread_id", operator: "in", value: threadIds },
            {
              column: "created_at",
              operator: "order",
              value: { ascending: true },
            },
          ]);

        if (messagesError) throw messagesError;
        setMessages(messagesData || []);

        // Load image versions for all threads (check both Supabase and backend user IDs)
        try {
          const { data: imageVersionsData, error: imageVersionsError } =
            await supabaseQuery("image_versions", "select", "*", [
              { column: "thread_id", operator: "in", value: threadIds },
              {
                column: "created_at",
                operator: "order",
                value: { ascending: true },
              },
            ]);

          if (imageVersionsError) {
            console.error("Failed to load image versions:", imageVersionsError);
          } else {
            // Group image versions by thread ID and cache them
            const versionsByThread: { [threadId: string]: any[] } = {};
            imageVersionsData?.forEach((version: any) => {
              if (!versionsByThread[version.thread_id]) {
                versionsByThread[version.thread_id] = [];
              }
              versionsByThread[version.thread_id].push(version);
            });

            // Cache image versions
            setImageVersions(versionsByThread);
          }
        } catch (imageVersionsErr) {
          console.error("Error loading image versions:", imageVersionsErr);
        }
      }
    } catch (error: any) {
      console.error("Failed to load user data:", error);
      setError("Failed to load user data");
    }
  }, [user, supabaseUser]);

  // Check authentication on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const authResult = await authService.checkAuth();
        if (authResult.isAuthenticated) {
          const currentUser = authService.getCurrentUser();
          setUser(currentUser);
        }
      } catch (error) {
        console.error("Auth check failed:", error);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  // Load user data when user is set
  useEffect(() => {
    if (user && processedUserRef.current !== user.id) {
      processedUserRef.current = user.id;
      ensureSupabaseUser().then(() => {
        // loadUserData will be called in the next effect when supabaseUser is set
      });
    }
  }, [user?.id, ensureSupabaseUser]); // Only depend on user ID to prevent infinite loops

  // Load user data when supabaseUser is available
  useEffect(() => {
    if (user && supabaseUser) {
      loadUserData();
    }
  }, [user, supabaseUser, loadUserData]);

  const handleLogout = async () => {
    try {
      await authService.logout();
      setUser(null);
      setSupabaseUser(null);
      setThreads([]);
      setMessages([]);
      setImageVersions({});
      setCurrentThread(null);
      setShowWelcome(true);
      setShowSettings(false);
      setPendingThreadType(null);
      processedUserRef.current = null; // Reset the processed user ref
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const handleWelcomeOption = useCallback(
    async (type: "dinver-ai" | "image-edit") => {
      if (!user) return;

      // For image-edit, just show the interface without creating thread
      if (type === "image-edit") {
        setPendingThreadType(type);
        setShowWelcome(false);
        setCurrentThread(null);
        setMessages([]);
        return;
      }

      // For dinver-ai, show location selection first - don't create thread yet
      if (type === "dinver-ai") {
        setPendingThreadType(type);
        setShowWelcome(false);
        setCurrentThread(null);
        setMessages([]);
        return;
      }
    },
    [user, t]
  );

  const handleCreateDinverThreadWithLocation = useCallback(
    async (location: any) => {
      if (!user) return;

      try {
        const threadId = generateId();
        const title = t("thread.new.restaurant");

        // Ensure user exists in Supabase before creating thread
        console.log("Ensuring user exists before creating thread:", user.id);
        const supabaseUserResult = await ensureSupabaseUser();

        if (!supabaseUserResult) {
          throw new Error("Failed to create or find Supabase user");
        }

        const newThread: Thread = {
          id: threadId,
          user_id: supabaseUserResult.id, // Use Supabase user ID
          title,
          type: "dinver-ai",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          is_archived: false,
          location: location,
        };

        console.log(
          "Creating thread for Supabase user:",
          supabaseUserResult.id
        );
        const { error } = await supabaseQuery("threads", "insert", [newThread]);

        if (error) throw error;

        setThreads((prev) => [newThread, ...prev]);
        setCurrentThread(newThread);
        setMessages([]);
        setPendingThreadType(null);
      } catch (error: any) {
        console.error("Error creating thread:", error);
        setError(error.message);
      }
    },
    [user, t]
  );

  const handleUpdateThreadLocation = useCallback(
    async (threadId: string, location: any) => {
      try {
        const { error } = await supabaseQuery(
          "threads",
          "update",
          {
            location: location,
            updated_at: new Date().toISOString(),
          },
          [{ column: "id", operator: "eq", value: threadId }]
        );

        if (error) throw error;

        setThreads((prev) =>
          prev.map((t) =>
            t.id === threadId
              ? {
                  ...t,
                  location: location,
                  updated_at: new Date().toISOString(),
                }
              : t
          )
        );

        if (currentThread && currentThread.id === threadId) {
          setCurrentThread((prev) =>
            prev
              ? {
                  ...prev,
                  location: location,
                  updated_at: new Date().toISOString(),
                }
              : null
          );
        }
      } catch (error: any) {
        console.error("Error updating thread location:", error);
        setError(error.message);
      }
    },
    [currentThread]
  );

  const handleUpdateUserCredits = useCallback(
    async (newCredits: number) => {
      if (!user || !supabaseUser) return;

      try {
        // Update credits in Supabase using Supabase user ID
        const { error } = await supabaseQuery(
          "users",
          "update",
          {
            credits: newCredits,
            updated_at: new Date().toISOString(),
          },
          [{ column: "id", operator: "eq", value: supabaseUser.id }]
        );

        if (error) {
          console.error("Error updating user credits in Supabase:", error);
          return;
        }

        // Update local state
        setUser((prev) => (prev ? { ...prev, credits: newCredits } : null));

        // Also update localStorage
        const userProfile = localStorage.getItem("user_profile");
        if (userProfile) {
          const profile = JSON.parse(userProfile);
          profile.credits = newCredits;
          localStorage.setItem("user_profile", JSON.stringify(profile));
        }
      } catch (error) {
        console.error("Error updating user credits:", error);
      }
    },
    [user, supabaseUser]
  );

  const handleConfirmDeleteThread = async () => {
    if (!threadToDelete) return;

    try {
      const { error } = await supabaseQuery(
        "threads",
        "update",
        {
          is_archived: true,
          updated_at: new Date().toISOString(),
        },
        [{ column: "id", operator: "eq", value: threadToDelete.id }]
      );

      if (error) throw error;

      setThreads((prev) => prev.filter((t) => t.id !== threadToDelete.id));
      if (currentThread?.id === threadToDelete.id) {
        setCurrentThread(null);
        setMessages([]);
        setShowWelcome(true);
      }
    } catch (error) {
      console.error("Error deleting thread:", error);
      setError("Failed to delete thread");
    } finally {
      setShowDeleteModal(false);
      setThreadToDelete(null);
    }
  };

  const handleCancelDeleteThread = () => {
    setShowDeleteModal(false);
    setThreadToDelete(null);
  };

  const handleOpenRenameModal = (thread: Thread) => {
    setThreadToRename(thread);
    setNewThreadTitle(thread.title);
    setShowRenameModal(true);
  };

  const handleConfirmRenameThread = async () => {
    if (!threadToRename || !newThreadTitle.trim()) return;

    try {
      const { error } = await supabaseQuery(
        "threads",
        "update",
        {
          title: newThreadTitle.trim(),
          updated_at: new Date().toISOString(),
        },
        [{ column: "id", operator: "eq", value: threadToRename.id }]
      );

      if (error) throw error;

      setThreads((prev) =>
        prev.map((t) =>
          t.id === threadToRename.id
            ? { ...t, title: newThreadTitle.trim() }
            : t
        )
      );
      if (currentThread?.id === threadToRename.id) {
        setCurrentThread((prev) =>
          prev ? { ...prev, title: newThreadTitle.trim() } : null
        );
      }
    } catch (error) {
      console.error("Error renaming thread:", error);
      setError("Failed to rename thread");
    } finally {
      setShowRenameModal(false);
      setThreadToRename(null);
      setNewThreadTitle("");
    }
  };

  const handleCancelRenameThread = () => {
    setShowRenameModal(false);
    setThreadToRename(null);
    setNewThreadTitle("");
  };

  // Rest of the component logic remains similar...
  // I'll implement the core UI structure

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-dinver-green" />
          <p className="text-gray-600 dark:text-gray-400">{t("app.loading")}</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthForm />;
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
          <button
            onClick={() => {
              setError(null);
              loadUserData();
            }}
            className="text-dinver-green hover:text-dinver-green/80"
          >
            {t("app.refresh")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-white dark:bg-gray-950">
      <Sidebar
        user={user}
        threads={threads}
        currentThread={currentThread}
        onSelectThread={async (thread) => {
          setCurrentThread(thread);
          setShowWelcome(false);
          setPendingThreadType(null);
          setShowSettings(false); // Close settings when selecting thread
          setSidebarOpen(false); // Close sidebar on mobile when thread is selected

          // Load messages for the selected thread
          try {
            const { data: messagesData, error: messagesError } =
              await supabaseQuery("messages", "select", "*", [
                { column: "thread_id", operator: "eq", value: thread.id },
                {
                  column: "created_at",
                  operator: "order",
                  value: { ascending: true },
                },
              ]);

            if (messagesError) {
              console.error("Error loading messages:", messagesError);
              setError("Failed to load messages");
              return;
            }

            setMessages(messagesData || []);
          } catch (error) {
            console.error("Error loading thread data:", error);
            setError("Failed to load thread data");
          }
        }}
        onNewThread={(type) => {
          setShowSettings(false); // Close settings when creating new thread
          handleWelcomeOption(type);
        }}
        onGoHome={() => {
          setCurrentThread(null);
          setShowWelcome(true);
          setPendingThreadType(null);
          setMessages([]);
          setShowSettings(false); // Close settings when going home
          setSidebarOpen(false); // Close sidebar on mobile when going home
        }}
        onDeleteThread={(threadId) => {
          const thread = threads.find((t) => t.id === threadId);
          if (thread) {
            setThreadToDelete(thread);
            setShowDeleteModal(true);
          }
        }}
        onRenameThread={(threadId) => {
          const thread = threads.find((t) => t.id === threadId);
          if (thread) {
            handleOpenRenameModal(thread);
          }
        }}
        onLogout={handleLogout}
        onOpenSettings={() => {
          setShowSettings(true);
          setSidebarOpen(false); // Close sidebar when opening settings
        }}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="flex-1 flex flex-col overflow-y-auto">
        {/* Mobile header with hamburger menu */}
        <div className="lg:hidden flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSidebarOpen(true)}
            className="p-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <img
              src="/icon.svg"
              alt="Dinver AI"
              className="w-6 h-6 rounded-lg"
            />
            <span className="font-semibold text-gray-900 dark:text-white text-sm">
              Dinver AI
            </span>
          </div>
          <div className="w-9 h-9" /> {/* Spacer for centering */}
        </div>

        {showSettings ? (
          <Settings
            user={user}
            onBack={() => {
              setShowSettings(false);
              setSidebarOpen(false); // Close sidebar when leaving settings
            }}
            onLogout={handleLogout}
          />
        ) : showWelcome ? (
          <WelcomeScreen
            onSelectOption={handleWelcomeOption}
            userCredits={user?.credits || 0}
          />
        ) : pendingThreadType === "dinver-ai" ? (
          <DinverChat
            user={user}
            onBack={() => {
              setPendingThreadType(null);
              setShowWelcome(true);
            }}
            onCreateThreadWithLocation={handleCreateDinverThreadWithLocation}
          />
        ) : currentThread?.type === "dinver-ai" ? (
          <DinverChat
            key={currentThread.id}
            user={user}
            onBack={() => setCurrentThread(null)}
            initialLocation={currentThread.location || null}
            onUpdateLocation={(location) =>
              handleUpdateThreadLocation(currentThread.id, location)
            }
            currentThread={currentThread}
          />
        ) : (
          <ImageEditor
            key={currentThread?.id || "no-thread"}
            user={user}
            supabaseUser={supabaseUser || undefined}
            thread={currentThread}
            onBack={() => setCurrentThread(null)}
            onRenameThread={async (threadId, newTitle) => {
              try {
                const { error } = await supabaseQuery(
                  "threads",
                  "update",
                  {
                    title: newTitle,
                    updated_at: new Date().toISOString(),
                  },
                  [{ column: "id", operator: "eq", value: threadId }]
                );

                if (error) throw error;

                setThreads((prev) =>
                  prev.map((t) =>
                    t.id === threadId ? { ...t, title: newTitle } : t
                  )
                );
                if (currentThread?.id === threadId) {
                  setCurrentThread((prev) =>
                    prev ? { ...prev, title: newTitle } : null
                  );
                }
              } catch (error) {
                console.error("Error renaming thread:", error);
              }
            }}
            onCreateThread={async (type) => {
              if (!user) return null;

              try {
                const threadId = generateId();
                const title = t("thread.new.image");

                // Ensure user exists in Supabase before creating thread
                const supabaseUserResult = await ensureSupabaseUser();

                if (!supabaseUserResult) {
                  throw new Error("Failed to create or find Supabase user");
                }

                const newThread: Thread = {
                  id: threadId,
                  user_id: supabaseUserResult.id, // Use Supabase user ID
                  title,
                  type: "image-edit",
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                  is_archived: false,
                };

                const { error } = await supabaseQuery("threads", "insert", [
                  newThread,
                ]);

                if (error) throw error;

                setThreads((prev) => [newThread, ...prev]);
                setCurrentThread(newThread);
                setMessages([]);
                return newThread.id;
              } catch (error) {
                console.error("Error creating thread:", error);
                return null;
              }
            }}
            onUpdateThread={async (threadId, updates) => {
              try {
                const { error } = await supabaseQuery(
                  "threads",
                  "update",
                  {
                    ...updates,
                    updated_at: new Date().toISOString(),
                  },
                  [{ column: "id", operator: "eq", value: threadId }]
                );

                if (error) throw error;

                setThreads((prev) =>
                  prev.map((t) =>
                    t.id === threadId ? { ...t, ...updates } : t
                  )
                );
                if (currentThread?.id === threadId) {
                  setCurrentThread((prev) =>
                    prev ? { ...prev, ...updates } : null
                  );
                }
              } catch (error) {
                console.error("Error updating thread:", error);
              }
            }}
            // Cache functions can be implemented later
            getCachedImageVersions={(threadId: string) => {
              return currentThread && imageVersions[threadId]
                ? imageVersions[threadId]
                : null;
            }}
            cacheImageVersions={(threadId: string, versions: any[]) => {
              setImageVersions((prev) => ({
                ...prev,
                [threadId]: versions,
              }));
            }}
            onUpdateUserCredits={handleUpdateUserCredits}
          />
        )}
      </main>

      {/* Rename Modal */}
      {showRenameModal && threadToRename && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={handleCancelRenameThread}
        >
          <div
            className="bg-white dark:bg-gray-900 rounded-2xl p-8 w-full max-w-md mx-4 shadow-2xl border border-gray-200 dark:border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-dinver-green rounded-xl flex items-center justify-center">
                <svg
                  className="h-5 w-5 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                Rename Chat
              </h3>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Chat Name
                </label>
                <input
                  type="text"
                  value={newThreadTitle}
                  onChange={(e) => setNewThreadTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleConfirmRenameThread();
                    } else if (e.key === "Escape") {
                      handleCancelRenameThread();
                    }
                  }}
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-dinver-green focus:border-transparent transition-all duration-200"
                  placeholder="Enter new chat name"
                  autoFocus
                  onFocus={(e) => e.target.select()}
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  variant="outline"
                  onClick={handleCancelRenameThread}
                  className="px-6 py-2.5 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 bg-transparent hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200 hover:border-gray-300 dark:hover:border-gray-600 rounded-xl transition-all duration-200 font-medium"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleConfirmRenameThread}
                  className="px-6 py-2.5 bg-dinver-green hover:bg-dinver-green/90 text-white rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl font-medium"
                >
                  Save Changes
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && threadToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={handleCancelDeleteThread}
        >
          <div
            className="bg-white dark:bg-gray-900 rounded-2xl p-8 w-full max-w-md mx-4 shadow-2xl border border-gray-200 dark:border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-red-500 rounded-xl flex items-center justify-center">
                <svg
                  className="h-5 w-5 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                {t("chat.delete.confirm.title")}
              </h3>
            </div>

            <div className="space-y-4">
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                {t("chat.delete.confirm.message")}
              </p>

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  variant="outline"
                  onClick={handleCancelDeleteThread}
                  className="px-6 py-2.5 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 bg-transparent hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200 hover:border-gray-300 dark:hover:border-gray-600 rounded-xl transition-all duration-200 font-medium"
                >
                  {t("chat.delete.confirm.cancel")}
                </Button>
                <Button
                  onClick={handleConfirmDeleteThread}
                  className="px-6 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl font-medium"
                >
                  {t("chat.delete.confirm.delete")}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  return <HomePageContent />;
}

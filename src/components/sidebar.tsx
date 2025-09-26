"use client";

import React from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/language-context";
import {
  MessageSquare,
  ImageIcon,
  Settings,
  LogOut,
  MoreHorizontal,
  Trash2,
  Edit3,
  Home as HomeIcon,
  Bot,
  X,
} from "lucide-react";
import { Thread } from "@/lib/supabase";
import { cn, formatDate, truncateText } from "@/lib/utils";

interface SidebarProps {
  user: any; // Backend user type
  threads: Thread[];
  currentThread: Thread | null;
  onSelectThread: (thread: Thread) => void;
  onNewThread: (type: "dinver-ai" | "image-edit") => void;
  onGoHome: () => void;
  onDeleteThread: (threadId: string) => void;
  onRenameThread: (threadId: string) => void;
  onLogout: () => void;
  onOpenSettings: () => void;
  isOpen?: boolean;
  onClose?: () => void;
}

interface ThreadItemProps {
  thread: Thread;
  isActive: boolean;
  onClick: () => void;
  onDelete: () => void;
  onRename: () => void;
}

function ThreadItem({
  thread,
  isActive,
  onClick,
  onDelete,
  onRename,
}: ThreadItemProps) {
  const { t } = useLanguage();
  const [showDropdown, setShowDropdown] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  const openRenameModal = (e: React.MouseEvent) => {
    e.stopPropagation();
    onRename();
    setShowDropdown(false);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete();
    setShowDropdown(false);
  };

  // Close dropdown when clicking outside
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setShowDropdown(false);
      }
    };

    if (showDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showDropdown]);

  return (
    <>
      <div
        className={cn(
          "group flex items-center gap-3 px-3 py-2 rounded-md cursor-pointer transition-colors",
          isActive
            ? "bg-gray-100 dark:bg-gray-800"
            : "hover:bg-gray-50 dark:hover:bg-gray-800/50"
        )}
        onClick={onClick}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setShowDropdown(true);
        }}
      >
        <div className="flex-shrink-0">
          {thread.type === "dinver-ai" ? (
            <Bot className="h-4 w-4 text-gray-600 dark:text-gray-400" />
          ) : (
            <ImageIcon className="h-4 w-4 text-gray-600 dark:text-gray-400" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium truncate text-gray-900 dark:text-gray-200">
            {truncateText(thread.title, 30)}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400 text-[10px]">
            {formatDate(thread.updated_at, t)}
          </div>
        </div>

        <div className="relative" ref={dropdownRef}>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-gray-200 dark:hover:bg-gray-700"
            onClick={(e) => {
              e.stopPropagation();
              setShowDropdown(!showDropdown);
            }}
          >
            <MoreHorizontal className="h-4 w-4 text-gray-600 dark:text-gray-400" />
          </Button>

          {showDropdown && (
            <div className="absolute right-0 top-8 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg z-50 w-40">
              <button
                className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer text-gray-900 dark:text-gray-100 focus:outline-none w-full text-left"
                onClick={openRenameModal}
              >
                <Edit3 className="h-4 w-4 text-gray-900 dark:text-gray-100" />
                Rename
              </button>
              <div className="h-px bg-gray-200 dark:bg-gray-700" />
              <button
                className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-red-50 dark:hover:bg-red-900/20 cursor-pointer text-red-600 dark:text-red-400 focus:outline-none w-full text-left"
                onClick={handleDelete}
              >
                <Trash2 className="h-4 w-4 text-red-600 dark:text-red-400" />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export function Sidebar({
  user,
  threads,
  currentThread,
  onSelectThread,
  onNewThread,
  onGoHome,
  onDeleteThread,
  onRenameThread,
  onLogout,
  onOpenSettings,
  isOpen = true,
  onClose,
}: SidebarProps) {
  const { language, setLanguage, t } = useLanguage();
  const [showUserDropdown, setShowUserDropdown] = React.useState(false);
  const userDropdownRef = React.useRef<HTMLDivElement>(null);

  const dinverThreads = threads.filter(
    (t) => t.type === "dinver-ai" && !t.is_archived
  );
  const imageThreads = threads.filter(
    (t) => t.type === "image-edit" && !t.is_archived
  );

  // Close user dropdown when clicking outside
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        userDropdownRef.current &&
        !userDropdownRef.current.contains(event.target as Node)
      ) {
        setShowUserDropdown(false);
      }
    };

    if (showUserDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showUserDropdown]);

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && onClose && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <div
        className={cn(
          "flex flex-col h-screen w-80 bg-gray-50 dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800",
          "lg:relative lg:translate-x-0 lg:transition-none",
          isOpen ? "translate-x-0" : "-translate-x-full",
          "fixed lg:static inset-y-0 left-0 z-50 transition-transform duration-300 ease-in-out"
        )}
      >
        {/* Header */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-800">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <img
                src="/icon.svg"
                alt="Dinver AI"
                className="w-8 h-8 rounded-lg"
              />
              <span className="font-semibold text-gray-900 dark:text-white">
                Dinver AI
              </span>
            </div>
            {/* Close button for mobile */}
            {onClose && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="lg:hidden p-1 h-8 w-8 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>

          {/* Home Button */}
          <Button
            onClick={onGoHome}
            className={cn(
              "w-full justify-start gap-2 rounded-lg py-2.5 px-3 border text-gray-900 dark:text-gray-100 transition-colors",
              !currentThread
                ? "bg-gray-100 dark:bg-gray-800 border-gray-300 dark:border-gray-600"
                : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700"
            )}
            aria-current={
              currentThread?.type === "dinver-ai" ? "page" : undefined
            }
          >
            <HomeIcon className="h-4 w-4" />
            <span>{t("app.home")}</span>
          </Button>
        </div>

        {/* Threads List */}
        <ScrollArea className="flex-1 px-2">
          <div className="py-2">
            {/* Recent Conversations */}
            {threads.length > 0 && (
              <div className="px-2">
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
                  Recent
                </p>
                <div className="space-y-1">
                  {threads.slice(0, 10).map((thread) => (
                    <ThreadItem
                      key={thread.id}
                      thread={thread}
                      isActive={currentThread?.id === thread.id}
                      onClick={() => onSelectThread(thread)}
                      onDelete={() => onDeleteThread(thread.id)}
                      onRename={() => onRenameThread(thread.id)}
                    />
                  ))}
                </div>
              </div>
            )}

            {threads.length === 0 && (
              <div className="px-2 py-8 text-center">
                <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50 text-gray-400" />
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {t("chat.noConversations")}
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                  {t("chat.startConversation")}
                </p>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Credits Display */}
        <div className="px-4 py-2 border-t border-gray-200 dark:border-gray-800">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Credits</span>
            <div className="flex items-center gap-1">
              <span className="font-medium text-gray-900 dark:text-white">
                {t("credits.count", user.credits?.toString() || "0")}
              </span>
            </div>
          </div>
        </div>

        {/* User Info with Dropdown */}
        <div
          className="p-4 border-t border-gray-200 dark:border-gray-800 relative"
          ref={userDropdownRef}
        >
          <div
            className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg p-2 transition-colors"
            onClick={() => setShowUserDropdown(!showUserDropdown)}
          >
            <div className="w-6 h-6 bg-gray-300 dark:bg-gray-600 rounded-full flex items-center justify-center">
              <span className="text-xs font-medium">
                {user.email?.charAt(0).toUpperCase() || "U"}
              </span>
            </div>
            <span className="truncate">{user.email}</span>
            <Settings className="h-4 w-4 ml-auto" />
          </div>

          {showUserDropdown && (
            <div className="absolute bottom-full left-4 right-4 mb-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg z-50">
              <button
                className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer text-gray-900 dark:text-gray-100 focus:outline-none w-full text-left"
                onClick={() => {
                  onOpenSettings();
                  setShowUserDropdown(false);
                }}
              >
                <Settings className="h-4 w-4 text-gray-900 dark:text-gray-100" />
                {t("app.settings")}
              </button>
              <div className="h-px bg-gray-200 dark:bg-gray-700" />
              <button
                className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-red-50 dark:hover:bg-red-900/20 cursor-pointer text-red-600 dark:text-red-400 focus:outline-none w-full text-left"
                onClick={() => {
                  onLogout();
                  setShowUserDropdown(false);
                }}
              >
                <LogOut className="h-4 w-4 text-red-600 dark:text-red-400" />
                {t("app.logout")}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Toaster } from "react-hot-toast";
import { Sidebar } from "@/components/Sidebar";
import { ChatWindow } from "@/components/ChatWindow";
import { NewChatDialog } from "@/components/NewChatDialog";
import { AddProviderDialog } from "@/components/AddProviderDialog";
import { EditChatDialog } from "@/components/EditChatDialog";
import { SettingsDialog } from "@/components/SettingsDialog";
import { useChatStore } from "@/store/chatStore";
import { useProviderStore } from "@/store/providerStore";
import { useSettingsStore } from "@/store/settingsStore";
import { ChatSession } from "@/types/chat";
import { LoadingScreen } from "@/components/LoadingScreen";

export default function Home() {
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [newProviderOpen, setNewProviderOpen] = useState(false);
  const [editChatOpen, setEditChatOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [chatToEdit, setChatToEdit] = useState<ChatSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const { loadChats } = useChatStore();
  const { loadProviders } = useProviderStore();
  const { loadSettings, theme } = useSettingsStore();

  useEffect(() => {
    let cancelled = false;

    // Show the chat as soon as local storage has loaded. The previous version
    // also forced a 2s minimum so a fake progress bar could play, which made
    // the app feel slow on every single visit.
    Promise.all([loadChats(), loadProviders(), loadSettings()]).finally(() => {
      if (!cancelled) setIsLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [loadChats, loadProviders, loadSettings]);

  useEffect(() => {
    document.documentElement.classList.remove("light", "dark", "cyber-aurora");
    document.documentElement.classList.add(theme);
  }, [theme]);

  if (isLoading) {
    return <LoadingScreen />;
  }

  const handleEditChat = (chat: ChatSession) => {
    setChatToEdit(chat);
    setEditChatOpen(true);
  };

  return (
    <div className="flex h-screen overflow-hidden w-full max-w-full">
      <Toaster position="top-right" />

      <Sidebar
        onNewChat={() => setNewChatOpen(true)}
        onNewProvider={() => setNewProviderOpen(true)}
        onSettingsOpen={() => setSettingsOpen(true)}
        onEditChat={handleEditChat}
      />

      <ChatWindow />

      <NewChatDialog open={newChatOpen} onOpenChange={setNewChatOpen} />
      <AddProviderDialog
        open={newProviderOpen}
        onOpenChange={setNewProviderOpen}
      />
      <EditChatDialog
        open={editChatOpen}
        onOpenChange={setEditChatOpen}
        chat={chatToEdit}
      />
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    </div>
  );
}

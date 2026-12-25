"use client";

import { useEffect, useState } from "react";
import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import {
  getFirebaseClientDb,
  isFirebaseClientConfigured,
} from "@/lib/firebase/client";

export interface RealtimeMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string;
}

/**
 * Real-time Firestore listener for participant-scoped borrow/swap conversations.
 * Reads are protected by Firestore rules; writes remain strictly server-only.
 * Unsubscribes cleanly on unmount and deduplicates by document ID.
 */
export function useRealtimeMessages(
  collectionName: "borrows" | "swaps",
  threadId: string,
  initialMessages: RealtimeMessage[]
) {
  const [messages, setMessages] = useState<RealtimeMessage[]>(initialMessages);
  const [connectionState, setConnectionState] = useState<
    "live" | "connecting" | "fallback"
  >("connecting");

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    if (!isFirebaseClientConfigured() || !threadId) {
      setConnectionState("fallback");
      return;
    }

    let unsubscribe: (() => void) | undefined;
    try {
      const db = getFirebaseClientDb();
      const q = query(
        collection(db, collectionName, threadId, "messages"),
        orderBy("createdAt", "asc"),
        limit(100)
      );

      unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const next: RealtimeMessage[] = snapshot.docs.map((doc) => {
            const d = doc.data();
            return {
              id: doc.id,
              senderId: String(d.senderId ?? ""),
              senderName: String(d.senderName ?? "Member"),
              text: String(d.text ?? ""),
              createdAt: String(d.createdAt ?? ""),
            };
          });
          setMessages(next);
          setConnectionState("live");
        },
        () => {
          // Graceful fallback if client Firebase auth token hasn't synced yet
          setConnectionState("fallback");
        }
      );
    } catch {
      setConnectionState("fallback");
    }

    return () => {
      unsubscribe?.();
    };
  }, [collectionName, threadId]);

  const appendLocalMessage = (msg: RealtimeMessage) => {
    setMessages((prev) =>
      prev.some((existing) => existing.id === msg.id) ? prev : [...prev, msg]
    );
  };

  return { messages, connectionState, appendLocalMessage };
}

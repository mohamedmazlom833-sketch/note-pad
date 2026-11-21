"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Settings, User } from "@/lib/types";

type UserContextValue = {
  user: User;
  settings: Settings;
  setUser: (user: User) => void;
  setSettings: (settings: Settings) => void;
};

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({
  initialUser,
  initialSettings,
  children,
}: {
  initialUser: User;
  initialSettings: Settings;
  children: ReactNode;
}) {
  const [user, setUser] = useState<User>(initialUser);
  const [settings, setSettings] = useState<Settings>(initialSettings);

  const value = useMemo<UserContextValue>(
    () => ({ user, settings, setUser, setSettings }),
    [user, settings],
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useCurrentUser(): UserContextValue {
  const context = useContext(UserContext);
  if (!context) throw new Error("useCurrentUser must be used inside UserProvider");
  return context;
}

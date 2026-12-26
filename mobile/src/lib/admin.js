import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AppState } from "react-native";
import { apiRequest } from "./api";

const AdminContext = createContext(null);

/** Who is signed in and, for admins, every account and its totals. */
export function AdminProvider({ children }) {
  const [me, setMe] = useState(null);
  const [users, setUsers] = useState(null); // null until the first load
  const [activity, setActivity] = useState(null);
  const [error, setError] = useState(null);

  // Another admin can change this person's role at any time, so ask again
  // whenever the app comes back to the front.
  useEffect(() => {
    const check = () => apiRequest("GET", "/me").then(setMe).catch(() => {});
    check();
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") check();
    });
    return () => listener.remove();
  }, []);

  const load = useCallback(async () => {
    try {
      const [allUsers, allActivity] = await Promise.all([apiRequest("GET", "/admin/users"), apiRequest("GET", "/admin/activity")]);
      setUsers(allUsers);
      setActivity(allActivity);
      setError(null);
    } catch (problem) {
      setError(problem.message);
    }
  }, []);

  /** changes: { role } or { blocked } */
  const change = useCallback(async (id, changes) => {
    const updated = await apiRequest("PATCH", `/admin/users/${encodeURIComponent(id)}`, changes);
    setUsers((current) => current.map((user) => (user.id === id ? updated : user)));
  }, []);

  const value = { me, isAdmin: me?.role === "admin", users, activity, error, load, change };
  return <AdminContext value={value}>{children}</AdminContext>;
}

export const useAdmin = () => useContext(AdminContext);

export function statusOf(user) {
  if (user.blocked) return "Blocked";
  if (!user.confirmed) return "Not confirmed";
  if (user.isOwner) return "Owner";
  return user.role === "admin" ? "Admin" : "User";
}

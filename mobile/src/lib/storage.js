import * as SecureStore from "expo-secure-store";

export const getItem = (key) => SecureStore.getItem(key);
export const setItem = (key, value) => SecureStore.setItem(key, value);

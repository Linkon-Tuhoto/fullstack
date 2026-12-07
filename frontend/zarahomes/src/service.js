import { api } from "./api";

function saveSession(data) {
  if (data.token) {
    localStorage.setItem("access", data.token);
  }

  if (data.user) {
    localStorage.setItem("zara-homes-user", JSON.stringify(data.user));
  }

  return data;
}

export async function login(username, password) {
  const { data } = await api.post("/login/", { username, password });
  return saveSession(data);
}

export async function register({ username, email, password, full_name }) {
  const { data } = await api.post("/register/", {
    username,
    email,
    password,
    full_name,
  });

  return saveSession(data);
}

export function logout() {
  localStorage.removeItem("access");
  localStorage.removeItem("zara-homes-user");
}

export function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("zara-homes-user") || "null");
  } catch {
    return null;
  }
}

export async function getProperties() {
  const { data } = await api.get("/rooms/");
  return data;
}

export async function getOccupiedDates() {
  const { data } = await api.get("/occupied-dates/");
  return data;
}

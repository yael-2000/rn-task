import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const AUTH_TOKEN_KEY = "readit_auth_token_v1";
const VALID_EMAIL = "user@readit.dev";
const VALID_PASSWORD = "password123";
const DAY_MS = 24 * 60 * 60 * 1000;

const isWeb = Platform.OS === "web";

type TokenPayload = {
  sub: string;
  iat: number;
  exp: number;
  nonce: string;
};

function randomNonce(): string {
  return `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

function encodeToken(payload: TokenPayload): string {
  return `readit|${payload.sub}|${payload.iat}|${payload.exp}|${payload.nonce}`;
}

function decodeToken(token: string): TokenPayload | null {
  const parts = token.split("|");
  if (parts.length !== 5 || parts[0] !== "readit") return null;
  const iat = Number(parts[2]);
  const exp = Number(parts[3]);
  if (!Number.isFinite(iat) || !Number.isFinite(exp)) return null;
  return {
    sub: parts[1],
    iat,
    exp,
    nonce: parts[4],
  };
}

export type AuthSession = {
  token: string;
  payload: TokenPayload;
};

export type AuthBootstrapResult =
  | { status: "authenticated"; session: AuthSession }
  | { status: "unauthenticated" };

async function setToken(token: string) {
  if (isWeb) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  } else {
    await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
  }
}

async function getToken(): Promise<string | null> {
  if (isWeb) {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  }
  return SecureStore.getItemAsync(AUTH_TOKEN_KEY);
}

async function removeToken() {
  if (isWeb) {
    localStorage.removeItem(AUTH_TOKEN_KEY);
  } else {
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
  }
}

async function login(email: string, password: string): Promise<AuthSession> {
  if (email !== VALID_EMAIL || password !== VALID_PASSWORD) {
    throw new Error("Invalid credentials");
  }

  const payload: TokenPayload = {
    sub: email,
    iat: Date.now(),
    exp: Date.now() + DAY_MS,
    nonce: randomNonce(),
  };

  const token = encodeToken(payload);
  await setToken(token);

  return { token, payload };
}

async function bootstrap(): Promise<AuthBootstrapResult> {
  const token = await getToken();
  if (!token) return { status: "unauthenticated" };

  const payload = decodeToken(token);
  if (!payload || payload.exp <= Date.now()) {
    await removeToken();
    return { status: "unauthenticated" };
  }

  return {
    status: "authenticated",
    session: { token, payload },
  };
}

async function logout(): Promise<void> {
  await removeToken();
}

export const authService = {
  login,
  bootstrap,
  logout,
};

export const authConstants = {
  VALID_EMAIL,
  VALID_PASSWORD,
};

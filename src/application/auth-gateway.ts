import type { AuthError } from "@/domain/auth";

export type AuthResult = { error: AuthError | null };
export interface AuthGateway {
  signIn(email: string, password: string): Promise<AuthResult>;
  signUp(email: string, password: string): Promise<AuthResult>;
  signInWithGoogle(callbackURL: string, errorCallbackURL?: string): Promise<AuthResult>;
  linkGoogle(callbackURL: string): Promise<AuthResult>;
  signOut(): Promise<AuthResult>;
}

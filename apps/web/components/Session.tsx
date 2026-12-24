import { createContext, useContext } from "react";
import type { Mode } from "../data";
import type { Report } from "../audio/dsp";
export type Take = {
  mode: Mode;
  language: string;
  guided: boolean;
  url: string;
  report?: Report;
  error?: string;
};
export const Session = createContext<{
  take: Take | null;
  save: (take: Take | null) => void;
  mode: Mode;
  choose: (m: Mode, prompt?: string) => void;
  prompt: string;
  demo: boolean;
  setDemo: (value: boolean) => void;
} | null>(null);
export function useSession() {
  return useContext(Session)!;
}

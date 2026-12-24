import { createContext, useContext } from "react";
import type { Song, Selection } from "../library";
import type { Mode } from "../data";
import type { Report } from "../audio/dsp";
export type Summary = { id: string; mode: Mode; guided: boolean } & NonNullable<
  Report["stats"]
>;
export type Take = {
  id: string;
  mode: Mode;
  language: string;
  guided: boolean;
  url: string;
  report?: Report;
  error?: string;
};
export const Session = createContext<{
  library: Song[];
  storeSongs: (songs: Song[]) => void;
  selection: Selection | null;
  selectSong: (s: Selection | null) => void;
  take: Take | null;
  history: Summary[];
  remember: (history: Summary[]) => void;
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

import { useEffect, useState } from "react";
export const languages = [
  "Unspecified",
  "English",
  "हिन्दी",
  "Hinglish",
  "ਪੰਜਾਬੀ",
  "اردو",
  "தமிழ்",
  "తెలుగు",
  "বাংলা",
  "मराठी",
  "ગુજરાતી",
  "മലയാളം",
  "ಕನ್ನಡ",
  "Español",
  "한국어",
  "日本語",
  "العربية",
  "Français",
  "中文",
  "Português",
  "Deutsch",
  "Italiano",
  "Other / mixed",
];

export default function Inputs({
  device,
  setDevice,
  language,
  setLanguage,
}: {
  device: string;
  setDevice: (s: string) => void;
  language: string;
  setLanguage: (s: string) => void;
}) {
  const [devices, list] = useState<MediaDeviceInfo[]>([]);
  useEffect(() => {
    const media = navigator.mediaDevices;
    let mounted = true;
    async function update() {
      try {
        const inputs = (await media.enumerateDevices()).filter(
          (d) =>
            d.kind === "audioinput" && d.deviceId && d.deviceId !== "default",
        );
        if (mounted) list(inputs);
      } catch {
        if (mounted) list([]);
      }
    }
    void update();
    media?.addEventListener?.("devicechange", update);
    return () => {
      mounted = false;
      media?.removeEventListener?.("devicechange", update);
    };
  }, []);
  return (
    <details className="settings">
      <summary>Microphone & recording language</summary>
      <label>
        Microphone
        <select value={device} onChange={(e) => setDevice(e.target.value)}>
          <option value="">System default</option>
          {device && !devices.some((d) => d.deviceId === device) && (
            <option value={device}>Check device</option>
          )}
          {devices.map((d, i) => (
            <option key={d.deviceId} value={d.deviceId}>
              {d.label || "Input " + (i + 1)}
            </option>
          ))}
        </select>
      </label>
      <p>
        Some browsers show more devices after the first microphone permission.
      </p>
      <label>
        Recording language
        <select value={language} onChange={(e) => setLanguage(e.target.value)}>
          {languages.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </label>
      <p>
        Optional label for this take. Automatic language detection is
        unavailable.
      </p>
    </details>
  );
}

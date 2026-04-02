import { useState, useEffect, useCallback } from "react";

export type ContentWidth = "narrow" | "medium" | "wide" | "full";
export type PanelPosition = "bottom" | "right";

interface Settings {
  contentWidth: ContentWidth;
  panelPosition: PanelPosition;
}

const WIDTH_VALUES: Record<ContentWidth, string> = {
  narrow: "700px",
  medium: "850px",
  wide: "1100px",
  full: "100%",
};

const DEFAULTS: Settings = {
  contentWidth: "medium",
  panelPosition: "bottom",
};

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(() => {
    try {
      const saved = localStorage.getItem("ld-settings");
      return saved ? { ...DEFAULTS, ...JSON.parse(saved) } : DEFAULTS;
    } catch {
      return DEFAULTS;
    }
  });

  useEffect(() => {
    localStorage.setItem("ld-settings", JSON.stringify(settings));
    document.documentElement.style.setProperty(
      "--content-width",
      WIDTH_VALUES[settings.contentWidth]
    );
  }, [settings]);

  const setContentWidth = useCallback((width: ContentWidth) => {
    setSettings((s) => ({ ...s, contentWidth: width }));
  }, []);

  const setPanelPosition = useCallback((pos: PanelPosition) => {
    setSettings((s) => ({ ...s, panelPosition: pos }));
  }, []);

  return { settings, setContentWidth, setPanelPosition };
}

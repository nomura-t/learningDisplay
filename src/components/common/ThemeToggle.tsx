interface Props {
  theme: "light" | "dark";
  onToggle: () => void;
}

export function ThemeToggle({ theme, onToggle }: Props) {
  return (
    <button
      className="theme-toggle"
      onClick={onToggle}
      title={theme === "light" ? "ダークモードに切替" : "ライトモードに切替"}
    >
      {theme === "light" ? "☽" : "☀"}
    </button>
  );
}

import type { ContentWidth } from "../../hooks/useSettings";

interface Props {
  value: ContentWidth;
  onChange: (width: ContentWidth) => void;
}

const OPTIONS: { value: ContentWidth; label: string }[] = [
  { value: "narrow", label: "狭" },
  { value: "medium", label: "中" },
  { value: "wide", label: "広" },
  { value: "full", label: "全幅" },
];

export function WidthToggle({ value, onChange }: Props) {
  return (
    <div className="width-toggle">
      {OPTIONS.map((opt) => (
        <button
          key={opt.value}
          className={`width-toggle-btn ${value === opt.value ? "active" : ""}`}
          onClick={() => onChange(opt.value)}
          title={`コンテンツ幅: ${opt.label}`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

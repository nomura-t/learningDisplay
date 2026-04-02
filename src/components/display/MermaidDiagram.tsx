import { useEffect, useRef, useState, useCallback } from "react";

interface Props {
  chart: string;
  theme: "light" | "dark";
}

let renderCounter = 0;

async function renderMermaid(
  chart: string,
  theme: "light" | "dark"
): Promise<string> {
  const mermaid = (await import("mermaid")).default;
  mermaid.initialize({
    startOnLoad: false,
    theme: theme === "dark" ? "dark" : "default",
    securityLevel: "loose",
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  });

  const id = `mermaid-render-${++renderCounter}`;
  const { svg } = await mermaid.render(id, chart.trim());
  return svg;
}

// SVGからwidth/height制約を外してviewBoxベースにする
function unlockSvgSize(svgString: string): string {
  // style属性の max-width を除去
  let s = svgString.replace(/max-width:\s*[\d.]+px;?/g, "");
  // SVGタグのwidth/height属性を100%に
  s = s.replace(
    /(<svg[^>]*?)(\s+width=")[^"]*(")/,
    '$1$2100%$3'
  );
  s = s.replace(
    /(<svg[^>]*?)(\s+height=")[^"]*(")/,
    '$1$2100%$3'
  );
  return s;
}

// SVGのviewBoxから本来のサイズを取得
function getSvgNaturalSize(svgString: string): { w: number; h: number } | null {
  const vb = svgString.match(/viewBox="([^"]*)"/);
  if (vb) {
    const parts = vb[1].split(/[\s,]+/).map(Number);
    if (parts.length === 4) {
      return { w: parts[2], h: parts[3] };
    }
  }
  const wm = svgString.match(/width="([\d.]+)/);
  const hm = svgString.match(/height="([\d.]+)/);
  if (wm && hm) {
    return { w: parseFloat(wm[1]), h: parseFloat(hm[1]) };
  }
  return null;
}

export function MermaidDiagram({ chart, theme }: Props) {
  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [expanded, setExpanded] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{
    startX: number;
    startY: number;
    panX: number;
    panY: number;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    renderMermaid(chart, theme)
      .then((result) => {
        if (!cancelled) {
          setSvg(result);
          setError("");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(String(err));
          setSvg("");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [chart, theme]);

  const openModal = useCallback(() => {
    setExpanded(true);
    // 自然サイズに対してモーダルに収まる初期ズームを計算
    const natural = getSvgNaturalSize(svg);
    if (natural) {
      const viewW = window.innerWidth * 0.85;
      const viewH = window.innerHeight * 0.75;
      const fitZoom = Math.min(viewW / natural.w, viewH / natural.h, 2);
      setZoom(Math.max(fitZoom, 0.5));
    } else {
      setZoom(1);
    }
    setPan({ x: 0, y: 0 });
  }, [svg]);

  const closeModal = useCallback(() => {
    setExpanded(false);
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    setZoom((z) => {
      const next = z - e.deltaY * 0.002;
      return Math.min(Math.max(0.2, next), 8);
    });
  }, []);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
    },
    [pan]
  );

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragRef.current) return;
    setPan({
      x: dragRef.current.panX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.panY + (e.clientY - dragRef.current.startY),
    });
  }, []);

  const handleMouseUp = useCallback(() => {
    dragRef.current = null;
  }, []);

  const resetView = useCallback(() => {
    const natural = getSvgNaturalSize(svg);
    if (natural) {
      const viewW = window.innerWidth * 0.85;
      const viewH = window.innerHeight * 0.75;
      const fitZoom = Math.min(viewW / natural.w, viewH / natural.h, 2);
      setZoom(Math.max(fitZoom, 0.5));
    } else {
      setZoom(1);
    }
    setPan({ x: 0, y: 0 });
  }, [svg]);

  if (error) {
    return (
      <div className="mermaid-error">
        <pre>{chart}</pre>
        <small>Mermaid rendering error</small>
      </div>
    );
  }

  // インライン用: SVGのmax-widthを外して親要素にフィットさせる
  const inlineSvg = unlockSvgSize(svg);

  // モーダル用: viewBoxベースで自然サイズ描画
  const natural = getSvgNaturalSize(svg);
  const modalSvg = natural
    ? svg
        .replace(/max-width:\s*[\d.]+px;?/g, "")
        .replace(
          /(<svg[^>]*?)(\s+width=")[^"]*(")/,
          `$1$2${natural.w}$3`
        )
        .replace(
          /(<svg[^>]*?)(\s+height=")[^"]*(")/,
          `$1$2${natural.h}$3`
        )
    : unlockSvgSize(svg);

  return (
    <>
      <div
        className="mermaid-container"
        onClick={openModal}
        title="クリックで拡大"
      >
        <div dangerouslySetInnerHTML={{ __html: inlineSvg }} />
        <div className="mermaid-expand-hint">クリックで拡大</div>
      </div>

      {expanded && (
        <div className="mermaid-modal-overlay" onClick={closeModal}>
          <div
            className="mermaid-modal"
            onClick={(e) => e.stopPropagation()}
            onWheel={handleWheel}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            <div className="mermaid-modal-toolbar">
              <button onClick={() => setZoom((z) => Math.min(z + 0.25, 8))}>
                +
              </button>
              <span className="mermaid-zoom-label">
                {Math.round(zoom * 100)}%
              </span>
              <button onClick={() => setZoom((z) => Math.max(z - 0.25, 0.2))}>
                -
              </button>
              <button onClick={resetView}>Reset</button>
              <button className="mermaid-close-btn" onClick={closeModal}>
                ×
              </button>
            </div>
            <div className="mermaid-modal-content">
              <div
                className="mermaid-modal-svg"
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                }}
                dangerouslySetInnerHTML={{ __html: modalSvg }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

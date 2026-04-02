import {
  useEffect,
  useRef,
  useState,
  useCallback,
  useMemo,
} from "react";
import {
  forceSimulation,
  forceLink,
  forceManyBody,
  forceCenter,
  forceCollide,
  type SimulationNodeDatum,
  type SimulationLinkDatum,
} from "d3-force";
import type { QAEntry } from "../../types/qa";
// findRelatedEntries不要 — 逆引きインデックスで直接計算

interface Props {
  entries: QAEntry[];
  currentId: string | null;
  onNavigate: (id: string) => void;
  theme: "light" | "dark";
}

interface GraphNode extends SimulationNodeDatum {
  id: string;
  label: string;
  category: string;
  topCategory: string;
  tags: string[];
}

interface GraphLink extends SimulationLinkDatum<GraphNode> {
  strength: number;
}

const CATEGORY_COLORS: Record<string, string> = {
  Rust: "#dea584",
  TypeScript: "#3178c6",
  JavaScript: "#f7df1e",
  Python: "#3776ab",
  Go: "#00add8",
  React: "#61dafb",
};

function getCategoryColor(cat: string, theme: "light" | "dark"): string {
  return CATEGORY_COLORS[cat] ?? (theme === "dark" ? "#888" : "#aaa");
}

export function KnowledgeGraph({
  entries,
  currentId,
  onNavigate,
  theme,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nodesRef = useRef<GraphNode[]>([]);
  const linksRef = useRef<GraphLink[]>([]);
  const simRef = useRef<ReturnType<
    typeof forceSimulation<GraphNode>
  > | null>(null);
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [transform, setTransform] = useState({ x: 0, y: 0, k: 1 });
  const dragRef = useRef<{
    node: GraphNode | null;
    isPan: boolean;
    startX: number;
    startY: number;
    startTx: number;
    startTy: number;
  } | null>(null);
  // CSSピクセルサイズを保持
  const cssSize = useRef({ w: 0, h: 0 });

  // グラフデータを構築
  const { nodes, links } = useMemo(() => {
    const ns: GraphNode[] = entries.map((e) => ({
      id: e.id,
      label:
        e.question.length > 30
          ? e.question.slice(0, 30) + "…"
          : e.question,
      category: e.categoryPath.join(" / "),
      topCategory: e.categoryPath[0] ?? "",
      tags: e.tags,
    }));

    // 逆引きインデックスでO(n*t)に最適化（従来O(n²*t)）
    const tagIndex = new Map<string, string[]>();
    for (const e of entries) {
      for (const tag of e.tags) {
        if (!tagIndex.has(tag)) tagIndex.set(tag, []);
        tagIndex.get(tag)!.push(e.id);
      }
      // カテゴリパスも接続に使う
      const catKey = e.categoryPath.slice(0, 2).join("/");
      if (catKey) {
        if (!tagIndex.has(catKey)) tagIndex.set(catKey, []);
        tagIndex.get(catKey)!.push(e.id);
      }
    }

    const ls: GraphLink[] = [];
    const seen = new Set<string>();
    for (const [, ids] of tagIndex) {
      if (ids.length < 2 || ids.length > 20) continue; // 汎用的すぎるタグはスキップ
      for (let i = 0; i < ids.length; i++) {
        for (let j = i + 1; j < ids.length; j++) {
          const key = ids[i] < ids[j] ? `${ids[i]}-${ids[j]}` : `${ids[j]}-${ids[i]}`;
          if (!seen.has(key)) {
            seen.add(key);
            ls.push({ source: ids[i], target: ids[j], strength: 0.3 });
          }
        }
      }
    }
    return { nodes: ns, links: ls };
  }, [entries]);

  // 描画関数（drawRefに格納してシミュレーションのtickから呼ぶ）
  const drawRef = useRef<() => void>(() => {});

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = cssSize.current.w;
    const h = cssSize.current.h;
    if (w === 0 || h === 0) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2 + transform.x, h / 2 + transform.y);
    ctx.scale(transform.k, transform.k);

    const isDark = theme === "dark";
    const lineColor = isDark
      ? "rgba(255,255,255,0.12)"
      : "rgba(0,0,0,0.1)";
    const textColor = isDark ? "#cdd6f4" : "#1a1a2e";
    const bgHighlight = isDark
      ? "rgba(137,180,250,0.15)"
      : "rgba(26,115,232,0.08)";

    // リンク
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 1.5;
    for (const link of linksRef.current) {
      const s = link.source as GraphNode;
      const t = link.target as GraphNode;
      if (s.x == null || s.y == null || t.x == null || t.y == null)
        continue;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(t.x, t.y);
      ctx.stroke();
    }

    // ノード
    for (const node of nodesRef.current) {
      if (node.x == null || node.y == null) continue;
      const isActive = node.id === currentId;
      const isHovered = hoveredNode?.id === node.id;
      const radius = isActive ? 24 : isHovered ? 22 : 18;
      const color = getCategoryColor(node.topCategory, theme);

      if (isActive) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, radius + 10, 0, Math.PI * 2);
        ctx.fillStyle = bgHighlight;
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      if (isActive || isHovered) {
        ctx.strokeStyle = isDark ? "#fff" : "#333";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      ctx.fillStyle = "#fff";
      ctx.font = `bold ${Math.round(radius * 0.65)}px -apple-system, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(node.topCategory.slice(0, 2), node.x, node.y);
    }

    // ラベル（ホバー/選択ノードを後から描画して手前に出す）
    for (const node of nodesRef.current) {
      if (node.x == null || node.y == null) continue;
      const isActive = node.id === currentId;
      const isHovered = hoveredNode?.id === node.id;
      if (!isHovered && !isActive) continue;

      const radius = isActive ? 24 : 22;
      const label = node.label;
      ctx.font = "13px -apple-system, sans-serif";
      const metrics = ctx.measureText(label);
      const pad = 8;
      const bw = metrics.width + pad * 2;
      const bh = 24;
      const lx = node.x - bw / 2;
      const ly = node.y + radius + 10;

      ctx.fillStyle = isDark
        ? "rgba(30,30,46,0.92)"
        : "rgba(255,255,255,0.96)";
      ctx.strokeStyle = isDark ? "#45475a" : "#dadce0";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(lx, ly, bw, bh, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = textColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, node.x, ly + bh / 2);
    }

    ctx.restore();
  }, [transform, theme, currentId, hoveredNode]);

  // drawRefを常に最新に保つ
  useEffect(() => {
    drawRef.current = draw;
  }, [draw]);

  // シミュレーション初期化
  useEffect(() => {
    nodesRef.current = nodes.map((n) => ({ ...n }));
    linksRef.current = links.map((l) => ({ ...l }));

    const sim = forceSimulation<GraphNode>(nodesRef.current)
      .force(
        "link",
        forceLink<GraphNode, GraphLink>(linksRef.current)
          .id((d) => d.id)
          .distance(120)
          .strength(0.4)
      )
      .force("charge", forceManyBody().strength(-300))
      .force("center", forceCenter(0, 0))
      .force("collide", forceCollide<GraphNode>(40))
      .alphaDecay(0.02)
      .on("tick", () => drawRef.current());

    simRef.current = sim;
    return () => {
      sim.stop();
    };
  }, [nodes, links]);

  // transform/hoveredNodeが変わったら再描画
  useEffect(() => {
    draw();
  }, [draw]);

  // リサイズ
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    function resize() {
      if (!canvas) return;
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (!rect) return;
      const dpr = window.devicePixelRatio || 1;
      cssSize.current = { w: rect.width, h: rect.height };
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = rect.width + "px";
      canvas.style.height = rect.height + "px";
      drawRef.current();
    }

    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);
    // 初回もリサイズ
    resize();
    return () => observer.disconnect();
  }, []);

  // マウス座標 → グラフ座標
  const toGraphCoords = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return { gx: 0, gy: 0 };
      const rect = canvas.getBoundingClientRect();
      const cx = clientX - rect.left;
      const cy = clientY - rect.top;
      const gx = (cx - rect.width / 2 - transform.x) / transform.k;
      const gy = (cy - rect.height / 2 - transform.y) / transform.k;
      return { gx, gy };
    },
    [transform]
  );

  const findNodeAt = useCallback(
    (gx: number, gy: number): GraphNode | null => {
      for (let i = nodesRef.current.length - 1; i >= 0; i--) {
        const n = nodesRef.current[i];
        if (n.x == null || n.y == null) continue;
        const dx = gx - n.x;
        const dy = gy - n.y;
        if (dx * dx + dy * dy < 22 * 22) return n;
      }
      return null;
    },
    []
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      const { gx, gy } = toGraphCoords(e.clientX, e.clientY);
      const node = findNodeAt(gx, gy);
      dragRef.current = {
        node,
        isPan: !node,
        startX: e.clientX,
        startY: e.clientY,
        startTx: transform.x,
        startTy: transform.y,
      };
      if (node) {
        node.fx = node.x;
        node.fy = node.y;
        simRef.current?.alphaTarget(0.3).restart();
      }
    },
    [toGraphCoords, findNodeAt, transform]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      const d = dragRef.current;
      if (d) {
        if (d.isPan) {
          setTransform((t) => ({
            ...t,
            x: d.startTx + (e.clientX - d.startX),
            y: d.startTy + (e.clientY - d.startY),
          }));
        } else if (d.node) {
          const { gx, gy } = toGraphCoords(e.clientX, e.clientY);
          d.node.fx = gx;
          d.node.fy = gy;
        }
      } else {
        const { gx, gy } = toGraphCoords(e.clientX, e.clientY);
        const node = findNodeAt(gx, gy);
        setHoveredNode(node);
      }
    },
    [toGraphCoords, findNodeAt]
  );

  const handleMouseUp = useCallback(() => {
    const d = dragRef.current;
    if (d?.node) {
      d.node.fx = null;
      d.node.fy = null;
      simRef.current?.alphaTarget(0);
    }
    dragRef.current = null;
  }, []);

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      const { gx, gy } = toGraphCoords(e.clientX, e.clientY);
      const node = findNodeAt(gx, gy);
      if (node) onNavigate(node.id);
    },
    [toGraphCoords, findNodeAt, onNavigate]
  );

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    setTransform((t) => {
      const newK = Math.min(Math.max(0.2, t.k - e.deltaY * 0.001), 4);
      return { ...t, k: newK };
    });
  }, []);

  const resetView = useCallback(() => {
    setTransform({ x: 0, y: 0, k: 1 });
  }, []);

  const categories = useMemo(() => {
    const cats = new Set(
      entries.map((e) => e.categoryPath[0]).filter(Boolean)
    );
    return Array.from(cats);
  }, [entries]);

  return (
    <div className="knowledge-graph">
      <div className="kg-toolbar">
        <span className="kg-title">学習マップ</span>
        <div className="kg-legend">
          {categories.map((cat) => (
            <span key={cat} className="kg-legend-item">
              <span
                className="kg-legend-dot"
                style={{ background: getCategoryColor(cat, theme) }}
              />
              {cat}
            </span>
          ))}
        </div>
        <button className="kg-reset-btn" onClick={resetView}>
          Reset
        </button>
      </div>
      <div className="kg-canvas-wrap">
        <canvas
          ref={canvasRef}
          className="kg-canvas"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onClick={handleClick}
          onWheel={handleWheel}
          style={{ cursor: hoveredNode ? "pointer" : "grab" }}
        />
      </div>
    </div>
  );
}

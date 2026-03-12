import { AgentGraphEdge, AgentGraphNode } from "../lib/interview-content";

type GraphProps = {
  width: number;
  height: number;
  nodes: AgentGraphNode[];
  edges: AgentGraphEdge[];
};

const NODE_WIDTH = 190;
const NODE_HEIGHT = 86;

export function AgentWorkflowGraph({ width, height, nodes, edges }: GraphProps) {
  const nodeMap = new Map(nodes.map((node) => [node.id, node]));

  return (
    <div className="w-full flex flex-col items-center">
      <div className="flex flex-wrap items-center justify-center gap-6 mb-8 text-sm font-medium text-slate-600">
        <span className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-100"></span>
          当前节点
        </span>
        <span className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-white border-2 border-slate-300 border-dashed"></span>
          规划节点
        </span>
        <span className="flex items-center gap-2">
          <span className="w-6 h-[2px] bg-emerald-500 rounded-full"></span>
          当前链路
        </span>
        <span className="flex items-center gap-2">
          <span className="w-6 border-b-2 border-dashed border-slate-300"></span>
          规划链路
        </span>
      </div>

      <div className="relative mx-auto bg-white/50 rounded-2xl border border-slate-100/50 shadow-inner" style={{ width, height }}>
        <svg className="absolute inset-0 pointer-events-none" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
          <defs>
            <marker id="arrow-solid" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 z" fill="#10b981" />
            </marker>
            <marker id="arrow-dashed" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 z" fill="#94a3b8" />
            </marker>
          </defs>

          {edges.map((edge) => {
            const fromNode = nodeMap.get(edge.from);
            const toNode = nodeMap.get(edge.to);
            if (!fromNode || !toNode) return null;

            const path = buildEdgePath(fromNode, toNode);
            const isDashed = edge.style === "dashed";

            return (
              <g key={edge.id}>
                <path
                  d={path.d}
                  fill="none"
                  stroke={isDashed ? "#94a3b8" : "#10b981"}
                  strokeWidth="2"
                  strokeDasharray={isDashed ? "6,4" : "none"}
                  markerEnd={isDashed ? "url(#arrow-dashed)" : "url(#arrow-solid)"}
                  className="transition-all duration-300"
                />
                {edge.label ? (
                  <text 
                    x={path.labelX} 
                    y={path.labelY} 
                    fill="#64748b" 
                    fontSize="11" 
                    fontWeight="600"
                    textAnchor="middle"
                    className="select-none"
                  >
                    {edge.label}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>

        {nodes.map((node) => (
          <article
            key={node.id}
            className={`absolute flex flex-col justify-center px-4 w-[190px] h-[86px] rounded-xl shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-0.5
              ${node.status === "planned" 
                ? "bg-slate-50 border-2 border-dashed border-slate-300 text-slate-500" 
                : "bg-white border border-slate-200 border-l-4 border-l-emerald-500 text-slate-800"}`}
            style={{ left: node.x, top: node.y }}
          >
            <h3 className={`font-bold text-sm mb-1 leading-tight tracking-tight ${node.status === "planned" ? "text-slate-600" : "text-slate-900"}`}>
              {node.title}
            </h3>
            <p className="text-[11px] leading-tight opacity-80">
              {node.subtitle}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}

function buildEdgePath(fromNode: AgentGraphNode, toNode: AgentGraphNode) {
  const dx = toNode.x - fromNode.x;
  const dy = toNode.y - fromNode.y;

  if (Math.abs(dx) < 50) {
    const startX = fromNode.x + NODE_WIDTH / 2;
    const startY = fromNode.y + NODE_HEIGHT;
    const endX = toNode.x + NODE_WIDTH / 2;
    const endY = toNode.y;
    const c1X = startX;
    const c1Y = startY + 68;
    const c2X = endX;
    const c2Y = endY - 68;

    return {
      d: `M ${startX} ${startY} C ${c1X} ${c1Y}, ${c2X} ${c2Y}, ${endX} ${endY}`,
      labelX: startX + 12,
      labelY: (startY + endY) / 2,
    };
  }

  const startX = fromNode.x + NODE_WIDTH;
  const startY = fromNode.y + NODE_HEIGHT / 2;
  const endX = toNode.x;
  const endY = toNode.y + NODE_HEIGHT / 2;
  const curve = Math.max(68, Math.abs(dx) * 0.36);
  const c1X = startX + curve;
  const c1Y = startY;
  const c2X = endX - curve;
  const c2Y = endY;

  return {
    d: `M ${startX} ${startY} C ${c1X} ${c1Y}, ${c2X} ${c2Y}, ${endX} ${endY}`,
    labelX: (startX + endX) / 2,
    labelY: (startY + endY) / 2 - 10,
  };
}

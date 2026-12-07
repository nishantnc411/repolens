"use client";

export default function HeroBlueprintSvg() {
  return (
    <div className="relative mx-auto w-full max-w-[430px] select-none rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-4 shadow-[var(--shadow-card)] backdrop-blur-md">
      <div className="mb-2 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)]">
        <span>Blueprint // Schematic 01</span>
        <span className="inline-flex items-center gap-1.5 text-[var(--accent-flow-text)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-flow)] animate-pulse" />
          Live Trace
        </span>
      </div>

      <svg
        viewBox="0 0 420 220"
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label="Animated repository architecture blueprint illustration"
      >
        <defs>
          <filter id="bpGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Drafting framing corners */}
        <path
          d="M 8 20 L 8 8 L 20 8 M 400 8 L 412 8 L 412 20 M 8 200 L 8 212 L 20 212 M 400 212 L 412 212 L 412 200"
          fill="none"
          stroke="var(--border-card)"
          strokeWidth="1.5"
        />

        {/* Base git-branch & data paths */}
        <path
          d="M 96 62 C 145 62, 145 110, 178 110"
          fill="none"
          stroke="var(--border-card)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <path
          d="M 96 158 C 145 158, 145 110, 178 110"
          fill="none"
          stroke="var(--border-card)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <path
          d="M 262 110 C 296 110, 296 62, 326 62"
          fill="none"
          stroke="var(--border-card)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <path
          d="M 262 110 C 296 110, 296 158, 326 158"
          fill="none"
          stroke="var(--border-card)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />

        {/* Animated light pulses traveling along SVG paths */}
        <path
          d="M 96 62 C 145 62, 145 110, 178 110"
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth="2.5"
          strokeLinecap="round"
          className="animate-svg-pulse"
          filter="url(#bpGlow)"
        />
        <path
          d="M 96 158 C 145 158, 145 110, 178 110"
          fill="none"
          stroke="var(--accent-flow)"
          strokeWidth="2.5"
          strokeLinecap="round"
          className="animate-svg-pulse"
          style={{ animationDelay: "0.7s" }}
          filter="url(#bpGlow)"
        />
        <path
          d="M 262 110 C 296 110, 296 62, 326 62"
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth="2.5"
          strokeLinecap="round"
          className="animate-svg-pulse"
          style={{ animationDelay: "1.2s" }}
          filter="url(#bpGlow)"
        />
        <path
          d="M 262 110 C 296 110, 296 158, 326 158"
          fill="none"
          stroke="var(--accent-flow)"
          strokeWidth="2.5"
          strokeLinecap="round"
          className="animate-svg-pulse"
          style={{ animationDelay: "1.6s" }}
          filter="url(#bpGlow)"
        />

        {/* Node 1: Git Tree */}
        <g transform="translate(18, 36)">
          <rect
            width="78"
            height="52"
            rx="10"
            fill="var(--bg-inset)"
            stroke="var(--accent-primary-border)"
            strokeWidth="1.5"
          />
          <circle cx="16" cy="18" r="3" fill="var(--accent-primary)" />
          <circle cx="16" cy="34" r="3" fill="var(--accent-flow)" />
          <path
            d="M 16 21 L 16 31 M 16 25 C 22 25, 25 22, 25 18"
            fill="none"
            stroke="var(--accent-primary)"
            strokeWidth="1.5"
          />
          <text
            x="33"
            y="22"
            fill="var(--text-primary)"
            fontSize="9"
            fontFamily="monospace"
            fontWeight="600"
          >
            TREE
          </text>
          <text
            x="33"
            y="35"
            fill="var(--text-muted)"
            fontSize="7.5"
            fontFamily="monospace"
          >
            100 paths
          </text>
        </g>

        {/* Node 2: Key Files */}
        <g transform="translate(18, 132)">
          <rect
            width="78"
            height="52"
            rx="10"
            fill="var(--bg-inset)"
            stroke="var(--accent-flow-border)"
            strokeWidth="1.5"
          />
          <rect
            x="12"
            y="14"
            width="13"
            height="17"
            rx="2.5"
            fill="none"
            stroke="var(--accent-flow)"
            strokeWidth="1.4"
          />
          <path
            d="M 15 19 L 22 19 M 15 23 L 22 23 M 15 27 L 19 27"
            stroke="var(--accent-flow)"
            strokeWidth="1.2"
          />
          <text
            x="31"
            y="22"
            fill="var(--text-primary)"
            fontSize="9"
            fontFamily="monospace"
            fontWeight="600"
          >
            FILES
          </text>
          <text
            x="31"
            y="35"
            fill="var(--text-muted)"
            fontSize="7.5"
            fontFamily="monospace"
          >
            parallel
          </text>
        </g>

        {/* Center Node: Synthesis Engine */}
        <g transform="translate(178, 76)">
          <rect
            width="84"
            height="68"
            rx="12"
            fill="var(--bg-inset)"
            stroke="var(--accent-primary)"
            strokeWidth="1.8"
          />
          <circle
            cx="42"
            cy="24"
            r="9"
            fill="var(--accent-primary-soft)"
            stroke="var(--accent-primary)"
            strokeWidth="1.4"
          />
          <path
            d="M 42 18 L 42 30 M 36 24 L 48 24"
            stroke="var(--accent-primary)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <text
            x="42"
            y="47"
            textAnchor="middle"
            fill="var(--text-primary)"
            fontSize="9.5"
            fontFamily="monospace"
            fontWeight="700"
          >
            REPOLENS
          </text>
          <text
            x="42"
            y="58"
            textAnchor="middle"
            fill="var(--accent-primary-text)"
            fontSize="7"
            fontFamily="monospace"
          >
            AI ENGINE
          </text>
        </g>

        {/* Output Node 1: Flow */}
        <g transform="translate(326, 36)">
          <rect
            width="76"
            height="52"
            rx="10"
            fill="var(--bg-inset)"
            stroke="var(--accent-primary-border)"
            strokeWidth="1.5"
          />
          <circle cx="16" cy="26" r="4" fill="var(--accent-primary)" />
          <text
            x="26"
            y="22"
            fill="var(--text-primary)"
            fontSize="9"
            fontFamily="monospace"
            fontWeight="600"
          >
            TOUR
          </text>
          <text
            x="26"
            y="35"
            fill="var(--text-muted)"
            fontSize="7.5"
            fontFamily="monospace"
          >
            analogies
          </text>
        </g>

        {/* Output Node 2: Flow */}
        <g transform="translate(326, 132)">
          <rect
            width="76"
            height="52"
            rx="10"
            fill="var(--bg-inset)"
            stroke="var(--accent-flow-border)"
            strokeWidth="1.5"
          />
          <circle cx="16" cy="26" r="4" fill="var(--accent-flow)" />
          <text
            x="26"
            y="22"
            fill="var(--text-primary)"
            fontSize="9"
            fontFamily="monospace"
            fontWeight="600"
          >
            GRAPH
          </text>
          <text
            x="26"
            y="35"
            fill="var(--text-muted)"
            fontSize="7.5"
            fontFamily="monospace"
          >
            simulator
          </text>
        </g>
      </svg>
    </div>
  );
}

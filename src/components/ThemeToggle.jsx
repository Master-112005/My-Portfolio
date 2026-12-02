"use client";
import { motion } from "framer-motion";
import { useTheme } from "@/lib/theme-context";
const options = [
    {
        value: "light",
        label: "Light mode",
        icon: (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4"/>
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/>
      </svg>),
    },
    {
        value: "dark",
        label: "Dark mode",
        icon: (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>
      </svg>),
    },
];
export default function ThemeToggle() {
    const { resolvedTheme, setTheme } = useTheme();
    return (<motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="fixed right-4 top-4 z-50 sm:right-6 sm:top-6">
      <div className="panel-surface flex items-center gap-1 rounded-full p-1.5">
        {options.map((option) => {
            const isActive = resolvedTheme === option.value;
            return (<button key={option.value} type="button" aria-label={option.label} title={option.label} aria-pressed={isActive} onClick={() => setTheme(option.value)} className={`grid h-9 w-9 place-items-center rounded-full border transition ${isActive
                    ? "border-[color:var(--line)] bg-[color:var(--accent-soft)] text-[color:var(--text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]"
                    : "border-transparent text-[color:var(--text-soft)] hover:bg-[color:var(--accent-soft)] hover:text-[color:var(--text)]"}`}>
              {option.icon}
            </button>);
        })}
      </div>
    </motion.div>);
}

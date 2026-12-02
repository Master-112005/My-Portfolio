"use client";
import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { EditButton } from "@/components/EditMode";
import { useSiteData } from "@/lib/site-context";
const emptyProfile = {
    avatarUrl: "",
    bio: "",
    followers: 0,
    following: 0,
    name: "",
    publicRepos: 0,
};
const githubFallback = {
    calendar: [],
    profile: emptyProfile,
    profileUrl: "",
    totalContributions: 0,
    username: "",
};
const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const weekdays = ["Mon", "Wed", "Fri"];
const levelOpacity = ["bg-[color:var(--line)]", "opacity-40", "opacity-60", "opacity-80", "opacity-100"];
function formatNumber(value) {
    if (typeof value !== "number") {
        return "—";
    }
    return new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(value);
}
function formatDate(value) {
    if (!value) {
        return "";
    }
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day).toLocaleDateString("en", { day: "numeric", month: "short" });
}
function pluralize(count, word) {
    return `${count} ${word}${count === 1 ? "" : "s"}`;
}
function toDateKey(date) {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, "0");
    const day = `${date.getDate()}`.padStart(2, "0");
    return `${year}-${month}-${day}`;
}
function buildCalendarGrid(days) {
    const byDate = new Map(days.map((day) => [day.date, day]));
    const end = new Date();
    const start = new Date(end);
    start.setDate(end.getDate() - 364);
    start.setDate(start.getDate() - start.getDay());
    return Array.from({ length: 53 }, (_, weekIndex) => Array.from({ length: 7 }, (_, dayIndex) => {
        const date = new Date(start);
        date.setDate(start.getDate() + weekIndex * 7 + dayIndex);
        const key = toDateKey(date);
        return byDate.get(key) ?? { count: 0, date: key, level: 0 };
    }));
}
function buildMonthLabels(weeks) {
    let lastMonth = -1;
    return weeks.map((week) => {
        const monthStart = week.find((day) => Number(day.date.slice(8, 10)) <= 7);
        if (!monthStart) {
            return "";
        }
        const month = Number(monthStart.date.slice(5, 7)) - 1;
        if (month === lastMonth) {
            return "";
        }
        lastMonth = month;
        return monthNames[month];
    });
}
function summarize(days) {
    const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
    let longest = 0;
    let run = 0;
    let busiest = { count: 0, date: "" };
    for (const day of sorted) {
        if (day.count > 0) {
            run += 1;
            longest = Math.max(longest, run);
        }
        else {
            run = 0;
        }
        if (day.count > busiest.count) {
            busiest = day;
        }
    }
    let current = 0;
    let index = sorted.length - 1;
    if (index >= 0 && sorted[index].count === 0) {
        index -= 1;
    }
    while (index >= 0 && sorted[index].count > 0) {
        current += 1;
        index -= 1;
    }
    return {
        activeDays: sorted.filter((day) => day.count > 0).length,
        busiest,
        current,
        longest,
    };
}
function Heatmap({ accent, days, emptyLabel }) {
    const weeks = useMemo(() => buildCalendarGrid(days), [days]);
    const monthLabels = useMemo(() => buildMonthLabels(weeks), [weeks]);
    const hasActivity = days.some((day) => day.count > 0);
    return (<div>
      <div className="pb-1">
        <div>
          <div className="flex gap-2.5">
            <div className="hidden w-7 shrink-0 sm:block" aria-hidden="true"/>
            <div className="flex flex-1 gap-[2px] sm:gap-[3px]">
              {monthLabels.map((label, index) => (<div key={`month-${index}`} className="min-w-0 flex-1">
                  {label ? (<span className="block whitespace-nowrap text-[10px] uppercase tracking-[0.16em] text-[color:var(--text-soft)]">
                      {label}
                    </span>) : null}
                </div>))}
            </div>
          </div>

          <div className="mt-2 flex gap-2.5">
            <div className="hidden w-7 shrink-0 flex-col justify-between py-[1px] text-[10px] leading-none text-[color:var(--text-soft)] sm:flex">
              {weekdays.map((day) => (<span key={day}>{day}</span>))}
            </div>

            <div className="flex flex-1 gap-[2px] sm:gap-[3px]">
              {weeks.map((week, weekIndex) => (<div key={`week-${weekIndex}`} className="flex min-w-0 flex-1 flex-col gap-[2px] sm:gap-[3px]">
                  {week.map((day) => {
            const level = hasActivity ? day.level : 0;
            return (<span key={day.date} title={`${formatDate(day.date)}: ${pluralize(day.count, "activity")}`} className={`aspect-square w-full rounded-[1px] sm:rounded-[2px] ${level > 0 ? levelOpacity[level] : "bg-[color:var(--line)]"}`} style={level > 0 ? { backgroundColor: accent } : undefined}/>);
        })}
                </div>))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[color:var(--text-soft)]">
        <span className="min-w-0 truncate">{hasActivity ? "Last 12 months of contributions" : emptyLabel}</span>
        <div className="flex shrink-0 items-center gap-1.5">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((level) => (<span key={level} className={`h-2.5 w-2.5 rounded-[2px] ${level === 0 ? "bg-[color:var(--line)]" : levelOpacity[level]}`} style={level > 0 ? { backgroundColor: accent } : undefined}/>))}
          <span>More</span>
        </div>
      </div>
    </div>);
}
function Metric({ detail, label, value }) {
    return (<div className="min-w-0">
      <p className="truncate text-2xl font-semibold tracking-[-0.03em] text-[color:var(--text)] sm:text-3xl">{value}</p>
      <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.22em] text-[color:var(--text-soft)]">{label}</p>
      {detail ? (<p className="mt-1 truncate text-xs text-[color:var(--text-soft)]">{detail}</p>) : null}
    </div>);
}
export default function MyWorkBlock() {
    const { data } = useSiteData();
    const [stats, setStats] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    useEffect(() => {
        let isMounted = true;
        async function loadStats() {
            try {
                const response = await fetch("/api/work-stats", { cache: "no-store" });
                if (!response.ok) {
                    throw new Error(`Work stats failed with ${response.status}.`);
                }
                const payload = (await response.json());
                if (isMounted) {
                    setStats(payload);
                }
            }
            catch (loadError) {
                if (isMounted) {
                    setError(loadError instanceof Error ? loadError.message : "Work stats could not be loaded.");
                }
            }
            finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }
        void loadStats();
        return () => {
            isMounted = false;
        };
    }, []);
    const github = stats?.github ?? githubFallback;
    const profile = github.profile ?? emptyProfile;
    const hasLiveGithub = Boolean(stats?.github);
    const summary = useMemo(() => summarize(github.calendar), [github.calendar]);
    const section = data.workSection;
    const statusMessage = isLoading ? "Loading live work stats..." : error || stats?.messages.join(" ");
    return (<section id="work" className="section-shell">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="max-w-3xl text-3xl font-semibold leading-tight tracking-[-0.04em] text-[color:var(--text)] sm:text-4xl">
          {section.title}
        </h2>
        <EditButton section="work" label="Edit my work"/>
      </div>

      <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="relative mt-8 overflow-hidden rounded-[1.75rem] border border-[color:var(--line)] bg-[color:var(--bg-elevated)]/70 p-5 shadow-[0_18px_46px_rgba(0,0,0,0.12)] backdrop-blur sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-8">
          <div className="min-w-0">
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.26em] text-[color:var(--text-soft)]">GitHub activity</p>
            <div className="mt-3 flex items-center gap-4">
              {profile.avatarUrl ? (<img src={profile.avatarUrl} alt={`${github.username || "GitHub"} avatar`} width={72} height={72} loading="lazy" className="shrink-0 rounded-full object-cover ring-1 ring-[color:var(--line)]" style={{ height: "4.5rem", width: "4.5rem" }}/>) : null}
              <div className="min-w-0">
                <h3 className="truncate text-3xl font-semibold tracking-[-0.04em] text-[color:var(--text)] sm:text-4xl">
                  {github.username ? `@${github.username}` : "Not connected"}
                </h3>
                {profile.name ? (<p className="mt-1 truncate text-sm text-[color:var(--text-soft)]">{profile.name}</p>) : null}
              </div>
            </div>
            {profile.bio ? (<p className="mt-4 max-w-xl text-sm leading-7 text-[color:var(--text-soft)]">{profile.bio}</p>) : null}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[color:var(--text-soft)]">
              {hasLiveGithub && profile.publicRepos ? <span>{pluralize(profile.publicRepos, "public repo")}</span> : null}
              {hasLiveGithub && profile.followers ? <span>{pluralize(profile.followers, "follower")}</span> : null}
              {github.username ? (<a href={github.profileUrl} target="_blank" rel="noreferrer" className="font-semibold text-[color:var(--text)] underline-offset-4 transition hover:text-[color:var(--accent)] hover:underline">
                  github.com/{github.username} ↗
                </a>) : null}
            </div>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-6xl font-semibold leading-none tracking-[-0.06em] text-[color:var(--text)] sm:text-7xl">
              {hasLiveGithub ? formatNumber(github.totalContributions) : "—"}
            </p>
            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.22em] text-[color:var(--text-soft)]">
              {hasLiveGithub ? "Contributions this year" : "GitHub not connected"}
            </p>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-x-8 gap-y-6 border-t border-[color:var(--line)] pt-7 sm:grid-cols-4">
          <Metric label="Active days" value={hasLiveGithub ? formatNumber(summary.activeDays) : "—"}/>
          <Metric label="Current streak" value={hasLiveGithub ? pluralize(summary.current, "day") : "—"}/>
          <Metric label="Longest streak" value={hasLiveGithub ? pluralize(summary.longest, "day") : "—"}/>
          <Metric detail={hasLiveGithub && summary.busiest.date ? formatDate(summary.busiest.date) : ""} label="Busiest day" value={hasLiveGithub ? formatNumber(summary.busiest.count) : "—"}/>
        </div>

        <div className="mt-10">
          <Heatmap accent="#22c55e" days={github.calendar} emptyLabel="Add a GitHub username and token in My Work edit settings"/>
        </div>
      </motion.div>

      {statusMessage ? (<div className="mt-5 flex items-start gap-2.5 text-sm leading-6 text-[color:var(--text-soft)]">
          <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--line)]"/>
          <span>{statusMessage}</span>
        </div>) : null}
    </section>);
}

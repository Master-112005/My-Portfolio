"use client";
import { motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";

function pad(value) {
    return String(value).padStart(2, "0");
}

function initialsOf(value) {
    return value
        .trim()
        .split(/\s+/)
        .map((part) => part[0])
        .filter(Boolean)
        .slice(0, 2)
        .join("")
        .toUpperCase();
}

function hostOf(href) {
    try {
        return new URL(href).host.replace(/^www\./, "");
    }
    catch {
        return href.replace(/^https?:\/\//, "").replace(/\/$/, "");
    }
}

function accentGlow(accent, weight) {
    return `color-mix(in srgb, ${accent} ${weight}%, transparent)`;
}

function parseReadme(text, projectName) {
    const blocks = [];
    let list = null;
    const flushList = () => {
        if (list && list.length) {
            blocks.push({ type: "list", items: list });
        }
        list = null;
    };
    for (const raw of text.split("\n")) {
        const line = raw.trim();
        if (!line) {
            flushList();
            continue;
        }
        if (line.startsWith("## ")) {
            flushList();
            blocks.push({ type: "subheading", text: line.slice(3) });
        }
        else if (line.startsWith("# ")) {
            flushList();
            const heading = line.slice(2);
            if (heading.toLowerCase() !== projectName.toLowerCase()) {
                blocks.push({ type: "heading", text: heading });
            }
        }
        else if (line.startsWith("- ") || line.startsWith("* ")) {
            list = list ?? [];
            list.push(line.slice(2));
        }
        else {
            flushList();
            blocks.push({ type: "paragraph", text: line });
        }
    }
    flushList();
    return blocks;
}

function ArrowUpRight({ className = "" }) {
    return (<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true" className={className}>
      <path d="M3 9 9 3M9 3H4.4M9 3v4.6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>);
}

function WindowButton({ label, onClick, tone = "neutral", children }) {
    return (<button type="button" aria-label={label} title={label} onClick={onClick} className={`grid h-7 w-7 place-items-center rounded-full transition ${tone === "close"
            ? "text-neutral-500 hover:bg-red-500/15 hover:text-red-200"
            : "text-neutral-500 hover:bg-white/8 hover:text-white"}`}>
      {children}
    </button>);
}

function Section({ index, title, meta, children }) {
    return (<section className="grid gap-4 border-t border-white/10 py-10 sm:py-12 lg:grid-cols-[9.5rem_1fr] lg:gap-14">
      <div className="self-start lg:sticky lg:top-6">
        <p className="font-mono text-[10px] tracking-[0.22em] text-neutral-600">{pad(index)}</p>
        <h3 className="mt-2 text-sm font-medium tracking-[-0.01em] text-neutral-300">{title}</h3>
        {meta ? <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.2em] text-neutral-600">{meta}</p> : null}
      </div>
      <div className="min-w-0">{children}</div>
    </section>);
}

export default function VSCodeWindow({ mode, onClose, onMaximize, onMinimize, onRestore, project, }) {
    const accent = project.accent.trim() || "#a3a3a3";
    const name = project.name.trim();
    const tagline = project.tagline.trim();
    const description = project.description.trim();
    const repoHref = project.repoHref.trim();
    const liveHref = project.liveHref.trim();
    const status = project.status.trim();
    const readme = project.readme.trim();
    const stack = project.stack.map((item) => item.trim()).filter(Boolean);
    const features = project.features.map((feature) => feature.trim()).filter(Boolean);
    const codeSnippet = project.codeSnippet.trim();
    const media = project.images.filter((image) => image.src.trim());
    const customSections = project.customSections
        .map((section) => ({
        id: section.id.trim(),
        title: section.title.trim(),
        content: section.content.trim(),
    }))
        .filter((section) => section.id && section.title && section.content);
    const index = Number.isFinite(project.order) ? project.order + 1 : 1;
    const monogram = (project.icon.trim() || initialsOf(name) || "PR").slice(0, 4);
    const coverMedia = media[0] ?? null;
    const readmeBlocks = useMemo(() => parseReadme(readme, name), [readme, name]);
    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const scrollRef = useRef(null);
    useEffect(() => {
        setActiveImageIndex(0);
        scrollRef.current?.scrollTo({ top: 0 });
    }, [project.id]);
    const sectionCount = 5 + customSections.length;
    const clampedImageIndex = Math.min(activeImageIndex, Math.max(0, media.length - 1));
    const activeImage = media[clampedImageIndex] ?? null;
    const modeLabel = mode === "maximized" ? "Fullscreen" : mode === "minimized" ? "Minimized" : "Windowed";
    const shellClassName = mode === "maximized"
        ? "fixed bottom-2 left-2 right-2 top-2 z-[60] sm:absolute sm:bottom-3 sm:left-3 sm:right-3 sm:top-3"
        : mode === "minimized"
            ? "absolute bottom-4 right-4 h-[6rem] w-[calc(100%-2rem)] max-w-[22rem]"
            : "fixed bottom-2 left-2 right-2 top-2 z-[60] sm:absolute sm:bottom-5 sm:left-[4%] sm:right-[4%] sm:top-auto sm:h-[84%]";
    return (<motion.div layout transition={{ type: "spring", stiffness: 220, damping: 28 }} className={`${shellClassName} flex flex-col overflow-hidden rounded-[1.6rem] border border-white/8 bg-[#080808] text-neutral-100 shadow-[0_40px_120px_rgba(0,0,0,0.55)]`}>
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 px-4 py-3 sm:px-6" onDoubleClick={mode === "minimized" ? onRestore : onMaximize}>
        <div className="flex min-w-0 items-baseline gap-3">
          <span className="font-mono text-[10px] tracking-[0.2em] text-neutral-600">{pad(index)}</span>
          <p className="truncate text-sm font-medium text-neutral-200">{name || "Untitled project"}</p>
          <span className="hidden font-mono text-[9px] uppercase tracking-[0.24em] text-neutral-600 sm:inline">{modeLabel}</span>
        </div>

        <div className="flex shrink-0 items-center gap-4">
          <div className="hidden items-center gap-4 sm:flex">
            {repoHref ? (<a href={repoHref} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs font-medium text-neutral-400 transition hover:text-white">
                Repo <ArrowUpRight/>
              </a>) : null}
            {liveHref ? (<a href={liveHref} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs font-medium text-neutral-400 transition hover:text-white">
                Live <ArrowUpRight/>
              </a>) : null}
          </div>
          <div className="flex items-center gap-0.5 border-l border-white/10 pl-4">
            <WindowButton label={mode === "minimized" ? "Restore" : "Minimize"} onClick={mode === "minimized" ? onRestore : onMinimize}>
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                <path d="M2.4 6h7.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              </svg>
            </WindowButton>
            <WindowButton label={mode === "maximized" ? "Windowed" : "Fullscreen"} onClick={mode === "maximized" ? onRestore : onMaximize}>
              {mode === "maximized" ? (<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                  <rect x="1.6" y="3.4" width="6.4" height="6.4" rx="1.2" stroke="currentColor" strokeWidth="1.2"/>
                  <path d="M4 1.9h5.1c.6 0 1.1.5 1.1 1.1V8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                </svg>) : (<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                  <rect x="2.2" y="2.2" width="7.6" height="7.6" rx="1.3" stroke="currentColor" strokeWidth="1.2"/>
                </svg>)}
            </WindowButton>
            <WindowButton label="Close" onClick={onClose} tone="close">
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                <path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              </svg>
            </WindowButton>
          </div>
        </div>
      </header>

      {mode === "minimized" ? (<button type="button" onClick={onRestore} className="flex min-h-0 flex-1 items-center justify-between gap-4 px-5 text-left transition hover:bg-white/[0.03]">
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-white">{name || "Untitled project"}</span>
            <span className="mt-1 block font-mono text-[9px] uppercase tracking-[0.24em] text-neutral-500">Click to restore</span>
          </span>
          <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.22em] text-neutral-400">Restore</span>
        </button>) : (<div className="flex min-h-0 flex-1">
          <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
            <article className="mx-auto w-full max-w-[62rem] px-5 pb-14 pt-8 sm:px-8 sm:pt-10">
              {/* Cover */}
              <div className="relative overflow-hidden">
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-16 h-[30rem]" style={{ background: `radial-gradient(55% 60% at 18% 0%, ${accentGlow(accent, 20)}, transparent 72%)` }}/>
                <span aria-hidden="true" className="pointer-events-none absolute -right-4 -top-6 select-none text-[13rem] font-semibold leading-none tracking-[-0.08em] text-white/[0.035] sm:text-[18rem]">
                  {monogram}
                </span>

                <div className="relative">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] uppercase tracking-[0.26em] text-neutral-500">
                    <span>Case study {pad(index)}</span>
                    {status ? (<>
                        <span className="h-1 w-1 rounded-full bg-neutral-700"/>
                        <span>{status}</span>
                      </>) : null}
                    <span className="h-1 w-1 rounded-full bg-neutral-700"/>
                    <span className="text-neutral-600">{modeLabel}</span>
                  </div>

                  <h2 className="mt-6 max-w-[18ch] text-[clamp(2.6rem,6.2vw,5rem)] font-semibold leading-[0.9] tracking-[-0.06em] text-white">
                    {name || "Untitled project"}
                  </h2>

                  {tagline ? (<p className="mt-5 max-w-[34ch] text-lg leading-8 text-neutral-400 sm:text-xl sm:leading-9">{tagline}</p>) : null}

                  <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-2 text-sm">
                    {repoHref ? (<a href={repoHref} target="_blank" rel="noreferrer" className="group flex items-center gap-1.5 text-neutral-400 transition hover:text-white">
                        Repository <ArrowUpRight className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5"/>
                      </a>) : null}
                    {liveHref ? (<a href={liveHref} target="_blank" rel="noreferrer" className="group flex items-center gap-1.5 text-neutral-400 transition hover:text-white">
                        Live site <ArrowUpRight className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5"/>
                      </a>) : null}
                    {!repoHref && !liveHref ? (<span className="text-neutral-600">No external links</span>) : null}
                  </div>
                </div>
              </div>

              {coverMedia ? (<figure className="relative mt-9 -mx-5 sm:-mx-8">
                  <div className="aspect-[21/9] w-full overflow-hidden bg-black">
                    {coverMedia.type === "video" ? (<video src={coverMedia.src} className="h-full w-full object-cover" muted loop playsInline autoPlay/>) : (<img src={coverMedia.src} alt={coverMedia.alt || name} className="h-full w-full object-cover"/>)}
                  </div>
                  <figcaption className="mt-2 flex items-center justify-between gap-4 px-5 font-mono text-[9px] uppercase tracking-[0.2em] text-neutral-600 sm:px-8">
                    <span className="truncate">{coverMedia.caption.trim() || coverMedia.alt.trim() || "Featured media"}</span>
                    <span>{coverMedia.type === "video" ? "Video" : "Image"} 01 / {pad(media.length)}</span>
                  </figcaption>
                </figure>) : (<div className="mt-9 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-y border-white/10 py-5">
                  <p className="max-w-[44ch] font-mono text-[10px] uppercase leading-6 tracking-[0.18em] text-neutral-500">
                    {stack.length ? stack.join("  ·  ") : "Stack not listed"}
                  </p>
                  <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.22em] text-neutral-600">
                    {media.length ? `${pad(media.length)} media` : "No media"}
                  </span>
                </div>)}

              <dl className="grid grid-cols-2 border-b border-white/10 sm:grid-cols-4">
                {[
            { label: "Highlights", value: features.length },
            { label: "Media", value: media.length },
            { label: "Stack", value: stack.length },
            { label: "Sections", value: sectionCount },
        ].map((item) => (<div key={item.label} className="py-6 pr-6">
                    <dt className="font-mono text-[9px] uppercase tracking-[0.22em] text-neutral-600">{item.label}</dt>
                    <dd className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-white">{pad(item.value)}</dd>
                  </div>))}
              </dl>

              {/* Overview */}
              <Section index={1} title="Overview" meta={status || "Summary"}>
                <p className="max-w-[38ch] text-xl leading-9 text-neutral-200 sm:text-2xl sm:leading-10">
                  {description || "No description has been written for this project yet."}
                </p>

                <dl className="mt-9 divide-y divide-white/8 border-y border-white/8">
                  <div className="flex items-baseline justify-between gap-6 py-3.5">
                    <dt className="font-mono text-[9px] uppercase tracking-[0.22em] text-neutral-600">Status</dt>
                    <dd className="text-right text-sm text-neutral-300">{status || "—"}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-6 py-3.5">
                    <dt className="font-mono text-[9px] uppercase tracking-[0.22em] text-neutral-600">Stack</dt>
                    <dd className="text-right text-sm text-neutral-300">{stack.length ? stack.join(" · ") : "—"}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-6 py-3.5">
                    <dt className="font-mono text-[9px] uppercase tracking-[0.22em] text-neutral-600">Media</dt>
                    <dd className="text-right text-sm text-neutral-300">{media.length ? `${media.length} items` : "None yet"}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-6 py-3.5">
                    <dt className="font-mono text-[9px] uppercase tracking-[0.22em] text-neutral-600">Links</dt>
                    <dd className="flex items-center gap-3 text-right text-sm text-neutral-300">
                      {repoHref ? (<a href={repoHref} target="_blank" rel="noreferrer" className="border-b border-white/25 pb-0.5 transition hover:border-white">Repo</a>) : null}
                      {liveHref ? (<a href={liveHref} target="_blank" rel="noreferrer" className="border-b border-white/25 pb-0.5 transition hover:border-white">Live</a>) : null}
                      {!repoHref && !liveHref ? <span className="text-neutral-500">—</span> : null}
                    </dd>
                  </div>
                </dl>
              </Section>

              {/* Highlights */}
              <Section index={2} title="Highlights" meta={features.length ? `${pad(features.length)} points` : "None"}>
                {features.length ? (<ol>
                    {features.map((feature, featureIndex) => (<li key={feature} className="grid grid-cols-[2.25rem_1fr] gap-3 border-b border-white/10 py-5 sm:grid-cols-[3rem_1fr] sm:gap-5">
                        <span className="font-mono text-[10px] leading-7 tracking-[0.18em] text-neutral-700">{pad(featureIndex + 1)}</span>
                        <p className="max-w-[54ch] text-base leading-8 text-neutral-200 sm:text-lg">{feature}</p>
                      </li>))}
                  </ol>) : (<p className="text-sm leading-7 text-neutral-500">No highlights have been added to this project yet.</p>)}
              </Section>

              {/* Media */}
              <Section index={3} title="Media" meta={media.length ? `${pad(media.length)} items` : "None"}>
                {media.length ? (<div>
                    {activeImage ? (<figure>
                        <div className="aspect-video w-full overflow-hidden bg-black">
                          {activeImage.type === "video" ? (<video key={activeImage.id} src={activeImage.src} className="h-full w-full object-cover" controls playsInline/>) : (<img key={activeImage.id} src={activeImage.src} alt={activeImage.alt || name} className="h-full w-full object-cover"/>)}
                        </div>
                        <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-3">
                          <span className="text-sm text-neutral-400">
                            {activeImage.caption.trim() || activeImage.alt.trim() || "Project media"}
                          </span>
                          <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-neutral-600">
                            {pad(clampedImageIndex + 1)} / {pad(media.length)}
                          </span>
                        </figcaption>
                      </figure>) : null}

                    <div className="mt-7 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-4">
                      {media.map((item, itemIndex) => (<button key={item.id} type="button" onClick={() => setActiveImageIndex(itemIndex)} aria-label={`Preview ${item.caption || item.alt || `media ${itemIndex + 1}`}`} className="group text-left">
                          <div className={`aspect-[4/3] w-full overflow-hidden bg-black transition ${clampedImageIndex === itemIndex ? "opacity-100" : "opacity-45 group-hover:opacity-90"}`}>
                            {item.type === "video" ? (<video src={item.src} className="h-full w-full object-cover" muted playsInline preload="metadata"/>) : (<img src={item.src} alt={item.alt || name} loading="lazy" className="h-full w-full object-cover"/>)}
                          </div>
                          <div className={`mt-2 flex items-center justify-between gap-2 border-t pt-1.5 transition ${clampedImageIndex === itemIndex ? "border-white/50" : "border-white/10 group-hover:border-white/25"}`}>
                            <span className="truncate text-[11px] text-neutral-400">{item.caption.trim() || item.alt.trim() || `Item ${itemIndex + 1}`}</span>
                            <span className="shrink-0 font-mono text-[8px] uppercase tracking-[0.16em] text-neutral-600">{item.type === "video" ? "Vid" : "Img"}</span>
                          </div>
                        </button>))}
                    </div>
                  </div>) : (<p className="text-sm leading-7 text-neutral-500">No screenshots or videos are attached to this project yet.</p>)}
              </Section>

              {/* Stack & links */}
              <Section index={4} title="Stack & links" meta={`${pad(stack.length)} tools`}>
                <div className="grid gap-10 lg:grid-cols-[1fr_15rem] lg:gap-12">
                  <div>
                    <p className="font-mono text-[9px] uppercase tracking-[0.24em] text-neutral-600">Built with</p>
                    {stack.length ? (<ul className="mt-4 flex flex-wrap gap-x-7 gap-y-3">
                        {stack.map((item) => (<li key={item} className="flex items-baseline gap-2.5 text-base text-neutral-200 sm:text-lg">
                            <span className="h-1 w-1 rounded-full bg-neutral-600"/>
                            {item}
                          </li>))}
                      </ul>) : (<p className="mt-4 text-sm leading-7 text-neutral-500">No stack has been listed for this project.</p>)}

                    {status ? (<div className="mt-8 border-t border-white/8 pt-4">
                        <p className="font-mono text-[9px] uppercase tracking-[0.24em] text-neutral-600">Current status</p>
                        <p className="mt-2 max-w-[46ch] text-sm leading-7 text-neutral-300">{status}</p>
                      </div>) : null}
                  </div>

                  <div>
                    <p className="font-mono text-[9px] uppercase tracking-[0.24em] text-neutral-600">Links</p>
                    <div className="mt-4 border-t border-white/10">
                      {repoHref ? (<a href={repoHref} target="_blank" rel="noreferrer" className="group flex items-center justify-between gap-3 border-b border-white/10 py-3 transition">
                          <span className="text-sm text-neutral-300 transition group-hover:text-white">Repository</span>
                          <span className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.14em] text-neutral-600 transition group-hover:text-neutral-300">
                            {hostOf(repoHref)} <ArrowUpRight/>
                          </span>
                        </a>) : null}
                      {liveHref ? (<a href={liveHref} target="_blank" rel="noreferrer" className="group flex items-center justify-between gap-3 border-b border-white/10 py-3 transition">
                          <span className="text-sm text-neutral-300 transition group-hover:text-white">Live preview</span>
                          <span className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.14em] text-neutral-600 transition group-hover:text-neutral-300">
                            {hostOf(liveHref)} <ArrowUpRight/>
                          </span>
                        </a>) : null}
                      {!repoHref && !liveHref ? (<p className="border-b border-white/10 py-3 text-sm text-neutral-500">No links yet.</p>) : null}
                    </div>
                  </div>
                </div>
              </Section>

              {/* Notes */}
              <Section index={5} title="Notes" meta={readme ? "README" : "Empty"}>
                {readme ? (<div className="max-w-[62ch] space-y-5">
                    {readmeBlocks.map((block, blockIndex) => {
                        if (block.type === "heading") {
                            return (<h4 key={blockIndex} className="text-2xl font-semibold tracking-[-0.03em] text-white">{block.text}</h4>);
                        }
                        if (block.type === "subheading") {
                            return (<p key={blockIndex} className="pt-3 font-mono text-[9px] uppercase tracking-[0.28em] text-neutral-500">{block.text}</p>);
                        }
                        if (block.type === "list") {
                            return (<ul key={blockIndex} className="space-y-2">
                                {block.items.map((item, itemIndex) => (<li key={`${itemIndex}-${item}`} className="flex gap-3.5 text-[15px] leading-8 text-neutral-300">
                                    <span className="mt-3 h-1 w-1 shrink-0 rounded-full bg-neutral-600"/>
                                    <span>{item}</span>
                                  </li>))}
                              </ul>);
                        }
                        return (<p key={blockIndex} className="text-[15px] leading-8 text-neutral-300">{block.text}</p>);
                    })}
                  </div>) : (<p className="text-sm leading-7 text-neutral-500">No README notes have been added yet.</p>)}

                {codeSnippet ? (<div className="mt-10">
                    <div className="flex items-center justify-between border-t border-white/10 pt-3">
                      <p className="font-mono text-[9px] uppercase tracking-[0.24em] text-neutral-500">Implementation snippet</p>
                      <p className="font-mono text-[9px] text-neutral-600">{pad(codeSnippet.split("\n").length)} lines</p>
                    </div>
                    <pre className="mt-4 overflow-x-auto bg-black/45 p-5 text-[12.5px] leading-6 text-neutral-300"><code>{codeSnippet}</code></pre>
                  </div>) : null}
              </Section>

              {/* Custom sections */}
              {customSections.map((section, customIndex) => (<Section key={section.id} index={6 + customIndex} title={section.title} meta="Custom">
                  <p className="max-w-[62ch] whitespace-pre-wrap text-[15px] leading-8 text-neutral-300">{section.content}</p>
                </Section>))}

              {/* Footer */}
              <footer className="border-t border-white/10 pt-10">
                <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-neutral-600">End of case study</p>
                <div className="mt-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
                  <p className="max-w-[18ch] text-2xl font-semibold leading-tight tracking-[-0.04em] text-white sm:text-3xl">
                    {name || "Untitled project"}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-7 gap-y-2 text-sm">
                    {repoHref ? (<a href={repoHref} target="_blank" rel="noreferrer" className="group flex items-center gap-1.5 text-neutral-400 transition hover:text-white">
                        Repository <ArrowUpRight className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5"/>
                      </a>) : null}
                    {liveHref ? (<a href={liveHref} target="_blank" rel="noreferrer" className="group flex items-center gap-1.5 text-neutral-400 transition hover:text-white">
                        Live site <ArrowUpRight className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5"/>
                      </a>) : null}
                    <button type="button" onClick={onClose} className="font-mono text-[10px] uppercase tracking-[0.22em] text-neutral-600 transition hover:text-neutral-200">
                      Back to explorer
                    </button>
                  </div>
                </div>
              </footer>
            </article>
          </div>
        </div>)}
    </motion.div>);
}

"use client";
import { AnimatePresence } from "framer-motion";
import { EditButton, useEditMode } from "@/components/EditMode";
import ProjectIcon from "@/components/ProjectIcon";
import VSCodeWindow from "@/components/VSCodeWindow";
import { useSiteData } from "@/lib/site-context";
import { usePortfolioUiStore } from "@/lib/ui-store";
export default function Desktop() {
    const { appendProject, data } = useSiteData();
    const { isEditMode, openEditor } = useEditMode();
    const activeProjectId = usePortfolioUiStore((state) => state.activeProjectId);
    const closeProjectWindow = usePortfolioUiStore((state) => state.closeProjectWindow);
    const maximizeProjectWindow = usePortfolioUiStore((state) => state.maximizeProjectWindow);
    const minimizeProjectWindow = usePortfolioUiStore((state) => state.minimizeProjectWindow);
    const openProjectWindow = usePortfolioUiStore((state) => state.openProjectWindow);
    const restoreProjectWindow = usePortfolioUiStore((state) => state.restoreProjectWindow);
    const windowMode = usePortfolioUiStore((state) => state.windowMode);
    const handleOpenProject = (projectId) => {
        openProjectWindow(projectId);
    };
    const handleAddProject = async () => {
        const project = await appendProject();
        openEditor("projects", project.id);
    };
    const activeProject = data.projects.find((project) => project.id === activeProjectId) ?? null;
    const projectsSection = data.projectsSection;
    const title = projectsSection.title.trim() || "Project work presented as a friendlier explorer-style workspace.";
    return (<section id="projects" className="section-shell">
      <div className="panel-surface-strong rounded-[2.25rem] px-5 py-8 sm:px-8 sm:py-10 lg:px-10 lg:py-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <h2 className="section-title max-w-3xl font-semibold text-[color:var(--text)]">{title}</h2>
          <div className="flex flex-wrap items-center gap-3">
            <EditButton section="projects" itemId={data.projects[0]?.id} label="Edit projects"/>
            {isEditMode ? (<button type="button" onClick={() => void handleAddProject()} className="edit-button">
                <span aria-hidden="true">+</span>
                <span>Add project</span>
              </button>) : null}
          </div>
        </div>

        <div className="relative min-h-[38rem] overflow-hidden rounded-[2rem] border border-[color:var(--line)] bg-[#0a0a0a] sm:min-h-[48rem]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(150,150,150,0.24),_transparent_28%)]"/>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,_rgba(160,160,160,0.2),_transparent_26%)]"/>
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.04),transparent)]"/>

          <div className="absolute left-0 right-0 top-0 flex flex-wrap items-center justify-between gap-2 border-b border-white/8 bg-black/25 px-5 py-4 text-sm text-neutral-300 backdrop-blur">
            <div className="flex items-center gap-3">
              <span className="rounded-full border border-white/10 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.22em] text-neutral-400">
                Narrative OS
              </span>
              <span>Project explorer</span>
            </div>
            <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-neutral-500">
              Click icon to launch
            </span>
          </div>

          <div className="grid grid-cols-2 justify-items-center gap-4 px-5 pb-28 pt-24 sm:grid-cols-[repeat(2,8.5rem)] sm:pb-6 lg:grid-cols-[repeat(3,8.5rem)]">
            {data.projects.map((project) => (<ProjectIcon key={project.id} project={project} isActive={activeProjectId === project.id} onOpen={handleOpenProject}/>))}
          </div>

          <AnimatePresence>
            {activeProject ? (<VSCodeWindow key={activeProject.id} project={activeProject} mode={windowMode} onClose={closeProjectWindow} onMinimize={minimizeProjectWindow} onMaximize={maximizeProjectWindow} onRestore={restoreProjectWindow}/>) : null}
          </AnimatePresence>
        </div>
      </div>
    </section>);
}

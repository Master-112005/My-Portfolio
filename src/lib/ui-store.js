"use client";
import { create } from "zustand";
export const usePortfolioUiStore = create((set) => ({
    activeProjectId: null,
    lastExpandedWindowMode: "normal",
    windowMode: "normal",
    closeProjectWindow: () => set({
        activeProjectId: null,
        lastExpandedWindowMode: "normal",
        windowMode: "normal",
    }),
    maximizeProjectWindow: () => set((current) => ({
        lastExpandedWindowMode: current.windowMode === "maximized" ? "normal" : "maximized",
        windowMode: current.windowMode === "maximized" ? "normal" : "maximized",
    })),
    minimizeProjectWindow: () => set((current) => ({
        lastExpandedWindowMode: current.windowMode === "minimized" ? current.lastExpandedWindowMode : current.windowMode,
        windowMode: "minimized",
    })),
    openProjectWindow: (projectId) => set({
        activeProjectId: projectId,
        lastExpandedWindowMode: "maximized",
        windowMode: "maximized",
    }),
    restoreProjectWindow: () => set((current) => ({
        lastExpandedWindowMode: current.windowMode === "maximized" ? "normal" : current.lastExpandedWindowMode,
        windowMode: current.windowMode === "minimized" ? current.lastExpandedWindowMode : "normal",
    })),
}));

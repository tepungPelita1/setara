// Theme choice, kept per device. Absent = follow the system.
export type Theme = "system" | "light" | "dark";

export const THEME_KEY = "setara-tema";

/** Runs before first paint so a forced theme never flashes. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}`;

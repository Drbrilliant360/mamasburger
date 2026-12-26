export type Theme = "light" | "dark";
export const KEY = "bmb:theme:v1";
/** The page colour, which phones also use for the bar at the top. Same as --cream in globals.css. */
export const pageColor: Record<Theme, string> = { light: "#fcf9f0", dark: "#121512" };

/**
 * Runs before the page is drawn, so a dark page never flashes white.
 * The saved choice wins. Without one, the phone or computer setting is used.
 */
export const themeScript = `(function(){var t;try{t=JSON.parse(localStorage.getItem("${KEY}"))}catch(e){}
if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
document.documentElement.dataset.theme=t;var m=document.querySelector('meta[name="theme-color"]');
if(m)m.content=t==="dark"?"${pageColor.dark}":"${pageColor.light}"})()`;

/**
 * The one switch for demo content.
 *
 * On (the default until launch): gaps are filled with the invented content in
 * `src/lib/demo/`, a note in the footer says so, and search engines are told to
 * stay away. Off (`DEMO_CONTENT=false`): only published content shows, and
 * sections without any close up.
 *
 * Some pages are prerendered, so a change needs a new build.
 */
export const DEMO_CONTENT = process.env.DEMO_CONTENT !== "false";

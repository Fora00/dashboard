// Max length of the `d` param of the Life import links, shared by the single
// pages (/life/oggi, /life/import), the import hub (src/projects/import/hubLink.ts)
// and the Mac scripts that queue them. Pure: no imports, runs under native Node.

/** "Oggi" link (#/life/oggi?d=…): 0-15 short lines and an optional chores snapshot. */
export const DAY_FOCUS_LINK_MAX_PARAM = 20_000

/** Week link (#/life/import?d=…), also the cap on a pasted week JSON. */
export const WEEK_LINK_MAX_PARAM = 200_000

/** Engine history link (EA1b, #/import?engines=…): base64url of the history JSON, one row per week. */
export const ENGINES_LINK_MAX_PARAM = 200_000

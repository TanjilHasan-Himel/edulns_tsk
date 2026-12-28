# AI Workflow Reflection

## 1) Why did I use AI?

1) First I used AI to break down the EduLens assessment document and my Figma Make prototype before writing any code. That gave me a clear view of the main goal, the review checklist, and what to leave out (no auth, no database, no paid AI API).
2) Next I planned the system flow, minimal feature folder structure, and tech stack (React 19, Vite 6, TypeScript strict mode, Tailwind CSS v4) with zero extra runtime packages.
3) I leaned on AI for fast implementation, SVG layout work, running automated tests (22 checks via Node strip types), a headless Chromium QA pass, and catching real bugs like a fieldset horizontal overflow, a substring match bug where "build" triggered "ui", and an unpinned custom step dropping from view.
4) I owned the product and design decisions myself by bringing direct visual references (roadmap.sh for branching maps, my Figma Make palette, outline and filled icon pairing inspired by 7000 Free UI Icons, selective Liquid Glass for floating surfaces, and UX principles from Steve Krug and Don Norman) and pushing back whenever output felt confusing, cluttered, or misleading.

## 2) How did I use AI to think through the problem?

Here are real prompts and direct references I shared during development, plus where I corrected AI:

1) Planning goals, data flow, and modular structure first
Prompt: "Let's break down the features and main goal first, then talk about the architecture and how the system communicates, behaves, and shows results in a minimal feature based folder structure."
How it helped: AI separated state inside App from pure functions inside the engine folder (adaptPlan, scheduleSubtree, parseNote, enrichCustomStep). That keeps the UI decoupled from mock data so swapping in a real backend API later only changes one caller. Splitting Figma Make's single large App.tsx into focused feature folders also fixed a clear rubric risk.

2) Turning flat cards into multi domain tracks with daily breakdowns
Prompt: "Different students want Python, Java, Video Editing, or HSC Chemistry. Instead of one flat card saying Chapter 1, break it into topics with daily hours like 2h per day across 4 days, and show what unlocks after 12 hours."
What I changed: AI initially kept one hardcoded frontend student with flat weekly cards. I pushed for four real tracks (Frontend Web, Python to Backend, HSC Chemistry, and Video Editing) where every step expands into Day 1 to Day N sub topics recalculated dynamically from daily study hours (0.5h to 6h per day across 6 study days per week).

3) Changing the default starting state to zero
Prompt: "Shouldn't the default start at zero changes instead of preloading a scenario?"
What AI first suggested: Preloading Discovered Robotics on first load for Frontend so the diff appeared immediately.
What I did instead and why: I disagreed because a real student expects a clean starting baseline with zero unrequested changes, matching the other three tracks. We changed all four tracks to start clean at zero changes with a clear Draft indicator and no change feedback when nothing is edited.

4) Rebuilding the Timeline layout, linking, and unlock gate using roadmap.sh as a reference
Prompt: "This Timeline linking and UX is confusing. Look at the roadmap.sh Backend Developer reference I shared: connect milestones cleanly, fix the scrambled nodes, remove truncated labels, and stop showing Unlocked when nothing is done."
What AI first built: Alternating left and right chips that put Day 1 on both sides, truncated titles with ellipses, a floating action pill overlapping the vertical spine, and a badge saying "FINAL DESTINATION UNLOCKED" at 0 of 3 steps completed.
What I did instead and why: Using my roadmap.sh screenshot and usability rules (clear visual hierarchy, honest feedback, readable labels), we rebuilt Timeline into one ordered vertical trunk with curved SVG connectors to sequential Day 1 to Day N sub topics, full unwrapped titles, inline card actions, and an honest three state gate (Locked, Route ready, and Unlocked).

5) Fixing card button layout, localizing the student profile, and handling custom skills safely
Prompt: "Fix the wrapped 2d plan button row on the step card, smooth out the Compare and Timeline tab animations, give the default student a Bangladeshi name, allow editing name and final destination, and let students attach resource links."
What I changed: I shared screenshots marking the awkward wrapped button row, so Done, Pin, Skip, and the day toggle now sit on one balanced line alongside a sliding tab pill animation. I replaced Alex Morgan with Tanjim Rahman, added inline profile and destination editing, and rejected calling a paid AI API from the browser (to avoid exposing API keys). Instead we added a safe static https/http allowlist (roadmap.sh and official docs), custom sub topic parsing, and a three part template marked honestly as custom template with no live AI.

## 3) How will I go forward from here?

1) What would break or feel slow first for thousands of real students:
State lives in browser memory right now, so refreshing loses progress, pins, skips, custom steps, and resource links. Free text notes rely on word boundary keyword rules rather than semantic understanding, and unknown stacks outside our static allowlist only get a basic template. Client only scheduling also cannot sync across devices or adapt to a student's real learning speed.

2) Three practical engineering improvements I would build next:
1) Add a server side API endpoint for plan adaptation and custom roadmap generation. That keeps API keys off the client, validates structured JSON outputs with strict schemas before saving, enforces rate limits, and caches popular skills like Java or Docker so thousands of students reuse cached roadmaps instead of paying for repeated LLM calls.
2) Add persistent student profiles with authentication and a database so timelines, custom links, done checks, and prerequisite unlocks survive refreshes and stay synced across phone and desktop.
3) Replace uniform hour splitting with adaptive pacing based on actual completion logs and prerequisite graphs, plus automated CI running TypeScript checks, unit tests, and cross browser checks on Firefox, Safari, and screen readers (NVDA and VoiceOver).

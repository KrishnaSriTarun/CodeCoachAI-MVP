# Design Guidelines: Coding Practice Platform

## Design Approach
**System-Based Approach**: Following a utility-first design inspired by LeetCode and HackerRank's focused coding interfaces. This is a productivity tool where clarity, efficiency, and distraction-free coding take precedence over visual flair.

**Core Principle**: Maximize coding focus through clean layouts, clear hierarchy, and purposeful UI elements. Every component serves the user's learning journey.

---

## Typography System

**Font Families**:
- **UI/Interface**: Inter (400, 500, 600, 700)
- **Code/Monospace**: JetBrains Mono (400, 500, 600)

**Type Scale**:
- Hero/Page Titles: 32px (2rem), font-weight 700
- Section Headers: 24px (1.5rem), font-weight 600
- Problem Titles: 20px (1.25rem), font-weight 600
- Body Text: 16px (1rem), font-weight 400
- Labels/Metadata: 14px (0.875rem), font-weight 500
- Code Editor: 14px (0.875rem), JetBrains Mono

**Line Heights**: 1.5 for body text, 1.3 for headings, 1.6 for code

---

## Layout System

**Spacing Units**: Use Tailwind spacing: p-2, p-4, p-6, p-8 (8px, 16px, 24px, 32px)
- Consistent 16px (p-4) as base spacing throughout
- 32px (p-8) for major section separation
- 8px (p-2) for tight groupings

**Grid Structure**:
- Split-screen layout: 40% problem panel / 60% editor panel (adjustable)
- Top navigation bar: 64px fixed height
- Resizable divider between panels
- Full viewport height for coding workspace

**Responsive Breakpoints**:
- Desktop (1024px+): Split-screen layout
- Tablet/Mobile (<1024px): Stack panels vertically with tabs to switch between problem and editor

---

## Component Library

### Navigation Bar
- Fixed top, 64px height, white background with subtle border-bottom
- Logo left, language selector center, user XP/profile right
- Use #0070F3 for active states

### Problem Panel (Left/Top)
- White background (#FAFAFA for code examples)
- Sections: Title, Description, Examples, Constraints, Test Cases
- Use cards with subtle borders for examples
- Difficulty badge: Easy (green), Medium (amber), Hard (red)

### Editor Panel (Right/Bottom)
- Dark theme background (#1E1E1E)
- Monaco editor integration with full syntax highlighting
- Bottom toolbar: Language dropdown, Run button (#22C55E), Submit button (#0070F3)
- Output console below editor (collapsible, 200px height)

### Action Buttons
- Primary (#0070F3): Large, rounded-lg, px-6 py-3
- Success (#22C55E): For "Run Code" actions
- Secondary: Outlined with hover states
- All buttons use backdrop-blur when over images/dark backgrounds

### Feedback Cards
- Success: Green left border, light green background tint
- Error: Red left border, light red background tint
- Optimization tips: Amber accent, info icon
- Rounded corners (8px), 16px padding

### XP System Display
- Progress bar with gradient fill (#0070F3 to #22C55E)
- Points counter with +animation on gain
- Level badges in top-right navigation

### Modal Dialogs
- Centered, max-width 600px
- White background, rounded-xl (12px)
- Overlay: rgba(0, 0, 0, 0.5)
- Use for language selection, results, level-up celebrations

---

## Interactive States

**Hover Effects**:
- Buttons: Slight brightness increase, no color shift
- Cards: Subtle shadow elevation
- Code lines: Light highlight background

**Focus States**:
- Blue outline (#0070F3) on all interactive elements
- Editor: Focused border on active panel

**Loading States**:
- Spinner animations using #0070F3
- Skeleton loaders for AI-generated content
- Pulse effect during code execution

---

## Visual Hierarchy

**Color Usage**:
- Primary (#0070F3): CTAs, links, active states, branding
- Success (#22C55E): Positive feedback, run code, correct solutions
- Accent (#F59E0B): Warnings, optimization suggestions, premium features
- Background (#FAFAFA): Main app background, subtle containers
- Editor (#1E1E1E): Code editor background (Monaco default dark theme)
- Text (#171717): Primary text, high contrast

**Elevation System**:
- Navigation: Subtle bottom shadow
- Panels: 1px border, no shadow (clean separation)
- Modals: Large shadow (0 20px 60px rgba(0,0,0,0.3))
- Buttons: Subtle shadow on hover

---

## Content Strategy

**Problem Presentation**:
- Clear title with difficulty badge
- Concise description (2-3 paragraphs max)
- 2-3 visual examples with input/output
- Constraints in bullet list
- No images needed - code examples are visual enough

**Feedback Display**:
- Test case results: Tabular format with pass/fail icons
- AI suggestions: Expandable cards below results
- Execution time and memory usage metrics

**Progress Tracking**:
- Persistent XP counter in navigation
- Level-up modal celebrations with confetti animation
- Problem completion checkmarks in problem list

---

## Accessibility

- High contrast text (#171717 on #FAFAFA)
- Keyboard shortcuts for common actions (Ctrl+Enter to run)
- Screen reader labels for all interactive elements
- Focus trap in modals
- ARIA labels for Monaco editor regions

---

## Images
No hero images or decorative imagery needed. This is a functional coding tool where:
- Code syntax highlighting provides visual interest
- Icons from Heroicons for UI elements (play, check, x, lightbulb)
- User avatars in navigation (optional, defaults to initials)
- Achievement badges as SVG icons

The visual focus is the code editor itself - keep UI minimal and purposeful.
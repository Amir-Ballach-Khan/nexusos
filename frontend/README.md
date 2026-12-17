# NexusOS Frontend

A premium, responsive enterprise operations interface for NexusOS.

## Requirements

- Node.js 22 or later
- npm 10 or later
- The NexusOS backend for authenticated, live workflows

## Install and run

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Production build

```bash
npm run build
npm run start
```

## Main routes

- `/dashboard` — organizational command center
- `/projects` — project portfolio and delivery status
- `/tasks` — task queue and work priorities
- `/support-requests` — cross-department support workflow
- `/approvals` — decision and approval queue
- `/organization` — people and department directory
- `/organization/network` — spatial organization map
- `/intelligence` — operational signals and decision support
- `/activity` — organizational activity stream
- `/settings` — workspace preferences
- `/login` — authentication entry screen

## Design and interaction

NexusOS uses Next.js App Router, React, TypeScript, Tailwind CSS 4, Motion-compatible CSS transitions, Lucide icons, and Sonner notifications. The interface includes responsive navigation, a keyboard-accessible command palette (`Ctrl+K` / `⌘K`), record inspectors, search and filters, responsive layouts, high-density display tuning, and restrained 3D depth effects.

## Demo data and backend integration

Several screens currently use clearly identified illustrative data. This is intentional: no live metrics, AI-generated insights, approvals, user directory entries, or activity events are fabricated as connected production data. The UI actions that require persistence notify the user that backend integration is needed.

The existing backend has not been modified. Connect each feature to the existing API contracts and authenticated session before using this frontend as a production operations system. Do not place secrets or service credentials in client-side code.

## Accessibility and performance

- Semantic page landmarks and labelled controls
- Visible keyboard focus
- Reduced-motion support
- Responsive layouts for mobile through large desktop displays
- CSS/SVG visualizations rather than heavy 3D runtime dependencies

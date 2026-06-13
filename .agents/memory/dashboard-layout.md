---
name: DashboardLayout usage
description: Props and import path for the main authenticated app layout wrapper.
---

## Import
```ts
import { DashboardLayout } from "@/components/layout/dashboard-layout";
```

## Required props
- `title: string` — shown in the top header bar
- `children: ReactNode` — page content

**Why:** The layout component renders `<Header title={title} ... />` and will TypeScript-error without the `title` prop. It's easy to miss when scaffolding new pages.

## Pattern
```tsx
export default function MyPage() {
  return (
    <DashboardLayout title="Page Title">
      {/* content */}
    </DashboardLayout>
  );
}
```

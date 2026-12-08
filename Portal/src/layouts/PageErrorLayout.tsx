import { Outlet } from "react-router"

import ErrorContent from "../components/ErrorContent.tsx"

export default function PageErrorLayout() {
    return <Outlet />
}

export function ErrorBoundary() {
    return <ErrorContent />
}

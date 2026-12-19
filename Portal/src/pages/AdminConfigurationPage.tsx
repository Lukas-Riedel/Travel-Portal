import { FingerprintPattern } from "lucide-react"
import { lazy, Suspense } from "react"

import ClientOnly from "../components/ClientOnly.tsx"
const ConfigurationEditor = lazy(() => import("../components/ConfigurationEditor.tsx"))
import { useAuth } from "../contexts/AuthContext.tsx"
import { useConfiguration } from "../contexts/ConfigContext.tsx"
import { getAuthAccessToken } from "../holders/AuthStateHolder.ts"
import { useQueryParamState } from "../hooks/useQueryParamState.ts"
import { UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getGoogleCloudAuthenticationLink } from "../utils/navigationUtils.ts"

const KEY_URL_QUERY_PARAM_NAME = "key"

export { loader } from "../loaders/adminConfigurationLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.tab.label.configuration" } as const }

export default function AdminConfigurationPage() {
     const { hasRole } = useAuth()
     const { configuration, updateConfigurationEntry } = useConfiguration()

     const [selectedKey, setSelectedKey] = useQueryParamState(KEY_URL_QUERY_PARAM_NAME)

     return configuration !== null && hasRole(UserRole.ConfigurationEdit) && (
         <>
             <ClientOnly>
                 <Suspense fallback={null}>
                     <ConfigurationEditor
                         configuration={configuration}
                         onConfigurationUpdated={updateConfigurationEntry}
                         selectedKey={selectedKey ?? undefined}
                         onKeySelected={setSelectedKey} />
                 </Suspense>
             </ClientOnly>
             <form
                 action={getGoogleCloudAuthenticationLink()}
                 method="post"
                 target="_blank"
                 onSubmit={event => {
                     const tokenInput = event.currentTarget.elements.namedItem("token") as HTMLInputElement
                     tokenInput.value = getAuthAccessToken() ?? ""
                 }}>
                 <input
                     type="hidden"
                     name="token" />
                 <button
                     type="submit"
                     className="fixed bottom-8 right-8 bg-white hover:bg-gray-100 text-black p-3 rounded-full shadow-md transition-colors duration-200">
                     <FingerprintPattern className="w-6 h-6" />
                 </button>
             </form>
         </>
     )
}

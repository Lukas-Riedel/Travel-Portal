import js from "@eslint/js"
import globals from "globals"
import reactHooks from "eslint-plugin-react-hooks"
import reactRefresh from "eslint-plugin-react-refresh"
import tseslint from "typescript-eslint"
import unusedImports from "eslint-plugin-unused-imports"
import simpleImportSort from "eslint-plugin-simple-import-sort"
import stylistic from "@stylistic/eslint-plugin"

export default tseslint.config(
    { ignores: ["dist"] },
    {
        files: ["src/firebase-messaging-sw.js"],
        languageOptions: {
            ecmaVersion: 2020,
            globals: {
                ...globals.browser,
                ...globals.serviceworker,
                __VITE_FIREBASE_API_KEY__: "readonly",
                __VITE_FIREBASE_AUTH_DOMAIN__: "readonly",
                __VITE_FIREBASE_PROJECT_ID__: "readonly",
                __VITE_FIREBASE_STORAGE_BUCKET__: "readonly",
                __VITE_FIREBASE_MESSAGING_SENDER_ID__: "readonly",
                __VITE_FIREBASE_APP_ID__: "readonly",
                __VITE_FIREBASE_MEASUREMENT_ID__: "readonly",
                __VITE_PORTAL_BASE_URL__: "readonly",
            },
            sourceType: "module",
        },
        rules: {
            ...js.configs.recommended.rules,
            "no-unused-vars": ["error", {
                argsIgnorePattern: "^_",
            }],
        },
    },
    {
        files: ["**/*.{ts,tsx}"],
        extends: [
            ...tseslint.configs.recommended,
        ],
        languageOptions: {
            globals: globals.browser,
        },
        plugins: {
            "react-hooks": reactHooks,
            "react-refresh": reactRefresh,
            "unused-imports": unusedImports,
            "simple-import-sort": simpleImportSort,
            "@stylistic": stylistic,
        },
        rules: {
            ...reactHooks.configs.recommended.rules,
            "react-refresh/only-export-components": [
                "warn",
                { allowConstantExport: true },
            ],
            // unused-imports: auto-fixable removal of unused imports
            "unused-imports/no-unused-imports": "error",
            // simple-import-sort: auto-fixable import ordering
            "simple-import-sort/imports": "error",
            "simple-import-sort/exports": "error",
            "@typescript-eslint/no-unused-vars": ["warn", {
                varsIgnorePattern: "^_",
                argsIgnorePattern: "^_",
                caughtErrorsIgnorePattern: "^_",
                ignoreRestSiblings: true,
            }],
            // Merge `import type` into value imports (auto-fixable)
            "@typescript-eslint/consistent-type-imports": ["error", {
                prefer: "type-imports",
                fixStyle: "inline-type-imports",
            }],
            // Import/export formatting (auto-fixable)
            "@stylistic/object-curly-spacing": ["error", "always"],
            "@stylistic/comma-spacing": "error",
            "@stylistic/no-multi-spaces": "error",
            "@stylistic/object-curly-newline": ["error", {
                ImportDeclaration: { multiline: true, consistent: true },
                ExportDeclaration: { multiline: true, consistent: true },
            }],
            // Checks indentation of imports only; everything else is ignored
            "@stylistic/indent": ["error", 4, {
                ignoredNodes: ["Program > :not(ImportDeclaration)", "Program > :not(ImportDeclaration) *"],
            }],
        },
    },
)

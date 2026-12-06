import typography from "@tailwindcss/typography"

export default {
    content: ["./src/**/*.{js,ts,jsx,tsx}"],
    theme: {
        extend: {
            fontFamily: {
                sans: ["Montserrat", "ui-sans-serif", "system-ui"],
            },
        },
    },
    plugins: [
        typography
    ],
}

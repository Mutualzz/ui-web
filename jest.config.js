process.env.TZ = "UTC";

const esmOnlyPackages = [
    "color",
    "color-string",
    "color-convert",
    "color-name",
];

module.exports = {
    testEnvironment: "jsdom",
    roots: ["<rootDir>/src"],
    setupFilesAfterEnv: ["<rootDir>/src/setupTests.tsx"],
    moduleNameMapper: {
        "^@test-utils$": "<rootDir>/src/setupTests.tsx",
    },
    transformIgnorePatterns: [
        `/node_modules/(?!(${esmOnlyPackages.join("|")})/)`,
    ],
    transform: {
        "^.+\\.[tj]sx?$": [
            "ts-jest",
            {
                tsconfig: {
                    module: "commonjs",
                    moduleResolution: "node10",
                    ignoreDeprecations: "6.0",
                    verbatimModuleSyntax: false,
                    isolatedModules: true,
                    allowJs: true,
                    jsx: "react-jsx",
                    jsxImportSource: "@emotion/react",
                    esModuleInterop: true,
                },
            },
        ],
    },
};

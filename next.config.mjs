/** @type {import('next').NextConfig} */
const nextConfig = {
    webpack: (config) => {
        // face-api.js bundles its own tfjs-core (v1.x).
        // Prevent conflicts with any other tfjs packages by silencing
        // the "multiple instances" warning and letting face-api use its own.
        config.resolve.alias = {
            ...config.resolve.alias,
        };
        // Ignore node-specific modules that face-api.js references but
        // aren't needed in the browser.
        config.resolve.fallback = {
            ...config.resolve.fallback,
            fs: false,
            path: false,
            crypto: false,
        };
        return config;
    },
};

export default nextConfig;

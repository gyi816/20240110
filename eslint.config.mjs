import nextVitals from "eslint-config-next/core-web-vitals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [".cache/**", ".next/**", "node_modules/**", "tools/**"],
  },
  ...nextVitals,
  ...tseslint.configs.recommended
);

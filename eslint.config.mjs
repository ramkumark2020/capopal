// import eslint from "@eslint/js";
import cds from "@sap/cds/eslint.config.mjs";
import tseslint from "typescript-eslint";
export default tseslint.config(tseslint.configs.recommended, [...cds.recommended]);

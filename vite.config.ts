import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// Gói thành một file index.html duy nhất: mở được trực tiếp, đăng ở đâu cũng chạy.
export default defineConfig({ base: "./", plugins: [react(), viteSingleFile()] });

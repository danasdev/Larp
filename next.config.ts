import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sem isto, o Turbopack infere a raiz a partir de um package-lock.json
  // encontrado acima do projeto e acaba incluindo o diretório do usuário.
  turbopack: {
    root: path.resolve(import.meta.dirname),
  },

  experimental: {
    serverActions: {
      // O padrão (1 MB) barraria os uploads antes de chegarem à validação.
      // Folga sobre o maior limite de arquivo (10 MB, ver src/lib/upload.ts),
      // já que o formulário pode levar vários anexos de uma vez.
      bodySizeLimit: "32mb",
    },
  },
};

export default nextConfig;

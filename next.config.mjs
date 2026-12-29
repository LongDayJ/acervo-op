/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: [],
  // A ficha em branco é lida do disco pela rota /modelo-ficha e precisa ir junto no deploy.
  outputFileTracingIncludes: { '/modelo-ficha': ['./modelos/*.pdf'] },
  compiler: {
    styledComponents: true,
  },
}

export default nextConfig

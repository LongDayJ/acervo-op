import { cn } from '@/lib/utils'

type Perfil = 'civil' | 'policial' | 'militar' | 'criminoso' | 'cultista'

function perfilDe(nome: string): Perfil {
  if (/polic/i.test(nome)) return 'policial'
  if (/mercen|soldado/i.test(nome)) return 'militar'
  if (/assassino|bandido|capanga|caçador|predador/i.test(nome)) return 'criminoso'
  if (/iniciado|investido|culto|religioso|artista da morte/i.test(nome)) return 'cultista'
  return 'civil'
}

const OMBROS = 'M12 100c2-26 17-38 38-38s36 12 38 38z'

/** Retrato genérico para pessoas sem arte; o acessório indica o tipo. */
export function SilhuetaAmeaca({ nome, className }: { nome: string; className?: string }) {
  const perfil = perfilDe(nome)
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={`Silhueta de ${nome}`} className={cn('rounded-md bg-black/30 text-foreground/40', className)}>
      <g fill="currentColor">
        {perfil === 'cultista' ? (
          <>
            <path d="M50 8C30 10 24 28 24 46c0 9-2 14-6 19h64c-4-5-6-10-6-19C76 28 70 10 50 8z" />
            <ellipse cx="50" cy="42" rx="15" ry="19" className="fill-black/70" />
          </>
        ) : (
          <circle cx="50" cy="40" r="18" />
        )}
        <path d={OMBROS} />
        {perfil === 'policial' && (
          <>
            <path d="M28 30c0-14 10-19 22-19s22 5 22 19z" />
            <rect x="27" y="29" width="46" height="6" rx="3" />
            <path d="M50 74l9 4-2 10-7 5-7-5-2-10z" className="fill-black/60" />
          </>
        )}
        {perfil === 'militar' && (
          <>
            <path d="M25 38c0-20 11-28 25-28s25 8 25 28l-6-3H31z" />
            <path d="M32 36l8 22h-4l-8-20zM68 36l-8 22h4l8-20z" />
          </>
        )}
        {perfil === 'criminoso' && (
          <>
            <path d="M31 33c0-15 8-22 19-22s19 7 19 22z" />
            <path d="M32 44h36c-1 10-9 17-18 17s-17-7-18-17z" className="fill-black/70" />
          </>
        )}
      </g>
    </svg>
  )
}

import { Instagram, Youtube } from "lucide-react";

const SOCIALS = [
  {
    label: "Instagram",
    href: "https://www.instagram.com/kepmabrasil/",
    icon: <Instagram className="h-5 w-5" aria-hidden="true" />,
  },
  {
    label: "YouTube",
    href: "https://www.youtube.com/@KepmaBrasil-yn7mn",
    icon: <Youtube className="h-5 w-5" aria-hidden="true" />,
  },
  {
    label: "TikTok",
    href: "https://www.tiktok.com/@kepma.brasil",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-5 w-5">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
      </svg>
    ),
  },
];

export default function SocialLinks({ className = "" }: { className?: string }) {
  return (
    <nav aria-label="Redes sociais" className={`flex flex-wrap items-center justify-center gap-3 ${className}`}>
      {SOCIALS.map((social) => (
        <a
          key={social.label}
          href={social.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${social.label} da Kepma Brasil (abre em nova aba)`}
          className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 transition-colors hover:text-current focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {social.icon}
          <span>{social.label}</span>
        </a>
      ))}
    </nav>
  );
}

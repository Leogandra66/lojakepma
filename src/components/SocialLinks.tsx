import { Instagram } from "lucide-react";

export default function SocialLinks({ className = "" }: { className?: string }) {
  return (
    <nav aria-label="Redes sociais" className={`flex flex-wrap items-center justify-center gap-3 ${className}`}>
      <a
        href="https://www.instagram.com/kepmabrasil/"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Instagram da Kepma Brasil (abre em nova aba)"
        className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 transition-colors hover:text-current focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <Instagram className="h-5 w-5" aria-hidden="true" />
        <span>Instagram</span>
      </a>
    </nav>
  );
}
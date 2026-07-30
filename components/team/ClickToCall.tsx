
// components/team/ClickToCall.tsx
import { Phone, MessageCircle } from 'lucide-react';

interface ClickToCallProps {
  phone: string | null;
  whatsappLink: string | null;
}

// Клик-ту-колл с фоллбэком на WhatsApp, если телефона нет (только WhatsApp).
export function ClickToCall({ phone, whatsappLink }: ClickToCallProps) {
  if (!phone && !whatsappLink) {
    return <p className="text-xs text-muted-foreground">Контакты не заполнены</p>;
  }

  return (
    <div className="flex items-center gap-2">
      {phone && (
        <a
          href={`tel:${phone}`}
          className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium hover:bg-accent"
        >
          <Phone className="h-3.5 w-3.5" />
          {phone}
        </a>
      )}
      {whatsappLink && (
        <a
          href={whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium text-emerald-600 hover:bg-accent"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          WhatsApp
        </a>
      )}
    </div>
  );
}
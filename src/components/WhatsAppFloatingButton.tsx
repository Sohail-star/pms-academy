import { MessageCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { useLocation } from 'react-router-dom';
import { useAcademy } from '../context/AcademyContext';

export function WhatsAppFloatingButton() {
  const { siteSettings } = useAcademy();
  const { pathname } = useLocation();

  // Keep admin workspace distraction-free
  if (pathname.startsWith('/admin')) {
    return null;
  }

  const cleanNumber = siteSettings.whatsappNumber.replace(/\D/g, '') || '923000000000';
  const whatsappUrl = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(
    `Hello ${siteSettings.academyName}, I would like information about courses and admission.`
  )}`;

  return (
    <motion.a
      href={whatsappUrl}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with PMS Academy on WhatsApp"
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.96 }}
      transition={{ duration: 0.15 }}
      className="fixed bottom-5 right-5 z-40 group inline-flex items-center gap-2.5 rounded-full bg-[#1677D2] text-white shadow-[0_10px_25px_-5px_rgba(22,119,210,0.45)] hover:bg-[#1362B0] transition-colors p-3.5 sm:px-4 sm:py-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#173B63]"
    >
      <MessageCircle className="w-5 h-5 shrink-0" />
      <span className="hidden sm:inline text-sm font-semibold whitespace-nowrap">
        WhatsApp Us
      </span>
    </motion.a>
  );
}

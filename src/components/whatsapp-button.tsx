import { WhatsApp } from "./icons";

export function WhatsAppButton({ number, studioName }: { number: string; studioName: string }) {
  if (!number) return null;
  const text = encodeURIComponent(`Hello ${studioName}, I'd like to know more about your classes.`);
  return (
    <a
      href={`https://wa.me/${number.replace(/[^\d]/g, "")}?text=${text}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-5 right-5 z-30 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lg shadow-black/20 transition hover:scale-105 sm:bottom-7 sm:right-7"
    >
      <WhatsApp />
    </a>
  );
}

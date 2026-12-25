import { save } from '../play/save';
import type { Island } from '../world/islands';
/** Every island has its own rubber stamp, like the ones at railway stations. */
export const ART: Record<string, string> = {
  about: '<path d="M44 96h32M52 96V58h16v38M46 58h28l-5-12H51ZM60 46V34"/>',
  work: '<path d="M60 32v12M60 44 46 96M60 44l14 52M53 70h14M49 84h22M32 96V76h10M88 96V72H78"/>',
  products: '<path d="M34 58h52l-6-16H40ZM38 58v38M82 58v38M38 76h44M47 58v8M60 58v8M73 58v8"/>',
  services: '<path d="M42 92 72 58M66 46l18 18-7 7-18-18ZM36 56c0-10 8-14 14-12l-6 8 6 6 8-6c2 8-4 14-12 13L34 77"/>',
  experience: '<path d="M26 94 50 44l5 5 5-5 6 5 4-5 24 50ZM42 61l7 6 6-7 6 8 6-8 6 7 5-5"/>',
  education: '<circle cx="60" cy="64" r="26"/><path d="M34 64h52M60 38v52M42 46c10 10 10 26 0 36M78 46c-10 10-10 26 0 36"/>',
  certs: '<path d="M32 46c16 6 40 6 56 0M38 58h44M44 48v48M76 48v48M60 50v8"/>',
  awards:
    '<path d="M44 40h32v14c0 14-7 22-16 22s-16-8-16-22ZM44 45H33c0 12 5 18 13 19M76 45h11c0 12-5 18-13 19M60 76v11M47 96c0-6 5-9 13-9s13 3 13 9ZM60 47l3 6 6 .8-4.500 4.200 1.200 6-5.700-3-5.700 3 1.200-6-4.500-4.200 6-.8Z"/>',
  faqs: '<path d="M36 74c0 20 48 20 48 0M46 66c-6-8 6-12 0-22M60 66c-6-8 6-12 0-22M74 66c-6-8 6-12 0-22"/>',
  contact: '<path d="M50 96l4-44h12l4 44M50 52h20M54 52V42h12v10M60 42v-8M72 46l16-6M48 46l-16-6M52 70h16M51 83h18"/>',
};
export function stampSvg(i: Island, tilt = 0) {
  const d = new Date(save.stamps[i.id] ?? Date.now()).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return `<svg class="stampsvg" viewBox="0 0 120 120" role="img" aria-label="${i.place} stamp"><g transform="rotate(${tilt} 60 60)" stroke="#c43d1c" stroke-width="2.6"><circle cx="60" cy="60" r="56" stroke-width="4" fill="#f8eed6"/><circle cx="60" cy="60" r="49.5" stroke-width="1.2"/><g transform="translate(13.2 7) scale(.78)">${ART[i.id]}</g><path d="M14 84h92" stroke-width="1.4"/><text x="60" y="96" font-size="${i.place.length > 14 ? 8.6 : 10}">${i.place}</text><text x="60" y="106" font-size="5.6">${d}</text></g></svg>`;
}

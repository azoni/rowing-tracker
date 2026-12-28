import html2canvas from 'html2canvas';

export const CARD_COLOR = '#0B2530';

// Turns a card (CrewCard) into a picture and hands it to the phone's share sheet, or copies it on a computer.
export async function shareCard(card, { file, title, text, showToast }) {
  if (!card) return;
  try {
    const canvas = await html2canvas(card, { backgroundColor: CARD_COLOR, scale: 2 });
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    const picture = new File([blob], file, { type: 'image/png' });
    if (navigator.share && navigator.canShare?.({ files: [picture] })) {
      await navigator.share({ files: [picture], title, text });
    } else if (navigator.clipboard?.write) {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showToast('Picture copied. Paste it anywhere.', 'success', 2500);
    }
  } catch (error) {
    // Closing the share sheet isn't a problem.
    if (error?.name !== 'AbortError') { console.error('Share failed:', error); showToast('The picture couldn’t be shared. Please try again.'); }
  }
}

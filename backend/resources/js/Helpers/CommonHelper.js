export default class CommonHelper {

    static sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    static getCaretPosition() {
        const selection = window.getSelection()
        if (!selection.rangeCount) return null

        const range = selection.getRangeAt(0).cloneRange()
        range.collapse(true)

        const rect = range.getClientRects()[0]
        if (!rect) return null

        return {
            left: rect.left,
            top: rect.bottom
        }
    }

    static getImagePreviewUrl(fileId) {

        return window.hellmione.config.urls.file.preview.replace(/(?:0+)$/, fileId);
    }

    static getCapitalizedString(string) {
        return string.charAt(0).toUpperCase() + string.slice(1);
    }

    static compactTimeAgo(timestampMs) {

        if (!timestampMs) return '';

        const most = Date.now();
        const kulonbsegMs = most - timestampMs;

        // Ha valamiért a jövőben lenne a kód (időzóna eltérés miatt), vagy nagyon friss: "now" vagy "1m"
        if (kulonbsegMs < 60000) {
            return 'now';
        }

        const masodperc = Math.floor(kulonbsegMs / 1000);
        const perc = Math.floor(masodperc / 60);
        const ora = Math.floor(perc / 60);
        const nap = Math.floor(ora / 24);
        const het = Math.floor(nap / 7);
        const honap = Math.floor(nap / 30);
        const ev = Math.floor(nap / 365);

        if (perc < 60)  return `${perc}m`;  // percek (minutes)
        if (ora < 24)   return `${ora}h`;   // órák (hours)
        if (nap < 7)    return `${nap}d`;   // napok (days)
        if (het < 4)    return `${het}w`;   // hetek (weeks)
        if (honap < 12) return `${honap}mo`; // hónapok (months)
        
        return `${ev}y`; // évek (years)
    }
}
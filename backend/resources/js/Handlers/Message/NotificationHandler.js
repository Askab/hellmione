export default class NotificationHandler {

    constructor() {}

    setFaviconUnreadMessageCount(count){

        const faviconElement = document.querySelector('link[rel="icon"]');
        const originalSrc = 'favicon-32x32.png'; // Az alap ikonod elérése

        // Ha nincs olvasatlan üzenet, visszaállítjuk az eredeti ikont
        if (count <= 0) {

            if (!faviconElement) {
                return;
            }

            if (faviconElement.href == originalSrc) {
                return;
            }

            faviconElement.href = originalSrc;
            return;
        }

        // Szöveg formázása (pl. 9 felett "9+")
        const badgeText = count > 9 ? '9+' : count.toString();

        // 1. Betöltjük az eredeti ikont egy Image objektumba
        const img = new Image();
        img.src = originalSrc;
        
        img.onload = function() {
            // 2. Létrehozunk egy láthatatlan Canvas-t (32x32 pixel a standard)
            const canvas = document.createElement('canvas');
            canvas.width = 32;
            canvas.height = 32;
            const ctx = canvas.getContext('2d');

            // 3. Rarájzoljuk az eredeti ikont a háttérbe
            ctx.drawImage(img, 0, 0, 32, 32);

            ctx.beginPath();

            // Kiszámoljuk, milyen széles legyen a háttér a szöveg hossza alapján
            // (Hogy a "99+" is szépen elférjen benne)
            const badgeWidth = badgeText.length > 1 ? 22 : 20; 
            const badgeHeight = 20;

            // Pozíció kiszámítása, hogy a jobb alsó sarokba igazodjon
            const badgeX = 32 - badgeWidth - 1; // 1 pixel margó a jobb széltől
            const badgeY = 32 - badgeHeight - 1; // 1 pixel margó az aljától
            const radius = 3; // A sarkok lekerekítésének mértéke (0 = sima kocka)

            // Lekerekített téglalap kirajzolása (Modern böngészőkben a roundRect a legegyszerűbb)
            ctx.roundRect(badgeX, badgeY, badgeWidth, badgeHeight, radius);

            ctx.fillStyle = '#ff3b30'; // Háttérszín (piros)
            ctx.fill();

            // --- A SZÖVEG POZICIONÁLÁSA A KOCKA KÖZEPÉRE ---
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 18px sans-serif'; // Kicsit kisebb betű, hogy biztosan beférjen
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            // A szöveget most a kocka pontos közepére lőjük be
            ctx.fillText(badgeText, badgeX + (badgeWidth / 2), badgeY + (badgeHeight / 2));

            // 6. Canvas átalakítása Base64 URL-lé és beállítás faviconként
            faviconElement.href = canvas.toDataURL('image/png');
        };

        //Refresh Title
        document.title = `(${count}) ${import.meta.env.VITE_APP_NAME}`;
    }
}
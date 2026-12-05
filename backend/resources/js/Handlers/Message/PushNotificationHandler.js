import HellmioneConfig from "../../Config/HellmioneConfig.js";

export default class PushNotificationHandler {

    static subscribe(){

        Notification.requestPermission().then(function(permission) {
            if (permission === 'granted') {
                console.log('Notifications permission granted!');
                
                // 1. Service Worker regisztrálása
                if ('serviceWorker' in navigator && 'PushManager' in window) {

                    navigator.serviceWorker.register('/notifications-sw.js')
                        .then(function(swReg) {
                            //console.log('Service Worker sikeresen regisztrálva:', swReg);
                            // Miután megvan, feliratkoztatjuk a felhasználót
                            PushNotificationHandler.pushFeliratkozas(swReg);
                        })
                        .catch(function(error) {
                            console.error('Service Worker hiba:', error);
                        });
                }
            } 
            else if (permission === 'denied') {
                console.log('Notifications permission denied!');
            }
        });
    }

    static pushFeliratkozas(swReg) {

        swReg.pushManager.getSubscription()
            .then(function(subscription) {

                // Ha még nincs feliratkozva, feliratkoztatjuk
                if (subscription === null) {

                    console.log('Subscription is null, subscribing...');

                    return swReg.pushManager.subscribe({
                        userVisibleOnly: true, // Kötelező: az értesítés mindig látható lesz
                        applicationServerKey: PushNotificationHandler.urlB64ToUint8Array(
                            HellmioneConfig.VAPID_PUBLIC_KEY
                        )
                    });
                }
                
                return subscription;
            })
            .then(function(subscription) {

                // --- KRITIKUS LÉPÉS ---
                // Ezt a 'subscription' objektumot egy AJAX/Fetch kéréssel el KELL küldened
                // a saját backend szerveredre, és elmentened az adatbázisba a felhasználó mellé!
                PushNotificationHandler.kulddElASzerverre(subscription);
            })
            .catch(function(err) {
                console.error('Nem sikerült a feliratkozás:', err);
            });
    }

    static urlB64ToUint8Array(base64String) {
        const padding = '='.repeat((4 - base64String.length % 4) % 4);
        const base64 = (base64String + padding)
            .replace(/\-/g, '+')
            .replace(/_/g, '/');

        const rawData = window.atob(base64);
        const outputArray = new Uint8Array(rawData.length);

        for (let i = 0; i < rawData.length; ++i) {
            outputArray[i] = rawData.charCodeAt(i);
        }
        return outputArray;
    }

    static kulddElASzerverre(subscription) {

        fetch('/push-subscription', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                // Ha használsz CSRF tokent vagy Bearer tokent, azt is ide kell tenni:
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
            },
            body: JSON.stringify(subscription)
        })
        .then(response => response.json())
        .then(data => {
        })
        .catch(error => {
            console.error('Hiba történt a token mentése során:', error);
        });
    }
}
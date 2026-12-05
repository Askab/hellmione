export default class DateHelper {

    /**
     * Returns the date in UTC format
     * @param {string} backendDateString 
     * @returns Date
     */
    static getJsUTCDate(backendDateString){
        
        if(backendDateString == null) return null;

        //Regex example: 2026-05-29T22:38:41.000000Z
        if(backendDateString.match(/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}.[0-9]{6}Z$/)) {
            return new Date(backendDateString);
        }

        return new Date(backendDateString.replace(" ", "T") + "Z");
    }

    /**
     * Returns the date in client's time zone
     * @param {string} backendDateString 
     * @returns Date
     */
    static getJsClientDate(backendDateString, isUtc = false){

        if(backendDateString == null) return null;

        let utcDate;
        if(isUtc == false){
            utcDate = this.getJsUTCDate(backendDateString);
        } else {
            utcDate = new Date(backendDateString);
        }

        return new Date(utcDate.getTime() + utcDate.getTimezoneOffset());
    }

    /**
     * Returns the client's time zone
     * @returns string
     */
    static getClientTimeZone() {
        return Intl.DateTimeFormat().resolvedOptions().timeZone;
    }

    /**
     * Returns the client's locale
     * @returns string
     */
    static getClientLocale() {
        return Intl.DateTimeFormat().resolvedOptions().locale;
    }

    /**
     * Returns the current time in milliseconds
     * @returns int
     */
    static getNow() {
        return new Date().getTime();
    }

    /**
     * Returns the wanted date format in string
     * @param {string} locale 
     * @returns string
     */
    static getMutedUntilDateString(milliseconds) {

        var options = {
            month: "2-digit",
            day: "numeric",
            hour: 'numeric',
            minute: 'numeric',
            timeZone: DateHelper.getClientTimeZone() // Pl. 'Europe/Budapest'
        };

        return new Date(Number(milliseconds))
            .toLocaleString(
                DateHelper.getClientLocale()
                , options
            );
    }

    /**
     * Returns the relative time format
     * @param {int} milliseconds 
     * @returns string
     */
    static getRelativeTimeFormat(milliseconds){

        const inputDate = new Date(Number(milliseconds));
        const now = new Date();

        const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const yesterdayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
        const beforeYesterdayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 2);

        const clientTimeZone = DateHelper.getClientTimeZone();

        //Only time
        const timeOptions = { hour: '2-digit', minute: '2-digit', timeZone: clientTimeZone };
        const timeString = inputDate.toLocaleTimeString(DateHelper.getClientLocale(), timeOptions);

        //Full date
        const fullDateOptions = { 
            year: 'numeric', 
            month: '2-digit', 
            day: 'numeric', 
            hour: '2-digit', 
            minute: '2-digit',
            timeZone: clientTimeZone
        };

        //Check if it's today
        if (inputDate >= todayMidnight) {
            
            return `${timeString}`;
        }
        //Check if it's yesterday
        else if (inputDate >= yesterdayMidnight && inputDate < todayMidnight) {

            return `Yesterday at ${timeString}`;
        } 
        //Check if it's before yesterday
        else {

            return inputDate.toLocaleString(DateHelper.getClientLocale(), fullDateOptions);
        }
    }
}
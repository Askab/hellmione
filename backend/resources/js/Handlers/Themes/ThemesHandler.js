export default class ThemesHandler {

    static loadTheme(theme){

        if(theme == null || theme == undefined){
            return;
        }

        if(theme.data == null || theme.data == undefined){
            return;
        }

        let data = theme.data.data ?? theme.data;

        for (const [key, value] of Object.entries(data)) {

            if(key == 'body') {
                
                if(value.animationClass !== null && value.animationClass !== undefined && value.animationClass != ''){

                    document.body.classList.add(value.animationClass);
                }

                //Gradient
                if(value.gradient !== null && value.gradient !== undefined){

                    let gradient = `linear-gradient(${value.gradient.angle}deg, ${value.gradient.colors.join(', ')})`;

                    requestAnimationFrame(() => {
                        requestAnimationFrame(() => {
                            document.documentElement.style.setProperty('--bg-main-gradient-angle', value.gradient.angle);
                            document.documentElement.style.setProperty('--bg-main-gradient', gradient);
                        });
                    });
                }

            } else {
                document.documentElement.style.setProperty('--' + key, value);
            }
        }
    }

    static loadThemes(themes){

        window.currentUser.themes = [];

        themes.forEach((theme) => {

            window.currentUser.themes[theme.id] = theme;
        });
    }
}
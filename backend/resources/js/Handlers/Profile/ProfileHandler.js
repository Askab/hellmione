import axios from "axios";
import WindowUserProfile from "../../UI/Window/Templates/User/WindowUserProfile";
import Window from "../../UI/Window/Common/Window";

export default class ProfileHandler {

    constructor() {}

    loadProfile(userId){

        axios.post(window.hellmione.config.urls.user.profile, {
            user_id: userId
        })
        .then(response => {
            
            let profileWindowBody = WindowUserProfile.build(response.data.data);

            let windowModal = new Window({
                title: 'Profile',
                content: profileWindowBody,
                footer: '',
                id: 'profile-modal',
                class: 'profile-modal',
                data: {
                    userId: userId
                }
            });

            windowModal.setSubmitEvent(
                () => {
                    windowModal.close();
                }
            );

            windowModal.open();
        });
    }
}
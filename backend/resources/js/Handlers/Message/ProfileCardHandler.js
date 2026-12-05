import DOMHelper from "../../Helpers/DOMHelper";
import CommonHelper from "../../Helpers/CommonHelper";
import ProfileHandler from "../Profile/ProfileHandler";

export default class ProfileCardHandler {
    constructor(message) {
        this.message = message;
    }

    static assignEventToUsernameElement(userNameElement, user) {

        const card = document.getElementById('profileCard');

        userNameElement.addEventListener('click', async (e) => {

            e.stopPropagation();

            // Loading state
            card.innerHTML = `<div style="padding:20px">Loading...</div>`;
            card.classList.remove('hidden');

            // Pozíció kiszámítás
            let rect = DOMHelper.getOffset(userNameElement);
            let top = rect.top;
            let left = rect.left;

            // viewport protection
            const cardWidth = 300;
            if (left + cardWidth > window.innerWidth) {
                left = window.innerWidth - cardWidth - 10;
            }

            card.style.top = top + "px";
            card.style.left = left + "px";

            let profilePictureUrl = CommonHelper.getImagePreviewUrl(user.profile_picture?.file_id ?? 0);
            let bannerUrl = CommonHelper.getImagePreviewUrl(user.cover_picture?.file_id ?? 0);
            let profilePictureBorderUrl = CommonHelper.getImagePreviewUrl(user.profile_picture?.border?.file_id ?? 0);

            card.addEventListener('click', (e) => {
                if (e.target.closest('.profile-close-btn')) {
                    card.classList.add('hidden');
                }
            });

            try {

                let profileButton = DOMHelper.makeObject('button', {
                    classes: ['btn-hellmione', 'profile-button'],
                    innerHTML: 'Profile'
                });

                profileButton.addEventListener('click', () => {
                    e.preventDefault();
                    console.log('profile button clicked');
                    let profileHandler = ProfileHandler();
                    profileHandler.loadProfile(user.id);
                });

                card.innerHTML = `
                    <button class="profile-close-btn" type="button">&times;</button>

                    <div class="profile-banner" 
                        style="background-image:url('${bannerUrl}')">
                    </div>
                    <div class="profile-body">

                        <div class="profile-avatar-wrapper">
                            <img src="${profilePictureUrl}" class="profile-avatar">
                            <div class="profile-avatar-frame" style="background-image: url(${profilePictureBorderUrl});"></div>
                        </div>

                        <div class="profile-name">${user.html_name}</div>
                        <div class="profile-title">${user.title ?? ''}</div>
                        

                        ${user.status_text ? `
                            <div class="profile-custom-status">
                                ${user.status_text}
                            </div>
                        ` : ''}
                        ` + profileButton.outerHTML + `
                    </div>
                `;
            } catch (err) {
                card.innerHTML = `<div style="padding:20px;color:red;">Failed to load.</div>`;
            }

            //card.classList.add('hidden');
        });
    }
}
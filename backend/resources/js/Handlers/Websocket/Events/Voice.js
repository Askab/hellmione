import axios from "axios";

export default class Voice {

    join(payload) {

        let groupMembers = document.querySelector('.group-members-list');
        let member = groupMembers.querySelector('.group-member[data-user-id="' + payload.user_id + '"]');

        if(member != null) {

            let phoneIcon = member.querySelector('.member-list-phone-icon');

            if(phoneIcon) {
                phoneIcon.style.display = 'block';
            }

            member.classList.add('speaking');
        }
    }

    leave(payload) {

        let groupMembers = document.querySelector('.group-members-list');
        let member = groupMembers.querySelector('.group-member[data-user-id="' + payload.user_id + '"]');
        if(member != null) {

            let phoneIcon = member.querySelector('.member-list-phone-icon');

            if(phoneIcon) {
                phoneIcon.style.display = 'none';
            }

            member.classList.remove('speaking');
        }
    }
}
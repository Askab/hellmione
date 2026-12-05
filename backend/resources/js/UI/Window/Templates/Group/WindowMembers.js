export default class WindowMembers {

    static build(members, allowCheckboxes = true) {

        //Container
        let container = document.createElement('div');
        container.classList.add('window-members-container');

        members.forEach(member => {

            let memberContainer = document.createElement('div');
            memberContainer.classList.add('window-member-container');

            let memberCheckbox = document.createElement('input');
            memberCheckbox.type = 'checkbox';
            memberCheckbox.name = 'members[]';
            memberCheckbox.value = member.id;

            if(allowCheckboxes){ 
                memberContainer.appendChild(memberCheckbox);
            }

            //Member name
            let memberName = document.createElement('span');
            memberName.innerHTML = member.html_name ?? member.name;
            memberContainer.appendChild(memberName);

            container.appendChild(memberContainer);
        });

        return container;
    }
}
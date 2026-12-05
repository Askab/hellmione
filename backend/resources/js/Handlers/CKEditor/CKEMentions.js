import axios from "axios";

export default class CKEMentions {

    static async getFeedItems( queryText ) {

        let members = [];

        await axios
            .post(window.hellmione.config.urls.group.getMembers, {
                group_id: window.currentGroup.id
            })
            .then(response => {
                members = response.data.data;
            })
            .catch(error => {
                console.log(error);
            });

        return members
            .filter(item =>
                item.name.toLowerCase().includes(queryText.toLowerCase())
            )
            .slice(0, 10)
            .map(item => ({
                id: '@' + item.name,   // ← STRING kell!
                userId: item.id,       // ← saját mezőben tároljuk a numeric id-t
                name: item.name
            }));
    }

    static customItemRenderer( item ) {
        const itemElement = document.createElement( 'span' );
        itemElement.id = 'member_' + item.userId;

        const usernameElement = document.createElement( 'span' );
        usernameElement.classList.add( 'custom-item-username' );
        usernameElement.textContent = `${ item.name } `;

        const idElement = document.createElement( 'span' );
        idElement.classList.add( 'custom-item-id' );
        idElement.textContent = ``;

        itemElement.appendChild( idElement );
        itemElement.appendChild( usernameElement );

        return itemElement;
    }
}
import axios from "axios";
import Window from '/resources/js/UI/Window/Common/Window.js';
import GifModal from '../../Templates/Gif/Modal/GifModal';
import RefreshHandler from '/resources/js/Handlers/Refresh/RefreshHandler.js';
import MessageBlock from '/resources/js/Templates/Messages/MessageBlock.js';
import DOMHelper from '../../Helpers/DOMHelper';

export default class GifHandler {

    windowModal = null;

    constructor() {}

    init(){

        let gifButton = document.querySelector('#message-gif');
        let urls = window.hellmione.config.urls;

        if(gifButton){

            gifButton.addEventListener('click', (e) => {

                if(e.target.classList.contains('disabled')) {
                    return;
                }

                e.preventDefault();

                let windowBody = GifModal.body(

                    //Search event
                    (e) => {
                        this.loadGifs(urls.gif.search, {query: e.target.value});
                    },

                    //Favourite button event
                    (gif, favouritesButton) => {

                        if(favouritesButton.style.backgroundColor == 'pink') {

                            favouritesButton.style.backgroundColor = 'var(--accent-color)';
                            this.loadGifs(urls.gif.popular, {});
                        } else {

                            favouritesButton.style.backgroundColor = 'pink';
                            this.loadGifs(urls.gif.getFavorites, {});
                        }
                    }
                );

                this.windowModal = new Window({
                    title: 'Select a GIF',
                    content: windowBody,
                    footer: '',
                    id: 'select-gif-modal',
                    class: 'select-gif-modal'
                });

                this.windowModal.setSubmitEvent(() => {
                    windowModal.close();
                });

                this.windowModal.open();

                //Get the popular GIFs on window open
                this.loadGifs(urls.gif.popular, {});
            });
        }
    }

    loadGifs(url, params){

        axios
            .post(url, params)
            .then(response => {
                let gifContainer = document.querySelector('.gif-search-results-container');
                gifContainer.innerHTML = '';

                console.log(response.data.favoriteExternalIds);

                response.data.data.data.forEach(gif => {
                    let gifItemContainer = document.createElement('div');
                    gifItemContainer.classList.add('gif-item-container');

                    let gifThumbnail = document.createElement('img');
                    gifThumbnail.classList.add('gif-thumbnail');
                    gifThumbnail.src = gif.file.sm.gif.url;

                    gifThumbnail.addEventListener('click', (e) => {
                        e.preventDefault();
                        this.gifClickEvent(e, gif);
                    });

                    let favouritesButton = document.createElement('button');
                    favouritesButton.classList.add('gif-item-favourites-button');
                    favouritesButton.classList.add('btn-hellmione');

                    favouritesButton.addEventListener('click', (e) => {
                        e.preventDefault();

                        axios
                            .post(window.hellmione.config.urls.gif.toggleFavorite, {
                                external_id: gif.id,
                                url: gif.file.hd.gif.url,
                                tiny_url: gif.file.sm.gif.url,
                                title: gif.title,
                                slug: gif.slug
                            })
                            .then(response => {
                                let status = response.data.data.status;

                                let iObject = favouritesButton.querySelector('i');
                                
                                if(status == 1) { //Added
                                    iObject.classList.remove('fa-regular');
                                    iObject.classList.add('fa');
                                    favouritesButton.style.backgroundColor = 'pink';
                                    
                                } else { //Removed
                                    favouritesButton.style.backgroundColor = 'var(--accent-color)';
                                    iObject.classList.remove('fa');
                                    iObject.classList.add('fa-regular');
                                }
                            })
                            .catch(error => {
                                console.log(error);
                            });
                    });

                    let heartI = document.createElement('i');

                    if(response.data.favoriteExternalIds.includes(gif.id + '')) {

                        console.log('<3', gif.id);

                        //favouritesButton.style.backgroundColor = 'pink';
                        heartI.classList.add('fa');
                    } else {

                        //favouritesButton.style.backgroundColor = 'var(--accent-color)';
                        heartI.classList.add('fa-regular');
                    }

                    heartI.classList.add('fa-heart');
                    favouritesButton.appendChild(heartI);

                    gifItemContainer.appendChild(favouritesButton);
                    gifItemContainer.appendChild(gifThumbnail);
                    gifContainer.appendChild(gifItemContainer);
                });

            })
            .catch(error => {
                console.log(error);
            });
    }

    gifClickEvent(e, gif) {
        e.preventDefault();

        let hdGifThumbnail = document.createElement('img');
        hdGifThumbnail.classList.add('gif-message-thumbnail');
        hdGifThumbnail.src = gif.file.hd.gif.url;

        axios
        .post(window.hellmione.config.urls.message.create, {
            group_id: window.currentGroup.id,
            message: hdGifThumbnail.outerHTML
        })
        .then(response => {
            console.log(response);

            let refreshHandler = new RefreshHandler();
            let messageBlock = new MessageBlock();

            refreshHandler.refreshGroupSidebarLatestMessage(response.data.data, window.hellmione.config.urls.group);

            let messageListContainer = document.querySelector('.message-list-container');

            messageListContainer.appendChild(messageBlock.content(
                response.data.data, 
                window.currentUser
            ));

            let seenByContainer = messageListContainer.querySelector('.message-read-by-users-container');

            if(seenByContainer !== null)
            {
                seenByContainer.remove();
            }

            DOMHelper.scrollToBottom('.message-list-container');

            this.windowModal.close();

        }).catch(error => {
            console.log(error);
        });
    }
}
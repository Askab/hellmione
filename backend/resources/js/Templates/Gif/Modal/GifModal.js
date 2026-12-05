export default class GifModal {

    constructor() {}

    static body(searchEvent, favouritesEvent) {

        let gifBodyContainer = document.createElement('div');
        gifBodyContainer.classList.add('gif-body-container');

        let searchInputContainer = document.createElement('div');
        searchInputContainer.classList.add('search-input-container');
        
        let gifSearchInput = document.createElement('input');
        gifSearchInput.type = 'text';
        gifSearchInput.id = 'gif-search-input';
        gifSearchInput.placeholder = 'Search for a gif';

        gifSearchInput.addEventListener('keyup', (e) => {

            if(e.target.value.length < 3) {
                return;
            }

            searchEvent(e);
        });

        let favouritesButton = document.createElement('button');
        favouritesButton.classList.add('gif-favourites-button');
        favouritesButton.classList.add('btn-hellmione');

        favouritesButton.addEventListener('click', (e) => {
            favouritesEvent(e, favouritesButton);
        });

        let heartI = document.createElement('i');
        heartI.classList.add('fa');
        heartI.classList.add('fa-heart');
        favouritesButton.appendChild(heartI);

        searchInputContainer.appendChild(gifSearchInput);
        searchInputContainer.appendChild(favouritesButton);

        gifBodyContainer.appendChild(searchInputContainer);

        let gifSearchResultsContainer = document.createElement('div');
        gifSearchResultsContainer.classList.add('gif-search-results-container');
        gifBodyContainer.appendChild(gifSearchResultsContainer);

        return gifBodyContainer;
    }
}
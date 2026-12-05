@include('frame.header')

<div class="loading-mask">
    <div class="logo-container">
        <img src="{{ asset('assets/img/Hellmione_Letter_Logo.png') }}" alt="Logo" />
    </div>
    <div class="loading-spinner"></div>
</div>

<section class="home-section">
    <div class="home-left-container">
        <div class="group-action-buttons-container">
            <a href="" id="nav-groups" class="btn-hellmione"><i class="fa-solid fa-people-group"></i> Groups</a>
            <a href="" id="nav-create-group" class="btn-hellmione"><i class="fa-solid fa-people-group"></i> Create group</a>
        </div>
        <div class="group-list-container">
            
        </div>
        <div class="call-bar">
            <div class="call-bar-group-info">

                <div class="profile-picture-holder call-bar-group-profile-picture-holder">
                    <img class="realtime-update-profile-picture" src="">
                    <div class="profile-picture-border" style="background-image: url();">
                    </div>
                </div>

                <div class="call-bar-group-name">
                    <span></span>
                </div>
            </div>
            <div class="call-bar-bottom">
                <span id="ping-display">Ping: -- ms</span>
                <div id="network-status" class="network-bars">
                    <div class="bar"></div>
                    <div class="bar"></div>
                    <div class="bar"></div>
                </div>
                <div class="call-info">
                    <i class="fas fa-phone"></i>
                    <span id="call-duration">00:00</span>
                </div>
                <div class="call-bar-buttons">
                    <button id="call-bar-end-call-button" class="btn-hellmione">
                        <i class="fas fa-phone-slash"></i>
                    </button>
                </div>
            </div>
        </div>
        <div class="current-user-component">
            @include('components.user-bar-component')
        </div>
    </div>

    <div id="overlay"></div>

    <div class="home-right-container">

            <div class="no-current-group-overlay">
                <h1>No group selected</h1>
            </div>

            <div class="current-group-header-container">
                <div class="group-header-left-container">
                    <div class="current-group-profile-picture">
                        <div class="profile-picture-holder group-header-profile-picture-holder" {{-- data-group-id OR data-user-id --}}>
                            <img src="" alt="Profile Picture">
                            <div class="profile-picture-border" style="background-image: url('')"></div>
                        </div>
                    </div>
                    <div class="current-group-meta">
                        <span class="group-card-name current-group-name" {{-- data-group-id OR data-user-id --}} >
                        </span>
                        <span class="current-group-title">

                        </span>
                    </div>
                </div>

                <div class="group-header-right-container">
                    <div class="show-current-group-action-buttons-container">
                        <button class="current-group-action-button" id="current-group-show-action-buttons" data-id=""><i class="fas fa-ellipsis-v"></i></button>
                    </div>
                    <div class="current-group-action-buttons">

                        <!-- Seach messages -->
                         <input type="text" id="current-group-message-search" placeholder="Search messages" />

                        <!-- Call -->
                        <button class="current-group-action-button" id="current-group-call-button" data-id=""><i class="fas fa-phone"></i></button>
                         
                        {{-- @if($currentGroup->isGroupChat()) --}}
                            <!-- Add people -->
                            <button class="current-group-action-button" id="current-group-edit-button" data-id=""><i class="fas fa-edit"></i></button>

                            <!-- Add people -->
                            <button class="current-group-action-button" id="current-group-add-button" data-id=""><i class="fas fa-user-plus"></i></button>

                            <!-- Remove people -->
                            <button class="current-group-action-button" id="current-group-remove-button" data-id=""><i class="fas fa-user-minus"></i></button>

                            <!-- Leave group -->
                            <button class="current-group-action-button" id="current-group-leave-button" data-id=""><i class="fas fa-sign-out"></i></button>
                        {{-- @endif --}}

                        <!-- Pinned messages -->
                        <button class="current-group-action-button" id="current-group-pinned-messages-button" data-id=""><i class="fas fa-thumbtack"></i></button>

                        <!-- Files -->
                        <button class="current-group-action-button" id="current-group-files-button" data-id=""><i class="fas fa-file"></i></button>

                        <!-- Delete messages -->
                        <button class="current-group-action-button" id="current-group-delete-messages-button" data-id=""><i class="fas fa-trash"></i></button>
                    </div>
                </div>

            </div>
            <div class="group-content-content-container">

                <div class="message-list-container">

                    <span class="message-read-by-users-container">
                    </span>
                </div>

                <div class="group-members-list">
                    @include('components.group-members-list-component')
                </div>

            </div>

            <div class="message-input-container">
                <form action="" method="POST" name="message-form">
                    @csrf
                    <input type="hidden" name="group_id" value="">
                    <div class="message-input-container">
                        <textarea name="message" placeholder="Write your message" id="message" cols="30" rows="10"></textarea>
                    </div>
                    <div class="message-input-button-container">
                        <button id="message-submit"><i class="fas fa-paper-plane message-send-button"></i></button>
                        <button id="message-file"><i class="fas fa-file"></i></button>
                        <button id="message-gif"><img src="/assets/img/gif-svgrepo-com.svg" alt="Gif Icon"></button>
                    </div>
                    <input id="message-file-input" type="file" style="display:none;"  multiple/>
                </form>
            </div>
    </div>
</section>

<script type="module">

    import StartHandler from '{{ Vite::asset('resources/js/Handlers/Boot/StartHandler.js') }}';
    const startHandler = new StartHandler({{ $groupId }});
    startHandler.start();

    /** Mobile view */
    document.querySelector('.left-toggle').addEventListener('click', () => {

        document.querySelector('#overlay').classList.toggle('overlay-open');
        document.querySelector('.home-left-container').classList.toggle('home-left-container-open');
    });

    document.querySelector('.right-toggle').addEventListener('click', () => {

        document.querySelector('#overlay').classList.toggle('overlay-open');
        document.querySelector('.group-members-list').classList.toggle('group-members-list-open');
    });

    document.querySelector('#overlay').addEventListener('click', () => {

        document.querySelector('#overlay').classList.remove('overlay-open');
        document.querySelector('.home-left-container').classList.remove('home-left-container-open');

        document.querySelector('.group-members-list').classList.remove('group-members-list-open');
    });

</script>

<div id="context-menu" class="context-menu hidden">
    <div class="context-menu-frequent-emojis">
        <button data-action="emoji">👍</button>
        <button data-action="emoji">😱</button>
        <button data-action="emoji">🤔</button>
        <button data-action="emoji">❤️</button>
        <button data-action="emoji">👌</button>
    </div>
    <button class="cm-action" data-action="reaction"><i class="fas fa-smile"></i> Reaction</button>
    <button class="cm-action" data-action="check-reactions"><i class="fa-solid fa-binoculars"></i> Show reactions</button>
    <button class="cm-action" data-action="reply"><i class="fa-solid fa-reply"></i> Reply</button>
    <button class="cm-action" data-action="pin"><i class="fas fa-thumbtack"></i> Pin</button>
    <button class="cm-action" data-action="edit"><i class="fas fa-edit"></i> Edit</button>
    <button class="cm-action danger" data-action="delete"><i class="fa fa-trash" aria-hidden="true"></i> Delete</button>
</div>

<div id="context-menu-sidebar" class="context-menu hidden">
    <div class="context-menu-sidebar-meta">
        <span class="group-name"></span>
    </div>
    <button class="cm-action" data-action="pin">
        <i class="fas fa-thumbtack"></i><span> Pin</span>
    </button>
    <button class="cm-action" data-action="mute">
        <i class="fas fa-volume-mute"></i><span> Mute</span>
    </button>
</div>


<div id="statusSwitcher">
    <div id="statusMenu" class="status-menu">
    </div>
</div>

<div id="profileCard" class="profile-card hidden"></div>

<script>
    document.addEventListener('DOMContentLoaded', () => {

    const switcher = document.querySelector('.user-status-img-ctr img');
    const menu = document.getElementById('statusMenu');
    const current = document.getElementById('currentStatus');

    switcher.addEventListener('click', (e) => {
        e.stopPropagation();
        menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
    });

    document.querySelectorAll('.status-item').forEach(item => {

        item.addEventListener('click', (e) => {

            axios
                .get(window.hellmione.config.urls.user.setStatus.replace(/(?:0+)$/, item.dataset.id))
                .then(response => {
                    document.querySelector('.user-status-img-ctr img').src = item.querySelector('img').src;
                    document.querySelector('.user-status-img-ctr img').parentNode.title = item.querySelector('img').alt;
                });

            console.log('Selected:', status);
        });
    });

    document.addEventListener('click', () => {
        menu.style.display = 'none';
    });

});
    
</script>
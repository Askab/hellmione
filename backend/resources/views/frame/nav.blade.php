@if(auth()->check())
    <nav class="header-menu">
        <div class="nav-section-container">
            <div class="nav-section-right">
                <button class="menu-toggle left-toggle btn-hellmione">☰</button>
                <img src="{{ asset('assets/img/Hellmione_Logo_Size_42_transparent.png') }}" class="logo-image" alt="Logo" />

                <div class="nav-button-container">
                    <a href="" id="nav-add-friends" class="btn-hellmione" title="Add Friends">
                        <i class="fa fa-user-plus" aria-hidden="true"></i>
                        <span class="nav-badge nav-badge-friend-request-count">0</span>
                    </a>
                    <a href="" id="nav-friends" class="btn-hellmione" title="Friends"><i class="fa fa-users" aria-hidden="true"></i></a>
                    <a href="" id="nav-user-files" class="btn-hellmione" title="Files"><i class="fa-solid fa-file-lines"></i></a>
                </div>
                <button class="menu-toggle right-toggle btn-hellmione">☰</button>
            </div>
        </div>
    </nav>
@endif
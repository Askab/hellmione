@include('frame.header')

<section class="home-section">

    <div class="home-left-container">
        <div class="settings-sidebar"></div>
    </div>

    <div id="overlay"></div>

    <div class="home-right-container">

        @include('settings.pages.' . $page)

    </div>

</section>